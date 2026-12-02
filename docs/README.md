# CodeAssura frontend

Current source guide for the React 19, TypeScript 6, and Vite 8 frontend on `sid-dev-fe`. Reviewed against the repository on 2026-12-02.

## What is implemented

- Server-backed sign-in, session checks, Microsoft identity flow, workspace selection, and permission-aware navigation. The sign-in page also offers demo credentials only when the backend advertises that capability.
- Organization administration for invitations, members, identity claims, audit events, teams, custom roles, and scoped access grants. A platform administrator can create an organization and its first-owner invitation without gaining customer project access.
- Project and pipeline configuration, `validation_only`/`full_ci`/`full_cicd` run eligibility, local run creation, status polling, logs, security findings, governance views, and project CD/deployment screens backed by the API. Actions and evidence depend on backend capabilities and the selected organization.
- The security command center uses `authorizedSecurityProvider`, which calls backend security APIs. It does not use a synthetic provider.

This frontend requires a compatible backend. UI availability does not establish that a backend capability is enabled in a given environment.

## Local development

```powershell
npm ci
npm run dev
```

Vite uses port `5175` and proxies `/health`, `/api`, and `/auth` to `http://[::1]:8000` in `vite.config.ts`. The backend must be reachable there. The browser uses same-origin relative API paths and includes credentials. Mutation requests send the `orvion_csrf` cookie value as `X-CSRF-Token` when present.

```powershell
npm run lint
npm run build
npm run preview
```

At this review, build passed. Lint completed with zero errors and four React hook dependency warnings.

## Azure container deployment

The repository contains a two-stage `Dockerfile`: Node builds `dist`, then Nginx serves it on port 80. `deploy/nginx.conf.template` serves the SPA, responds to `/health` with the frontend container's own health response, and proxies `/api/` and `/auth/` to the `BACKEND_ORIGIN` environment variable. The origin must be reachable from the frontend container. The proxy forwards host, protocol, and client IP headers. A successful frontend `/health` response does not establish backend health.

The user reports that this frontend has been deployed to Azure. This repository does not contain an Azure resource name, deployment workflow, deployment URL, or runtime verification record, so this guide cannot confirm the live revision or health. Confirm those in the Azure environment before treating the running service as verified. The frontend image alone does not deploy pipeline workloads to Azure; those actions depend on backend configuration and permissions.

## Source map

| Area | Source |
| --- | --- |
| Routes | `../src/App.tsx` |
| API client and contracts | `../src/api/client.ts`, `../src/api/types.ts` |
| Session and route protection | `../src/auth/` |
| Organization access | `../src/pages/DevOps/Administration/` |
| Pipeline configuration and runs | `../src/pages/DevOps/PipelineConfiguration/`, `../src/pages/DevOps/PipelineRun/` |
| Security API provider | `../src/pages/DevOps/Security/securityProvider.ts` |
| Local proxy | `../vite.config.ts` |
| Container and production proxy | `../Dockerfile`, `../deploy/nginx.conf.template` |

## Other documentation

- [API integration audit](API_INTEGRATION_AUDIT.md): current client and screen coverage.
- [Implementation status](IMPLEMENTATION_STATUS.md): current frontend capabilities and verification limits.
- [Product and UI status](PRODUCT_UI_STATUS.md): current routes, navigation, and feature boundaries.
- [Security API requirements](SECURITY_API_REQUIREMENTS.md): implemented integration and remaining contract considerations.
- [Governance browser validation](GOVERNANCE_BROWSER_VALIDATION.md): authenticated browser test setup.
