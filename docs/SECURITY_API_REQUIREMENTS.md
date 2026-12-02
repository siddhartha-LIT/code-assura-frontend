# Security API integration and requirements

Reviewed against frontend source on 2026-12-02. The security command center uses `authorizedSecurityProvider` in `../src/pages/DevOps/Security/securityProvider.ts`. It loads a backend snapshot; the frontend no longer uses a synthetic security provider. This is a frontend code observation, not a live backend verification.

## Security client methods

| Route | Current frontend use |
| --- | --- |
| `GET /api/v1/security/snapshot` | Used by the active provider for summary, findings, scanner runs, gates, evidence, compliance coverage, and audit events; optional `project_id`. |
| `GET /api/v1/security/findings` | Used by the findings view for pagination and project, severity, scanner, and search filters. |
| `GET /api/v1/security/scans` | Typed client method; the current security screen reads scans from the snapshot instead. |
| `GET /api/v1/security/gates` | Typed client method; the current security screen reads gates from the snapshot instead. |
| `GET /api/v1/security/evidence` | Typed client method; the current security screen reads evidence from the snapshot instead. |
| `GET /api/v1/security/audit-events` | Typed client method; the current security screen reads audit events from the snapshot instead. |
| `POST /api/v1/security/findings/{finding_id}/workflow` | Used by the findings workflow for assign, acknowledge, resolve, reopen, and exception actions. |

The browser sends credentials with requests. The common client handles `401` and `403` and sends the CSRF header for mutations when the cookie is present. Server permission checks remain authoritative.

## Backend requirements and open contracts

- Derive caller and organization from the verified server session. Scope reads and mutations at the data layer, including project filters and finding IDs.
- Redact secrets and report bodies before serialization. Never return raw Gitleaks values, provider tokens, or unrestricted artifact contents.
- Keep finding and evidence IDs stable; paginate large collections, bound filters and date ranges, and record sensitive evidence access in the audit trail.
- Use a consistent `401` response for invalid sessions and a non-disclosing `403`/`404` policy for unauthorized resources.
- Keep worker identities scoped to the minimum write access needed for ingesting scan results.
- An authorized evidence download endpoint is a future contract; the current client lists evidence metadata but has no evidence download method.

The frontend route list describes methods in `../src/api/client.ts`. Confirm the corresponding backend implementation and permissions in the deployed environment before declaring end-to-end availability.
