'use strict';

const express = require('express');
const helmet = require('helmet');
const admin = require('firebase-admin');

if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore();
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '32kb' }));

const allowedOrigins = new Set((process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: 'AUTH_REQUIRED' });
    // checkRevoked=true rejects disabled/revoked Firebase sessions.
    req.identity = await admin.auth().verifyIdToken(match[1], true);
    if (req.identity.email_verified !== true) return res.status(403).json({ error: 'EMAIL_NOT_VERIFIED' });
    next();
  } catch (_) {
    return res.status(401).json({ error: 'INVALID_OR_REVOKED_TOKEN' });
  }
}

async function loadAccess(uid) {
  const [userSnap, assignmentsSnap] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('userRoles').doc(uid).get()
  ]);
  if (!userSnap.exists) return null;
  const user = userSnap.data();
  if (user.status !== 'ACTIVE' || user.approvedAt == null) return null;
  const assignments = assignmentsSnap.exists ? assignmentsSnap.data() : {};
  const roleIds = Array.isArray(assignments.roleIds) ? assignments.roleIds : [];
  const roleDocs = await Promise.all(roleIds.map(id => db.collection('rolePermissions').doc(id).get()));
  const permissions = [...new Set(roleDocs.filter(d => d.exists)
    .flatMap(d => Array.isArray(d.data().permissionCodes) ? d.data().permissionCodes : []))];
  return { user, roleIds, permissions, departmentScopes: assignments.departmentScopes || [] };
}

function requirePermission(code) {
  return async (req, res, next) => {
    try {
      const access = await loadAccess(req.identity.uid);
      if (!access) return res.status(403).json({ error: 'ACCOUNT_NOT_APPROVED_OR_INACTIVE' });
      if (!access.permissions.includes(code)) return res.status(403).json({ error: 'PERMISSION_DENIED' });
      req.access = access;
      next();
    } catch (_) {
      res.status(500).json({ error: 'AUTHORIZATION_LOOKUP_FAILED' });
    }
  };
}

app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/api/me', authenticate, async (req, res) => {
  try {
    const access = await loadAccess(req.identity.uid);
    if (!access) return res.status(403).json({ error: 'ACCOUNT_NOT_APPROVED_OR_INACTIVE' });
    return res.json({
      uid: req.identity.uid,
      email: access.user.email,
      displayName: access.user.displayName || null,
      staffId: access.user.staffId || null,
      roles: access.roleIds,
      permissions: access.permissions,
      departmentScopes: access.departmentScopes
    });
  } catch (_) {
    return res.status(500).json({ error: 'PROFILE_LOOKUP_FAILED' });
  }
});

app.post('/api/admin/users/:uid/approve', authenticate, requirePermission('USER.APPROVE'), async (req, res) => {
  try {
    const ref = db.collection('users').doc(req.params.uid);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'USER_NOT_FOUND' });
    if (snap.data().status !== 'PENDING') return res.status(409).json({ error: 'USER_NOT_PENDING' });
    const now = admin.firestore.FieldValue.serverTimestamp();
    await db.runTransaction(async tx => {
      tx.update(ref, { status: 'ACTIVE', approvedBy: req.identity.uid, approvedAt: now, updatedAt: now });
      const event = db.collection('auditEvents').doc();
      tx.set(event, {
        actorUid: req.identity.uid, action: 'USER_APPROVED', entityType: 'USER',
        entityId: req.params.uid, occurredAt: now, summary: 'Approved pending QMS account'
      });
    });
    return res.json({ ok: true });
  } catch (_) {
    return res.status(500).json({ error: 'APPROVAL_FAILED' });
  }
});

app.post('/api/admin/users/:uid/roles', authenticate, requirePermission('USER.ROLE_ASSIGN'), async (req, res) => {
  const { roleIds, departmentScopes } = req.body || {};
  if (!Array.isArray(roleIds) || !Array.isArray(departmentScopes) ||
      roleIds.length > 10 || departmentScopes.length > 30 ||
      !roleIds.every(x => typeof x === 'string' && x.length <= 64) ||
      !departmentScopes.every(x => typeof x === 'string' && x.length <= 64)) {
    return res.status(400).json({ error: 'INVALID_ROLE_ASSIGNMENT' });
  }
  try {
    const uid = req.params.uid;
    if (uid === req.identity.uid) return res.status(409).json({ error: 'CANNOT_CHANGE_OWN_ROLES' });
    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) return res.status(404).json({ error: 'USER_NOT_FOUND' });
    const roleRefs = await Promise.all(roleIds.map(id => db.collection('roles').doc(id).get()));
    if (roleRefs.some(d => !d.exists || d.data().active !== true)) {
      return res.status(400).json({ error: 'UNKNOWN_OR_INACTIVE_ROLE' });
    }
    const now = admin.firestore.FieldValue.serverTimestamp();
    await db.runTransaction(async tx => {
      tx.set(db.collection('userRoles').doc(uid), {
        roleIds, departmentScopes, updatedBy: req.identity.uid, updatedAt: now
      });
      const event = db.collection('auditEvents').doc();
      tx.set(event, {
        actorUid: req.identity.uid, action: 'USER_ROLES_REPLACED', entityType: 'USER',
        entityId: uid, occurredAt: now, summary: 'Replaced role and department assignments'
      });
    });
    return res.json({ ok: true });
  } catch (_) {
    return res.status(500).json({ error: 'ROLE_ASSIGNMENT_FAILED' });
  }
});

const port = Number(process.env.PORT || 8080);
app.listen(port, () => process.stdout.write('QMS auth API listening on ' + port + '\n'));
