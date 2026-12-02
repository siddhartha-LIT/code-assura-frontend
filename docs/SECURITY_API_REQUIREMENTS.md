# Security API integration and requirements

Reviewed against frontend source on 2026-12-02. The security command center uses `authorizedSecurityProvider` in `../src/pages/DevOps/Security/securityProvider.ts`. It loads a backend snapshot; the frontend no longer uses a synthetic security provider. This is a frontend code observation, not a live backend verification.

## Integrated frontend routes

| Route | Use |
| --- | --- |
| `GET /api/v1/security/snapshot` | Summary, findings, scanner runs, gates, evidence, compliance coverage, and audit events; optional `project_id` |
| `GET /api/v1/security/findings` | Paginated findings with project, severity, scanner, and search filters |
| `GET /api/v1/security/scans` | Paginated scanner runs |
| `GET /api/v1/security/gates` | Paginated gate results |
| `GET /api/v1/security/evidence` | Paginated evidence metadata |
| `GET /api/v1/security/audit-events` | Paginated security audit events |
| `POST /api/v1/security/findings/{finding_id}/workflow` | Assign, acknowledge, resolve, reopen, or request an exception |

The browser sends credentials with requests. The common client handles `401` and `403` and sends the CSRF header for mutations when the cookie is present. Server permission checks remain authoritative.

## Backend requirements and open contracts

- Derive caller and organization from the verified server session. Scope reads and mutations at the data layer, including project filters and finding IDs.
- Redact secrets and report bodies before serialization. Never return raw Gitleaks values, provider tokens, or unrestricted artifact contents.
- Keep finding and evidence IDs stable; paginate large collections, bound filters and date ranges, and record sensitive evidence access in the audit trail.
- Use a consistent `401` response for invalid sessions and a non-disclosing `403`/`404` policy for unauthorized resources.
- Keep worker identities scoped to the minimum write access needed for ingesting scan results.
- An authorized evidence download endpoint is a future contract; the current client lists evidence metadata but has no evidence download method.

The frontend route list describes methods in `../src/api/client.ts`. Confirm the corresponding backend implementation and permissions in the deployed environment before declaring end-to-end availability.
