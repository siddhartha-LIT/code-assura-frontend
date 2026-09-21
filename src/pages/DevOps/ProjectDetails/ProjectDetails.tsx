import {
  CalendarDays,
  CheckCircle2,
  CircleGauge,
  Eye,
  GitBranch,
  MoreHorizontal,
  Plus,
  Settings,
} from "lucide-react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import "./ProjectDetails.css";

interface Pipeline {
  name: string;
  runId: string;
  branch: string;
  repository: string;
  health: number;
  lastDeployed: string;
}

const pipelines: Pipeline[] = [
  {
    name: "Frontend",
    runId: "frontend-001",
    branch: "main",
    repository: "github.com/inspire-org/frontend",
    health: 91,
    lastDeployed: "2 min ago",
  },
  {
    name: "Backend API",
    runId: "backend-api-001",
    branch: "main",
    repository: "github.com/inspire-org/backend-api",
    health: 92,
    lastDeployed: "15 min ago",
  },
  {
    name: "Auth Service",
    runId: "auth-service-001",
    branch: "develop",
    repository: "github.com/inspire-org/auth-service",
    health: 76,
    lastDeployed: "1 hour ago",
  },
  {
    name: "Data Pipeline",
    runId: "data-pipeline-001",
    branch: "develop",
    repository: "github.com/inspire-org/data-pipeline",
    health: 96,
    lastDeployed: "3 hours ago",
  },
  {
    name: "Notification Svc",
    runId: "notification-service-001",
    branch: "main",
    repository: "github.com/inspire-org/notification-service",
    health: 93,
    lastDeployed: "30 min ago",
  },
  {
    name: "User Interface",
    runId: "user-interface-001",
    branch: "feature",
    repository: "github.com/inspire-org/user-interface",
    health: 90,
    lastDeployed: "5 min ago",
  },
];

const ProjectDetails = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();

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

  return (
    <div className="project-details-page">

      {/* =====================================================
          SUCCESS SUMMARY
      ====================================================== */}

      <div className="project-deployment-summary">
        <div className="project-summary-status">
          <span className="project-summary-dot" />

          <span>Success</span>

          <span className="project-summary-count">
            6/6
          </span>
        </div>

        <div className="project-deployment-time">
          <CircleGauge
            size={24}
            strokeWidth={1.8}
          />

          <span>Total time to deploy</span>

          <strong>5 Min</strong>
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
              Created 18 Dec, 2026 • 03:20 PM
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
              BI Platform
            </h1>

            <p>
              Optimizing synthetic data generation queries
              for model training acceleration.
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
              6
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
                  GIT REPO NAME
                </th>

                <th>
                  GIT REPO URI
                </th>

                <th>
                  ENVIRONMENT
                </th>

                <th>
                  PIPELINE HEALTH
                </th>

                <th>
                  LAST DEPLOYED
                </th>

                <th>
                  STATUS &amp; ACTIONS
                </th>
              </tr>
            </thead>

            <tbody>
              {pipelines.map((pipeline) => (
                <tr
                  key={pipeline.name}
                  onClick={() =>
                    handlePipelineClick(
                      pipeline.runId
                    )
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" ||
                      event.key === " "
                    ) {
                      event.preventDefault();

                      handlePipelineClick(
                        pipeline.runId
                      );
                    }
                  }}
                >

                  {/* PIPELINE NAME */}

                  <td>
                    <div className="pipeline-name-cell">
                      <CheckCircle2
                        className="pipeline-success-icon"
                        size={20}
                        strokeWidth={2}
                      />

                      <div className="pipeline-name-details">
                        <strong>
                          {pipeline.name}
                        </strong>

                        <span>
                          <CalendarDays size={13} />

                          Created 18 Dec, 2026
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* GIT REPO NAME */}

                  <td>
                    <span className="pipeline-branch">
                      <GitBranch size={12} />

                      {pipeline.branch}
                    </span>
                  </td>

                  {/* GIT REPO URI */}

                  <td>
                    <span className="pipeline-repository">
                      {pipeline.repository}
                    </span>
                  </td>

                  {/* ENVIRONMENT */}

                  <td>
                    <span className="pipeline-environment">
                      Production
                    </span>
                  </td>

                  {/* PIPELINE HEALTH */}

                  <td>
                    <span
                      className={`pipeline-health ${
                        pipeline.health < 80
                          ? "warning"
                          : ""
                      }`}
                    >
                      {pipeline.health}%
                    </span>
                  </td>

                  {/* LAST DEPLOYED */}

                  <td>
                    <span className="pipeline-last-deployed">
                      {pipeline.lastDeployed}
                    </span>
                  </td>

                  {/* STATUS & ACTIONS */}

                  <td>
                    <div className="pipeline-actions">

                      <span className="pipeline-success-badge">
                        Success
                      </span>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`View ${pipeline.name}`}
                        onClick={(event) => {
                          event.stopPropagation();

                          handlePipelineClick(
                            pipeline.runId
                          );
                        }}
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        type="button"
                        className="pipeline-action-button"
                        aria-label={`Configure ${pipeline.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                        }}
                      >
                        <Settings size={16} />
                      </button>

                    </div>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </section>
    </div>
  );
};

export default ProjectDetails;