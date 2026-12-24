# QMS Google Sheets schema (draft v1)

Each tab is a logical table. Use UUIDs for primary keys, ISO 8601 timestamps, controlled status values, and immutable audit events. Avoid merged cells and presentation-only rows in data tabs.

## Common conventions
- Primary key: `id` (UUID)
- Timestamps: `created_at`, `updated_at` in ISO 8601 with timezone
- Actor fields: `created_by`, `updated_by` (stable staff reference, not free-text where possible)
- Soft delete: `record_status` = active / archived; never physically delete audited records
- Operational links: `source_system`, `source_record_type`, `source_record_id`
- No donor name, national ID, hospital number, full date of birth, or test-result payload in QMS.

## Tabs and columns

### QMS_Settings
`setting_key, setting_value, description, updated_at, updated_by`
Controlled values: document types, NC categories, severity, likelihood, risk matrix, CAPA statuses, audit types, indicator definitions, retention rules.

### QMS_Roles
`role_id, role_name, description, is_active`
Suggested roles: QMS_Admin, Quality_Manager, Document_Controller, Auditor, CAPA_Owner, Staff_Reader.

### QMS_UserRoles
`user_role_id, staff_ref, role_id, valid_from, valid_to, status`
Use staff_ref from the existing staff directory; do not create a second staff master.

### QMS_Documents
`document_id, document_code, title, document_type, process_owner, current_version_id, effective_date, review_due_date, status, confidentiality, created_at, created_by, updated_at, updated_by`

### QMS_DocumentVersions
`version_id, document_id, version_no, file_ref, change_summary, prepared_by, reviewed_by, approved_by, approval_date, effective_date, obsolete_date, status`
Store file references/URLs with restricted access; do not store document binaries in cells.

### QMS_Nonconformities
`nc_id, nc_code, detected_at, detected_by, process_area, category, description, severity, immediate_containment, source_system, source_record_type, source_record_id, owner_staff_ref, status, closed_at, created_at, created_by, updated_at, updated_by`

### QMS_CAPA
`capa_id, nc_id, capa_type, root_cause_method, root_cause_summary, action_plan, owner_staff_ref, due_date, implementation_evidence_ref, effectiveness_criteria, effectiveness_due_date, effectiveness_result, verified_by, verified_at, status, created_at, created_by, updated_at, updated_by`

### QMS_RiskRegister
`risk_id, risk_code, process_area, hazard_or_risk, cause, consequence, existing_controls, likelihood, impact, initial_score, additional_controls, residual_likelihood, residual_impact, residual_score, owner_staff_ref, review_date, status, created_at, created_by, updated_at, updated_by`

### QMS_AuditPlans
`audit_id, audit_code, audit_type, scope, criteria, process_area, lead_auditor_staff_ref, planned_date, actual_date, status, report_ref, created_at, created_by`

### QMS_AuditFindings
`finding_id, audit_id, clause_or_criteria, finding_text, finding_type, evidence_ref, linked_nc_id, owner_staff_ref, due_date, status, created_at, created_by`

### QMS_Indicators
`indicator_id, indicator_code, name, definition, numerator_definition, denominator_definition, unit, target_operator, target_value, frequency, owner_staff_ref, active_from, active_to, status`

### QMS_IndicatorValues
`value_id, indicator_id, period_start, period_end, numerator, denominator, calculated_value, target_value, interpretation, source_system, source_report_ref, reviewed_by, reviewed_at, created_at, created_by`

### QMS_Training
`training_id, title, competency_area, required_for_role, validity_months, provider, status`

### QMS_TrainingRecords
`training_record_id, training_id, staff_ref, completed_at, result, evidence_ref, expiry_date, verified_by, status`

### QMS_ManagementReviews
`review_id, review_date, attendees, inputs_summary, decisions_summary, minutes_ref, chair_staff_ref, status, created_at, created_by`

### QMS_ReviewActions
`review_action_id, review_id, action_text, owner_staff_ref, due_date, status, completion_evidence_ref, closed_at`

### QMS_AuditLog
`event_id, occurred_at, actor_staff_ref, action, entity_type, entity_id, before_summary, after_summary, reason, request_id`
Append-only. Restrict edit access; never use this as an ordinary editable worksheet.

### QMS_IntegrationMap
`mapping_id, source_system, source_entity, source_key_name, qms_entity, qms_key_name, sync_mode, enabled, last_sync_at, notes`
Initial sync_mode must be read_only or manual_reference. No write-back in v1.

## Data validation / integrity rules
- Enforce unique document_code, nc_code, risk_code, audit_code, indicator_code.
- CAPA must reference an existing NC unless explicitly marked standalone.
- Audit finding must reference an existing audit.
- Indicator period must be unique per indicator.
- Prevent closing NC/CAPA without required evidence and verification fields.
- Keep approval and audit events immutable.
- Do not store passwords, access tokens, donor identifiers or patient identifiers in this spreadsheet.

## Suggested views (not separate source tables)
Dashboard, overdue CAPA, documents due for review, open NC by severity, risk review due, audit schedule, indicator trend, training expiry.
