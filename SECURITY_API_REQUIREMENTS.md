# Future authorized security API requirements

The frontend security module currently uses an explicitly labelled synthetic provider. It does not call run-artifact endpoints or aggregate private project reports.

Before replacing the demo provider, the backend must provide authenticated, tenant-scoped contracts for:

- `SecuritySummary`: severity totals, scanner totals, gate totals, and trend buckets.
- `SecurityFinding`: normalized finding metadata with a stable ID and server-redacted description.
- `ScannerRun`: scanner execution status, project context, timestamps, and safe counts.
- `GateResult`: evaluated policy, outcome, safe reason, and associated run.
- `EvidenceItem`: authorized evidence metadata and a separately authorized download operation.
- `RemediationItem`: lifecycle status, assignee, due date, and audit metadata.

## Mandatory controls

- Derive the caller and tenant from verified authentication; never trust a frontend account ID.
- Scope every query at the database layer to the caller's authorized organization and projects.
- Enforce resource-level permissions for findings, reports, evidence, and downloads.
- Redact secrets and sensitive report fields on the server before serialization.
- Never return raw Gitleaks secret values or unrestricted report bodies.
- Paginate findings, scanner history, evidence, remediation, and audit results.
- Support server-side filtering, sorting, bounded date ranges, and stable cursors.
- Record access to sensitive evidence in an immutable audit trail.
- Return `401` for invalid authentication and a consistent `403`/`404` policy for unauthorized resources.
- Use short-lived, explicitly scoped service identities for pipeline workers that write scan results.

## Suggested routes

These routes are design targets only and are not implemented by the frontend:

```text
GET /api/v1/security/summary
GET /api/v1/security/findings
GET /api/v1/security/findings/{finding_id}
GET /api/v1/security/scanner-runs
GET /api/v1/security/gates
GET /api/v1/security/evidence
GET /api/v1/security/evidence/{evidence_id}/download
GET /api/v1/security/remediation
PATCH /api/v1/security/remediation/{item_id}
GET /api/v1/security/audit-events
```

The production provider must implement `SecurityDataProvider` and replace the provider export only after these authorization requirements are met.
