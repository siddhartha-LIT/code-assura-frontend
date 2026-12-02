import { useEffect, useState } from "react";
import type React from "react";
import {
  CalendarDays,
  ChevronDown,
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

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

interface ProjectColumn {
  id: ColumnId;
  title: string;
}

const defaultColumns: ProjectColumn[] = [
  {
    id: "failed",
    title: "Project status: Failed",
  },
  {
    id: "success",
    title: "Project status: Success",
  },
  {
    id: "configure",
    title: "Pipeline setup needed",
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
              Created {formatDate(project.created_at)}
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
          <button className="pipeline-row" type="button" key={pipeline.id} onClick={(event) => { event.stopPropagation(); navigate(`/devops/projects/${project.id}/pipelines/${pipeline.id}`); }}>
            <div><Settings size={14} /><span>{pipeline.name}</span></div>
            <span className={pipeline.current_config_version_id ? "status-success" : "status-failed"}>
              {pipeline.current_config_version_id ? "CI configured" : "CI setup needed"}
            </span>
            <Eye size={14} aria-hidden="true" />
          </button>
        ))}

        <div className="project-card-actions">
          <button type="button" onClick={(event) => { event.stopPropagation(); navigate(`/devops/projects/${project.id}`); }}>View Project</button>
          <button type="button" onClick={(event) => { event.stopPropagation(); navigate(`/devops/projects/${project.id}#pipelines`); }}>View Pipelines</button>
          <button type="button" className="primary" onClick={(event) => handleCreatePipeline(project.id, event)}><Plus size={13} /> Create Pipeline</button>
        </div>
      </div>
    );
  };

  /* =========================================================
     NO PROJECTS
  ========================================================= */

  if (isLoading) {
    return (
      <div className="projects-page projects-loading" aria-busy="true" aria-live="polite">
        <span className="projects-loading-sr">Loading projects</span>
        <div className="projects-content">
          <div className="projects-loading-grid" aria-hidden="true">
            {["failed", "success", "configure"].map((tone, column) => (
              <section className={`projects-loading-column projects-loading-column--${tone}`} key={tone}>
                <div className="projects-loading-column__header">
                  <span className="projects-loading-shimmer projects-loading-dot" />
                  <span className="projects-loading-shimmer projects-loading-line projects-loading-line--column" />
                  <span className="projects-loading-shimmer projects-loading-count" />
                </div>
                {Array.from({ length: column === 1 ? 1 : 2 }).map((_, card) => (
                  <article className="projects-loading-card" key={card}>
                    <div className="projects-loading-card__meta">
                      <span className="projects-loading-shimmer projects-loading-line projects-loading-line--date" />
                      <span className="projects-loading-shimmer projects-loading-menu" />
                    </div>
                    <span className="projects-loading-shimmer projects-loading-line projects-loading-line--title" />
                    <span className="projects-loading-shimmer projects-loading-line projects-loading-line--description" />
                    <div className="projects-loading-pipelines">
                      <span className="projects-loading-shimmer projects-loading-icon" />
                      <span className="projects-loading-shimmer projects-loading-line projects-loading-line--pipeline" />
                    </div>
                    <div className="projects-loading-actions">
                      <span className="projects-loading-shimmer" />
                      <span className="projects-loading-shimmer" />
                      <span className="projects-loading-shimmer" />
                    </div>
                  </article>
                ))}
              </section>
            ))}
          </div>
        </div>
      </div>
    );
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
                    columnProjects.map((project) => renderProjectCard(project))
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
