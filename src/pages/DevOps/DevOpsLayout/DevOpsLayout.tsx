import {
  Box,
  ChevronDown,
} from "lucide-react";

import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { useEffect, useState } from "react";

import userIcon from "../../../assets/logo/Profile1.svg";
import settingsIcon from "../../../assets/logo/Settings.svg";
import accountIcon from "../../../assets/logo/Profile2.svg";
import { api } from "../../../api/client";
import { useAuth } from "../../../auth/AuthContext";
import DevOpsNavigation from "../../../components/DevOpsNavigation/DevOpsNavigation";
import OrvionBrand from "../../../components/Brand/OrvionBrand";
import { readSidebarCollapsed, writeSidebarCollapsed } from "../../../components/DevOpsNavigation/sidebarPreferences";

import "../DevOps/DevOps.css";

const DevOpsLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const { projectId, pipelineId } = useParams();
  const [searchParams] = useSearchParams();

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(readSidebarCollapsed);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((previous) => {
      const next = !previous;
      writeSidebarCollapsed(next);
      return next;
    });
  };

  const [projectName, setProjectName] = useState("");
  const configurationState = location.state as { pipelineId?: string; pipelineName?: string } | null;
  const [configurationPipelineName, setConfigurationPipelineName] = useState(configurationState?.pipelineName ?? "");
  const configurationPipelineId = configurationState?.pipelineId;
  const organizationName = (auth.session?.organization?.display_name ?? "CodeAssura AI Internal").replace(/Orvion AI/gi, "CodeAssura AI");
  const userName = auth.session?.email ?? auth.session?.display_name ?? "Authenticated user";
  const roleName = auth.session?.roles[0]?.replaceAll("_", " ") ?? "member";

  useEffect(() => {
    if (!projectId) {
      // The project context is cleared when leaving a project route.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProjectName("");
      return;
    }

    let active = true;
    api.getProject(projectId)
      .then((project) => {
        if (active) setProjectName(project.name);
      })
      .catch(() => {
        if (active) setProjectName("");
      });

    return () => { active = false; };
  }, [projectId]);

  useEffect(() => {
    if (!location.pathname.includes("/configure") || !configurationPipelineId) return;

    let active = true;
    api.getPipeline(configurationPipelineId)
      .then((pipeline) => {
        if (active) setConfigurationPipelineName(pipeline.name);
      })
      .catch(() => undefined);

    return () => { active = false; };
  }, [configurationPipelineId, location.pathname]);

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

  /* =========================================================
     CONFIGURATION PAGE TITLE
  ========================================================= */

  const configurationTitle =
    configurationMode === "cd"
      ? "CD Configure"
      : "CI Configure";

  /* =========================================================
     BREADCRUMB
  ========================================================= */

  const renderBreadcrumb = () => {
    if (isConfigurationPage) {
      return (
        <>
          <span>
            {organizationName}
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

          {configurationPipelineName && (
            <>
              <span>{configurationPipelineName}</span>
              <span className="account-breadcrumb-separator">&gt;</span>
            </>
          )}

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
            {organizationName}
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
          {organizationName}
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

          {/* ORVION AI BRAND */}

          <OrvionBrand className="devops-logo-wrapper" />

          <div className="header-divider" />

          {/* WORKSPACE / ACCOUNT SELECTOR */}

          <button
            type="button"
            className="workspace-selector"
            onClick={() => navigate("/workspace")}
          >
            <img
              src={userIcon}
              alt="User"
              className="workspace-user-image"
            />

            <span className="workspace-email">
              {userName}
            </span>

            <span className="owner-badge">
              {roleName}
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

          {auth.can("organization:admin") && <button
            type="button"
            className="header-image-button settings-button"
            aria-label="Settings"
            onClick={() => navigate("/devops/settings")}
          >
            <img
              src={settingsIcon}
              alt="Settings"
              className="header-settings-image"
            />

          </button>}

          {/* ACCOUNT */}

          <button
            type="button"
            className="header-image-button profile-button"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => void auth.logout()}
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

        <DevOpsNavigation
          collapsed={isSidebarCollapsed}
          onToggle={toggleSidebar}
          projectId={projectId}
          pipelineId={pipelineId ?? configurationPipelineId}
        />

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
