import {
  Bell,
  Box,
  ChevronDown,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  UsersRound,
  Workflow,
} from "lucide-react";

import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { useState } from "react";

import nexaLogo from "../../../assets/logo/nexalogo.svg";
import userIcon from "../../../assets/logo/1.png";
import settingsIcon from "../../../assets/logo/2.png";
import accountIcon from "../../../assets/logo/3.png";

import "../DevOps/DevOps.css";

const DevOpsLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(true);

  /* =========================================================
     PROJECT NAME
  ========================================================= */

  const getProjectName = () => {
    if (!projectId) {
      return "";
    }

    // Projects created from the New Project screen
    const storedProjects =
      localStorage.getItem("devops-projects");

    if (storedProjects) {
      try {
        const projects = JSON.parse(storedProjects);

        const project = projects.find(
          (item: {
            id: number | string;
            name: string;
          }) =>
            String(item.id) === String(projectId)
        );

        if (project) {
          return project.name;
        }
      } catch (error) {
        console.error(
          "Unable to read project information:",
          error
        );
      }
    }

    // Existing projects displayed on the Projects screen
    const projectNames: Record<string, string> = {
      "pharmac-ai": "Pharmac AI",
      "outlet-ai": "Outlet AI",
      "finova-ai": "Finova AI",
      "persona-ai": "Persona AI",
    };

    return (
      projectNames[projectId] ||
      "BI Platform project"
    );
  };

  /* =========================================================
     PAGE TITLE
  ========================================================= */

  const getPageTitle = () => {
    if (
      location.pathname ===
      "/devops/new-project"
    ) {
      return "Creating New Project";
    }

    if (
      location.pathname ===
      "/devops/projects"
    ) {
      return "Projects";
    }

    if (
      location.pathname.includes("/projects/") &&
      location.pathname.endsWith("/add-pipeline")
    ) {
      return "New pipelines creating";
    }

    return "";
  };

  const pageTitle = getPageTitle();

  const isAddPipelinePage =
    location.pathname.includes("/add-pipeline");

  const isConfigurationPage =
    location.pathname.includes("/configure");

  const configurationMode =
    searchParams.get("mode") || "ci";

  const projectName = getProjectName();

  /* =========================================================
     CONFIGURATION PAGE TITLE
  ========================================================= */

  const configurationTitle =
    configurationMode === "cd"
      ? "CD Configuration"
      : "CI Configuration";

  /* =========================================================
     BREADCRUMB
  ========================================================= */

  const renderBreadcrumb = () => {
    if (isConfigurationPage) {
      return (
        <>
          <span>
            Account: rajesh1357
          </span>

          <span className="account-breadcrumb-separator">
            &gt;
          </span>

          <span>
            {projectName || "BI Platform project"}
          </span>

          <span className="account-breadcrumb-separator">
            &gt;
          </span>

          <strong>
            {configurationTitle}
          </strong>
        </>
      );
    }

    if (isAddPipelinePage) {
      return (
        <>
          <span>
            Account: rajesh1357
          </span>

          <span className="account-breadcrumb-separator">
            &gt;
          </span>

          <span>
            {projectName}
          </span>

          <span className="account-breadcrumb-separator">
            &gt;
          </span>

          <strong>
            {pageTitle}
          </strong>
        </>
      );
    }

    return (
      <>
        <span>
          Account: rajesh1357
        </span>

        {pageTitle && (
          <>
            <span className="account-breadcrumb-separator">
              &gt;
            </span>

            <strong>
              {pageTitle}
            </strong>
          </>
        )}
      </>
    );
  };

  return (
    <div className="devops-page">

      {/* =====================================================
          TOP HEADER
      ===================================================== */}

      <header className="devops-header">

        <div className="header-left">

          {/* NEXA LOGO */}

          <div className="devops-logo-wrapper">
            <img
              src={nexaLogo}
              alt="Nexa"
              className="devops-logo"
            />
          </div>

          <div className="header-divider" />

          {/* WORKSPACE / ACCOUNT SELECTOR */}

          <button
            type="button"
            className="workspace-selector"
          >
            <img
              src={userIcon}
              alt="User"
              className="workspace-user-image"
            />

            <span className="workspace-email">
              rajesh@lohiyai.com
            </span>

            <span className="owner-badge">
              Owner
            </span>

            <ChevronDown
              size={17}
              strokeWidth={2}
              className="workspace-chevron"
            />
          </button>

          {/* PROJECT SELECTOR */}

          {projectId && (
            <>
              <div className="header-divider project-header-divider" />

              <button
                type="button"
                className="project-selector"
              >
                <Box
                  size={18}
                  strokeWidth={2}
                  className="project-icon"
                />

                <span className="project-name">
                  {projectName}
                </span>

                <ChevronDown
                  size={17}
                  strokeWidth={2}
                  className="project-chevron"
                />
              </button>
            </>
          )}
        </div>

        {/* RIGHT HEADER ACTIONS */}

        <div className="header-actions">

          {/* SETTINGS */}

          <button
            type="button"
            className="header-image-button settings-button"
            aria-label="Settings"
          >
            <img
              src={settingsIcon}
              alt="Settings"
              className="header-settings-image"
            />

            <span className="notification-dot" />
          </button>

          {/* ACCOUNT */}

          <button
            type="button"
            className="header-image-button profile-button"
            aria-label="Account"
          >
            <img
              src={accountIcon}
              alt="Account"
              className="header-account-image"
            />
          </button>
        </div>
      </header>

      {/* =====================================================
          BODY
      ===================================================== */}

      <div className="devops-body">

        {/* ===================================================
            SIDEBAR
        =================================================== */}

        <aside
          className={`devops-sidebar ${
            isSidebarCollapsed
              ? "devops-sidebar-collapsed"
              : ""
          }`}
        >
          <nav className="sidebar-navigation">

            {/* SIDEBAR COLLAPSE */}
            <div className="sidebar-collapse-row">
              <button
                type="button"
                className="sidebar-collapse-button"
                onClick={() =>
                  setIsSidebarCollapsed((previousState) => !previousState)
                }
                aria-label={
                  isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
                title={
                  isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                }
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen size={19} strokeWidth={1.8} />
                ) : (
                  <PanelLeftClose size={19} strokeWidth={1.8} />
                )}
              </button>
            </div>

            {/* NEW PROJECT */}

            <button
              type="button"
              className={`sidebar-item ${
                location.pathname ===
                "/devops/new-project"
                  ? "sidebar-item-active"
                  : ""
              }`}
              onClick={() =>
                navigate(
                  "/devops/new-project"
                )
              }
              title={
                isSidebarCollapsed
                  ? "New Project"
                  : undefined
              }
            >
              <Plus
                size={19}
                strokeWidth={1.8}
              />

              {!isSidebarCollapsed && (
                <span>
                  New Project
                </span>
              )}
            </button>

            {/* PROJECTS */}

            <button
              type="button"
              className={`sidebar-item ${
                location.pathname ===
                "/devops/projects"
                  ? "sidebar-item-active"
                  : ""
              }`}
              onClick={() =>
                navigate(
                  "/devops/projects"
                )
              }
              title={
                isSidebarCollapsed
                  ? "Projects"
                  : undefined
              }
            >
              <Workflow
                size={19}
                strokeWidth={1.8}
              />

              {!isSidebarCollapsed && (
                <span>
                  Projects
                </span>
              )}
            </button>

            {/* PEOPLE */}

            <button
              type="button"
              className="sidebar-item"
              title={
                isSidebarCollapsed
                  ? "People"
                  : undefined
              }
            >
              <UsersRound
                size={19}
                strokeWidth={1.8}
              />

              {!isSidebarCollapsed && (
                <span>
                  People
                </span>
              )}
            </button>

            <div className="sidebar-divider" />

            {/* ALERTS */}

            <button
              type="button"
              className="sidebar-item alerts-item"
              title={
                isSidebarCollapsed
                  ? "Alerts"
                  : undefined
              }
            >
              <Bell
                size={18}
                strokeWidth={1.8}
              />

              {!isSidebarCollapsed && (
                <>
                  <span>
                    Alerts
                  </span>

                  <span className="alert-count">
                    9+
                  </span>
                </>
              )}

              {isSidebarCollapsed && (
                <span className="alert-count">
                  9+
                </span>
              )}
            </button>

            {/* HELP */}

            <button
              type="button"
              className="sidebar-item"
              title={
                isSidebarCollapsed
                  ? "Help"
                  : undefined
              }
            >
              <HelpCircle
                size={19}
                strokeWidth={1.8}
              />

              {!isSidebarCollapsed && (
                <span>
                  Help
                </span>
              )}
            </button>
          </nav>
        </aside>

        {/* ===================================================
            MAIN AREA
        =================================================== */}

        <main className="devops-main">

          {/* SECOND ROW / BREADCRUMB */}

          <div className="account-bar">
            {renderBreadcrumb()}
          </div>

          {/* PAGE CONTENT */}

          <div className="devops-page-content">
            <Outlet />
          </div>

        </main>
      </div>
    </div>
  );
};

export default DevOpsLayout;
