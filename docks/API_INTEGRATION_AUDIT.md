# Frontend API Integration Audit

> **Historical audit, reviewed 2026-12-02:** the endpoint tables below describe
> earlier revisions and are not a current inventory. The current client also
> handles authenticated sessions, CSRF headers, organization access, security,
> governance, run eligibility, and project deployments. See [README](README.md)
> and `../src/api/client.ts` for the current frontend behavior. Backend endpoint
> availability and Azure runtime status require separate environment checks.

## Current integration snapshot (2026-12-02)

| Area | Frontend integration |
| --- | --- |
| Authentication and identity | `/auth/status`, session, sign-in, workspace selection, invitations, claims, organization administration, roles, teams, and scoped grants are wired through `src/api/client.ts` and the auth/administration screens. |
| Projects and CI | Projects, pipelines, components, credentials, repositories, triggers, run eligibility, local runs, status/logs, artifacts, and release records have typed client methods and corresponding screens. The backend supplies execution results. |
| CD and deployments | Project release bundles, CD configurations, deployment plans, capability checks, create/execute/cancel, approvals, QA evidence, and rollback actions are represented in the client and deployment screens. Live execution depends on backend configuration and Azure resources. |
| Security | The active provider calls `/api/v1/security/snapshot`; finding/scanner/gate/evidence/audit list and finding workflow methods are present. See [security requirements](SECURITY_API_REQUIREMENTS.md). |
| Governance and operations | Policy, risk, change, compliance, audit, readiness, monitoring, DORA, and performance API methods are present. Screen behavior still depends on backend permission and data. |

The historical endpoint tables below are retained to explain the earlier integration work. Their **Missing**, **Client only**, and **Yes** labels should not be used as current status.

Baseline audit against the supplied **Frontend API Integration Guide**. “Client only” means `src/api/client.ts` has a typed request helper but no screen calls it yet.

| Endpoint | Integrated before | Finding / required work | Frontend location |
| --- | --- | --- | --- |
| `GET /health` | Client only | Helper exists; no UI health screen needs it. | `src/api/client.ts` |
| `GET /api/v1/projects` | Yes | Projects page uses API status/data; disabled legacy demo cards and fake created-time text remain. | `src/pages/DevOps/Projects/Projects.tsx` |
| `GET /api/v1/projects/{project_id}` | Yes | Project details calls it; project name headers still use localStorage/name maps. | `ProjectDetails.tsx`, `DevOpsLayout.tsx` |
| `POST /api/v1/projects` | Yes | New Project calls service/client; it also caches API results in localStorage unnecessarily; conflict handling is generic rather than inline. | `NewProject.tsx`, `services/projects.ts` |
| `GET /api/v1/projects/{project_id}/pipelines` | Client only | Project detail uses the included pipelines from `GET project`; no separate call is necessary there. | `src/api/client.ts` |
| `POST /api/v1/projects/{project_id}/pipelines` | Yes | Add Pipeline calls service/client. | `AddPipeline.tsx`, `services/pipelines.ts` |
| `GET /api/v1/pipelines/{pipeline_id}` | Client only | Run layout needs actual pipeline metadata instead of its static pipeline list. | `src/api/client.ts`, `PipelineRunLayout.tsx` |
| `GET /api/v1/ci-pipeline/component/options` | Yes, partial | Drives dropdowns, but fallback option values remain; React version label is generic. | `PipelineConfiguration.tsx` |
| `POST /api/v1/ci-pipeline/component/create` | Yes, partial | Called on Step 1; returned component ID is discarded. | `PipelineConfiguration.tsx` |
| `GET /api/v1/ci-pipeline/component/{pipeline_id}` | Client only | No saved-component hydration in configuration/overview. | `src/api/client.ts` |
| `POST /api/v1/pipelines/{pipeline_id}/repository-credentials` | Yes, partial | Called while advancing from Repository; `username_is_secret` is omitted; Add Credentials modal only stages local form state. | `PipelineConfiguration.tsx` |
| `GET /api/v1/pipelines/{pipeline_id}/repository-credentials` | Client only | Existing credential selector has no API-backed choices. | `src/api/client.ts`, `PipelineConfiguration.tsx` |
| `POST /api/v1/pipelines/{pipeline_id}/repositories` | Yes, partial | Called while advancing; returned repository ID is discarded, so later steps cannot use it. | `PipelineConfiguration.tsx` |
| `GET /api/v1/pipelines/{pipeline_id}/repositories` | Yes | Project detail uses it for repository name/default branch. | `ProjectDetails.tsx` |
| `GET /api/v1/repositories/{repository_id}` | Client only | No current screen needs a separate fetch once repository creation/list results are retained. | `src/api/client.ts` |
| `GET /api/v1/repositories/{repository_id}/branches` | Missing | No client method or call; Branch select is placeholder-only. | `PipelineConfiguration.tsx`, `src/api/client.ts` |
| `GET /api/v1/ci-pipeline/triggers/options` | Missing | No client method or call; trigger selector values are hardcoded in JSX. | `PipelineConfiguration.tsx`, `src/api/client.ts` |
| `POST /api/v1/ci-pipeline/triggers/create` | Missing | No client method or call; trigger state is not saved. | `PipelineConfiguration.tsx`, `src/api/client.ts` |
| `GET /api/v1/ci-pipeline/triggers/{pipeline_id}` | Missing | No client method or call; no saved-trigger hydration. | `PipelineConfiguration.tsx`, `src/api/client.ts` |
| `POST /api/v1/pipelines/{pipeline_id}/config-versions` | Yes, partial | Called at final step with a single placeholder `echo` command; response/config version ID is discarded. | `PipelineConfiguration.tsx` |
| `GET /api/v1/pipelines/{pipeline_id}/config-versions` | Client only | No config history view exists. | `src/api/client.ts` |
| `GET /api/v1/pipeline-config-versions/{id}` | Client only | No config history/details view exists. | `src/api/client.ts` |
| `GET /api/v1/pipeline-config-versions/{id}/resolved-definition` | Client only | No graph/editor view consumes resolved definitions. | `src/api/client.ts` |
| `POST /api/v1/pipelines/{pipeline_id}/runs` | Client only | No screen calls it; Run Pipeline button is inert. | `src/api/client.ts`, `PipelineRunLayout.tsx` |
| `GET /api/v1/pipelines/{pipeline_id}/runs` | Yes | Project details loads latest run per pipeline. | `ProjectDetails.tsx` |
| `GET /api/v1/runs/{run_id}` | Client only | Run page uses fully hardcoded execution state/logs instead. | `src/api/client.ts`, `PipelineRun.tsx` |
| `POST /api/v1/runs/{run_id}/execute` | Client only | No screen calls it; no progress polling. | `src/api/client.ts` |
| `GET /api/v1/runs/{run_id}/stages` | Client only | Run page can use the full run tree instead; no stage endpoint call. | `src/api/client.ts` |
| `GET /api/v1/runs/{run_id}/stages/{stage_id}` | Client only | Run page can use the full run tree instead; no stage endpoint call. | `src/api/client.ts` |
| `GET /api/v1/runs/{run_id}/stages/{stage_id}/steps/{step_id}` | Client only | Run page can use the full run tree instead; no step endpoint call. | `src/api/client.ts` |

## Cross-cutting findings

- `src/api/client.ts` uses relative `/api/v1` paths by default and parses the documented error envelope into `ApiError`; the Vite proxy is already configured.
- Project/pipeline creation endpoints are already integrated and must not be duplicated.
- Project data is fetched from the API, but localStorage caching and a disabled legacy demo-data tree remain.
- Pipeline run layout and run-detail UI use hardcoded projects, pipelines, stages, statuses, branch/commit metadata, durations, and log text.
- The configuration wizard carries `pipelineId` in React Router navigation state and `projectId` in the route. Repository ID is not retained. A created credential ID is retained, but existing credentials are not loaded.
- The CI configuration's final publish already calls the correct config-version endpoint, but publishes a placeholder command rather than a configuration derived from the existing setup.
- Config history and resolved-graph endpoints have client methods but no corresponding history/editor UI. The run API's full tree includes stages, steps, and logs, so the run UI can be driven by `getRun` without redundant stage/step calls.
- No route changes are required by the documented API flow.

## Post-integration status

This section records the implementation after the baseline audit above.

| Endpoint | Integrated now | Frontend use / status |
| --- | --- | --- |
| `GET /health` | No | No health screen needs it; relative client helper remains available. |
| `GET /api/v1/projects` | Yes | Projects page renders API projects and backend status; demo project tree and localStorage source were removed. |
| `GET /api/v1/projects/{project_id}` | Yes | Project detail and project header use the returned project. |
| `POST /api/v1/projects` | Yes, existing | Existing project creation flow retained; removed localStorage cache. |
| `GET /api/v1/projects/{project_id}/pipelines` | No direct call | Project detail uses the pipelines included in `GET project`; run layout calls this endpoint for the pipeline selector. |
| `POST /api/v1/projects/{project_id}/pipelines` | Yes, existing | Existing Add Pipeline flow retained. |
| `GET /api/v1/pipelines/{pipeline_id}` | Yes | Configuration summary and run layout load real pipeline metadata. |
| `GET /api/v1/ci-pipeline/component/options` | Yes | API response drives component, language, framework, database, migration, artifact and version choices. |
| `POST /api/v1/ci-pipeline/component/create` | Yes | Saved component response and ID are retained in the configuration screen. |
| `GET /api/v1/ci-pipeline/component/{pipeline_id}` | Yes | Configuration reloads previously saved components (plain array). |
| `POST /api/v1/pipelines/{pipeline_id}/repository-credentials` | Yes, partial | Repository step submits documented GitHub credential fields; the modal’s GitHub App and Secret text types do not map to this guide’s username/PAT contract. |
| `GET /api/v1/pipelines/{pipeline_id}/repository-credentials` | Yes | Existing credential selection loads backend credentials. |
| `POST /api/v1/pipelines/{pipeline_id}/repositories` | Yes | Repository step uses credential UUID and retains repository response/ID. |
| `GET /api/v1/pipelines/{pipeline_id}/repositories` | Yes | Configuration, project detail and run pipeline selector load repository data. |
| `GET /api/v1/repositories/{repository_id}` | No direct call | No view needs another fetch; creation/list response already supplies repository ID/default branch. |
| `GET /api/v1/repositories/{repository_id}/branches` | Yes | Existing branch dropdown loads actual repository branches; no fixed branch choices. |
| `GET /api/v1/ci-pipeline/triggers/options` | Yes | Trigger type/content type choices use backend response. |
| `POST /api/v1/ci-pipeline/triggers/create` | Yes | Trigger creation uses the documented fields. Webhook URL is supplied through the existing URL field; the previous fabricated URL was removed because the guide does not specify how to generate it. |
| `GET /api/v1/ci-pipeline/triggers/{pipeline_id}` | Yes | Trigger configuration hydrates saved choices and project detail uses configured branch when starting a run. |
| `POST /api/v1/pipelines/{pipeline_id}/config-versions` | Yes, partial | Publishes the documented structure; UI does not expose a stage/step editor, so current config still contains the existing placeholder `echo` build command and is not a user-defined build. |
| `GET /api/v1/pipelines/{pipeline_id}/config-versions` | No | No configuration history view exists. |
| `GET /api/v1/pipeline-config-versions/{id}` | No | No version detail screen exists. |
| `GET /api/v1/pipeline-config-versions/{id}/resolved-definition` | No | No graph/editor view exists; run response includes resolved stages and steps. |
| `POST /api/v1/pipelines/{pipeline_id}/runs` | Yes | Ready pipelines can create runs from Project Details and the run page; branch comes from saved trigger/repository data when available. |
| `GET /api/v1/pipelines/{pipeline_id}/runs` | Yes | Project detail latest-run column and run selector use API data. |
| `GET /api/v1/runs/{run_id}` | Yes | Run details and 1.5 second status polling consume full run/stage/step/log data. |
| `POST /api/v1/runs/{run_id}/execute` | Yes | Called without awaiting completion; the page polls the run resource while execution proceeds. |
| `GET /api/v1/runs/{run_id}/stages` | No direct call | Full nested stages come from `GET run`; separate stage list would duplicate data. |
| `GET /api/v1/runs/{run_id}/stages/{stage_id}` | No direct call | Full nested stage details come from `GET run`; no separate stage detail view. |
| `GET /api/v1/runs/{run_id}/stages/{stage_id}/steps/{step_id}` | No direct call | Full nested steps/logs come from `GET run`; no separate step detail view. |

No service/API files were added: new methods and types are in the existing `src/api/client.ts` and `src/api/types.ts`.
