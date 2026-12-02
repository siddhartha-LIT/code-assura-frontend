# Frontend API integration audit

Reviewed against `../src/api/client.ts` and the routed screens on 2026-12-02. This records frontend integration. It does not certify the deployed backend or Azure runtime.

## Transport and authorization

- API calls use same-origin paths (`/api/v1`, `/auth`, and `/health`) with browser credentials. Mutations send the `orvion_csrf` cookie value in `X-CSRF-Token` when present.
- The client parses API error bodies into `ApiError` and broadcasts `401`/`403` events. `AuthProvider` checks `/auth/status` and `/auth/session/me`; `ProtectedRoute` handles sign-in, workspace selection, unavailable auth, and denied access.
- The Vite development proxy covers `/api`, `/auth`, and `/health`. The production Nginx template proxies `/api/` and `/auth/` to `BACKEND_ORIGIN` and serves its own `/health` response.

## Current client and screen coverage

| Area | Current frontend use |
| --- | --- |
| Identity and access | Sign-in, logout, session, workspace selection, invitations, access requests, organization settings, members, claims, identity audit, platform organization creation, teams, custom roles, scoped grants, and effective access. See `../src/auth/` and `../src/pages/DevOps/Administration/`. |
| Projects and CI | Projects, pipelines, components, credentials, repositories, branches, triggers, `validation_only`/`full_ci`/`full_cicd` run eligibility, local run creation, polling, logs, artifacts, releases, and execution job controls. See `../src/pages/DevOps/ProjectDetails/`, `../src/pages/DevOps/PipelineConfiguration/`, and `../src/pages/DevOps/PipelineRun/`. |
| CD and deployment | Azure connection discovery, registry bindings, project release bundles, CD configurations, deployment capabilities/plans, create/execute/cancel, approval and QA evidence, and guarded component rollback. See `../src/pages/DevOps/ContinuousDelivery/` and `../src/pages/DevOps/Deployments/`. |
| Security | The active `authorizedSecurityProvider` loads `/api/v1/security/snapshot`; the command center also loads paginated findings and sends finding workflow actions. The client contains separate scan, gate, evidence, and audit list methods. See [security API requirements](SECURITY_API_REQUIREMENTS.md). |
| Governance and operations | Client methods and routed screens cover policies, compliance, risk/change, release readiness, audit ledger, monitoring, DORA, and performance. Actual results depend on backend permissions and data. |

## Important boundaries

- A typed client method alone does not prove its backend route is deployed or that every UI action is enabled. Capability checks and backend permissions decide what users can do.
- Azure connection and deployment screens are present. This repository has no deployment URL, Azure resource identifier, or live revision evidence for the frontend container.
- The older audit used labels such as **Missing** and **Client only** for an earlier revision. Those labels were removed because they no longer describe this code.
