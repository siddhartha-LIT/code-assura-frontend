# Orvion implementation progress

> **Historical log, reviewed 2026-12-02:** the dated entries below record what
> was observed and implemented in October 2026. Statements about live processes,
> migrations, Azure resources, credentials, and blockers are snapshots, not the
> current environment status. The frontend now also includes organization access
> administration, server-backed authentication, the authorized security API
> provider, and a container/Nginx deployment configuration. The user reports an
> Azure deployment, but this repository does not identify or verify the running
> Azure revision. See [README](README.md) for current source-backed behavior.

## 2026-12-02 frontend source review

- `sid-dev-fe` includes server-backed authentication, workspace selection,
  organization and platform administration, custom roles/teams/scoped grants,
  the authorized security provider, and the existing CI/CD and governance routes.
- The frontend container build and Nginx proxy are defined in `../Dockerfile`
  and `../deploy/nginx.conf.template`. Azure deployment was reported by the user;
  the repository does not record the Azure resource, URL, or running revision.
- The six project Markdown files were reviewed and collected under `docs/`.
  The October entries below remain historical; current backend migrations,
  workers, pipeline runs, and Azure resources were not rechecked here.

## 2026-10-22 CI run unblock and multi-component delivery

### Implemented modules

- Added explicit `validation_only` and `full_ci` run eligibility. Validation-only
  requires SOURCE/VALIDATE/PREPARE/TEST/SECURITY runner capabilities and skips the
  PACKAGE and legacy DEV groups while preserving their historical cards as skipped.
  Full CI additionally requires BUILD_ARTIFACT/PUBLISH and an authorized registry
  binding for the pipeline's current component.
- Project Details now loads eligibility for both modes, lets the user select the mode,
  and displays the exact backend blocker. A missing/stale eligibility API is surfaced
  as an API restart blocker instead of disabling the whole page without explanation.
- The CI configuration wizard now discovers connected tenant Azure connections,
  subscriptions, resource groups and ACRs; saves an optional per-component registry,
  repository and builder binding; reloads it; and avoids duplicate component records
  when the configuration is unchanged.
- Local runs snapshot the authorized component registry resource ID, login server,
  image repository, Azure connection/subscription and build paths into the immutable
  run configuration. ACR Task build/publish handlers consume this snapshot. The worker
  no longer reads or validates a process-global ACR binding.
- Added immutable project release bundles, versioned project CD configurations, the
  dynamic environment/component Azure target matrix, database migration ownership,
  dependency validation, and tenant-scoped aggregate/component deployment records.
- Added a transport-neutral project deployment executor with deterministic dependency
  layers, parallel independent components, one lock per migration target, migration
  failure propagation, digest-pinned deploy inputs, revision/health evidence,
  cancellation checks, idempotent plan creation and partial deployment outcomes.
- Added separate Create, Execute and Cancel deployment UI actions. Creation persists a
  plan only; execution remains blocked truthfully when no authorized live adapter is
  connected.
- Deployment history loads real approval and QA evidence records and exposes authorized
  environment-specific approval/rejection actions when that gate is blocking execution.
- Added audited approval decisions and HMAC-authenticated QAOps evidence. Both snapshot
  and validate the exact component digest map. Failed, missing or mismatched evidence
  cannot release a deployment gate.
- Extended additive migration `f7c8d9e0a1b2` with component registry bindings, project
  bundles/configurations/deployments, deployment approvals and QA evidence. It remains
  unapplied to the live development database.
- Added a persistent pip download/wheel cache scoped by pipeline ID and Python runner
  image for isolated Python install steps. The cache is never shared across pipelines
  or tenants. Increased the default LOCAL_DOCKER step allocation from 1 CPU/1 GB to
  2 CPUs/2 GB. The `vision-backend` failed-run cache was safely seeded into its scoped
  cache for the next run; no pipeline was triggered automatically.

### Backend/frontend contracts

- New CI contract: `GET /pipelines/{pipeline_id}/run-eligibility?mode=...`; local run
  creation accepts `validation_only` or `full_ci`.
- Project delivery APIs cover registry bindings, bundles, CD versions, deployment
  create/list/execute/cancel, approval decisions and QA evidence. Every operation
  resolves project/deployment ownership from the authenticated organization.
- The original seven-step project CD wizard remains in place and dynamically supports
  selected DEV/QA/UAT/PROD environments, N components, separate Container Apps in a
  shared environment target, runtime/network configuration, migrations, dependencies,
  smoke checks, strategies and approval policy.
- Advanced traffic strategies remain capability-gated. Saving CI/CD configuration does
  not run a pipeline, provision Azure resources or deploy.

### Verification

- 61 focused backend tests pass for run-mode readiness, YAML compatibility, runner
  hardening, per-run registry snapshots, five-component matrices, shared ACR/managed
  environment contracts, dependency scheduling, migration failure propagation,
  partial deployment, digest preservation, approvals and signed QA evidence.
- The full backend unit suite has 232 passing tests after updating two stale expected
  migration-head assertions.
- Ruff passes across `app`, the worker, changed tests and migration.
- Frontend TypeScript/Vite production build passes. Full ESLint passes with four
  pre-existing hook dependency warnings and no errors; focused changed-file ESLint has
  no findings.
- The pip cache/resource change passes 22 focused runner tests and Ruff. The native
  LOCAL_DOCKER worker was restarted on the current code and its heartbeat is healthy.
- Alembic reports the single head `f7c8d9e0a1b2`; offline SQL generation from
  `e3b7c9d1a420` to the new head succeeds. Full-history offline generation remains
  unsupported by an older data-dependent migration that calls `bind.scalar`.

### DEV and promotion readiness

- The reusable DEV engine is implemented and mock-tested for multiple Container Apps,
  multiple digests, migration jobs, dependencies, parallel execution, cancellation and
  partial recovery state. The live Azure deployment adapter is not connected, so the
  API records the exact executor blocker and cannot claim an ACA revision or health.
- QA/UAT/PROD reuse the same configuration and executor contracts. Environment gates,
  approval records, QAOps evidence and digest-map preservation are implemented.
  Organization-specific mandatory-environment policy and a live promotion/deployment
  adapter remain external work.

### Live blockers and approvals

- The running API (PID 40236) and worker (PID 40780) started before the current source
  changes. They must be restarted to expose the eligibility route and new worker logic.
- The live tenant's `vision-backend` runner advertised validation capabilities but not
  BUILD_ARTIFACT/PUBLISH and reported missing ACR configuration. The live registry
  binding table is absent because `f7c8d9e0a1b2` has not been applied.
- No pipeline, ACR push, Azure write, migration job, Container App deployment or live
  database migration was executed.
- An isolated PostgreSQL migration test still needs a separately verified test database
  URL. Automatic review rejected creating/dropping a temporary database on the
  configured development server because isolation could not be proven.
- Live API/worker restart, migration application, CI execution and Azure deployment each
  require their target-specific authorization and ready resources.

### Part 1 integration verification (2026-10-22)

- Confirmed the existing Azure provider can obtain an ARM token through the configured
  development Azure CLI session. The saved connection still contains an earlier error
  result and must be refreshed through the existing read-only Validate action.
- CI registry selection now clears stale dependent values and limits ACR choices to the
  selected resource group. Backend saves also reject a registry outside that group.
- The project CD wizard now reloads the latest saved version, restores its exact selected
  environments/components and target values, and rediscovers authorized Azure options.
  It renders destination cards only for the restored or currently selected environments.
- CD resource selectors are limited by selected resource group and managed environment.
  Backend validation now enforces those relationships for managed environments,
  Container Apps and registries even if a crafted client bypasses the UI.
- Run responses expose `run_mode`, derived from the persisted trigger metadata. Focused
  tests verify validation-only persistence and the existing eligibility split between
  validation-only and full CI.
- Verification: 66 focused backend tests passed, focused Ruff passed, frontend production
  build passed, and full ESLint completed with zero errors and four existing hook warnings.
  Alembic still reports the single unapplied head `f7c8d9e0a1b2`; no live migration or
  Azure/CI/CD write operation was performed.

### Part 2 real CI/ACR verification (2026-10-22)

- The live PostgreSQL database and repository migration head both report
  `f7c8d9e0a1b2`; no migration was run during Part 2. Docker Compose now places
  the migration service behind the explicit `manual-migration` profile so API
  startup cannot silently apply future schema changes.
- The native LOCAL_DOCKER worker advertises SOURCE, VALIDATE, PREPARE, TEST,
  SECURITY, BUILD_ARTIFACT and PUBLISH. Its readiness heartbeat expired during
  long steps because the same loop performed execution and heartbeat work.
  Heartbeat maintenance now runs concurrently and has a focused regression test.
- The Docker API image contained Azure CLI but its service home directory was
  absent. The image now creates and owns `/home/service`; the rebuilt image
  verifies the service account can write its home. No personal Azure CLI cache
  was copied or mounted into the container.
- Component-scoped registry resolution is already carried in the immutable YAML
  run snapshot and is preferred by ACR Task build/digest handlers over process
  globals. The live `bi-backend` component currently has no registry binding.
- A real validation run completed with truthful failures before PACKAGE: Ruff
  findings/format drift, Mypy package-root ambiguity, pytest capture failure,
  Semgrep findings and a Trivy nonzero result. The platform template now uses
  Mypy's explicit package bases and in-memory pytest capture; scanner findings
  remain visible and are not converted to success.
- The run UI already consumes real stage/step status, streamed logs, artifacts,
  runtime digest output and immutable release records. No UI redesign was made.
- Candidate authorized target discovered read-only for this project:
  `crlohiyabidev.azurecr.io` in `rg-lohiya-bi-apps-dev`, repository
  `bi-backend`. It has not been bound or written to, and no digest exists yet.
- Verification: 61 focused backend tests, focused Ruff, frontend production
  build and ESLint passed. ESLint retains four existing hook warnings.
- The current API was recreated from the rebuilt image without invoking the
  migration profile and is healthy. The replacement worker (PID 20964) has a
  current heartbeat, no readiness blockers, and all seven capabilities.
- Docker-side connection validation was refreshed at 2026-10-22 09:23:04 UTC.
  It now reaches Azure CLI normally but remains `AZURE_AUTHENTICATION_FAILED`
  because no workload/managed identity or isolated CLI login exists in the
  container.
- The user-started validation run `d3883f75-5af4-4943-bcc7-aff5d195f417`
  ended `FAILED` after the requirements step exceeded its 900-second limit and
  the isolated container exited 137. The cached downloads reduced network time,
  but installing the repository's large CPU/GPU/ML dependency set still exceeds
  the configured step budget. New Python run snapshots allow 1800 seconds for
  `requirements.txt`; the strict timeout remains enforced and historical run
  snapshots are unchanged.
- Added local Docker service-principal token acquisition through
  `ClientSecretCredential`. The secret is read only from a mounted Docker secret;
  it is never accepted by the API/UI, stored in PostgreSQL or returned in errors.
  Existing Azure CLI, managed identity and federated workload identity paths remain.
- Read-only Azure verification confirmed TEST ACR `crlohiyaorvionai.azurecr.io`
  exists in `rg-lohiya-orvion-ai-test` and the supplied service principal has
  `AcrPush` and `Container Registry Tasks Contributor` at that registry scope.
  No secret is installed yet, no component binding was saved, and no Azure write,
  ACR build/push or digest creation occurred.
- The service-principal Docker secret is now mounted read-only from outside the
  repositories. Azure validation reports `connected`, discovery returns the TEST
  ACR, and component `488b328a-58e4-49df-a3e6-59f96b66970f` is bound to
  `crlohiyaorvionai.azurecr.io/bi-backend` with `acr_task` publishing. Full CI
  runner readiness is true with no infrastructure blockers. No ACR write was run.
- Fixed the Windows ACR upload failure: Azure CLI was attempting to package the
  Linux `.sdlc/venv/bin/python` symlink from the runner workspace and returned
  `Errno 22`. `AcrTaskBuildAction` now copies a clean temporary context excluding
  generated runner caches/virtualenvs before invoking `az acr build`. Added a
  regression test for the excluded context.

### Part 3 project CD execution (2026-10-22)

- Added a tenant-scoped Azure Container Apps adapter for existing resources. It
  validates the saved subscription, resource group, managed environment, Container
  App, ACR pull binding and assigned identity before any mutation.
- Cloud discovery now includes authorized ACA Jobs and user-assigned identities.
  The seven-step wizard persists independent ACR, Container App, identity, runtime,
  strategy, database and migration-job values for every environment/component pair,
  plus the component dependency graph.
- The adapter deploys only `@sha256:` image references, preserves the previous image
  and revision for rollback foundations, polls the exact ACA revision, verifies its
  health and image digest, and runs only explicitly configured ACA migration jobs.
- Project execution now serializes concurrent calls per deployment, supports safe
  retry of failed/partial records, preserves dependency ordering and records real
  revision, provisioning, running, FQDN, migration and event evidence.
- The backend generates a selected-environment deployment plan as platform-owned YAML.
  The Deployments page displays the plan and real component evidence. A guarded
  single-component rollback uses only the previous observed `@sha256:` image and
  verifies the new rollback revision before recording it.
- Live execution is default-off behind `PROJECT_DEPLOYMENT_EXECUTION_ENABLED`. The
  capability API and Deployments UI show the exact disabled reason; no Azure write was
  performed. Single Revision is the only enabled strategy. Traffic shifting and
  rollback actions remain capability-gated.
- Verification: 27 focused backend tests passed; focused Ruff passed; frontend
  TypeScript/Vite build passed; ESLint completed with zero errors and four existing
  hook dependency warnings.

### Part 3 CD readiness and execution modes (2026-10-23)

- `PROJECT_DEPLOYMENT_EXECUTION_ENABLED=false` now selects an explicit SIMULATION
  adapter instead of blocking execution. Simulated migrations, deployments, health
  checks, failures and rollback are persisted as simulated evidence; they never store
  Azure revision names, healthy live state, or project `SUCCEEDED` status.
- `true` remains the tenant-scoped Azure Container Apps adapter path. The capability
  contract and Deployments page expose `SIMULATION` versus `REAL` clearly.
- The backend image was rebuilt locally without the migration profile and is healthy.
  PostgreSQL and repository heads are both `f7c8d9e0a1b2`; execution remains false.
- Read-only Azure preflight found ACR `crlohiyaorvionai.azurecr.io` in
  `rg-lohiya-orvion-ai-test` (Central India, Basic, provisioning succeeded). No ACA
  managed environment, Container App, ACA Job, or user-assigned identity exists in
  the authorized subscription, and no project CD configuration, project release
  bundle, or immutable release currently exists in PostgreSQL.
- The service principal has ACR-scoped `AcrPush` and `Container Registry Tasks
  Contributor`, plus resource-group `Reader`. A real DEV deployment still needs the
  target ACA resources, a control-plane role granting the required Container Apps/job
  operations, and `AcrPull` for each target Container App identity.
- Verification: 24 focused backend tests passed; focused Ruff passed; frontend build
  passed; ESLint completed with zero errors and four existing hook warnings. No Azure
  write, deployment, provisioning, migration job, or database migration was run.
