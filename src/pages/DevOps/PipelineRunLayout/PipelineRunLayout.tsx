import {
  Box,
  ChevronDown,
  ChevronRight,
  Home,
  Play,
  RefreshCw,
  Square,
} from "lucide-react";

import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { useEffect, useRef, useState } from "react";
import { api } from "../../../api/client";
import { TERMINAL_STATUSES } from "../../../api/types";
import type { ExecutionJob, PipelineSummary, Run, RunLogRecord } from "../../../api/types";

import userIcon from "../../../assets/logo/Profile1.svg";
import settingsIcon from "../../../assets/logo/Settings.svg";
import accountIcon from "../../../assets/logo/Profile2.svg";
import DevOpsNavigation from "../../../components/DevOpsNavigation/DevOpsNavigation";
import OrvionBrand from "../../../components/Brand/OrvionBrand";
import { readSidebarCollapsed, writeSidebarCollapsed } from "../../../components/DevOpsNavigation/sidebarPreferences";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";

import "./PipelineRunLayout.css";

type PipelineOption = PipelineSummary & {
  latestRunId?: string;
  defaultBranch?: string;
  configuredBranch?: string;
  repositoryId?: string;
};

const ACTIVE_EXECUTION_JOB_STATUSES = new Set<ExecutionJob["status"]>([
  "queued",
  "leased",
  "retry_wait",
  "cancel_requested",
]);

const CD_STAGE_IDS = new Set([
  "deployment_precheck",
  "migration_precheck",
  "run_migration_job",
  "migration_verification",
  "deploy_application",
  "revision_verification",
  "deployment_status_validation",
  "health_check",
  "approval_gate",
  "promotion_readiness",
]);

const deliveryState = (run: Run) => {
  const stages = run.stages.filter((stage) => CD_STAGE_IDS.has(stage.stage_definition_id));
  const started = stages.some((stage) => !["PENDING", "SKIPPED"].includes(stage.status));
  const active = stages.some((stage) => ["PENDING", "QUEUED", "RUNNING", "WAITING_APPROVAL"].includes(stage.status));
  return { started, active };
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
  const { projectId, pipelineId: routePipelineId, runId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [isPipelineDropdownOpen, setIsPipelineDropdownOpen] =
    useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] =
    useState(readSidebarCollapsed);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((previous) => {
      const next = !previous;
      writeSidebarCollapsed(next);
      return next;
    });
  };
  const [run, setRun] = useState<Run | null>(null);
  const [executionJob, setExecutionJob] = useState<ExecutionJob | null>(null);
  const [currentPipeline, setCurrentPipeline] = useState<PipelineOption | null>(null);
  const [projectName, setProjectName] = useState("");
  const [pipelines, setPipelines] = useState<PipelineOption[]>([]);
  const [isLoadingRun, setIsLoadingRun] = useState(true);
  const [runError, setRunError] = useState("");
  const [runActionError, setRunActionError] = useState("");
  const [isStartingRun, setIsStartingRun] = useState(false);
  const [isCancellingRun, setIsCancellingRun] = useState(false);
  const autoExecutionStarted = useRef(false);
  const [runLogRecords, setRunLogRecords] = useState<RunLogRecord[]>([]);
  const scopeCursors = useRef<Map<string, number>>(new Map());
  const scopeLogRecords = useRef<Map<string, Map<string, RunLogRecord>>>(new Map());
  const activeLogScope = useRef<{ stageRunId?: string; stepRunId?: string }>({});
  const pollInProgress = useRef(false);
  const deliveryHandoffDeadline = useRef(0);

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
    const [latestRun, latestJob] = await Promise.all([
      fetchRunSnapshot(runId),
      api.getRunExecutionJob(runId).catch(() => null),
    ]);
    setRun(latestRun);
    setExecutionJob(latestJob);
    setRunError("");
  };

  useEffect(() => {
    if (!runId || !projectId) return;
    let active = true;
    autoExecutionStarted.current = false;
    scopeCursors.current.clear();
    scopeLogRecords.current.clear();
    activeLogScope.current = {};
    deliveryHandoffDeadline.current = 0;
    // Reset accumulated records when the route selects a different run.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRunLogRecords([]);
    setExecutionJob(null);
    setIsLoadingRun(true);
    setRunError("");

    const loadRunContext = async () => {
      const currentRun = await fetchRunSnapshot(runId);
      const [pipeline, project, projectPipelines, currentJob] = await Promise.all([
        api.getPipeline(currentRun.pipeline_id),
        api.getProject(projectId),
        api.listPipelines(projectId),
        api.getRunExecutionJob(runId).catch(() => null),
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
      setExecutionJob(currentJob);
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

  useEffect(() => {
    const shouldAutoExecute = (location.state as { autoExecute?: boolean } | null)?.autoExecute;
    if (!shouldAutoExecute || !runId || run?.id !== runId || run.status !== "PENDING" || autoExecutionStarted.current) return;
    autoExecutionStarted.current = true;
    void api.executeRun(run.id).catch((error: unknown) => {
      setRunActionError(error instanceof Error ? error.message : "Unable to execute this run.");
    });
  }, [location.state, run, runId]);

  const activeRunId = run?.id;
  const activeRunStatus = run?.status;
  const activeRunTrigger = run?.trigger_type;
  const activeExecutionJobStatus = executionJob?.status;
  useEffect(() => {
    if (
      run &&
      run.trigger_type === "MANUAL_CICD" &&
      TERMINAL_STATUSES.includes(run.status) &&
      !deliveryState(run).started &&
      deliveryHandoffDeadline.current === 0
    ) {
      deliveryHandoffDeadline.current = Date.now() + 60_000;
    }
    const shouldPoll = (candidate: Run, jobStatus = activeExecutionJobStatus) => {
      if (jobStatus && ACTIVE_EXECUTION_JOB_STATUSES.has(jobStatus)) return true;
      if (!TERMINAL_STATUSES.includes(candidate.status)) return true;
      if (candidate.trigger_type !== "MANUAL_CICD") return false;
      const delivery = deliveryState(candidate);
      return delivery.active || (
        !delivery.started && Date.now() < deliveryHandoffDeadline.current
      );
    };
    if (
      !activeRunId ||
      !activeRunStatus ||
      !run ||
      !shouldPoll(run)
    ) return;
    const interval = window.setInterval(() => {
      if (pollInProgress.current) return;
      pollInProgress.current = true;
      void Promise.all([
        fetchRunSnapshot(activeRunId),
        api.getRunExecutionJob(activeRunId).catch(() => null),
      ])
        .then(([latestRun, latestJob]) => {
          setRun(latestRun);
          setExecutionJob(latestJob);
          if (!shouldPoll(latestRun, latestJob?.status)) {
            window.clearInterval(interval);
          }
        })
        .catch(() => {
          // Ignore transient polling failures; the next poll can recover.
        })
        .finally(() => { pollInProgress.current = false; });
    }, 1500);
    return () => window.clearInterval(interval);
  }, [activeExecutionJobStatus, activeRunId, activeRunStatus, activeRunTrigger, run]);

  const startPipelineRun = async (pipeline: PipelineOption) => {
    if (!pipeline.repositoryId || isStartingRun) return;
    setIsStartingRun(true);
    setRunActionError("");
    try {
      const branch = pipeline.configuredBranch ?? pipeline.defaultBranch ?? (pipeline.id === currentPipeline?.id ? run?.source_branch : undefined);
      if (!branch) throw new Error("No repository branch is configured for this pipeline.");
      const createdRun = await api.startLocalRun(pipeline.id, pipeline.repositoryId, branch);
      setIsPipelineDropdownOpen(false);
      navigate(`/devops/projects/${projectId}/pipelines/${pipeline.id}/runs/${createdRun.id}`);
    } catch (error) {
      setRunActionError(error instanceof Error ? error.message : "Unable to start a pipeline run.");
    } finally {
      setIsStartingRun(false);
    }
  };

  const cancelPipelineRun = async () => {
    if (!run || !executionJob || !ACTIVE_EXECUTION_JOB_STATUSES.has(executionJob.status) || isCancellingRun) return;
    setIsCancellingRun(true);
    setRunActionError("");
    try {
      await api.cancelExecutionJob(executionJob.id);
      await refreshRun();
    } catch (error) {
      setRunActionError(error instanceof Error ? error.message : "Unable to cancel this pipeline run.");
    } finally {
      setIsCancellingRun(false);
    }
  };

  const handlePipelineSelect = (pipeline: PipelineOption) => {
    setIsPipelineDropdownOpen(false);
    if (pipeline.latestRunId) {
      navigate(`/devops/projects/${projectId}/pipelines/${pipeline.id}/runs/${pipeline.latestRunId}`);
    } else {
      navigate(`/devops/projects/${projectId}/pipelines/${pipeline.id}`);
    }
  };

  const handleHomeClick = () => {
    navigate("/devops/projects");
  };
  return (
    <div className="pipeline-run-layout">
      {/* ================= HEADER ================= */}
      <header className="pipeline-run-header">
        <div className="pipeline-run-header-left">
          {/* Orvion AI brand */}
          <div className="pipeline-run-logo">
            <OrvionBrand />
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

          {run && (
            !TERMINAL_STATUSES.includes(run.status) ||
            (executionJob && ACTIVE_EXECUTION_JOB_STATUSES.has(executionJob.status))
          ) ? (
            <button
              type="button"
              className="pipeline-run-cancel-button"
              onClick={() => void cancelPipelineRun()}
              disabled={isCancellingRun}
            >
              <Square size={12} fill="currentColor" />
              <span>{isCancellingRun ? "Cancelling..." : "Cancel Pipeline"}</span>
            </button>
          ) : (
            <button
              type="button"
              className="pipeline-run-run-button"
              onClick={() => currentPipeline && void startPipelineRun(currentPipeline)}
              disabled={isLoadingRun || isStartingRun || !currentPipeline?.repositoryId}
            >
              <Play size={13} strokeWidth={2.2} fill="currentColor" />
              <span>{isStartingRun ? "Starting..." : "Run Pipeline"}</span>
            </button>
          )}
        </div>
        {runActionError && <p role="alert" className="pipeline-api-error">{runActionError}</p>}
      </div>

      {/* ================= BODY ================= */}
      <div className="pipeline-run-body">
        {/* ================= SIDEBAR ================= */}
        <DevOpsNavigation
          collapsed={isSidebarCollapsed}
          onToggle={toggleSidebar}
          projectId={projectId}
          pipelineId={routePipelineId ?? currentPipeline?.id}
          runId={runId}
        />

        {/* ================= CONTENT ================= */}
        <main className="pipeline-run-main">
          <div className="pipeline-run-content">
            {runError ? <p role="alert">{runError}</p> : isLoadingRun ? <PageLoadingSkeleton label="Loading pipeline run" /> : <Outlet context={{ run, isLoadingRun, runError, runActionError, refreshRun, runLogRecords, selectLogScope, loadCompleteLogs }} />}
          </div>
        </main>
      </div>
    </div>
  );
};

export default PipelineRunLayout;
