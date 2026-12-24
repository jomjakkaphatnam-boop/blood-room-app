# QMS module — design foundation

This folder contains the QMS extension design for the existing Blood Room App.

## Boundary with the operational LIS / blood-room system

The existing application remains the system of record for donor registration, laboratory testing, blood-component production, QC results, equipment logs, stock and roster operations. The QMS module must not recreate those transactions.

QMS stores quality-system records and references to operational records:
- controlled documents and revision history
- nonconformities / incidents and linked evidence references
- corrective and preventive actions (CAPA)
- risk register and risk reviews
- internal audit plans, checklists and findings
- quality indicators and periodic evaluations
- staff competency / training evidence
- management review and follow-up actions
- QMS audit trail and integration mapping

## Data integration principle

Use a separate Google Spreadsheet as the QMS data store. Integrate read-only at first:
1. QMS records contain `source_system`, `source_record_type`, and `source_record_id`.
2. Do not copy donor-identifiable or patient-identifiable data into QMS.
3. Use minimum necessary metadata (date, process, component/category, anonymized reference, status).
4. Keep operational write-back disabled until interfaces, ownership, validation and approval are documented.
5. All QMS mutations must record actor, timestamp, action, entity, entity ID and change summary.

## Google Sheets tabs

See [schema.md](./schema.md) for the initial tab and column design.

## Rollout

- Phase 0: confirm governance, roles, retention, document numbering and integration contract.
- Phase 1: create the separate QMS spreadsheet and implement controlled documents, NC/CAPA, audit trail.
- Phase 2: add risk register, internal audit and quality indicators.
- Phase 3: add training/competency and management review.
- Phase 4: read-only operational integration, validation and controlled production release.

## Safety and validation

This is a design scaffold, not a validated medical software release. Before production use, complete user acceptance testing, access-control review, backup/restore test, audit-trail verification, data-retention approval and local quality/regulatory review.
