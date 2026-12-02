# CodeAssura frontend implementation status

Source review: 2026-12-02, branch `sid-dev-fe`. This file tracks the frontend repository at its current code revision. Dated October 2026 backend investigations were removed from this current-status document; they remain in Git history.

## Implemented in this repository

- Server-backed sign-in, session bootstrap, workspace selection, protected routes, and permission-aware navigation. A demo sign-in form appears only if `/auth/status` advertises it.
- Organization administration for members, invitations, access requests, audit events, teams, custom roles, scoped grants, and effective access. Platform organization creation includes a first-owner invitation.
- Project and pipeline configuration, run eligibility, local run creation, run polling, logs, artifacts, release records, and execution job controls.
- Azure connection discovery, component registry bindings, project release bundles, CD configuration, deployment plans and capabilities, create/execute/cancel, approval/QA evidence, and guarded rollback screens.
- Authorized security snapshot, paginated findings and finding workflow actions. Governance, monitoring, DORA, and performance screens also call typed backend APIs.
- A two-stage Docker build and Nginx configuration for SPA hosting, `/health`, and `/api/` plus `/auth/` proxying through `BACKEND_ORIGIN`.

These are frontend capabilities. Their availability to a user depends on a compatible backend, session permissions, configured providers, and environment-specific capability checks.

## Verification at this review

- The production build passed with `npm run build` during the documentation review sequence.
- `npm run lint` completed with zero errors and four React hook dependency warnings.
- All six project Markdown files are under `docs/`; their local Markdown links resolve.

No new backend tests, browser tests, Docker image build, or Azure runtime check were performed for this documentation update.

## Remaining frontend boundaries

- Source Control, Tools & Services, Registries & Databases, and Secrets & Credentials are unavailable sidebar items. Settings, risk register, and infrastructure routes are placeholders.
- The Security Command Center's policy view is read-only. An authorized evidence download route is not present in the security client.
- The repository does not identify an Azure deployment URL, resource, or live revision. The user reports Azure deployment; this source review cannot verify the running service.

See [README](README.md), [product and UI status](ORVION_PRODUCT_UI_SPEC.md), [API audit](API_INTEGRATION_AUDIT.md), and [security API requirements](SECURITY_API_REQUIREMENTS.md) for current details.
