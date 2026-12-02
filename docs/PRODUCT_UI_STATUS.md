# CodeAssura frontend product and UI status

Reviewed against `../src/App.tsx`, navigation, page components, and `../src/api/client.ts` on 2026-12-02. This describes the current frontend code. A routed screen or typed request does not guarantee that a deployed backend has data, permissions, or an enabled capability.

## Navigation and access

`ProtectedRoute` checks the server session before rendering `/devops` and run routes. The sign-in and workspace pages use backend auth and organization selection. Navigation is filtered by permissions from the session. The backend remains responsible for enforcing those permissions on every API request. A `401` returns the user to sign-in; a `403` leads to an access-denied state.

The sidebar uses project and pipeline context when available. Items without a connected feature are visibly unavailable, including shared Source Control, Tools & Services, Registries & Databases, and Secrets & Credentials. `/devops/settings`, `/devops/risks`, and `/devops/infrastructure` currently render coming-soon pages or placeholders.

## Current screen map

| Area | Frontend route or component | Current behavior |
| --- | --- | --- |
| Dashboard | `/devops/dashboard` | Builds a delivery overview from project and run APIs. It caps the fetched projects, pipelines, and runs and marks incomplete data. |
| Projects and pipelines | `/devops/projects`, project and pipeline routes | Project creation/detail, pipeline configuration, run history, and run details use the typed API client. |
| CI execution | Project detail and run routes | `validation_only`, `full_ci`, and `full_cicd` eligibility, local run creation, status polling, logs, artifacts, and execution controls are represented. Backend readiness determines whether execution can proceed. |
| CD configuration | Pipeline CD routes and `ProjectCDWizard` | Azure destination discovery, project CD configuration, environment, target, strategy, and release choices are represented. |
| Deployments and approvals | `/devops/deployments`, pipeline deployment/promotion routes | Project plans, capability checks, create/execute/cancel, evidence, approvals, and guarded rollback actions are wired to backend APIs. Live Azure execution is backend controlled. |
| Security | `/devops/security` and its findings, analytics, policies, remediation, compliance, and audit routes | Authorized security snapshot and finding workflow data; policies page describes concepts and is read-only. No synthetic security provider is active. |
| Governance | `/devops/governance/*` | Policy, risk/change, release readiness, FinOps, operations, and evidence/audit views use governance APIs. |
| Cloud and runners | `/devops/integrations/cloud-providers`, Azure connection route, `/devops/execution-runners` | Azure connection management/discovery and runner readiness views. These do not prove a live Azure deployment. |
| Observability | `/devops/operations`, `/devops/assessment`, `/devops/performance-testing` | Monitoring, DORA, and performance screens use backend APIs. |
| Organization administration | `/devops/administration/organizations` | Members, invitations, claims, identity audit, teams, custom roles, scoped grants, and organization settings. Platform administrators can create organizations and first-owner invitations. |

## Product rules reflected in the code

- Browser requests use same-origin paths and include credentials. The client sends the CSRF cookie value in `X-CSRF-Token` for mutations when available.
- A selected organization comes from the server session. The UI exposes workspace selection through `/auth/workspaces`; server authorization decides accessible data.
- The reviewed auth, security, dashboard, and deployment views show loading or error states for their API calls. Security data is taken from authorized backend responses; missing data is reported as unavailable.
- Deployment controls depend on backend capability and evidence. The frontend must not present a simulated result as a verified Azure revision.
- Invitation delivery tokens are shown in create or resend responses for manual secure delivery. The frontend does not persist them locally; the backend must protect credentials and token storage.

## Current boundaries and future work

- The shared source-control, generic tool, registry/database inventory, and credential administration pages are not connected in this frontend.
- Security policy editing is not implemented by the Security Command Center; its policies view is read-only.
- A typed API client method does not establish end-to-end backend availability. Verify deployed routes and permissions separately.
- The repository has Docker and Nginx deployment files, but no Azure resource name, URL, or running revision record. See [README](README.md) for the container contract.

Use [README](README.md) for setup and deployment details and [security API requirements](SECURITY_API_REQUIREMENTS.md) for the security contract. The typed client implementation is in `../src/api/client.ts`.
