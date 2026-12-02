# Orvion AI enterprise SaaS frontend product specification

> **Design draft, reviewed 2026-12-02:** the feature and backend gap tables below
> reflect the design baseline, not a fresh implementation audit. Since this draft,
> the frontend has added server-backed sign-in and workspace selection, organization
> administration with teams/roles/grants, the authorized security API provider,
> governance screens, and project deployment flows. Use [README](README.md) and
> the source code for current behavior; check the backend and Azure environment
> separately for enabled capabilities and live deployment state.

Status: historical approval draft. The matrix below records the proposed product/UI contract at the time of drafting; it does not authorize implementation or certify current route availability. Backend labels such as **existing** and **missing** describe that baseline and must be rechecked against the current backend and frontend before planning work.

## Implemented since this draft

The current code differs from several baseline statements below:

| Draft assumption | Current frontend implementation |
| --- | --- |
| Organization switching requires a future contract | `WorkspacePage` lists and selects authorized organizations through `/auth/workspaces`. |
| Custom roles and teams are out of scope | Organizations & Access includes team membership, custom roles, scoped grants, and effective access. |
| Security has no API integration | `SecurityCommandCenter` uses the authorized security snapshot, paginated findings, and finding workflow actions. Its policy page remains a read-only presentation. |
| Deployment runtime has no frontend contract | The client and Deployments screen handle project plans, capability checks, execution, cancellation, approval/QA evidence, and guarded rollback. Live execution still requires backend and Azure readiness. |
| Governance and operations are planned only | Routed governance, monitoring, DORA, and performance screens and client methods now exist. Backend data and permissions determine usable scope. |

The remaining sections are preserved as the original product proposal. They are not a current completion checklist; [the API audit](API_INTEGRATION_AUDIT.md) and [README](README.md) describe today's frontend integration.

## 1. Product principles and scope model

- Every request and response is bound to the authenticated organization. Organization identity comes from the server session, never from a browser-supplied organization ID. A cross-tenant identifier must resolve as the backend's consistent `403`/`404` policy, without leaking existence.
- Navigation context is `organization -> project -> pipeline -> run/release -> deployment`. Organization switching returns to a neutral dashboard; project and pipeline selectors never carry stale context across organizations.
- Server permissions are authoritative. Hidden navigation improves usability, but every backend action still enforces RBAC. Unsupported actions are visibly disabled with a reason; the UI never fabricates successful runs, scans, approvals, deployments, health, or audit events.
- Lists are server-paginated, filterable, sortable, URL-addressable, and preserve filters on back navigation. Destructive or production-impacting actions require confirmation, idempotency, a reason where appropriate, and an audit event.
- Secrets, provider tokens, PATs, registry credentials, and database credentials remain server-side. The browser may submit a secret once over TLS, but never reads it back, stores it locally, places it in a URL, or displays it in logs.
- Platform engineering owns versioned, customizable CI pipeline YAML/templates and the allowed execution vocabulary. Product users configure approved inputs and references; they do not obtain arbitrary host-command execution.

### Shared state contract

Every screen uses a skeleton for initial load, local progress for mutations, retryable inline errors with a correlation ID, and a purpose-built empty state with the next permitted action. `401` returns to sign-in, `403` shows access denied, and `404` never implies a cross-tenant resource exists. Partial data is labeled stale/partial. Buttons remain disabled while a mutation is pending and repeated submits use idempotency keys. Tables distinguish “no records” from “no filter matches.”

### Permission vocabulary and default ownership

Use the existing permissions: `organization:admin`, `membership:manage`, `project:read/write`, `pipeline:read/write/execute`, `run:read`, `log:read`, `artifact:read`, `security:read/manage`, `approval:decide`, `audit:read`, `qa:read/manage`, and `cloud:read/manage`. Organization Owner owns tenant administration; DevOps Engineer owns projects, CI/CD configuration and execution; Developer reads delivery state; Security Engineer owns security policy/remediation; Approver decides gates; Auditor has read-only evidence/audit access; Platform Admin has no tenant-data access by default.

## 2. Complete navigation and feature matrix

| Module | Purpose / product owner | Primary scope | Screens, tabs, forms, and actions | RBAC | Backend status | Required empty/error behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Dashboard | Tenant delivery posture; Product/Platform | Organization, filter by project/environment/time | KPI overview, recent runs/releases/deployments, blocked approvals, security/health alerts; drill down only | Aggregate from each read permission | **Missing** aggregate endpoint; component APIs partial | No fabricated KPIs; show per-widget unavailable/empty and retain working widgets |
| Projects | Tenant project catalog; Org Owner + DevOps | Organization/project | List/search/filter, create, detail, archive request, pipeline list, members/ownership summary | `project:read/write`; membership changes separate | **Existing:** project list/get/create, project pipeline list/create. **Missing:** update/archive/project membership | First-project CTA only for writers; conflicts inline; inaccessible project uses standard `404` policy |
| CI Pipelines | Build/test/scan/package/release; DevOps | Project/pipeline/run | Pipeline overview; configuration wizard; templates/YAML versions; runs/logs/reports/artifacts; release records; rerun/cancel where supported | `pipeline:read/write/execute`, `run/log/artifact:read`, security reads | **Existing:** pipeline/component/repository/trigger/config-version/run/log/artifact APIs; releases and execution-job cancel. **Missing:** safe template catalog/editor, full CI policy/report summary, config diff/rollback | Empty pipeline explains setup; run states come only from API; disabled execution states include reason |
| CD Pipelines | Reusable desired delivery configuration; DevOps | Pipeline/environment | Configurations, environments/targets, strategies, seven-step wizard, version detail/diff | `pipeline:read/write`, `cloud:read`; resource changes `cloud:manage` | **Existing:** strategies, deployment targets, CD configuration list/publish, Azure discovery. **Missing:** config detail/diff/activate/deprecate and full QA/UAT/PROD target lifecycle | No target/config CTA unless authorized; unsupported environments/strategies disabled |
| Deployments | Execute and operate a chosen release; Release/DevOps | Release + CD config + environment | Deployment queue/history/detail, revision/health/log tabs, deploy, pause/resume, traffic, promote rollout, rollback | `pipeline:execute`; production action additionally gated by approval policy; read via run/log permissions | **Missing:** deployment execution, status, revisions, traffic, pause/resume, rollback, deployment logs. Release handoff exists only | No simulated status or traffic controls; actions disabled until capability is returned by API |
| Approvals & Promotions | Govern DEV -> QA -> UAT -> PROD; Approver/Release | Release/environment transition | Inbox, request detail/evidence, approve/reject with reason, promotion timeline/history | `approval:decide`; readers `pipeline:read/security:read`; own-request decision prohibited where policy requires | **Missing** approval request/decision/promotion APIs; release/handoff reads partial | Empty inbox vs filters distinct; expired/superseded decisions immutable and labeled |
| QAOps | Test handoff and quality gate evidence; QA Lead | Release + QA environment | Handoff queue, test plan/run/results, defects, evidence, gate decision, retest/history | `qa:read/manage`, approvers read/decide | **Missing** QAOps contracts/integration | Must say “not connected”; never show a passed test/gate without signed backend evidence |
| Cloud Resources | Authorized inventory/context; Cloud Ops | Organization/subscription/resource group | Inventory, filters, resource detail, relationship/readiness views; deep-link to owning integration | `cloud:read/manage` | **Partial:** Azure discovery under a connection. **Missing:** normalized inventory, paging, detail, drift/actions | Provider-not-connected and no-resources are separate; no create/delete Azure controls without contract |
| Execution Runners | Capacity and execution trust; Platform/Cloud Ops | Organization/runner pool/job | Pools/agents, binding/readiness, jobs, health/capacity, drain/enable/disable | `cloud:read/manage`, execution read | **Partial:** Azure runner binding/readiness and execution-job status/cancel. **Missing:** runner inventory/health/capacity/drain lifecycle | Execution remains disabled unless readiness explicitly says executable |
| Registries & Databases | Delivery dependency inventory; Cloud/Data Ops | Organization/project/environment | Registry repositories/digests/retention/readiness; database endpoints/schema/migration history; reference selectors | `cloud:read/manage`; secrets not readable | **Partial:** ACR resource discovery and release digest; migration policy config. **Missing:** registry catalog and database inventory/history | Never display passwords or connection strings; show references and validation metadata only |
| Cloud Providers | Provider authentication and authorized discovery; Cloud Admin | Organization/connection | Provider cards; Azure connection list/create/edit/delete/validate; subscriptions/resources; runner binding/readiness | `cloud:read/manage` | **Existing:** Azure connections, validate, discovery, runner binding/readiness | Secret values write-only; validation failure is not success; deletion blocked when referenced |
| Source Control | Organization SCM connections; DevOps Admin | Organization/project/pipeline reference | Provider connections, repositories, installation scope, validation, webhook health, rotate/revoke | `organization:admin` or future `source_control:manage`; pipeline users select references | **Partial:** pipeline GitHub credential/repository/branch/trigger APIs. **Missing:** organization connection/install lifecycle and webhook health | Existing credentials show metadata only; unavailable provider actions disabled |
| Tools & Services | Reusable integrations (QA, scanners, observability, ticketing); Integration Admin | Organization/project | Catalog, connections, scopes/capabilities, validate, mapping, rotate/disable, usage references | `organization:admin`; domain permissions for use | **Missing** generic integration contracts | Catalog may explain planned tools but cannot claim connected/successful |
| Managed SRE | Operational health and delivery outcomes; SRE | Organization/service/environment | Application Health, DORA Metrics, Risk Register; incidents/SLOs/deployment correlation | Read based on project/run; mutations future SRE permission | **Missing** health/SLO/incident/DORA/risk APIs | Explain required data source; no derived DORA scores from incomplete data |
| Security Overview | Security posture; Security | Organization/project/pipeline/release | KPI/trends, critical findings, gate status, scanner coverage | `security:read` | **Missing** security summary API | Clearly label missing provider; no sample posture in production |
| Security Findings | Triage vulnerabilities; Security | Project/pipeline/run/artifact | Filtered list, detail, provenance, severity/status/owner, link remediation | `security:read`; changes `security:manage` | **Missing** finding APIs | Empty distinguishes clean verified scan from no scan data |
| Vulnerability Analytics | Trends and exposure; Security | Organization/project/time | Severity/age/SLA charts, scanner coverage, exports | `security:read` | **Missing** analytics API | Suppress misleading charts when coverage is incomplete |
| Policies & Gates | Define enforceable quality/security gates; Security | Organization template + project override | Policy list/detail/version, gate rules, exceptions, preview/evaluate, publish | `security:manage`; read `security:read` | **Missing** policy/gate APIs | Draft vs active explicit; unsupported enforcement disabled |
| Risk Remediation | Own remediation work; Security/Engineering | Finding/project/release | Queue, assignment, due date, waiver request, status, evidence/comments | `security:manage`; assigned-user update policy TBD | **Missing** remediation APIs | Mutation conflicts preserve entered text; closed items immutable |
| Compliance Evidence | Trace controls to immutable evidence; Compliance | Organization/project/release/time | Framework/control tree, evidence list/detail/download, coverage/export | `security:read`; sensitive access audited; `audit:read` where required | **Missing** evidence APIs | Download disabled without evidence authorization; no client-built evidence claims |
| Security Audit History | Security-domain events; Auditor/Security | Organization/time/actor/resource | Immutable event search/detail/export | `audit:read` or `security:read` per approved policy | **Missing** security audit API | No edit/delete; bounded date range and server paging mandatory |
| Organizations & Access | Tenant profile, memberships and roles; Org Owner | Organization | Organization profile; Members, Invitations, Roles, Service Principals tabs; invite/change/suspend/revoke | `organization:admin`, `membership:manage` | **Partial:** authenticated session/membership resolution. **Missing:** organization/member/invite/role/service-principal admin APIs | Last-owner and self-lockout safeguards; no cross-tenant directory search |
| Secrets & Credentials | Govern write-only secret references; Org Security/Admin | Organization/project/pipeline/environment | Secret metadata list, create/rotate/revoke, scopes, references/usage, expiry; repository credentials | `organization:admin`; narrower future secret permissions recommended | **Partial:** pipeline repository credentials and Azure write-only secrets. **Missing:** general vault/reference lifecycle | Values never returned; “configured” is not “valid”; reveal/copy actions absent |
| Audit & Settings | Tenant governance and preferences; Org Owner/Auditor | Organization | Audit Events, General, Notifications, Retention, Templates tabs; export/change settings | `audit:read`; settings `organization:admin` | **Missing:** audit query/export and settings APIs | Audit immutable; settings show server defaults and unsaved-change guard |

## 3. Final CD versus Deployments responsibilities

| CD Pipelines owns (desired, reusable, versioned) | Deployments owns (runtime, release-specific, auditable) |
| --- | --- |
| Environment/target references, authorized Azure destination, runtime/network defaults, default ACA strategy, migration policy, health gates, approval gates, release-selection rule/reference, and configuration history | Selecting one approved CI release; resolving its immutable image digest; starting a deployment; live status, ACA revisions, health and logs; pause/resume; traffic percentage/labels; rollout promotion; rollback |
| Saving publishes a new immutable configuration version and starts nothing | Every operation targets a deployment/revision, checks current state and approval, uses idempotency/concurrency control, and records an audit event |
| Strategy fields are defaults/guardrails, not current traffic state | Traffic changes happen here only. The CD wizard is never reopened to move traffic or recover an active rollout |
| CI release source is a reference rule (pipeline/release eligibility/channel), never a copied image tag/digest in the configuration | Handoff resolves the selected release plus CD configuration; the same digest is carried DEV -> QA -> UAT -> PROD |

ACA behavior must be capability-driven: single-revision replacement only where ACA supports it; multiple-revision blue/green or weighted canary uses server-returned revision names/labels and traffic rules. The frontend must not invent revision IDs, claim atomic cutover, or offer pause/rollback semantics the backend/provider cannot guarantee.

## 4. Exact seven-step CD wizard

The wizard header shows all seven mandated steps, supports Back/Exit with an unsaved-change guard, validates each step server-side where applicable, and publishes only on step 7. Edit means “create a new version from version N”; published versions are never mutated.

### Step 1 — Environment & Target

- `environment`: DEV, QA, UAT, or PROD from backend capability; initially only enabled environments selectable.
- `target_name`: human-readable unique name within pipeline/environment.
- `deployment_target_type`: backend-provided; Azure Container Apps initially.
- `existing_target_id` or “create target”; project/pipeline context is read-only.
- `release_source_reference`: CI pipeline ID plus eligibility rule (`latest_approved`, manual approved release selection, or approved channel if later supported). It stores no image.
- `promotion_predecessor`: none for DEV; DEV for QA, QA for UAT, UAT for PROD, enforcing same-digest promotion.

### Step 2 — Azure Destination

- `azure_connection_id`: existing validated organization connection; authentication method is read-only metadata owned by Cloud Providers.
- `subscription_id`, `resource_group`, `container_app_environment_resource_id`, `container_app_resource_id`: selected only from authorized discovery.
- `acr_resource_id`: existing authorized registry reference used by the release; CD does not configure CI push credentials.
- Read-only validation results: tenant/organization ownership, resource relationship, region, last validated time. “Manage connection” deep-links to Cloud Providers; there is no credential modal here.

### Step 3 — Runtime & Networking

- Container port; ingress mode (`internal`, `external`, `disabled`); transport (`auto`, `http`, `http2`, `tcp`) only when backend/provider supports it.
- Revision mode (`single`, `multiple`) constrained by the selected strategy.
- Min/max replicas, optional scale rules by approved type, CPU/memory selections from backend limits.
- Managed identity reference and ACR pull identity reference; values are resource references, not credentials.
- Environment-variable secret references and non-secret configuration references; no secret values.
- Optional custom domain/certificate reference and network/VNet reference only after discovery APIs exist; otherwise disabled with reason.

### Step 4 — Deployment Strategy

- `strategy_key` and backend `strategy_version`: Single Revision, Blue/Green, Canary; only `execution_available` strategies can be chosen for execution.
- Single Revision: replacement timeout and automatic rollback toggle if supported.
- Blue/Green: preview label, cutover mode (manual approval or gate-driven), previous-revision retention, rollback policy.
- Canary: ordered traffic steps totaling a terminal 100%, bake time per step, failure action, auto/manual advancement, metric gate references.
- These are rollout defaults. Current revision names and traffic percentages are never wizard fields.

### Step 5 — Database Migration Policy

- Enabled toggle; tool (`alembic`, `flyway`, `liquibase`); operation (`upgrade_head` or `migrate`) from backend capability.
- Environment-scoped `secret_reference`; timeout 30–3600 seconds; `verify_schema`; execution timing (`before_traffic` initially).
- Failure behavior is fail deployment and preserve prior serving revision. No raw connection string, arbitrary migration command, or “ignore failure.”

### Step 6 — Verification & Approval Gates

- Health required; application-relative health path; timeout; optional success window when supported.
- Required before deploy and required before promotion toggles, constrained by environment policy.
- Quality gate reference (QAOps), security policy/gate reference, and observability metric gate references; unavailable integrations remain disabled.
- Approval role/group, minimum approvers, separation-of-duties/self-approval rule, decision expiry, and mandatory rejection/comment policy once backend contracts exist.
- Promotion path is fixed DEV -> QA -> UAT -> PROD; gate bypass is never a frontend option.

### Step 7 — Review & Save

- Read-only summary grouped by the prior six steps; resolved resource names plus immutable IDs; validation timestamps; warnings and unavailable capabilities.
- Version note/change reason (required), base version, and a semantic diff for edits.
- Explicit attestations: build once, promote same digest, no deployment on save, secrets remain server-side.
- `Publish configuration version` calls the backend once with idempotency; success links to the saved version. No Deploy/traffic button appears in this wizard.

The current backend write shape supports target IDs, environment, strategy/version, optional release digest, migration, health, and two approval booleans. It must evolve by replacing `release_digest` with a release-source reference and adding the approved runtime/networking and gate fields; until then, fields without contracts remain disabled and are not silently dropped.

## 5. Screen-by-screen workflow and navigation requirements

### Overview and delivery

1. Dashboard opens at organization scope; selecting a card navigates to its canonical project/pipeline/release/deployment route. Filters persist in the URL.
2. Projects opens project detail; project detail owns pipeline creation and links to the selected pipeline workspace. Breadcrumbs always expose organization, project, and pipeline names from APIs.
3. Pipeline Overview summarizes configuration readiness, recent runs, latest approved release, CD versions, deployments, and blockers. Configure CI/CD, Run, and Deploy actions appear only with permissions and capability.
4. CI Configuration uses approved template/component, repository credential reference, repository/branch/trigger, build/test/scan/Docker/ACR settings, and Review/Publish. Published YAML/version history and resolved definition are read-only/diffable; platform templates remain the source of allowed steps.
5. CI Run detail has Summary, Stages, Logs, Reports, Artifacts, Security, and Releases tabs. A successful run alone is not a release: release creation requires verified Docker build, ACR push, immutable digest, provenance/artifacts, and policy success.
6. CD workspace has Configurations, Environments, and Strategies. Configurations shows immutable versions/diffs; Environments shows authorized desired targets, not live deployments; Strategies are backend definitions.
7. Deployments begins with `Select approved release -> select compatible active CD config/environment -> review resolved handoff/digest/gates -> deploy`. Detail has Overview, Revisions & Traffic, Health, Logs, Events, Approvals, and Audit. Runtime actions live only here.
8. Approvals shows My Inbox and All/History tabs. Decision detail displays immutable digest, source run/commit, environment transition, tests/security/health evidence, requester, separation-of-duties result, and decision history.
9. QAOps consumes a release handoff for QA, records real test evidence and a quality decision, then returns a signed gate result used by promotion. Navigation links back to release, deployment, findings, and approval.

### Infrastructure and integrations

1. Cloud Resources is a read-first cross-connection inventory with Subscription, Resource Groups, Container Apps, Registries, Databases, and Relationships tabs; resource mutations wait for explicit backend contracts.
2. Execution Runners shows Overview, Pools/Bindings, Jobs, and Readiness. Cancel is available only for cancelable jobs; drain/disable is absent until supported.
3. Registries & Databases separates Registries and Databases. Registry digest links to release provenance; database links to migration policy/history, never secret material.
4. Cloud Providers owns Azure authentication. Create/edit accepts the selected server-supported auth method and write-only fields; validation must finish before resources become selectable elsewhere.
5. Source Control owns reusable GitHub/provider authentication and installations. CI references a connection/repository; it does not duplicate tenant-level secrets.
6. Tools & Services owns reusable integration connections and capability mapping. Domain pages deep-link here when a required connection is absent.

### Operations, security, and administration

1. Managed SRE routes are Application Health, DORA Metrics, and Risk Register. Each metric links to source deployments/incidents and publishes data coverage.
2. DevSecOps & Compliance has exactly seven routes matching the navigation matrix. Findings flow to remediation; policies gate CI/releases; evidence and audit remain immutable and export actions are server-generated.
3. Organizations & Access tabs are General, Members, Invitations, Roles, and Service Principals. Role descriptions enumerate effective permissions; custom roles are out of scope until approved.
4. Secrets & Credentials tabs are Secrets, Repository Credentials, Cloud Credential Metadata, Rotation/Expiry, and Usage. Only metadata/reference IDs return to the browser.
5. Audit & Settings tabs are Audit Events, General, Notifications, Retention, and Templates. Tenant-impacting setting changes require reason/confirmation and appear in audit history.

## 6. Backend API gap matrix

| Capability | Existing contract to reuse | Missing contract required before UI enablement |
| --- | --- | --- |
| Session/RBAC | `/auth/status`, `/auth/session/me`, `/auth/logout`; server permissions | Organization switch if multi-membership is approved; authorization capability metadata |
| Projects/pipelines | Project and pipeline list/get/create | Update/archive, project ownership/members, aggregate dashboard |
| CI definition/execution | Components/options, repository credentials/repositories/branches, triggers, config versions/resolved definition, runs/stages/steps/logs/artifacts | Template catalog and safe editor schema; config diff/activation; structured reports/gate summary; rerun semantics if desired |
| CI releases | Create/list/get releases, release artifacts, release handoff, execution job/read/cancel | Approval/eligibility status and release channel APIs; pipeline release client integration is currently incomplete |
| Azure/CD config | Azure connection CRUD/validate/discovery; runner binding/readiness; deployment strategies/targets/CD config list/publish | Seven-step schema fields, target/config get/diff/activate/deprecate, environment lifecycle beyond DEV, reference dependency checks |
| Deployment runtime | None | Create/list/get deployment; status/events; revisions; logs/health; pause/resume; traffic update; advance rollout; rollback; optimistic concurrency/capabilities |
| Approvals/promotions | Release handoff only | Requests, inbox, evidence snapshot, approve/reject, promotion execution/history, SoD policy |
| QAOps | None | Handoff, plans/runs/results/defects/evidence, retest, gate decision/history |
| Security/compliance | None; frontend requirement targets already exist | Summary, findings, scanner runs, gates/policies, remediation, evidence/download, security audit; all paged and tenant-scoped |
| Infrastructure/runners/resources | Azure discovery/readiness and execution-job subset | Normalized inventory/detail/drift; runner pools/health/capacity/drain; registry catalog; database/migration history |
| Integrations/secrets | Pipeline repository credentials; Azure connections | Organization SCM installs, generic tools/services, secret-reference CRUD/rotation/usage, webhook health |
| SRE | None | Service health/SLO, incidents, DORA source facts/metrics, risks |
| Organization/admin/audit | Session-derived organization/roles; audit table model exists | Org profile, members/invites/roles/service principals, audit query/export, tenant settings/retention/notifications/templates |

All new list APIs require stable pagination, filters, sorting, bounded date ranges, sanitized errors, and organization enforcement. All mutations require CSRF/session checks, idempotency where repeatable, optimistic concurrency for runtime state, and immutable audit metadata. API responses must expose capabilities so the frontend can disable unsupported actions without provider assumptions.

## 7. Prioritized frontend implementation batches

1. **Truth and navigation:** normalize routes/breadcrumbs/context selectors, shared states/error handling, capability-driven disabled actions, remove remaining static success data, finish existing release/config client reads.
2. **CI completion:** platform template selection, configuration history/detail/diff, real test/scan/Docker/ACR result presentation, immutable release/provenance screens, execution job/cancel UX.
3. **Final CD configuration:** implement the seven-step wizard only after schema approval; move Azure credential creation out to Cloud Providers; version detail/diff and environment/strategy views.
4. **Deployment operations:** release selector and handoff review, deployment history/detail, revisions/health/logs, then guarded traffic/pause/resume/promote/rollback as backend capabilities land.
5. **Promotion and QA:** approvals inbox/history, DEV -> QA -> UAT -> PROD timeline, QAOps handoff/results/gates, same-digest evidence.
6. **Security/SRE:** seven security pages, policy/evidence/remediation, then health/DORA/risk with source coverage.
7. **Enterprise administration/integrations:** organizations/access, audit/settings, secret metadata, SCM/tools, infrastructure/runner/registry/database inventory.

Each batch ships only when its backend contracts, tenant authorization, loading/error/empty states, accessibility, audit behavior, and regression tests are complete. A visual shell may precede an API only if all unsupported actions are clearly disabled and no synthetic operational outcome is shown.

## 8. Open decisions requiring approval

1. Confirm whether a user may belong to multiple organizations and, if so, the server-owned organization-switch contract and session semantics.
2. Approve the environment model: fixed DEV/QA/UAT/PROD only, or custom environments while preserving ordered promotion policies.
3. Approve release selection rules for CD (`manual approved release`, `latest approved`, and/or named channels) and removal/deprecation of `release_digest` from reusable CD configuration.
4. Approve the exact production separation-of-duties policy: required roles, minimum approvers, self-approval prohibition, expiry, and emergency/break-glass governance.
5. Approve which ACA rollout controls are MVP (single revision, blue/green, canary), the supported traffic-step model, rollback guarantees, and required health/metric evidence.
6. Approve QAOps integration ownership and contract: internal module versus external service, required test evidence, defect system, and who can pass/fail a quality gate.
7. Approve secret-store/provider strategy, custom-role timing, audit/operational retention periods, export policy, and whether project-level overrides are allowed for security/CD templates.

Implementation must wait for these decisions where they affect behavior or schemas; undecided options remain disabled rather than inferred.
