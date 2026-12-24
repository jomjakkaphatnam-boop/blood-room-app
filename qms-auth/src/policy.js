'use strict';

// Canonical permission catalogue. Seed these codes into Firestore roles/{roleId}
// and rolePermissions/{roleId} using a reviewed, audited administrator bootstrap.
const PERMISSIONS = Object.freeze([
  'USER.VIEW', 'USER.APPROVE', 'USER.SUSPEND', 'USER.ROLE_ASSIGN',
  'DOCUMENT.VIEW', 'DOCUMENT.CREATE', 'DOCUMENT.EDIT', 'DOCUMENT.REVIEW', 'DOCUMENT.APPROVE',
  'CAPA.VIEW', 'CAPA.CREATE', 'CAPA.ASSIGN', 'CAPA.VERIFY', 'CAPA.CLOSE',
  'RISK.VIEW', 'RISK.CREATE', 'RISK.EDIT', 'RISK.APPROVE',
  'REPORT.VIEW', 'REPORT.EXPORT', 'AUDIT.VIEW', 'AUDIT.CREATE', 'AUDIT.VERIFY'
]);

const ROLES = Object.freeze([
  'SYSTEM_ADMIN', 'QMS_MANAGER', 'QUALITY_OFFICER', 'SECTION_HEAD',
  'STAFF', 'AUDITOR', 'MANAGEMENT'
]);

module.exports = { PERMISSIONS, ROLES };
