import {
  CalendarDays,
  CheckCircle2,
  CircleGauge,
  Eye,
  Circle,
  GitBranch,
  MoreHorizontal,
  Plus,
  Settings,
} from "lucide-react";

import { useEffect, useState } from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import { api } from "../../../api/client";
import type { PipelineSummary, Project, Repository, RunSummary } from "../../../api/types";

import "./ProjectDetails.css";

interface PipelineData {
  repositories: Repository[];
  latestRun?: RunSummary;
}

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const statusClass = (status: string) => status.toLowerCase().replaceAll("_", "-");

const ProjectDetails = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [pipelineData, setPipelineData] = useState<Record<string, PipelineData>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!projectId) return;

    let isCurrent = true;
    api.getProject(projectId)
      .then(async (loadedProject) => {
        const entries = await Promise.all(loadedProject.pipelines.map(async (pipeline) => {
          const [repositoriesResult, runsResult] = await Promise.allSettled([
            api.listRepositories(pipeline.id),
            api.listRuns(pipeline.id, 0, 1),
          ]);
          return [pipeline.id, {
            repositories: repositoriesResult.status === "fulfilled" ? repositoriesResult.value.items : [],
            latestRun: runsResult.status === "fulfilled" ? runsResult.value.items[0] : undefined,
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

    return () => { isCurrent = false; };
  }, [projectId]);

  /* =====================================================
     CREATE PIPELINE
  ====================================================== */

  const handleCreatePipeline = () => {
    navigate(
      `/devops/projects/${projectId}/add-pipeline`
    );
  };

  /* =====================================================
     PIPELINE RUN
  ====================================================== */

  const handlePipelineClick = (runId: string) => {
    navigate(
      `/devops/projects/${projectId}/run/${runId}`
    );
  };

  if (!projectId) {
    return <div className="project-details-page"><p role="alert">Project ID is missing.</p></div>;
  }

  if (isLoading) {
    return <div className="project-details-page"><p>Loading project...</p></div>;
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

          <span>{statusLabel}</span>

          <span className="project-summary-count">
            {successfulRuns}/{project.pipelines.length}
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

      <section className="project-pipelines-card">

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
                  CONFIGURATION
                </th>

                <th>
                  LATEST RUN
                </th>

                <th>
                  CREATED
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
                const pipelineStatus = latestRun?.status ?? (pipeline.current_config_version_id ? "READY" : "NOT_CONFIGURED");
                return (
                <tr
                  key={pipeline.id}
                  onClick={() =>
                    latestRun && handlePipelineClick(latestRun.id)
                  }
                  role={latestRun ? "button" : undefined}
                  tabIndex={latestRun ? 0 : undefined}
                  onKeyDown={(event) => {
                    if (latestRun && (
                      event.key === "Enter" ||
                      event.key === " "
                    )) {
                      event.preventDefault();
                      handlePipelineClick(latestRun.id);
                    }
                  }}
                >

                  {/* PIPELINE NAME */}

                  <td>
                    <div className="pipeline-name-cell">
                        {latestRun?.status === "PASSED" ? <CheckCircle2
                        className="pipeline-success-icon"
                        size={20}
                        strokeWidth={2}
                      /> : <Circle size={20} className="pipeline-neutral-icon" />}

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

                      {repository?.default_branch ?? "Not connected"}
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
                      {pipeline.current_config_version_id ? "Published" : "Not configured"}
                    </span>
                  </td>

                  {/* PIPELINE HEALTH */}

                  <td>
                    <span
                      className={`pipeline-health ${statusClass(pipelineStatus)}`}
                    >
                      {latestRun?.status ?? (pipeline.current_config_version_id ? "Ready" : "Setup needed")}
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
                    <div className="pipeline-actions">

                      <span className={`pipeline-status-badge ${statusClass(pipelineStatus)}`}>
                        {pipelineStatus.replaceAll("_", " ")}
                      </span>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`View ${pipeline.name}`}
                        onClick={(event) => {
                          event.stopPropagation();

                          if (latestRun) handlePipelineClick(latestRun.id);
                        }}
                        disabled={!latestRun}
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`Configure ${pipeline.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (!pipeline.current_config_version_id) {
                            navigate(`/devops/projects/${project.id}/configure`, { state: { pipelineId: pipeline.id } });
                          }
                        }}
                        disabled={Boolean(pipeline.current_config_version_id)}
                      >
                        <Settings size={16} />
                      </button>

                    </div>
                  </td>

                </tr>
              );})}
            </tbody>

          </table>
        </div>
      </section>
    </div>
  );
};

export default ProjectDetails;