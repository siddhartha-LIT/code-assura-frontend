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

import { useEffect, useRef, useState } from "react";
import { api } from "../../../api/client";
import { TERMINAL_STATUSES } from "../../../api/types";
import type { PipelineSummary, Run, RunLogRecord } from "../../../api/types";

import nexaLogo from "../../../assets/logo/nexalogo.svg";
import userIcon from "../../../assets/logo/1.png";
import settingsIcon from "../../../assets/logo/2.png";
import accountIcon from "../../../assets/logo/3.png";

import "./PipelineRunLayout.css";

type PipelineOption = PipelineSummary & {
  latestRunId?: string;
  defaultBranch?: string;
  configuredBranch?: string;
  repositoryId?: string;
};

const mergeIncrementalLogs = (
  snapshot: Run,
  records: RunLogRecord[],
): Run => {
  const byStep = new Map<string, RunLogRecord[]>();
  records.forEach((record) => {
    const entries = byStep.get(record.step_run_id) ?? [];
    entries.push(record);
    byStep.set(record.step_run_id, entries);
  });
  return {
    ...snapshot,
    stages: snapshot.stages.map((stage) => ({
      ...stage,
      steps: stage.steps.map((step) => {
        const entries = byStep.get(step.id) ?? [];
        return {
          ...step,
          log_entries: entries.sort(
            (left, right) =>
              (left.run_sequence ?? 0) - (right.run_sequence ?? 0),
          ),
          logs_truncated: false,
        };
      }),
    })),
  };
};

export interface PipelineRunOutletContext {
  run: Run | null;
  isLoadingRun: boolean;
  runError: string;
  runActionError: string;
  refreshRun: () => Promise<void>;
  runLogRecords: RunLogRecord[];
  selectLogScope: (stageRunId?: string, stepRunId?: string) => void;
  loadCompleteLogs: (stageRunId?: string, stepRunId?: string) => Promise<RunLogRecord[]>;
}

const PipelineRunLayout = () => {
  const { projectId, runId } = useParams();
  const navigate = useNavigate();
  const isCdFlowEnabled = false;

  const [isPipelineDropdownOpen, setIsPipelineDropdownOpen] =
    useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(true);
  const [run, setRun] = useState<Run | null>(null);
  const [currentPipeline, setCurrentPipeline] = useState<PipelineOption | null>(null);
  const [projectName, setProjectName] = useState("");
  const [pipelines, setPipelines] = useState<PipelineOption[]>([]);
  const [isLoadingRun, setIsLoadingRun] = useState(true);
  const [runError, setRunError] = useState("");
  const [runActionError, setRunActionError] = useState("");
  const [isStartingRun, setIsStartingRun] = useState(false);
  const [runLogRecords, setRunLogRecords] = useState<RunLogRecord[]>([]);
  const scopeCursors = useRef<Map<string, number>>(new Map());
  const scopeLogRecords = useRef<Map<string, Map<string, RunLogRecord>>>(new Map());
  const activeLogScope = useRef<{ stageRunId?: string; stepRunId?: string }>({});
  const pollInProgress = useRef(false);

  const scopeKey = (stageRunId?: string, stepRunId?: string) =>
    stepRunId ? `step:${stepRunId}` : stageRunId ? `stage:${stageRunId}` : "run";

  const recordsForScope = (stageRunId?: string, stepRunId?: string) =>
    [...(scopeLogRecords.current.get(scopeKey(stageRunId, stepRunId))?.values() ?? [])]
      .sort((left, right) => left.run_sequence - right.run_sequence);

  const fetchLogScope = async (
    id: string,
    stageRunId?: string,
    stepRunId?: string,
  ) => {
    const key = scopeKey(stageRunId, stepRunId);
    const records = scopeLogRecords.current.get(key) ?? new Map<string, RunLogRecord>();
    let hasMore: boolean;
    do {
      const cursor = scopeCursors.current.get(key) ?? 0;
      const page = await api.getRunLogs(id, cursor, 1_000, stepRunId, stageRunId);
      page.entries.forEach((entry) => records.set(entry.id, entry));
      scopeCursors.current.set(key, page.next_sequence);
      hasMore = page.has_more;
    } while (hasMore);
    scopeLogRecords.current.set(key, records);
    if (key === "run") setRunLogRecords(recordsForScope());
    return [...records.values()].sort(
      (left, right) => left.run_sequence - right.run_sequence,
    );
  };

  const fetchRunSnapshot = async (id: string) => {
    const snapshot = await api.getRun(id);
    await fetchLogScope(id);
    const selected = activeLogScope.current;
    if (selected.stageRunId || selected.stepRunId) {
      await fetchLogScope(id, selected.stageRunId, selected.stepRunId);
    }
    return mergeIncrementalLogs(snapshot, recordsForScope());
  };

  const updateRunWithLogs = async () => {
    if (!runId) return;
    const snapshot = await api.getRun(runId);
    setRun(mergeIncrementalLogs(snapshot, recordsForScope()));
  };

  const selectLogScope = (stageRunId?: string, stepRunId?: string) => {
    activeLogScope.current = { stageRunId, stepRunId };
    if (!runId) return;
    void fetchLogScope(runId, stageRunId, stepRunId)
      .then(updateRunWithLogs)
      .catch(() => undefined);
  };

  const loadCompleteLogs = async (stageRunId?: string, stepRunId?: string) => {
    if (!runId) return [];
    const key = scopeKey(stageRunId, stepRunId);
    scopeCursors.current.delete(key);
    scopeLogRecords.current.delete(key);
    const records = await fetchLogScope(runId, stageRunId, stepRunId);
    await updateRunWithLogs();
    return records;
  };

  const refreshRun = async () => {
    if (!runId) return;
    const latestRun = await fetchRunSnapshot(runId);
    setRun(latestRun);
    setRunError("");
  };

  useEffect(() => {
    if (!runId || !projectId) return;
    let active = true;
    scopeCursors.current.clear();
    scopeLogRecords.current.clear();
    activeLogScope.current = {};
    // Reset accumulated records when the route selects a different run.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRunLogRecords([]);
    setIsLoadingRun(true);
    setRunError("");

    const loadRunContext = async () => {
      const currentRun = await fetchRunSnapshot(runId);
      const [pipeline, project, projectPipelines] = await Promise.all([
        api.getPipeline(currentRun.pipeline_id),
        api.getProject(projectId),
        api.listPipelines(projectId),
      ]);
      const pipelineEntries = await Promise.all(projectPipelines.items.map(async (item) => {
        const [runs, repositories, triggers] = await Promise.all([
          api.listRuns(item.id, 0, 1),
          api.listRepositories(item.id, 0, 1),
          api.listTriggers(item.id, 0, 100),
        ]);
        return {
          ...item,
          latestRunId: runs.items[0]?.id,
          defaultBranch: repositories.items[0]?.default_branch,
          repositoryId: repositories.items[0]?.id,
          configuredBranch: triggers.find((trigger) => trigger.enabled)?.branch,
        };
      }));
      if (!active) return;
      setRun(currentRun);
      setCurrentPipeline(
        pipelineEntries.find((item) => item.id === pipeline.id) ?? pipeline,
      );
      setProjectName(project.name);
      setPipelines(pipelineEntries);
    };

    loadRunContext()
      .catch((error: unknown) => {
        if (active) setRunError(error instanceof Error ? error.message : "Unable to load this pipeline run.");
      })
      .finally(() => {
        if (active) setIsLoadingRun(false);
      });

    return () => { active = false; };
  }, [projectId, runId]);

  const activeRunId = run?.id;
  const activeRunStatus = run?.status;
  useEffect(() => {
    if (
      !activeRunId ||
      !activeRunStatus ||
      TERMINAL_STATUSES.includes(activeRunStatus)
    ) return;
    const interval = window.setInterval(() => {
      if (pollInProgress.current) return;
      pollInProgress.current = true;
      void fetchRunSnapshot(activeRunId)
        .then((latestRun) => {
          setRun(latestRun);
          if (TERMINAL_STATUSES.includes(latestRun.status)) {
            window.clearInterval(interval);
          }
        })
        .catch(() => {
          // Ignore transient polling failures; the next poll can recover.
        })
        .finally(() => { pollInProgress.current = false; });
    }, 1500);
    return () => window.clearInterval(interval);
  }, [activeRunId, activeRunStatus]);

  const startPipelineRun = async (pipeline: PipelineOption) => {
    if (!pipeline.repositoryId || isStartingRun) return;
    setIsStartingRun(true);
    setRunActionError("");
    try {
      const branch = pipeline.configuredBranch ?? pipeline.defaultBranch ?? (pipeline.id === currentPipeline?.id ? run?.source_branch : undefined);
      if (!branch) throw new Error("No repository branch is configured for this pipeline.");
      const createdRun = await api.startLocalRun(pipeline.id, pipeline.repositoryId, branch);
      setIsPipelineDropdownOpen(false);
      navigate(`/devops/projects/${projectId}/run/${createdRun.id}`);
    } catch (error) {
      setRunActionError(error instanceof Error ? error.message : "Unable to start a pipeline run.");
    } finally {
      setIsStartingRun(false);
    }
  };

  const handlePipelineSelect = (pipeline: PipelineOption) => {
    setIsPipelineDropdownOpen(false);
    if (pipeline.latestRunId) {
      navigate(`/devops/projects/${projectId}/run/${pipeline.latestRunId}`);
    } else {
      navigate(`/devops/projects/${projectId}`);
    }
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
              <span>{currentPipeline?.name ?? ""}</span>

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
                      pipeline.id === currentPipeline?.id
                        ? "pipeline-run-pipeline-option-active"
                        : ""
                    }`}
                    onClick={() =>
                      handlePipelineSelect(pipeline)
                    }
                  >
                    <span>{pipeline.name}</span>

                    {pipeline.id === currentPipeline?.id && (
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
            Run #{runId}
          </strong>
        </div>

        {/* Actions */}
        <div className="pipeline-run-subheader-actions">
          <span className="pipeline-run-updated">
            {run ? `Created ${new Date(run.created_at).toLocaleString()}` : ""}
          </span>

          <button
            type="button"
            className="pipeline-run-refresh-button"
            onClick={() => void refreshRun().catch((error: unknown) => setRunActionError(error instanceof Error ? error.message : "Unable to refresh this run."))}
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
            onClick={() => currentPipeline && void startPipelineRun(currentPipeline)}
            disabled={isLoadingRun || isStartingRun || !currentPipeline?.repositoryId}
          >
            <Play
              size={13}
              strokeWidth={2.2}
              fill="currentColor"
            />

            <span>{isStartingRun ? "Starting..." : "Run Pipeline"}</span>
          </button>
        </div>
        {runActionError && <p role="alert" className="pipeline-api-error">{runActionError}</p>}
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
            {runError ? <p role="alert">{runError}</p> : isLoadingRun ? <p>Loading run...</p> : <Outlet context={{ run, isLoadingRun, runError, runActionError, refreshRun, runLogRecords, selectLogScope, loadCompleteLogs }} />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default PipelineRunLayout;
