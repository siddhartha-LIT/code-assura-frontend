# DevSecOps Platform Frontend

React 19, TypeScript and Vite frontend for the DevSecOps platform. The UI
creates projects and pipelines, configures components and repositories, starts
pipeline runs, polls their status, and renders the groups, stages, steps and
logs returned by the FastAPI backend.

This is not a standalone application. For the full pipeline, it must run with
the matching backend implementation.

## Current branch compatibility

Audited on 2026-10-08 (Asia/Calcutta), with remote heads verified directly
against GitHub:

| Repository | Shared `dev` | Full-pipeline branch |
| --- | --- | --- |
| Frontend | `62c7095` | `sid-dev-fe` at `520d080` |
| Backend | `afde99a` | `sid-dev` at `c30d817` |

Until both feature branches are merged into their respective `dev` branches,
use this exact pair:

```text
Frontend: sid-dev-fe
Backend:  sid-dev
```

Using frontend `dev` produces a one-stage Build-only configuration. Using the
new frontend with the old backend fails because the old backend does not
provide `/api/v1/pipelines/{pipeline_id}/local-runs`.

The complete cross-repository audit, strengths, limitations, runtime
requirements and troubleshooting guide is in the backend repository at:

```text
docs/CURRENT_STATE_AND_TEAM_SETUP.md
```

## What the frontend does

```text
Project and pipeline forms
  -> component/runtime configuration
  -> encrypted credential and repository configuration through the backend
  -> branch and trigger selection
  -> POST /api/v1/pipelines/{pipeline_id}/local-runs
  -> navigate to the new run
  -> poll GET /api/v1/runs/{run_id} every 1.5 seconds
  -> fetch the immutable resolved definition
  -> render backend groups, stages, steps, statuses and logs
```

The frontend does not generate the real pipeline topology. The backend-owned
Python YAML currently supplies:

```text
SOURCE -> VALIDATE -> BUILD -> TEST -> SECURITY -> PACKAGE -> DEV
```

## Why an existing run may show only Build

Run definitions are immutable database records. An older frontend version
published this placeholder:

```text
Build -> echo "Configure build steps"
```

That historical run will always show only Build, even after pulling newer
code. To see the complete pipeline:

1. Update both repositories to the compatible branch pair.
2. Restart/rebuild both applications.
3. Complete component and repository configuration.
4. Click **Run Pipeline** to create a new local run.
5. Open the newly returned run ID rather than an old run.

Clearing browser storage does not rewrite backend run data. Each developer's
PostgreSQL volume is also local; pulling Git does not copy another developer's
projects, credentials, configs or runs.

## Prerequisites

- Node.js compatible with Vite 8 and TypeScript 6
- The matching backend running at `http://localhost:8000`
- Backend PostgreSQL migrations applied
- A configured Python component, Git credential, repository and branch
- Docker and Azure configuration on the backend for the complete PACKAGE/DEV
  path

## Setup

```powershell
git switch sid-dev-fe
git pull --ff-only origin sid-dev-fe
npm ci
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

The development server proxies these relative paths to
`http://localhost:8000`:

```text
/health
/api
```

No frontend API base URL is required for local development.

## Matching backend setup

Until the full-pipeline changes are merged:

```powershell
Set-Location D:\SDLC-devsecops-backend\DevSecOps-Backend
git switch sid-dev
git pull --ff-only origin sid-dev
docker compose up --build -d
Invoke-RestMethod http://localhost:8000/health
```

Do not run `docker compose down -v` unless intentionally deleting local
projects, credentials, configurations and run history.

## Verify the result

After starting a new run, inspect it directly:

```powershell
$run = Invoke-RestMethod http://localhost:8000/api/v1/runs/<new-run-id>
$run.stages | Select-Object order, name, status

$definition = Invoke-RestMethod `
  "http://localhost:8000/api/v1/pipeline-config-versions/$($run.config_version_id)/resolved-definition"
$definition.groups | Select-Object order, name
```

Expected group names:

```text
SOURCE
VALIDATE
BUILD
TEST
SECURITY
PACKAGE
DEV
```

## Main source files

| Concern | File |
| --- | --- |
| Routes | `src/App.tsx` |
| Typed API client | `src/api/client.ts` |
| API contracts | `src/api/types.ts` |
| Pipeline configuration | `src/pages/DevOps/PipelineConfiguration/PipelineConfiguration.tsx` |
| Run creation and polling | `src/pages/DevOps/PipelineRunLayout/PipelineRunLayout.tsx` |
| Group/stage/step rendering | `src/pages/DevOps/PipelineRun/PipelineRun.tsx` |
| Project pipeline/run listing | `src/pages/DevOps/ProjectDetails/ProjectDetails.tsx` |
| Local backend proxy | `vite.config.ts` |

## Strengths

- Typed request and response models shared across all screens.
- Real backend data drives projects, pipelines, repositories and run details.
- Active runs are polled and update without refreshing the page.
- Resolved backend groups preserve SOURCE-through-DEV presentation.
- Run logs, exit codes, commit information and stage details are rendered from
  persisted backend state.
- API failures use a common error envelope and user-facing messages.

## Current limitations

- There is no application authentication or authorization flow.
- Only the Python backend path has an executable backend-owned template.
- The legacy static CD UI is disabled; real deployment currently ends at the
  backend-provided DEV group.
- Artifact metadata/content endpoints are not fully exposed in the UI.
- There is no configuration-history or resolved-definition inspection screen.
- Some presentation strings and account details remain static.
- The run transport is polling rather than WebSocket or server-sent events.
- A frontend refresh cannot recover a job lost when the backend process
  restarts because execution currently uses in-process background tasks.

## Commands

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```

Run both lint and build before opening or merging the frontend pull request.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Only Build appears | Verify both branch commits and create a new run |
| `/local-runs` returns 404 | Update and restart the backend `sid-dev` branch |
| Run button is disabled | Configure a component, repository and branch |
| Backend is unreachable | Confirm port 8000 and the Vite proxy |
| Repository calls fail | Check the backend Fernet key, PAT access and network |
| PACKAGE or DEV fails | Inspect real step stderr and backend Docker/Azure settings |
| Old run does not change | Expected behavior; create a new immutable run |

The backend API response and resolved definition are the source of truth when
the UI output differs between machines.
