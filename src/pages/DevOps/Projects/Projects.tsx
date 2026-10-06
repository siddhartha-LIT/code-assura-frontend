import { useEffect, useState } from "react";
import type React from "react";
import {
  CalendarDays,
  ChevronDown,
  CircleCheck,
  CircleX,
  Eye,
  GripVertical,
  MoreHorizontal,
  Plus,
  Settings,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import NewProject from "../NewProject/NewProject";
import { api } from "../../../api/client";
import type { Project } from "../../../api/types";

import "./Projects.css";

type ColumnId = "failed" | "success" | "configure";

const showLegacyDemoProjects = () => false;

interface ProjectColumn {
  id: ColumnId;
  title: string;
  count: number;
}

const defaultColumns: ProjectColumn[] = [
  {
    id: "failed",
    title: "Failed",
    count: 3,
  },
  {
    id: "success",
    title: "Success",
    count: 6,
  },
  {
    id: "configure",
    title: "Configure pipelines",
    count: 3,
  },
];

const Projects = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [columns, setColumns] =
    useState<ProjectColumn[]>(defaultColumns);

  const [draggedColumn, setDraggedColumn] =
    useState<ColumnId | null>(null);

  useEffect(() => {
    api.listProjects()
      .then((page) => setProjects(page.items))
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Unable to load projects."))
      .finally(() => setIsLoading(false));
  }, []);

  /* =========================================================
     PROJECT NAVIGATION
  ========================================================= */

  const handleProjectClick = (
        projectId: string
    ) => {
        navigate(`/devops/projects/${projectId}`);
    };

  /* =========================================================
     CREATE PIPELINE NAVIGATION
  ========================================================= */

  const handleCreatePipeline = (
        projectId: string,
        event?: React.MouseEvent<HTMLButtonElement>
    ) => {
        event?.preventDefault();
        event?.stopPropagation();

        navigate(`/devops/projects/${projectId}/create-pipeline`);
    };

  /* =========================================================
     COLUMN DRAGGING
  ========================================================= */

  const handleDragStart = (columnId: ColumnId) => {
    setDraggedColumn(columnId);
  };

  const handleDrop = (targetColumnId: ColumnId) => {
    if (
      !draggedColumn ||
      draggedColumn === targetColumnId
    ) {
      return;
    }

    const currentColumns = [...columns];

    const draggedIndex = currentColumns.findIndex(
      (column) => column.id === draggedColumn
    );

    const targetIndex = currentColumns.findIndex(
      (column) => column.id === targetColumnId
    );

    if (
      draggedIndex === -1 ||
      targetIndex === -1
    ) {
      return;
    }

    const [removedColumn] =
      currentColumns.splice(draggedIndex, 1);

    currentColumns.splice(
      targetIndex,
      0,
      removedColumn
    );

    setColumns(currentColumns);
    setDraggedColumn(null);
  };

  /* =========================================================
     PROJECTS BY COLUMN
  ========================================================= */

  const getProjectsForColumn = (
    columnId: ColumnId
  ) => {
    const status = columnId === "configure" ? "not_configured" : columnId;
    return projects.filter((project) => project.status === status);
  };

  /* =========================================================
     REUSABLE PROJECT CARD
  ========================================================= */

  const renderProjectCard = (
    project: Project
  ) => {
    return (
      <div
        className="project-card"
        key={project.id}
        onClick={() =>
          handleProjectClick(project.id)
        }
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" ||
            event.key === " "
          ) {
            handleProjectClick(project.id);
          }
        }}
      >
        <div className="project-card-top">
          <div className="project-created">
            <CalendarDays size={12} />

            <span>
              Created just now
            </span>
          </div>

          <button
            type="button"
            className="project-more-button"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <MoreHorizontal size={15} />
          </button>
        </div>

        <h3>
          {project.name}
        </h3>

        <p>
          {project.description ||
            "No project description provided."}
        </p>

        <div className="pipelines-header">
          <div className="pipelines-title">
            <Settings size={14} />

            <span>
              Pipelines
            </span>

            <span className="pipeline-count">
              {project.pipelines.length}
            </span>
          </div>

          <ChevronDown size={15} />
        </div>

        {project.pipelines.length === 0 ? (
          <div className="project-pipelines-empty"><span>No pipelines configured</span></div>
        ) : project.pipelines.map((pipeline) => (
          <div className="pipeline-row" key={pipeline.id}>
            <div><Settings size={14} /><span>{pipeline.name}</span></div>
            <span className={pipeline.current_config_version_id ? "status-success" : "status-failed"}>
              {pipeline.current_config_version_id ? "Configured" : "Needs setup"}
            </span>
            <Eye size={14} />
          </div>
        ))}

        <button
          type="button"
          className="create-pipeline-button"
          onClick={(event) =>
            handleCreatePipeline(
              project.id,
              event
            )
          }
        >
          <Plus size={15} />

          <span>
            Create pipeline
          </span>
        </button>
      </div>
    );
  };

  /* =========================================================
     NO PROJECTS
  ========================================================= */

  if (isLoading) {
    return <div className="projects-page"><div className="projects-content">Loading projects...</div></div>;
  }

  if (loadError) {
    return <div className="projects-page"><div className="projects-content"><p role="alert">{loadError}</p></div></div>;
  }

  if (projects.length === 0) {
    return <NewProject />;
  }

  return (
    <div className="projects-page">
      <div className="projects-content">

        {/* =================================================
            PROJECT COLUMNS
        ================================================= */}

        <div className="project-columns">

          {columns.map((column) => {
            const columnProjects =
              getProjectsForColumn(
                column.id
              );

            return (
              <section
                key={column.id}
                className={`project-column ${column.id}`}
                draggable
                onDragStart={() =>
                  handleDragStart(column.id)
                }
                onDragOver={(event) =>
                  event.preventDefault()
                }
                onDrop={() =>
                  handleDrop(column.id)
                }
              >

                {/* =================================================
                    COLUMN HEADER
                ================================================= */}

                <div className="project-column-header">
                  <div className="column-title-wrapper">

                    <span
                      className={`column-status-dot ${column.id}`}
                    />

                    <span>
                      {column.title}
                    </span>

                    <span className="column-count">
                      {columnProjects.length}
                    </span>

                  </div>

                  <GripVertical
                    size={16}
                    className="column-drag-icon"
                  />
                </div>

                {/* =================================================
                    COLUMN CONTENT
                ================================================= */}

                <div className="project-column-scroll">

                  {columnProjects.length > 0 ? (
                    columnProjects.map(
                      (project) =>
                        renderProjectCard(project)
                    )
                  ) : showLegacyDemoProjects() ? (
                    <>

                      {/* =================================================
                          FAILED PROJECTS
                      ================================================= */}

                      {column.id === "failed" && (
                        <>
                          <div
                            className="project-card"
                            onClick={() =>
                              handleProjectClick(
                                "pharmac-ai"
                              )
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (
                                event.key === "Enter" ||
                                event.key === " "
                              ) {
                                handleProjectClick(
                                  "pharmac-ai"
                                );
                              }
                            }}
                          >

                            <div className="project-card-top">
                              <div className="project-created">
                                <CalendarDays size={12} />

                                <span>
                                  Created 5 Dec, 2026 • 10:30 AM
                                </span>
                              </div>

                              <button
                                type="button"
                                className="project-more-button"
                                onClick={(event) =>
                                  event.stopPropagation()
                                }
                              >
                                <MoreHorizontal size={15} />
                              </button>
                            </div>

                            <h3>
                              Pharmac AI
                            </h3>

                            <p>
                              Training drug interaction model
                              on latest FDA adverse event datasets.
                            </p>

                            <div className="pipelines-header">

                              <div className="pipelines-title">
                                <Settings size={14} />

                                <span>
                                  Pipelines
                                </span>

                                <span className="pipeline-count">
                                  2
                                </span>
                              </div>

                              <ChevronDown size={15} />

                            </div>

                            <div className="pipeline-row">
                              <div>
                                <CircleX size={14} />

                                <span>
                                  Frontend
                                </span>
                              </div>

                              <span className="status-failed">
                                Failed
                              </span>

                              <Eye size={14} />
                            </div>

                            <div className="pipeline-row">
                              <div>
                                <CircleX size={14} />

                                <span>
                                  Backend
                                </span>
                              </div>

                              <span className="status-failed">
                                Failed
                              </span>

                              <Eye size={14} />
                            </div>

                            <button
                              type="button"
                              className="create-pipeline-button"
                              onClick={(event) =>
                                handleCreatePipeline(
                                  "pharmac-ai",
                                  event
                                )
                              }
                            >
                              <Plus size={15} />

                              <span>
                                Create pipeline
                              </span>
                            </button>

                          </div>


                          <div
                            className="project-card"
                            onClick={() =>
                              handleProjectClick(
                                "outlet-ai"
                              )
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (
                                event.key === "Enter" ||
                                event.key === " "
                              ) {
                                handleProjectClick(
                                  "outlet-ai"
                                );
                              }
                            }}
                          >

                            <div className="project-card-top">
                              <div className="project-created">
                                <CalendarDays size={12} />

                                <span>
                                  Created 4 Dec, 2026 • 02:18 PM
                                </span>
                              </div>

                              <button
                                type="button"
                                className="project-more-button"
                                onClick={(event) =>
                                  event.stopPropagation()
                                }
                              >
                                <MoreHorizontal size={15} />
                              </button>
                            </div>

                            <h3>
                              Outlet AI
                            </h3>

                            <p>
                              AI solution for retail demand
                              forecasting module.
                            </p>

                            <div className="pipelines-header">

                              <div className="pipelines-title">
                                <Settings size={14} />

                                <span>
                                  Pipelines
                                </span>

                                <span className="pipeline-count">
                                  1
                                </span>
                              </div>

                              <ChevronDown size={15} />

                            </div>

                            <div className="pipeline-row">
                              <div>
                                <CircleX size={14} />

                                <span>
                                  Data Pipeline
                                </span>
                              </div>

                              <span className="status-failed">
                                Failed
                              </span>

                              <Eye size={14} />
                            </div>

                            <button
                              type="button"
                              className="create-pipeline-button"
                              onClick={(event) =>
                                handleCreatePipeline(
                                  "outlet-ai",
                                  event
                                )
                              }
                            >
                              <Plus size={15} />

                              <span>
                                Create pipeline
                              </span>
                            </button>

                          </div>
                        </>
                      )}


                      {/* =================================================
                          SUCCESS PROJECTS
                      ================================================= */}

                      {column.id === "success" && (
                        <>
                          <div
                            className="project-card"
                            onClick={() =>
                              handleProjectClick(
                                "finova-ai"
                              )
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (
                                event.key === "Enter" ||
                                event.key === " "
                              ) {
                                handleProjectClick(
                                  "finova-ai"
                                );
                              }
                            }}
                          >

                            <div className="project-card-top">
                              <div className="project-created">
                                <CalendarDays size={12} />

                                <span>
                                  Created 15 Nov, 2026 • 09:10 AM
                                </span>
                              </div>

                              <button
                                type="button"
                                className="project-more-button"
                                onClick={(event) =>
                                  event.stopPropagation()
                                }
                              >
                                <MoreHorizontal size={15} />
                              </button>
                            </div>

                            <h3>
                              Finova AI
                            </h3>

                            <p>
                              Deployed fraud detection model
                              with real-time transaction scoring.
                            </p>

                            <div className="pipelines-header">

                              <div className="pipelines-title">
                                <Settings size={14} />

                                <span>
                                  Pipelines
                                </span>

                                <span className="pipeline-count">
                                  3
                                </span>
                              </div>

                              <ChevronDown size={15} />

                            </div>

                            {[
                              "Frontend",
                              "ML Training",
                              "Backend",
                            ].map((pipeline) => (
                              <div
                                className="pipeline-row"
                                key={pipeline}
                              >
                                <div>
                                  <CircleCheck size={14} />

                                  <span>
                                    {pipeline}
                                  </span>
                                </div>

                                <span className="status-success">
                                  Success
                                </span>

                                <Eye size={14} />
                              </div>
                            ))}

                            <button
                              type="button"
                              className="create-pipeline-button"
                              onClick={(event) =>
                                handleCreatePipeline(
                                  "finova-ai",
                                  event
                                )
                              }
                            >
                              <Plus size={15} />

                              <span>
                                Create pipeline
                              </span>
                            </button>

                          </div>


                          <div
                            className="project-card"
                            onClick={() =>
                              handleProjectClick(
                                "persona-ai"
                              )
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (
                                event.key === "Enter" ||
                                event.key === " "
                              ) {
                                handleProjectClick(
                                  "persona-ai"
                                );
                              }
                            }}
                          >

                            <div className="project-card-top">
                              <div className="project-created">
                                <CalendarDays size={12} />

                                <span>
                                  Created 5 Dec, 2026 • 04:12 PM
                                </span>
                              </div>

                              <button
                                type="button"
                                className="project-more-button"
                                onClick={(event) =>
                                  event.stopPropagation()
                                }
                              >
                                <MoreHorizontal size={15} />
                              </button>
                            </div>

                            <h3>
                              Persona AI
                            </h3>

                            <p>
                              Shipped personalized recommendation
                              engine with user behavior clustering.
                            </p>

                            <div className="pipelines-header">

                              <div className="pipelines-title">
                                <Settings size={14} />

                                <span>
                                  Pipelines
                                </span>

                                <span className="pipeline-count">
                                  3
                                </span>
                              </div>

                              <ChevronDown size={15} />

                            </div>

                            <div className="pipeline-row">
                              <div>
                                <CircleCheck size={14} />

                                <span>
                                  Frontend
                                </span>
                              </div>

                              <span className="status-success">
                                Success
                              </span>

                              <Eye size={14} />
                            </div>

                            <button
                              type="button"
                              className="create-pipeline-button"
                              onClick={(event) =>
                                handleCreatePipeline(
                                  "persona-ai",
                                  event
                                )
                              }
                            >
                              <Plus size={15} />

                              <span>
                                Create pipeline
                              </span>
                            </button>

                          </div>
                        </>
                      )}


                      {/* =================================================
                          CONFIGURE PIPELINES
                      ================================================= */}

                      {column.id === "configure" &&
                        columnProjects.length === 0 && (
                          <div className="empty-column">
                            <span>
                              No projects yet
                            </span>
                          </div>
                        )}

                    </>
                  ) : (
                    <div className="empty-column">
                      <span>No {column.title.toLowerCase()} projects</span>
                    </div>
                  )}

                </div>
              </section>
            );
          })}

        </div>
      </div>
    </div>
  );
};

export default Projects;
