import {
  Bell,
  ChevronDown,
  CircleUserRound,
  HelpCircle,
  Menu,
  Plus,
  Settings,
  UsersRound,
  Workflow,
} from "lucide-react";

import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useState } from "react";

import nexaLogo from "../../assets/logo/nexalogo.png";

import "./DevOps.css";

const DevOpsLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId } = useParams();

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(false);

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
          (item: { id: number | string; name: string }) =>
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

    return projectNames[projectId] || "BI Platform project";
  };

  const getPageTitle = () => {
    if (location.pathname === "/devops/new-project") {
      return "Creating New Project";
    }

    if (location.pathname === "/devops/projects") {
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

  const projectName = getProjectName();

  return (
    <div className="devops-page">
      {/* TOP HEADER */}
      <header className="devops-header">
        <div className="header-left">

          {/* SIDEBAR TOGGLE */}
          <button
            type="button"
            className="sidebar-menu-button"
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
            onClick={() =>
              setIsSidebarCollapsed(
                (previousState) => !previousState
              )
            }
          >
            <Menu
              size={22}
              strokeWidth={1.8}
            />
          </button>

          <img
            src={nexaLogo}
            alt="Nexa"
            className="devops-logo"
          />

          <div className="header-divider" />

          <button
            type="button"
            className="workspace-selector"
          >
            <CircleUserRound
              size={17}
              strokeWidth={1.8}
              className="workspace-user-icon"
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
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="header-icon-button settings-button"
            aria-label="Settings"
          >
            <Settings
              size={29}
              strokeWidth={1.7}
            />

            <span className="notification-dot" />
          </button>

          <button
            type="button"
            className="header-icon-button profile-button"
            aria-label="Profile"
          >
            <CircleUserRound
              size={32}
              strokeWidth={1.6}
            />
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="devops-body">

        {/* SIDEBAR */}
        <aside
          className={`devops-sidebar ${
            isSidebarCollapsed
              ? "devops-sidebar-collapsed"
              : ""
          }`}
        >
          <nav className="sidebar-navigation">

            {/* New Project */}
            <button
              type="button"
              className={`sidebar-item ${
                location.pathname ===
                "/devops/new-project"
                  ? "sidebar-item-active"
                  : ""
              }`}
              onClick={() =>
                navigate("/devops/new-project")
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

            {/* Projects */}
            <button
              type="button"
              className={`sidebar-item ${
                location.pathname ===
                "/devops/projects"
                  ? "sidebar-item-active"
                  : ""
              }`}
              onClick={() =>
                navigate("/devops/projects")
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

            {/* People */}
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

            {/* Alerts */}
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

            {/* Help */}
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

        {/* MAIN AREA */}
        <main className="devops-main">
          <div className="account-bar">
            <span>
              Account: rajesh1357
            </span>

            {isAddPipelinePage ? (
              <>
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
            ) : (
              pageTitle && (
                <>
                  <span className="account-breadcrumb-separator">
                    &gt;
                  </span>

                  <strong>
                    {pageTitle}
                  </strong>
                </>
              )
            )}
          </div>

          <div className="devops-page-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default DevOpsLayout;