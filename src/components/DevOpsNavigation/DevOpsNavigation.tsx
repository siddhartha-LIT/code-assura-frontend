import { useState } from "react";
import {
  Activity,
  Boxes,
  ChevronDown,
  Cloud,
  Database,
  FolderKanban,
  GitBranch,
  KeyRound,
  LayoutDashboard,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Rocket,
  ServerCog,
  Settings,
  ShieldCheck,
  UserCog,
  Workflow,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../auth/AuthContext";

import "./DevOpsNavigation.css";

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  projectId?: string;
  pipelineId?: string;
  runId?: string;
}

interface NavItem {
  label: string;
  path?: string;
  permission?: string;
  unavailableReason?: string;
  exact?: boolean;
}

interface NavEntry extends NavItem {
  icon: typeof Activity;
  items?: NavItem[];
}

interface NavSection {
  label: string;
  entries: NavEntry[];
}

const DevOpsNavigation = ({ collapsed, onToggle, projectId, pipelineId, runId }: Props) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { can } = useAuth();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Projects: true,
    "CI Pipelines": true,
    "Pipeline Workspace": true,
    "DevSecOps & Compliance": true,
  });

  const pipelineBase = projectId && pipelineId
    ? `/devops/projects/${projectId}/pipelines/${pipelineId}`
    : "";
  const projectPipelinePath = projectId ? `/devops/projects/${projectId}` : "/devops/projects";

  const sections: NavSection[] = [
    {
      label: "OVERVIEW",
      entries: [
        { label: "Dashboard", icon: LayoutDashboard, path: "/devops/dashboard", exact: true },
        {
          label: "Projects",
          icon: FolderKanban,
          items: [
            { label: "All Projects", path: "/devops/projects", permission: "project:read", exact: true },
            { label: "Create Project", path: "/devops/new-project", permission: "project:write", exact: true },
          ],
        },
      ],
    },
    ...(pipelineBase ? [{
      label: "SELECTED PIPELINE",
      entries: [{
        label: "Pipeline Workspace",
        icon: Workflow,
        items: [
          { label: "Overview", path: pipelineBase, permission: "pipeline:read", exact: true },
          { label: "CI Configuration", path: `${pipelineBase}/configure/ci`, permission: "pipeline:write" },
          { label: "CD Configuration", path: `${pipelineBase}/configure/cd`, permission: "pipeline:write" },
          { label: "Runs / Build History", path: `${pipelineBase}/runs`, permission: "run:read", exact: true },
          ...(runId ? [{
            label: "Current Run / Logs / Reports / Artifacts",
            path: `${pipelineBase}/runs/${runId}`,
            permission: "run:read",
          }] : []),
          { label: "Deployments", path: `${pipelineBase}/deployments` },
          { label: "Promotions & Approvals", path: `${pipelineBase}/promotions` },
        ],
      }],
    }] satisfies NavSection[] : []),
    {
      label: "DEVOPS",
      entries: [
        {
          label: "CI Pipelines",
          icon: Workflow,
          items: [
            { label: "Pipelines", path: projectPipelinePath, permission: "pipeline:read" },
            projectId
              ? { label: "Create Pipeline", path: `/devops/projects/${projectId}/add-pipeline`, permission: "pipeline:write" }
              : { label: "Create Pipeline", permission: "pipeline:write", unavailableReason: "Select a project first" },
            { label: "Runs / Build History", path: pipelineBase ? `${pipelineBase}/runs` : projectPipelinePath, permission: "run:read" },
          ],
        },
        {
          label: "CD Pipelines",
          icon: GitBranch,
          items: [
            pipelineBase
              ? { label: "CD Configurations", path: `${pipelineBase}/cd`, permission: "pipeline:read", exact: true }
              : { label: "CD Configurations", path: "/devops/cd/configurations", permission: "pipeline:read", exact: true },
            pipelineBase
              ? { label: "Deployment Environments", path: `${pipelineBase}/environments`, permission: "pipeline:read", exact: true }
              : { label: "Deployment Environments", path: "/devops/cd/environments", permission: "pipeline:read", exact: true },
            pipelineBase
              ? { label: "Deployment Strategies", path: `${pipelineBase}/strategies`, permission: "pipeline:read", exact: true }
              : { label: "Deployment Strategies", path: "/devops/cd/strategies", permission: "pipeline:read", exact: true },
          ],
        },
        { label: "Deployments", icon: Rocket, path: "/devops/deployments", exact: true },
        { label: "Approvals & Promotions", icon: PackageCheck, path: "/devops/releases", exact: true },
        { label: "Performance & Load Testing", icon: Boxes, path: "/devops/performance-testing", exact: true },
      ],
    },
    {
      label: "INFRASTRUCTURE",
      entries: [
        { label: "Cloud Resources", icon: Cloud, path: "/devops/infrastructure", exact: true },
        { label: "Execution Runners", icon: ServerCog, path: "/devops/execution-runners", permission: "pipeline:execute", exact: true },
        { label: "Registries & Databases", icon: Database, unavailableReason: "Resource inventory is not connected" },
      ],
    },
    {
      label: "INTEGRATIONS",
      entries: [
        { label: "Cloud Providers", icon: Cloud, path: "/devops/integrations/cloud-providers", permission: "cloud:read" },
        { label: "Source Control", icon: GitBranch, unavailableReason: "A shared source-control integration page is not available" },
        { label: "Tools & Services", icon: Plug, unavailableReason: "Tool integrations are not connected" },
      ],
    },
    {
      label: "OPERATIONS & SECURITY",
      entries: [
        {
          label: "Managed SRE",
          icon: Activity,
          items: [
            { label: "Application Health", path: "/devops/operations", exact: true },
            { label: "DORA Metrics", path: "/devops/assessment", exact: true },
            { label: "Risk Register", path: "/devops/risks", exact: true },
          ],
        },
        {
          label: "DevSecOps & Compliance",
          icon: ShieldCheck,
          items: [
            { label: "Security Overview", path: "/devops/security", permission: "security:read", exact: true },
            { label: "Security Findings", path: "/devops/security/findings", permission: "security:read", exact: true },
            { label: "Vulnerability Analytics", path: "/devops/security/analytics", permission: "security:read", exact: true },
            { label: "Policies & Gates", path: "/devops/security/policies", permission: "security:manage", exact: true },
            { label: "Risk Remediation", path: "/devops/security/remediation", permission: "security:manage", exact: true },
            { label: "Compliance Evidence", path: "/devops/security/compliance", permission: "security:read", exact: true },
            { label: "Security Audit History", path: "/devops/security/audit", permission: "security:read", exact: true },
          ],
        },
      ],
    },
    {
      label: "ADMINISTRATION",
      entries: [
        { label: "Organizations & Access", icon: UserCog, permission: "organization:admin", unavailableReason: "Organization administration is not available" },
        { label: "Secrets & Credentials", icon: KeyRound, permission: "organization:admin", unavailableReason: "Credential administration is not available" },
        { label: "Audit & Settings", icon: Settings, path: "/devops/settings", permission: "organization:admin", exact: true },
      ],
    },
  ];

  const permitted = (item: NavItem) => !item.permission || can(item.permission);
  const visibleSections = sections
    .map((section) => ({
      ...section,
      entries: section.entries
        .filter(permitted)
        .map((entry) => ({ ...entry, items: entry.items?.filter(permitted) }))
        .filter((entry) => !entry.items || entry.items.length > 0),
    }))
    .filter((section) => section.entries.length > 0);

  const itemActive = (item: NavItem) => Boolean(item.path) && (
    item.exact
      ? location.pathname === item.path
      : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
  );

  const activateEntry = (entry: NavEntry) => {
    if (entry.unavailableReason) return;
    if (!entry.items) {
      if (entry.path) navigate(entry.path);
      return;
    }
    if (collapsed) {
      const destination = entry.items.find((item) => item.path && !item.unavailableReason)?.path;
      if (destination) navigate(destination);
      return;
    }
    setOpenGroups((current) => ({ ...current, [entry.label]: !(current[entry.label] ?? false) }));
  };

  return (
    <aside className={`enterprise-nav ${collapsed ? "collapsed" : ""}`}>
      <div className="enterprise-nav-toggle">
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
        >
          {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
      </div>

      <nav aria-label="Orvion AI navigation">
        {visibleSections.map((section) => (
          <section className="enterprise-nav-section" key={section.label} aria-labelledby={`nav-${section.label.replaceAll(" ", "-").toLowerCase()}`}>
            {!collapsed && <p id={`nav-${section.label.replaceAll(" ", "-").toLowerCase()}`}>{section.label}</p>}
            {section.entries.map((entry) => {
              const Icon = entry.icon;
              const open = openGroups[entry.label] ?? false;
              const groupActive = entry.items?.some(itemActive) ?? itemActive(entry);
              const disabled = Boolean(entry.unavailableReason);
              return (
                <div className={`enterprise-nav-entry ${entry.items ? "enterprise-nav-group" : ""}`} key={entry.label}>
                  <button
                    type="button"
                    className={`${groupActive ? "active" : ""} ${disabled ? "unavailable" : ""}`}
                    onClick={() => activateEntry(entry)}
                    disabled={disabled}
                    aria-expanded={entry.items ? open : undefined}
                    title={collapsed ? entry.unavailableReason ?? entry.label : entry.unavailableReason}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {!collapsed && <span>{entry.label}</span>}
                    {!collapsed && disabled && <small>Unavailable</small>}
                    {!collapsed && entry.items && <ChevronDown className={open ? "open" : ""} size={14} aria-hidden="true" />}
                  </button>

                  {!collapsed && entry.items && open && (
                    <div className="enterprise-nav-children">
                      {entry.items.map((item) => {
                        const itemDisabled = Boolean(item.unavailableReason);
                        return (
                          <button
                            type="button"
                            className={`${itemActive(item) ? "active" : ""} ${itemDisabled ? "unavailable" : ""}`}
                            key={`${item.path ?? "unavailable"}-${item.label}`}
                            onClick={() => item.path && navigate(item.path)}
                            disabled={itemDisabled}
                            title={item.unavailableReason}
                          >
                            <span>{item.label}</span>
                            {itemDisabled && <small>Unavailable</small>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </nav>
    </aside>
  );
};

export default DevOpsNavigation;
