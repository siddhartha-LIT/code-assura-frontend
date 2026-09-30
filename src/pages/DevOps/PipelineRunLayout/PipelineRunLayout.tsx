import {
  AlertCircle,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  FolderGit2,
  HelpCircle,
  Home,
  LayoutDashboard,
  Play,
  PlaySquare,
  RefreshCw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRoundCog,
  Workflow,
} from "lucide-react";

import {
  Outlet,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useState } from "react";

import nexaLogo from "../../../assets/logo/nexalogo.svg";
import userIcon from "../../../assets/logo/1.png";
import settingsIcon from "../../../assets/logo/2.png";
import accountIcon from "../../../assets/logo/3.png";

import "./PipelineRunLayout.css";

interface Pipeline {
  id: string;
  name: string;
  runId: string;
}

const projectPipelines: Record<string, Pipeline[]> = {
  "pharmac-ai": [
    {
      id: "frontend",
      name: "Frontend",
      runId: "frontend-001",
    },
    {
      id: "backend-api",
      name: "Backend API",
      runId: "backend-api-001",
    },
    {
      id: "auth-service",
      name: "Auth Service",
      runId: "auth-service-001",
    },
    {
      id: "data-pipeline",
      name: "Data Pipeline",
      runId: "data-pipeline-001",
    },
    {
      id: "notification-service",
      name: "Notification Svc",
      runId: "notification-service-001",
    },
    {
      id: "user-interface",
      name: "User Interface",
      runId: "user-interface-001",
    },
  ],

  "outlet-ai": [
    {
      id: "frontend",
      name: "Frontend",
      runId: "frontend-001",
    },
    {
      id: "backend-api",
      name: "Backend API",
      runId: "backend-api-001",
    },
    {
      id: "auth-service",
      name: "Auth Service",
      runId: "auth-service-001",
    },
  ],

  "finova-ai": [
    {
      id: "frontend",
      name: "Frontend",
      runId: "frontend-001",
    },
    {
      id: "backend-api",
      name: "Backend API",
      runId: "backend-api-001",
    },
    {
      id: "data-pipeline",
      name: "Data Pipeline",
      runId: "data-pipeline-001",
    },
  ],

  "persona-ai": [
    {
      id: "frontend",
      name: "Frontend",
      runId: "frontend-001",
    },
    {
      id: "backend-api",
      name: "Backend API",
      runId: "backend-api-001",
    },
    {
      id: "auth-service",
      name: "Auth Service",
      runId: "auth-service-001",
    },
  ],

  "bi-platform": [
    {
      id: "frontend",
      name: "Frontend",
      runId: "frontend-001",
    },
    {
      id: "backend-api",
      name: "Backend API",
      runId: "backend-api-001",
    },
    {
      id: "auth-service",
      name: "Auth Service",
      runId: "auth-service-001",
    },
    {
      id: "data-pipeline",
      name: "Data Pipeline",
      runId: "data-pipeline-001",
    },
    {
      id: "notification-service",
      name: "Notification Svc",
      runId: "notification-service-001",
    },
    {
      id: "user-interface",
      name: "User Interface",
      runId: "user-interface-001",
    },
  ],
};

const PipelineRunLayout = () => {
  const { projectId, runId } = useParams();
  const navigate = useNavigate();
  const isCdFlowEnabled = false;

  const [isPipelineDropdownOpen, setIsPipelineDropdownOpen] =
    useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(true);

  const getProjectName = () => {
    const projects = JSON.parse(
      localStorage.getItem("devops-projects") || "[]"
    );

    const project = projects.find(
      (item: { id: number | string; name: string }) =>
        String(item.id) === String(projectId)
    );

    if (project) {
      return project.name;
    }

    const projectNames: Record<string, string> = {
      "pharmac-ai": "Pharmac AI",
      "outlet-ai": "Outlet AI",
      "finova-ai": "Finova AI",
      "persona-ai": "Persona AI",
      "bi-platform": "BI Platform",
    };

    return projectNames[String(projectId)] || "BI Platform";
  };

  const projectName = getProjectName();

  /*
   * Pipelines associated with the current project.
   */
  const pipelines =
    projectPipelines[String(projectId)] ||
    projectPipelines["bi-platform"];

  /*
   * Find the currently selected pipeline from the run ID.
   *
   * Example:
   * frontend-001
   * backend-api-001
   */
  const selectedPipeline =
    pipelines.find((pipeline) => pipeline.runId === runId) ||
    pipelines.find((pipeline) => pipeline.id === "backend-api") ||
    pipelines[0];

  const handlePipelineSelect = (pipeline: Pipeline) => {
    setIsPipelineDropdownOpen(false);

    navigate(
      `/devops/projects/${projectId}/run/${pipeline.runId}`
    );
  };

  const handleHomeClick = () => {
    navigate("/devops/projects");
  };
  const sidebarItems = [
    {
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      label: "Pipelines",
      icon: Workflow,
      active: true,
    },
    {
      label: "Execution",
      icon: PlaySquare,
    },
  ];

  const projectItems = [
    {
      label: "Builds",
      icon: SlidersHorizontal,
    },
    {
      label: "Feature Management",
      icon: Settings,
    },
    {
      label: "Security",
      icon: ShieldCheck,
    },
    {
      label: "AIDI Insights",
      icon: AlertCircle,
    },
    {
      label: "Code Repository",
      icon: FolderGit2,
    },
    {
      label: "Error Tracking",
      icon: AlertCircle,
    },
  ];

  return (
    <div className="pipeline-run-layout">
      {/* ================= HEADER ================= */}
      <header className="pipeline-run-header">
        <div className="pipeline-run-header-left">
          {/* Nexa logo */}
          <div className="pipeline-run-logo">
            <img
              src={nexaLogo}
              alt="Nexa"
            />
          </div>

          <div className="pipeline-run-header-divider" />

          {/* Account / Owner dropdown */}
          <button
            type="button"
            className="pipeline-run-account-selector"
          >
            <img
              src={userIcon}
              alt="User"
              className="pipeline-run-account-icon"
            />

            <span className="pipeline-run-account-email">
              rajesh@lohiyai.com
            </span>

            <span className="pipeline-run-owner-badge">
              Owner
            </span>

            <ChevronDown
              size={16}
              strokeWidth={2}
              className="pipeline-run-account-chevron"
            />
          </button>

          <div className="pipeline-run-header-divider pipeline-run-project-divider" />

          {/* Project / Platform dropdown */}
          <button
            type="button"
            className="pipeline-run-project-selector"
          >
            <Box
              size={17}
              strokeWidth={2}
              className="pipeline-run-project-icon"
            />

            <span>{projectName}</span>

            <ChevronDown
              size={16}
              strokeWidth={2}
            />
          </button>
        </div>

        <div className="pipeline-run-header-right">
          {/* Settings */}
          <button
            type="button"
            className="pipeline-run-header-icon"
            aria-label="Settings"
          >
            <img
              src={settingsIcon}
              alt="Settings"
              className="pipeline-run-settings-icon"
            />

            <span className="settings-dot" />
          </button>

          {/* Account */}
          <button
            type="button"
            className="pipeline-run-profile-button"
            aria-label="Account"
          >
            <img
              src={accountIcon}
              alt="Account"
              className="pipeline-run-profile-icon"
            />
          </button>
        </div>
      </header>

      {/* ================= SECOND HEADER ROW ================= */}
      <div className="pipeline-run-subheader">
        {/* Home */}
        <button
          type="button"
          className="pipeline-run-subheader-home"
          onClick={handleHomeClick}
          aria-label="Go to Projects"
          title="Projects"
        >
          <Home
            size={17}
            strokeWidth={2.4}
            fill="currentColor"
          />
        </button>

        {/* Divider */}
        <div className="pipeline-run-subheader-divider" />

        {/* Breadcrumb */}
        <div className="pipeline-run-subheader-breadcrumb">
          <span>Account: rajesh1357</span>

          <ChevronRight size={13} />

          <span>{projectName} project</span>

          <ChevronRight size={13} />

          {/* Pipeline dropdown */}
          <div className="pipeline-run-pipeline-dropdown">
            <button
              type="button"
              className="pipeline-run-pipeline-dropdown-button"
              onClick={() =>
                setIsPipelineDropdownOpen(
                  (previous) => !previous
                )
              }
            >
              <span>{selectedPipeline.name}</span>

              <ChevronDown
                size={13}
                strokeWidth={2}
              />
            </button>

            {isPipelineDropdownOpen && (
              <div className="pipeline-run-pipeline-menu">
                {pipelines.map((pipeline) => (
                  <button
                    key={pipeline.id}
                    type="button"
                    className={`pipeline-run-pipeline-option ${
                      pipeline.id === selectedPipeline.id
                        ? "pipeline-run-pipeline-option-active"
                        : ""
                    }`}
                    onClick={() =>
                      handlePipelineSelect(pipeline)
                    }
                  >
                    <span>{pipeline.name}</span>

                    {pipeline.id === selectedPipeline.id && (
                      <span className="pipeline-run-pipeline-check">
                        ✓
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ChevronRight size={13} />

          <strong>
            Run #{selectedPipeline.runId}
          </strong>
        </div>

        {/* Actions */}
        <div className="pipeline-run-subheader-actions">
          <span className="pipeline-run-updated">
            Updated 2m ago
          </span>

          <button
            type="button"
            className="pipeline-run-refresh-button"
          >
            <RefreshCw
              size={14}
              strokeWidth={2}
            />

            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="pipeline-run-run-button"
          >
            <Play
              size={13}
              strokeWidth={2.2}
              fill="currentColor"
            />

            <span>Run Pipeline</span>
          </button>
        </div>
      </div>

      {/* ================= BODY ================= */}
      <div className="pipeline-run-body">
        {/* ================= SIDEBAR ================= */}
        <aside
          className={`pipeline-run-sidebar ${
            isSidebarCollapsed
              ? "pipeline-run-sidebar-collapsed"
              : ""
          }`}
        >
          <nav className="pipeline-run-sidebar-nav">
            <div className="pipeline-run-sidebar-collapse-row">
              <button
                type="button"
                className="pipeline-run-sidebar-collapse-button"
                onClick={() =>
                  setIsSidebarCollapsed((previous) => !previous)
                }
                aria-label={
                  isSidebarCollapsed
                    ? "Expand sidebar"
                    : "Collapse sidebar"
                }
                title={
                  isSidebarCollapsed
                    ? "Expand sidebar"
                    : "Collapse sidebar"
                }
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen size={19} strokeWidth={1.8} />
                ) : (
                  <PanelLeftClose size={19} strokeWidth={1.8} />
                )}
              </button>
            </div>

            {/* Main navigation */}
            <div className="pipeline-run-sidebar-section">
              {sidebarItems.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className={`pipeline-run-sidebar-item ${
                      item.active
                        ? "pipeline-run-sidebar-item-active"
                        : ""
                    }`}
                    title={
                      isSidebarCollapsed
                        ? item.label
                        : undefined
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="pipeline-run-divider" />

            {/* Project navigation */}
            <div className="pipeline-run-sidebar-section">
              {projectItems.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="pipeline-run-sidebar-item"
                    title={
                      isSidebarCollapsed
                        ? item.label
                        : undefined
                    }
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="pipeline-run-divider" />

            {isCdFlowEnabled && (
              <>
                {/* CD Configure */}
                <button
                  type="button"
                  className="pipeline-run-sidebar-item pipeline-run-cd-configure-link"
                  onClick={() => {
                    navigate(
                      `/devops/projects/${projectId}/configure?mode=cd`
                    );
                  }}
                  title={
                    isSidebarCollapsed
                      ? "CD Configure"
                      : undefined
                  }
                >
                  <Settings size={18} />
                  <span>CD Configure</span>
                </button>

                <div className="pipeline-run-divider" />
              </>
            )}

            {/* Account */}
            <div className="pipeline-run-sidebar-section">
              <div
                className="pipeline-run-sidebar-item"
                title={
                  isSidebarCollapsed
                    ? "Account Settings"
                    : undefined
                }
              >
                <UserRoundCog size={18} />
                <span>Account Settings</span>
              </div>

              <div
                className="pipeline-run-sidebar-item"
                title={
                  isSidebarCollapsed
                    ? "Organization Settings"
                    : undefined
                }
              >
                <Box size={18} />
                <span>Organization Settings</span>
              </div>
            </div>

            <div className="pipeline-run-divider" />

            {/* Bottom navigation */}
            <div className="pipeline-run-sidebar-section">
              <div
                className="pipeline-run-sidebar-item pipeline-run-alert-item"
                title={
                  isSidebarCollapsed
                    ? "Alerts"
                    : undefined
                }
              >
                <Bell size={18} />
                <span>Alerts</span>

                <span className="pipeline-run-alert-count">
                  9+
                </span>
              </div>

              <div
                className="pipeline-run-sidebar-item"
                title={
                  isSidebarCollapsed
                    ? "Help"
                    : undefined
                }
              >
                <HelpCircle size={18} />
                <span>Help</span>
              </div>
            </div>
          </nav>
        </aside>

        {/* ================= CONTENT ================= */}
        <main className="pipeline-run-main">
          <div className="pipeline-run-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default PipelineRunLayout;
