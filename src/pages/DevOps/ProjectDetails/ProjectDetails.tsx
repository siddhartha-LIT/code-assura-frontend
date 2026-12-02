import {
  CalendarDays,
  CircleGauge,
  ExternalLink,
  Eye,
  GitBranch,
  History,
  MoreHorizontal,
  Play,
  Plus,
  Settings,
  Trash2,
} from "lucide-react";

import { useEffect, useState } from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import { api } from "../../../api/client";
import type { CIRunMode, Component, PipelineRunEligibility, PipelineSummary, Project, Repository, RunSummary, PipelineTrigger } from "../../../api/types";
import checkCircleIcon from "../../../assets/logo/checkcircle.svg";
import { useAuth } from "../../../auth/AuthContext";

import "./ProjectDetails.css";

interface PipelineData {
  components: Component[];
  repositories: Repository[];
  triggers: PipelineTrigger[];
  latestRun?: RunSummary;
  eligibility: Record<CIRunMode, PipelineRunEligibility | undefined>;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const statusClass = (status: string) => status.toLowerCase().replaceAll("_", "-");

const unavailableEligibility = (mode: CIRunMode): PipelineRunEligibility => ({
  mode,
  eligible: false,
  required_capabilities: [],
  available_capabilities: [],
  blockers: ["Run eligibility API is unavailable; restart the API with the current backend code"],
  component_id: null,
});

const ProjectDetails = () => {
  const navigate = useNavigate();
  const { can } = useAuth();
  const { projectId } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [pipelineData, setPipelineData] = useState<Record<string, PipelineData>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [startingPipelineId, setStartingPipelineId] = useState("");
  const [runError, setRunError] = useState("");
  const [runnerStatus, setRunnerStatus] = useState("Checking secure runner readiness...");
  const [runModes, setRunModes] = useState<Record<string, CIRunMode>>({});
  const [deletingPipelineId, setDeletingPipelineId] = useState("");
  const canDeletePipeline = can("pipeline:write");

  useEffect(() => {
    if (!projectId) return;

    let isCurrent = true;
    api.getProject(projectId)
      .then(async (loadedProject) => {
        const entries = await Promise.all(loadedProject.pipelines.map(async (pipeline) => {
          const [components, repositoryPage, runsPage, triggers, validationEligibility, fullEligibility, fullCicdEligibility] = await Promise.all([
            api.listComponents(pipeline.id),
            api.listRepositories(pipeline.id),
            api.listRuns(pipeline.id, 0, 1),
            api.listTriggers(pipeline.id, 0, 100),
            api.getPipelineRunEligibility(pipeline.id, "validation_only")
              .catch(() => unavailableEligibility("validation_only")),
            api.getPipelineRunEligibility(pipeline.id, "full_ci")
              .catch(() => unavailableEligibility("full_ci")),
            api.getPipelineRunEligibility(pipeline.id, "full_cicd")
              .catch(() => unavailableEligibility("full_cicd")),
          ]);
          return [pipeline.id, {
            components,
            repositories: repositoryPage.items,
            triggers,
            latestRun: runsPage.items[0],
            eligibility: {
              validation_only: validationEligibility,
              full_ci: fullEligibility,
              full_cicd: fullCicdEligibility,
            },
          }] as const;
        }));

        if (isCurrent) {
          setProject(loadedProject);
          setPipelineData(Object.fromEntries(entries));
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to load project details.");
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    const loadRunnerReadiness = () => {
      api.getRunnerReadiness()
        .then((readiness) => {
          if (!isCurrent) return;
          setRunnerStatus(readiness.ready
            ? `${readiness.provider} runner ready`
            : `Run blocked: ${readiness.blockers.join("; ") || "runner is not ready"}`);
        })
        .catch(() => {
          if (!isCurrent) return;
          setRunnerStatus("Run blocked: secure isolated runner is not configured or verified");
        });
    };
    loadRunnerReadiness();
    const readinessPoll = window.setInterval(loadRunnerReadiness, 15_000);

    return () => {
      isCurrent = false;
      window.clearInterval(readinessPoll);
    };
  }, [projectId]);

  /* =====================================================
     CREATE PIPELINE
  ====================================================== */

  const handleCreatePipeline = () => {
    navigate(
      `/devops/projects/${projectId}/add-pipeline`
    );
  };

  const handleDeletePipeline = async (pipeline: PipelineSummary) => {
    const confirmed = window.confirm(
      `Delete ${pipeline.name}? It will be removed from active pipelines while historical records are preserved.`,
    );
    if (!confirmed) return;

    setDeletingPipelineId(pipeline.id);
    setRunError("");
    try {
      await api.deletePipeline(pipeline.id);
      setProject((current) => current
        ? { ...current, pipelines: current.pipelines.filter((item) => item.id !== pipeline.id) }
        : current);
      setPipelineData((current) => {
        const next = { ...current };
        delete next[pipeline.id];
        return next;
      });
    } catch (error: unknown) {
      setRunError(error instanceof Error ? error.message : "Unable to delete pipeline.");
    } finally {
      setDeletingPipelineId("");
    }
  };

  /* =====================================================
     PIPELINE RUN
  ====================================================== */

  const openPipeline = (pipelineId: string) => {
    navigate(
      `/devops/projects/${projectId}/pipelines/${pipelineId}`
    );
  };

  const openRun = (pipelineId: string, runId: string) => {
    navigate(`/devops/projects/${projectId}/pipelines/${pipelineId}/runs/${runId}`);
  };

  const handleRunPipeline = async (pipeline: PipelineSummary) => {
    if (startingPipelineId) return;
    setStartingPipelineId(pipeline.id);
    setRunError("");
    try {
      const pipelineInfo = pipelineData[pipeline.id];
      const latestRepository = pipelineInfo?.repositories[0];
      const configuredBranch = pipelineInfo?.triggers.find((trigger) => trigger.enabled)?.branch;
      const branch = configuredBranch ?? latestRepository?.default_branch;
      const mode = runModes[pipeline.id] ?? "validation_only";
      if (!latestRepository || !branch) throw new Error("Connect a repository and select a branch before running the pipeline.");
      const run = await api.startLocalRun(pipeline.id, latestRepository.id, branch, mode);
      navigate(`/devops/projects/${projectId}/pipelines/${pipeline.id}/runs/${run.id}`);
    } catch (error) {
      setRunError(error instanceof Error ? error.message : "Unable to start the pipeline run.");
    } finally {
      setStartingPipelineId("");
    }
  };

  if (!projectId) {
    return <div className="project-details-page"><p role="alert">Project ID is missing.</p></div>;
  }

  if (isLoading) {
    return (
      <div className="project-details-page project-details-loading" aria-busy="true" aria-live="polite">
        <span className="project-loading-sr">Loading project details</span>

        <div className="project-loading-summary">
          <span className="project-loading-shimmer project-loading-line project-loading-line--summary" />
          <span className="project-loading-shimmer project-loading-pill" />
        </div>

        <section className="project-loading-card" aria-hidden="true">
          <div className="project-loading-card__copy">
            <span className="project-loading-shimmer project-loading-line project-loading-line--meta" />
            <span className="project-loading-shimmer project-loading-line project-loading-line--title" />
            <span className="project-loading-shimmer project-loading-line project-loading-line--description" />
          </div>
          <span className="project-loading-shimmer project-loading-action" />
        </section>

        <section className="project-loading-table" aria-hidden="true">
          <div className="project-loading-table__heading">
            <span className="project-loading-shimmer project-loading-icon" />
            <span className="project-loading-shimmer project-loading-line project-loading-line--heading" />
          </div>
          <div className="project-loading-table__header">
            {Array.from({ length: 5 }).map((_, index) => (
              <span key={index} className="project-loading-shimmer project-loading-line project-loading-line--column" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, row) => (
            <div key={row} className="project-loading-table__row">
              {Array.from({ length: 5 }).map((__, column) => (
                <span key={column} className="project-loading-shimmer project-loading-line project-loading-line--cell" />
              ))}
            </div>
          ))}
        </section>
      </div>
    );
  }

  if (errorMessage || !project) {
    return <div className="project-details-page"><p role="alert">{errorMessage || "Project not found."}</p></div>;
  }

  const statusLabel = project.status.replaceAll("_", " ");
  const successfulRuns = project.pipelines.filter((pipeline) =>
    pipelineData[pipeline.id]?.latestRun?.status === "PASSED"
  ).length;

  return (
    <div className="project-details-page">

      {/* =====================================================
          SUCCESS SUMMARY
      ====================================================== */}

      <div className="project-deployment-summary">
        <div className="project-summary-status">
          <span className={`project-summary-dot ${statusClass(project.status)}`} />

          <span>Project status: {statusLabel}</span>

          <span className="project-summary-count">
            Latest runs passed: {successfulRuns}/{project.pipelines.length}
          </span>
        </div>

        <div className="project-deployment-time">
          <CircleGauge
            size={24}
            strokeWidth={1.8}
          />

          <span>Pipelines</span>

          <strong>{project.pipelines.length}</strong>
        </div>
      </div>

      {/* =====================================================
          PROJECT INFORMATION CARD
      ====================================================== */}

      <section className="project-info-card">
        <div className="project-info-top">
          <div className="project-created">
            <CalendarDays size={13} />

            <span>
              Created {formatDate(project.created_at)}
            </span>
          </div>

          <button
            type="button"
            className="project-details-more"
            aria-label="More project options"
          >
            <MoreHorizontal size={17} />
          </button>
        </div>

        <div className="project-info-main">
          <div className="project-info-text">
            <h1>
              {project.name}
            </h1>

            <p>
              {project.description || "No project description provided."}
            </p>
          </div>

          <button
            type="button"
            className="project-create-button"
            onClick={handleCreatePipeline}
          >
            <Plus
              size={16}
              strokeWidth={2.2}
            />

            <span>
              Create pipeline
            </span>
          </button>
        </div>
      </section>

      {/* =====================================================
          PIPELINES
      ====================================================== */}

      <section className="project-pipelines-card" id="pipelines">

        {/* PIPELINES HEADER */}

        <div className="project-pipelines-titlebar">
          <div className="project-pipelines-title">
            <Settings
              size={17}
              strokeWidth={2}
            />

            <span>
              Pipelines
            </span>

            <span className="project-pipelines-count">
              {project.pipelines.length}
            </span>
          </div>
        </div>

        {/* PIPELINES TABLE */}

        <div className="project-pipelines-table-wrap">
          <table className="project-pipelines-table">

            <thead>
              <tr>
                <th>
                  PIPELINE NAME
                </th>

                <th>
                  REPOSITORY
                </th>

                <th>
                  GIT REPO URI
                </th>

                <th>
                  CI CONFIGURATION
                </th>

                <th>
                  LATEST RUN
                </th>

                <th>
                  LAST RUN
                </th>

                <th>
                  STATUS &amp; ACTIONS
                </th>
              </tr>
            </thead>

            <tbody>
              {project.pipelines.length === 0 && (
                <tr><td colSpan={7} className="project-pipelines-empty">No pipelines have been created for this project.</td></tr>
              )}
              {project.pipelines.map((pipeline: PipelineSummary) => {
                const data = pipelineData[pipeline.id];
                const repository = data?.repositories[0];
                const latestRun = data?.latestRun;
                const enabledTrigger = data?.triggers.find((trigger) => trigger.enabled);
                // Local runs publish the backend-owned template when the run is
                // prepared, so current_config_version_id is not a setup prerequisite.
                const ciConfigured = Boolean(
                  data?.components.some((component) =>
                    component.language === "python" || component.language === "react"
                  ) && repository,
                );
                const runMode = runModes[pipeline.id] ?? "validation_only";
                const eligibility = data?.eligibility[runMode];
                const executionReady = ciConfigured && Boolean(eligibility?.eligible);
                const runButtonTitle = !ciConfigured
                  ? "Complete CI setup and click Save and create CI pipeline"
                  : eligibility?.blockers.join("; ") || runnerStatus;
                const pipelineStatus = latestRun?.status ?? "NO_RUN";
                return (
                <tr
                  key={pipeline.id}
                  onClick={() => openPipeline(pipeline.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();
                      openPipeline(pipeline.id);
                    }
                  }}
                >

                  {/* PIPELINE NAME */}

                  <td>
                    <div className="pipeline-name-cell">
                      <img
                        src={checkCircleIcon}
                        alt=""
                        aria-hidden="true"
                        className="pipeline-icon"
                      />

                      <div className="pipeline-name-details">
                        <strong>
                          {pipeline.name}
                        </strong>

                        <span>
                          <CalendarDays size={13} />

                          Created {formatDate(pipeline.created_at)}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* GIT REPO NAME */}

                  <td>
                    <span className="pipeline-branch">
                      <GitBranch size={12} />

                      {enabledTrigger?.branch ?? "Not configured"}
                    </span>
                  </td>

                  {/* GIT REPO URI */}

                  <td>
                    <span className="pipeline-repository">
                      {repository?.full_name ?? "No repository connected"}
                    </span>
                  </td>

                  {/* ENVIRONMENT */}

                  <td>
                    <span className="pipeline-environment">
                      {ciConfigured ? "CI configured" : "CI not configured"}
                    </span>
                  </td>

                  {/* PIPELINE HEALTH */}

                  <td>
                    <span
                      className={`pipeline-health ${statusClass(pipelineStatus)}`}
                    >
                      {latestRun?.status ?? "No runs yet"}
                    </span>
                  </td>

                  {/* LAST DEPLOYED */}

                  <td>
                    <span className="pipeline-last-deployed">
                      {latestRun ? formatDate(latestRun.created_at) : "No runs yet"}
                    </span>
                  </td>

                  {/* STATUS & ACTIONS */}

                  <td>
                    <div className="pipeline-actions" title={!executionReady ? runButtonTitle : undefined}>

                      <label className="pipeline-run-mode" onClick={(event) => event.stopPropagation()}>
                        <span>Run mode</span>
                        <select value={runMode} onChange={(event) => setRunModes((current) => ({ ...current, [pipeline.id]: event.target.value as CIRunMode }))}>
                          <option value="validation_only">Validation only</option>
                          <option value="full_ci">Full CI</option>
                          <option value="full_cicd">Full CI/CD</option>
                        </select>
                      </label>

                      <span className={`pipeline-status-badge ${statusClass(pipelineStatus)}`}>
                        {pipelineStatus.replaceAll("_", " ")}
                      </span>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`Open ${pipeline.name} overview`}
                        title="Pipeline overview"
                        onClick={(event) => {
                          event.stopPropagation();
                          openPipeline(pipeline.id);
                        }}
                      >
                        <ExternalLink size={16} />
                      </button>

                      {!executionReady && <small className="pipeline-run-blocker">{runButtonTitle}</small>}

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`View ${pipeline.name} run history`}
                        title="Runs / Build History"
                        onClick={(event) => {
                          event.stopPropagation();
                          navigate(`/devops/projects/${project.id}/pipelines/${pipeline.id}/runs`);
                        }}
                      >
                        <History size={16} />
                      </button>

                      {latestRun && (
                        <button
                          type="button"
                          className="pipeline-action-button"
                          aria-label={`View latest run for ${pipeline.name}`}
                          title="View latest run"
                          onClick={(event) => {
                            event.stopPropagation();
                            openRun(pipeline.id, latestRun.id);
                          }}
                        >
                          <Eye size={16} />
                        </button>
                      )}

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`Configure CI for ${pipeline.name}`}
                        title="CI Configuration"
                        onClick={(event) => {
                          event.stopPropagation();
                          navigate(`/devops/projects/${project.id}/pipelines/${pipeline.id}/configure/ci`);
                        }}
                      >
                        <Settings size={16} />
                      </button>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`Run ${pipeline.name}`}
                        title={executionReady ? "Run pipeline" : runButtonTitle}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleRunPipeline(pipeline);
                        }}
                        disabled={startingPipelineId === pipeline.id || !executionReady}
                      >
                        <Play size={16} />
                      </button>

                      {canDeletePipeline && (
                        <button
                          type="button"
                          className="pipeline-action-button danger"
                          aria-label={`Delete ${pipeline.name}`}
                          title="Delete pipeline"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleDeletePipeline(pipeline);
                          }}
                          disabled={deletingPipelineId === pipeline.id || latestRun?.status === "RUNNING" || latestRun?.status === "QUEUED"}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}

                    </div>
                  </td>

                </tr>
              );})}
            </tbody>

          </table>
        </div>
        {runError && <p role="alert" className="pipeline-api-error">{runError}</p>}
      </section>
    </div>
  );
};

export default ProjectDetails;
