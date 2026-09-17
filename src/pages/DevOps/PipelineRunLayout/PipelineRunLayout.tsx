import {
  AlertCircle,
  Bell,
  Building2,
  ChevronDown,
  CircleUserRound,
  Code2,
  FolderGit2,
  HelpCircle,
  LayoutDashboard,
  PlaySquare,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  UserRoundCog,
  Workflow,
} from "lucide-react";

import { Outlet, useLocation, useParams } from "react-router-dom";

import "./PipelineRunLayout.css";

const PipelineRunLayout = () => {
  const location = useLocation();
  const { projectId, runId } = useParams();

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
      "bi-platform": "BI Platform project",
    };

    return projectNames[String(projectId)] || "BI Platform project";
  };

  const projectName = getProjectName();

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

          <div className="pipeline-run-logo">
            <img
              src="/src/assets/logo/nexalogo.png"
              alt="Nexa"
            />
          </div>

          <div className="pipeline-run-workspace">
            <Building2 size={16} />

            <span>rajesh@lohiyai.com</span>

            <span className="pipeline-run-owner-badge">
              Owner
            </span>

            <ChevronDown size={15} />
          </div>

        </div>

        <div className="pipeline-run-header-right">

          <div className="pipeline-run-project-selector">
            <span>{projectName}</span>
            <ChevronDown size={15} />
          </div>

          <div className="pipeline-run-header-icon">
            <Settings size={18} />
            <span className="settings-dot" />
          </div>

          <CircleUserRound size={22} />

        </div>

      </header>


      {/* ================= BODY ================= */}
      <div className="pipeline-run-body">

        {/* ================= SIDEBAR ================= */}
        <aside className="pipeline-run-sidebar">

          <nav className="pipeline-run-sidebar-nav">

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
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </div>
                );
              })}

            </div>


            <div className="pipeline-run-divider" />


            {/* Project Settings */}
            <div className="pipeline-run-sidebar-item">
              <Settings size={18} />
              <span>Project Settings</span>
            </div>


            <div className="pipeline-run-divider" />


            {/* Account */}
            <div className="pipeline-run-sidebar-section">

              <div className="pipeline-run-sidebar-item">
                <UserRoundCog size={18} />
                <span>Account Settings</span>
              </div>

              <div className="pipeline-run-sidebar-item">
                <Building2 size={18} />
                <span>Organization Settings</span>
              </div>

            </div>


            <div className="pipeline-run-divider" />


            {/* Bottom navigation */}
            <div className="pipeline-run-sidebar-section">

              <div className="pipeline-run-sidebar-item">
                <Bell size={18} />
                <span>Alerts</span>

                <span className="pipeline-run-alert-count">
                  9+
                </span>
              </div>

              <div className="pipeline-run-sidebar-item">
                <HelpCircle size={18} />
                <span>Help</span>
              </div>

            </div>

          </nav>


          {/* ================= USER ================= */}
          <div className="pipeline-run-sidebar-user">

            <div className="pipeline-run-user-avatar">
              R
            </div>

            <div className="pipeline-run-user-info">
              <strong>Rajesh</strong>
              <span>Owner</span>
            </div>

            <ChevronDown size={16} />

          </div>

        </aside>


        {/* ================= CONTENT ================= */}
        <main className="pipeline-run-main">

          {/* Breadcrumb */}
          <div className="pipeline-run-breadcrumb">
            <span>Account: rajesh1357</span>
            <span>›</span>
            <span>{projectName}</span>
            <span>›</span>
            <strong>Run #{runId || "4569"}</strong>
          </div>

          <div className="pipeline-run-content">
            <Outlet />
          </div>

        </main>

      </div>

    </div>
  );
};

export default PipelineRunLayout;