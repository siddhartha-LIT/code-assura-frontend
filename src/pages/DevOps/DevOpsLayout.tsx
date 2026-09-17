import {
  Bell,
  ChevronDown,
  CircleUserRound,
  HelpCircle,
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

import nexaLogo from "../../assets/logo/nexalogo.png";

import "./DevOps.css";

const DevOpsLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId } = useParams();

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
      location.pathname.includes(
        "/projects/"
      ) &&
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
      {/* =====================================================
          TOP HEADER
      ===================================================== */}
      <header className="devops-header">
        <div className="header-left">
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

      {/* =====================================================
          BODY
      ===================================================== */}
      <div className="devops-body">

        {/* =================================================
            SIDEBAR
        ================================================= */}
        <aside className="devops-sidebar">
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
            >
              <Plus
                size={19}
                strokeWidth={1.8}
              />

              <span>
                New Project
              </span>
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
            >
              <Workflow
                size={19}
                strokeWidth={1.8}
              />

              <span>
                Projects
              </span>
            </button>

            {/* People */}
            <button
              type="button"
              className="sidebar-item"
            >
              <UsersRound
                size={19}
                strokeWidth={1.8}
              />

              <span>
                People
              </span>
            </button>

            <div className="sidebar-divider" />

            {/* Alerts */}
            <button
              type="button"
              className="sidebar-item alerts-item"
            >
              <Bell
                size={18}
                strokeWidth={1.8}
              />

              <span>
                Alerts
              </span>

              <span className="alert-count">
                9+
              </span>
            </button>

            {/* Help */}
            <button
              type="button"
              className="sidebar-item"
            >
              <HelpCircle
                size={19}
                strokeWidth={1.8}
              />

              <span>
                Help
              </span>
            </button>
          </nav>
        </aside>

        {/* =================================================
            MAIN AREA
        ================================================= */}
        <main className="devops-main">

          {/* Account / Breadcrumb */}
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

          {/* Page Content */}
          <div className="devops-page-content">
            <Outlet />
          </div>

        </main>
      </div>
    </div>
  );
};

export default DevOpsLayout;