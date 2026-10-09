import {
  Box,
  Check,
  Circle,
  CircleX,
  Clock3,
  Copy,
  Download,
  RefreshCw,
  Search,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Layers3,
  Hourglass,
  MoreHorizontal,
  Package,
  Settings,
  ShieldCheck,
  TestTube2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { api } from "../../../api/client";
import type { ExecutionStatus, ResolvedDefinition, StageRun, StepRun } from "../../../api/types";
import type { PipelineRunOutletContext } from "../PipelineRunLayout/PipelineRunLayout";

import runningStepGif from "../../../assets/pipeline/running-step.gif";
import completedStagePng from "../../../assets/pipeline/completed-stage.png";

import "./PipelineRun.css";

type StepStatus = "passed" | "running" | "pending" | "failed";

interface PipelineStep {
  name: string;
  status: StepStatus;
  duration: string;
  stdout?: string;
  stderr?: string;
  command?: string[] | null;
  startedAt?: string | null;
}

interface PipelineStage {
  id?: string;
  name: string;
  completed: number;
  total: number;
  status: "Passed" | "Running" | "Pending" | "Failed";
  duration: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  steps: PipelineStep[];
}

const cdStages: PipelineStage[] = [
  {
    name: "DEV",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "04m 12s",
    icon: GitBranch,
    steps: [
      { name: "Update DEV GitOps", status: "passed", duration: "0m 38s" },
      { name: "Argo CD sync", status: "passed", duration: "1m 05s" },
      { name: "Deploy to cluster", status: "passed", duration: "1m 12s" },
      { name: "Health check", status: "passed", duration: "0m 44s" },
      { name: "Health check", status: "passed", duration: "0m 33s" },
    ],
  },
  {
    name: "DEV GATE",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "04m 12s",
    icon: ShieldCheck,
    steps: [
      { name: "Deployment passed", status: "passed", duration: "0m 38s" },
      { name: "Health passed", status: "passed", duration: "1m 05s" },
      { name: "Smoke tests passed", status: "passed", duration: "1m 12s" },
      { name: "Promote to QA", status: "passed", duration: "0m 44s" },
      { name: "Trigger identified", status: "passed", duration: "0m 33s" },
    ],
  },
  {
    name: "QA",
    completed: 3,
    total: 5,
    status: "Running",
    duration: "02m 47s",
    icon: TestTube2,
    steps: [
      { name: "Deploy to QA", status: "passed", duration: "0m 38s" },
      { name: "Run regression tests", status: "passed", duration: "1m 05s" },
      { name: "Security scan", status: "running", duration: "0m 12s" },
      { name: "Generate report", status: "pending", duration: "" },
      { name: "Trigger prod gate", status: "pending", duration: "" },
    ],
  },
  {
    name: "QA GATE",
    completed: 2,
    total: 5,
    status: "Failed",
    duration: "01m 32s",
    icon: CircleX,
    steps: [
      { name: "QA sign-off", status: "passed", duration: "0m 38s" },
      { name: "Critical defects = 0", status: "passed", duration: "1m 05s" },
      { name: "Promote to UAT", status: "failed", duration: "1m 12s" },
      { name: "Rollback readiness", status: "pending", duration: "" },
      { name: "Evidence captured", status: "pending", duration: "" },
    ],
  },
  {
    name: "UAT / PRE-PROD",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: Layers3,
    steps: [
      { name: "Promote same digest", status: "pending", duration: "" },
      { name: "GitOps deployment", status: "pending", duration: "" },
      { name: "Business validation", status: "pending", duration: "" },
      { name: "Performance validation", status: "pending", duration: "" },
      { name: "Operational readiness", status: "pending", duration: "" },
    ],
  },
  {
    name: "PROD GATE",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: ShieldCheck,
    steps: [
      { name: "Risk evaluation", status: "pending", duration: "" },
      { name: "Approval", status: "pending", duration: "" },
      { name: "Rollback ready", status: "pending", duration: "" },
      { name: "Release authorized", status: "pending", duration: "" },
      { name: "Operational readiness", status: "pending", duration: "" },
    ],
  },
  {
    name: "PRODUCTION",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: Box,
    steps: [
      { name: "Promote same digest", status: "pending", duration: "" },
      { name: "Argo CD sync", status: "pending", duration: "" },
      { name: "Rolling / Canary deployment", status: "pending", duration: "" },
      { name: "Health validation", status: "pending", duration: "" },
      { name: "Production smoke test", status: "pending", duration: "" },
    ],
  },
];

const getStageStatusClass = (status: PipelineStage["status"]) => {
  switch (status) {
    case "Passed":
      return "passed";
    case "Running":
      return "running";
    case "Failed":
      return "failed";
    default:
      return "pending";
  }
};


const getStageId = (stage: PipelineStage) => stage.id ?? stage.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const getStatus = (status: ExecutionStatus): PipelineStage["status"] => {
  if (status === "PASSED") return "Passed";
  if (status === "RUNNING") return "Running";
  if (status === "PENDING" || status === "QUEUED" || status === "WAITING_APPROVAL") return "Pending";
  return "Failed";
};

const formatDuration = (durationSeconds: number) => {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = Math.floor(durationSeconds % 60);
  return `${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
};

const getRunStageIcon = (name: string): PipelineStage["icon"] => {
  const upperName = name.toUpperCase();
  if (upperName.includes("TEST")) return TestTube2;
  if (upperName.includes("SECURITY")) return ShieldCheck;
  if (upperName.includes("PACKAGE") || upperName.includes("BUILD")) return Package;
  if (upperName.includes("DEPLOY")) return Box;
  return FileCode2;
};

const mapStep = (step: StepRun): PipelineStep => ({
  name: step.name,
  status: getStatus(step.status).toLowerCase() as StepStatus,
  duration: step.duration_seconds == null ? "" : formatDuration(step.duration_seconds),
  stdout: step.stdout,
  stderr: step.stderr,
  command: step.command,
  startedAt: step.started_at,
});

const mapStage = (stage: StageRun): PipelineStage => ({
  id: stage.stage_definition_id,
  name: stage.name,
  completed: stage.counters.completed_steps,
  total: stage.counters.total_steps,
  status: getStatus(stage.status),
  duration: stage.steps.reduce((total, step) => total + (step.duration_seconds ?? 0), 0)
    ? formatDuration(stage.steps.reduce((total, step) => total + (step.duration_seconds ?? 0), 0))
    : "",
  icon: getRunStageIcon(stage.name),
  steps: stage.steps.map(mapStep),
});

const getStageEnvironment = (run: NonNullable<PipelineRunOutletContext["run"]>) => [
  ["Branch", run.source_branch ?? "—"],
  ["Commit", run.source_commit ?? "—"],
  ["Trigger", run.trigger_type ?? "—"],
  ["Triggered by", run.triggered_by ?? "—"],
];

const getStageLogRows = (stage: PipelineStage) => stage.steps.flatMap((step) => {
  const timestamp = step.startedAt ? new Date(step.startedAt).toLocaleTimeString() : "—";
  const stdout = (step.stdout ?? "").split(/\r?\n/).filter(Boolean).map((message) => ({ message, level: "INFO" }));
  const stderr = (step.stderr ?? "").split(/\r?\n/).filter(Boolean).map((message) => ({ message, level: "ERROR" }));
  return [...stdout, ...stderr].map((entry) => ({ ...entry, timestamp, stepName: step.name }));
});

const getStageReport = (stage: PipelineStage) => {
  const failedStep = stage.steps.find((step) => step.status === "failed");
  const runningStep = stage.steps.find((step) => step.status === "running");

  return {
    result: stage.status,
    progress: `${stage.completed}/${stage.total}`,
    duration: stage.duration || "—",
    summary: failedStep
      ? `${failedStep.name} failed. Processing stopped and remaining steps were not executed.`
      : runningStep
        ? `${runningStep.name} is currently running. Remaining steps are waiting.`
        : stage.status === "Pending"
          ? "This stage is waiting for the previous stage or required approval."
          : "All stage checks completed successfully.",
  };
};

const PipelineRun = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("logs");
  const [resolvedDefinition, setResolvedDefinition] = useState<ResolvedDefinition | null>(null);
  const { run, runError, isLoadingRun, runActionError } = useOutletContext<PipelineRunOutletContext>();
  const isCdFlowEnabled = false;
  const stages = useMemo(() => run?.stages.map(mapStage) ?? [], [run]);
  useEffect(() => {
    if (!run) return;
    void api.getResolvedDefinition(run.config_version_id)
      .then(setResolvedDefinition)
      .catch(() => setResolvedDefinition(null));
  }, [run?.config_version_id]);
  const stageGroups = useMemo(() => {
    const groups = resolvedDefinition?.groups ?? [];
    if (!groups.length) return [{ id: "pipeline", name: "Pipeline", stages }];
    const byId = new Map(stages.map((stage) => [stage.id, stage]));
    return groups
      .slice()
      .sort((left, right) => left.order - right.order)
      .map((group) => ({
        id: group.group_id,
        name: group.name,
        stages: group.stages
          .slice()
          .sort((left, right) => left.order - right.order)
          .map((stage) => byId.get(stage.stage_id))
          .filter((stage): stage is PipelineStage => Boolean(stage)),
      }))
      .filter((group) => group.stages.length > 0);
  }, [resolvedDefinition, stages]);
  const allStages = [...stages, ...cdStages];

  const selectedStageId = searchParams.get("stage");
  const selectedStage = allStages.find(
    (stage) =>
      (isCdFlowEnabled || stages.includes(stage)) &&
      getStageId(stage) === selectedStageId,
  );

  const selectedStageIsCd = selectedStage
    ? cdStages.some((stage) => getStageId(stage) === getStageId(selectedStage))
    : false;

  const ciCompleted = stages.every((stage) => stage.status === "Passed");
  if (!run) {
    return <div className="pipeline-run-page"><p role={runError ? "alert" : undefined}>{runError || (isLoadingRun ? "Loading run..." : "Run data is unavailable.")}</p></div>;
  }

  const runDurationSeconds = run.stages.reduce(
    (total, stage) => total + stage.steps.reduce((stepTotal, step) => stepTotal + (step.duration_seconds ?? 0), 0),
    0,
  );
  const runLogEntries = stages.flatMap((stage) => stage.steps.flatMap((step) => [
    ...(step.command?.length ? [{ kind: "command", text: step.command.join(" "), stepName: step.name }] : []),
    ...(step.stdout ?? "").split(/\r?\n/).filter(Boolean).map((text) => ({ kind: "output", text, stepName: step.name })),
    ...(step.stderr ?? "").split(/\r?\n/).filter(Boolean).map((text) => ({ kind: "error", text, stepName: step.name })),
  ]));

  const selectStage = (stage: PipelineStage) => {
    setActiveTab("logs");
    setSearchParams({ stage: getStageId(stage) });
  };

  const clearStageSelection = () => {
    setSearchParams({});
    setActiveTab("logs");
  };

  const renderStage = (
    stage: PipelineStage,
    index: number,
    stageList: PipelineStage[],
    compact = false,
  ) => {
    const StageIcon = stage.icon;
    const statusClass = getStageStatusClass(stage.status);

    return (
      <div
        className={`pipeline-stage-wrapper ${
          compact ? "pipeline-stage-wrapper-compact" : ""
        }`}
        key={stage.name}
      >
        <div
          role="button"
          tabIndex={0}
          onClick={() => selectStage(stage)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              selectStage(stage);
            }
          }}
          className={`pipeline-stage-card pipeline-stage-${statusClass} ${
            compact ? "pipeline-stage-card-compact" : ""
          } ${
            selectedStageId === getStageId(stage)
              ? "pipeline-stage-card-selected"
              : ""
          }`}
        >
          <div className="pipeline-stage-status-circle">
            {stage.status === "Passed" && (
              <img
                src={completedStagePng}
                alt=""
                className="pipeline-stage-status-image"
              />
            )}

            {stage.status === "Running" && <RunningStageIcon />}

            {stage.status === "Failed" && <FailedStageIcon />}

            {stage.status === "Pending" && (
              <span className="pipeline-stage-pending-icon">
                <Hourglass size={24} strokeWidth={1.7} />
              </span>
            )}
          </div>


          <div className="pipeline-stage-header">
            <div className="pipeline-stage-name">
              <StageIcon size={18} strokeWidth={1.8} />
              <strong>{stage.name}</strong>
            </div>

            <span className="pipeline-stage-count">
              {stage.completed}/{stage.total}
            </span>
          </div>

          <div className="pipeline-stage-summary">
            <span className={`pipeline-stage-status ${statusClass}`}>
              <span className="status-small-dot" />
              {stage.status}
            </span>

            {stage.duration && (
              <span className="pipeline-stage-duration">
                <Clock3 size={11} />
                {stage.duration}
              </span>
            )}
          </div>

          <div className="pipeline-stage-steps">
            {stage.steps.map((step) => (
              <div className="pipeline-stage-step" key={step.name}>
                <div className="pipeline-step-indicator">
                  {step.status === "passed" && (
                    <span className="step-passed">
                      <Check size={9} strokeWidth={3} />
                    </span>
                  )}

                  {step.status === "running" && (
                    <span className="step-running">
                      <img
                        src={runningStepGif}
                        alt=""
                        className="pipeline-step-running-gif"
                      />
                    </span>
                  )}

                  {step.status === "failed" && (
                    <span className="step-failed">
                      <CircleX size={12} strokeWidth={2.5} />
                    </span>
                  )}

                  {step.status === "pending" && (
                    <Circle size={11} strokeWidth={1.5} />
                  )}
                </div>

                <span
                  className={`pipeline-step-name ${
                    step.status === "running"
                      ? "pipeline-step-name-running"
                      : step.status === "failed"
                        ? "pipeline-step-name-failed"
                        : ""
                  }`}
                >
                  {step.name}
                </span>

                {step.duration && (
                  <span className="pipeline-step-duration">
                    ({step.duration})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {index < stageList.length - 1 && (
          <div className="pipeline-stage-flow-arrow" />
        )}

        {!compact && (
          <button
            type="button"
            className={`pipeline-stage-view-all ${
              stage.status === "Pending" ? "disabled" : ""
            }`}
            disabled={stage.status === "Pending"}
            onClick={(event) => {
              event.stopPropagation();
              selectStage(stage);
            }}
          >
          <Layers3 size={13} />
          View all
            <span className="view-all-arrow">›</span>
          </button>
        )}
      </div>
    );
  };



  const renderStageDetails = (stage: PipelineStage) => {
    const StageIcon = stage.icon;
    const report = getStageReport(stage);
    const artifacts: string[] = [];
    const environment = getStageEnvironment(run);
    const logRows = getStageLogRows(stage);

    return (
      <section className="pipeline-stage-details">
        <div className="pipeline-stage-details-summary">
          <div className="stage-details-summary-header">
            <div className={`stage-details-main-icon stage-details-${getStageStatusClass(stage.status)}`}>
              <StageIcon size={25} strokeWidth={1.8} />
            </div>

            <div className="stage-details-title-block">
              <div className="stage-details-title-row">
                <h2>{stage.name}</h2>
                <span className="stage-details-count">
                  {stage.completed}/{stage.total}
                </span>
              </div>
              <p>
                {stage.status === "Passed"
                  ? "Stage completed successfully."
                  : stage.status === "Running"
                    ? "Stage is currently running..."
                    : stage.status === "Failed"
                      ? "Stage stopped after a failed step."
                      : "Stage is waiting to run."}
              </p>
            </div>
          </div>

          <div className={`stage-details-status ${getStageStatusClass(stage.status)}`}>
            <span className="status-small-dot" />
            <span>{stage.status}</span>
            <strong>{stage.duration || "—"}</strong>
          </div>

          <div className="stage-details-step-list">
            {stage.steps.map((step) => (
              <div className="stage-details-step" key={step.name}>
                <div className="stage-details-step-icon">
                  {step.status === "passed" && (
                    <span className="step-passed">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}

                  {step.status === "running" && (
                    <span className="step-running">
                      <img
                        src={runningStepGif}
                        alt=""
                        className="pipeline-step-running-gif"
                      />
                    </span>
                  )}

                  {step.status === "failed" && (
                    <span className="step-failed">
                      <CircleX size={12} strokeWidth={2.5} />
                    </span>
                  )}

                  {step.status === "pending" && (
                    <Circle size={11} strokeWidth={1.5} />
                  )}
                </div>

                <span
                  className={
                    step.status === "failed"
                      ? "stage-details-step-name stage-details-step-failed"
                      : step.status === "running"
                        ? "stage-details-step-name stage-details-step-running"
                        : "stage-details-step-name"
                  }
                >
                  {step.name}
                </span>

                <span className="stage-details-step-duration">
                  {step.duration ? `(${step.duration})` : "(—)"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pipeline-stage-details-content">
          <div className="stage-details-tabs-row">
            <div className="stage-details-tabs">
              {["logs", "artifacts", "report", "environment"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={activeTab === tab ? "active" : ""}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === "logs"
                    ? "Logs"
                    : tab === "artifacts"
                      ? "Artifacts"
                      : tab === "report"
                        ? "Stage Report"
                        : "Environment"}
                </button>
              ))}
            </div>

            <div className="stage-details-actions">
              <button type="button">
                <RefreshCw size={13} />
                Retry stage
              </button>
              <button type="button">
                <Download size={13} />
                Download logs
              </button>
              <button type="button">
                <Copy size={13} />
                Copy logs
              </button>
            </div>
          </div>

          <div className="stage-details-filter-row">
            <label className="stage-details-search">
              <Search size={14} />
              <input placeholder={`Search ${stage.name.toLowerCase()} logs...`} />
            </label>
            <select defaultValue="all">
              <option value="all">All levels</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
            <select defaultValue="all">
              <option value="all">All steps</option>
              {stage.steps.map((step) => (
                <option key={step.name} value={step.name}>
                  {step.name}
                </option>
              ))}
            </select>
          </div>

          {activeTab === "logs" && (
            <div className="stage-details-log-table">
              <div className="stage-log-table-head">
                <span>#</span>
                <span>Time</span>
                <span>Level</span>
                <span>Stage</span>
                <span>Step</span>
                <span>Message</span>
              </div>

              {logRows.length === 0 ? (
                <div className="stage-log-table-row"><span>—</span><span>—</span><span>—</span><span>[{stage.name}]</span><span>—</span><span>No output has been recorded.</span></div>
              ) : logRows.map((entry, index) => (
                <div className="stage-log-table-row" key={`${entry.stepName}-${index}`}>
                  <span>{index + 1}</span>
                  <span>{entry.timestamp}</span>
                  <span className="stage-log-info">{entry.level}</span>
                  <span>[{stage.name}]</span>
                  <span>[{entry.stepName}]</span>
                  <span>{entry.message}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "artifacts" && (
            <div className="stage-details-resource-panel">
              <h3>Artifacts</h3>
              <div className="stage-resource-list">
                {artifacts.length ? artifacts.map((artifact) => (
                  <div className="stage-resource-item" key={artifact}><Package size={15} /><span>{artifact}</span><button type="button"><Download size={13} /></button></div>
                )) : <p>No artifacts are available for this run.</p>}
              </div>
            </div>
          )}

          {activeTab === "report" && (
            <div className="stage-details-resource-panel">
              <h3>Stage Report</h3>
              <div className="stage-report-grid">
                <div>
                  <span>Result</span>
                  <strong>{report.result}</strong>
                </div>
                <div>
                  <span>Progress</span>
                  <strong>{report.progress}</strong>
                </div>
                <div>
                  <span>Duration</span>
                  <strong>{report.duration}</strong>
                </div>
              </div>
              <p className="stage-report-summary">{report.summary}</p>
            </div>
          )}

          {activeTab === "environment" && (
            <div className="stage-details-resource-panel">
              <h3>Environment</h3>
              <div className="stage-environment-grid">
                {environment.map(([label, value]) => (
                  <div key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="pipeline-run-page">
      <div className="pipeline-run-top">
        <div className="pipeline-run-status-row">
          <span className={`pipeline-run-status-badge ${run.status.toLowerCase()}`}><span className="pipeline-run-status-dot" />{run.status}</span>
          <span>{run.trigger_type || "Trigger unavailable"}</span>
          <span>Triggered by <strong>{run.triggered_by || "—"}</strong></span>
          <span className="pipeline-run-separator">•</span>
          <span>{run.source_branch || "—"}</span>
          <span className="pipeline-run-separator">•</span>
          <span>{runDurationSeconds ? formatDuration(runDurationSeconds) : "—"}</span>
        </div>
        <div className="pipeline-run-title-row">
          <h1>Pipeline run</h1>
          <div className="pipeline-run-card-actions">
            <button type="button" className="pipeline-run-icon-button" aria-label="Pipeline settings"><Settings size={15} /></button>
            <button type="button" className="pipeline-run-icon-button" aria-label="More pipeline actions"><MoreHorizontal size={16} /></button>
          </div>
        </div>
        <div className="pipeline-run-meta">
          <span>{run.commit_author || "Unknown commit author"}</span>
          {run.commit_message && <span title={run.commit_message}>{run.commit_message}</span>}
          <span><GitBranch size={12} /> {run.source_commit || "—"}</span>
          <span>•</span>
          <span><GitBranch size={12} /> {run.source_branch || "—"}</span>
          <span>•</span>
          <span><GitPullRequest size={12} /> {run.trigger_type || "—"}</span>
        </div>
      </div>
      {runActionError && <p role="alert" className="pipeline-api-error">{runActionError}</p>}

      {!selectedStage && (
  <>
    <div className="pipeline-run-pipeline-heading">
      <h2>Pipeline</h2>
    </div>

    <div className="pipeline-run-groups">
      {stageGroups.map((group, groupIndex) => {
        const groupStages = group.stages;

        const groupStatus = groupStages.some(
          (stage) => stage.status === "Failed"
        )
          ? "Failed"
          : groupStages.some(
              (stage) => stage.status === "Running"
            )
            ? "Running"
            : groupStages.every(
                (stage) => stage.status === "Passed"
              )
              ? "Passed"
              : "Pending";

        const completedStages = groupStages.filter(
          (stage) => stage.status === "Passed"
        ).length;

        const groupDurationSeconds = groupStages.reduce(
          (total, stage) => {
            const match = stage.duration.match(
              /(\d+)m\s+(\d+)s/
            );

            if (!match) return total;

            return (
              total +
              Number(match[1]) * 60 +
              Number(match[2])
            );
          },
          0
        );

        const groupDuration =
          groupDurationSeconds > 0
            ? formatDuration(groupDurationSeconds)
            : "";

        const GroupIcon =
          groupStages[0]?.icon ?? FileCode2;

        return (
          <div
            className="pipeline-run-group-wrapper"
            key={group.id}
          >
            <section
              className={`pipeline-run-group-card pipeline-run-group-${getStageStatusClass(
                groupStatus
              )}`}
            >
              {/* Group status icon */}
              <div className="pipeline-run-group-status-circle">
                {groupStatus === "Passed" && (
                  <img
                    src={completedStagePng}
                    alt=""
                    className="pipeline-run-group-status-image"
                  />
                )}

                {groupStatus === "Running" && (
                  <RunningStageIcon />
                )}

                {groupStatus === "Failed" && (
                  <FailedStageIcon />
                )}

                {groupStatus === "Pending" && (
                  <span className="pipeline-run-group-pending-icon">
                    <Hourglass
                      size={24}
                      strokeWidth={1.7}
                    />
                  </span>
                )}
              </div>

              <div className="pipeline-run-group-content">

                {/* Group header */}
                <div className="pipeline-run-group-header">
                  <div className="pipeline-run-group-title">
                    <GroupIcon
                      size={27}
                      strokeWidth={1.8}
                    />

                    <strong>{group.name}</strong>
                  </div>

                  <span className="pipeline-run-group-count">
                    {completedStages}/{groupStages.length}
                  </span>
                </div>

                {/* Group status + duration */}
                <div className="pipeline-run-group-summary">
                  <span
                    className={`pipeline-run-group-status ${getStageStatusClass(
                      groupStatus
                    )}`}
                  >
                    <span className="status-small-dot" />
                    {groupStatus}
                  </span>

                  {groupDuration && (
                    <span className="pipeline-run-group-duration">
                      <Clock3 size={13} />
                      {groupDuration}
                    </span>
                  )}
                </div>

                {/* Sub stages */}
                <div className="pipeline-run-group-stages">
                  {groupStages.map((stage) => (
                    <div
                      className="pipeline-run-group-stage"
                      key={getStageId(stage)}
                    >
                      <div className="pipeline-run-group-stage-indicator">

                        {stage.status === "Passed" && (
                          <span className="group-stage-passed">
                            <Check
                              size={10}
                              strokeWidth={3}
                            />
                          </span>
                        )}

                        {stage.status === "Running" && (
                          <span className="group-stage-running">
                            <RunningStageIcon />
                          </span>
                        )}

                        {stage.status === "Failed" && (
                          <span className="group-stage-failed">
                            <CircleX
                              size={12}
                              strokeWidth={2.5}
                            />
                          </span>
                        )}

                        {stage.status === "Pending" && (
                          <Circle
                            size={11}
                            strokeWidth={1.5}
                          />
                        )}

                      </div>

                      <span
                        className={`pipeline-run-group-stage-name ${
                          stage.status === "Running"
                            ? "running"
                            : stage.status === "Failed"
                              ? "failed"
                              : ""
                        }`}
                        title={stage.name}
                      >
                        {stage.name}
                      </span>

                      {stage.duration && (
                        <span className="pipeline-run-group-stage-duration">
                          ({stage.duration})
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* View all */}
                <button
                  type="button"
                  className={`pipeline-run-group-view-all ${
                    groupStatus === "Pending"
                      ? "disabled"
                      : ""
                  }`}
                  disabled={groupStatus === "Pending"}
                  onClick={() => {
                    const firstStage = groupStages[0];

                    if (!firstStage) return;

                    selectStage(firstStage);
                  }}
                >
                  <Layers3 size={15} />
                  View all
                  <span className="view-all-arrow">
                    ›
                  </span>
                </button>

              </div>
            </section>

            {/* Arrow between groups */}
            {groupIndex < stageGroups.length - 1 && (
              <div
                className="pipeline-group-flow-arrow"
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </div>

          {isCdFlowEnabled && ciCompleted && (
            <section className="pipeline-run-cd-section">
              <div className="pipeline-run-pipeline-heading pipeline-run-cd-heading">
                <h2>Continuous delivery/deployment (CD)</h2>
              </div>

              <div className="pipeline-run-stages-scroll">
                <div className="pipeline-run-stages">
                  {cdStages.map((stage, index) =>
                    renderStage(stage, index, cdStages),
                  )}
                </div>
              </div>
            </section>
          )}

          <div className="pipeline-run-logs-section">
            <div className="pipeline-run-logs-heading">
              <div className="pipeline-run-logs-title">
                <TerminalIcon />
                <h2>Pipeline</h2>
                <span>Step logs</span>
              </div>
              <div className="pipeline-run-logs-status">
                <span className={`pipeline-run-status-badge ${run.status.toLowerCase()}`}><span className="pipeline-run-status-dot" />{run.status}</span>
                <strong>{runDurationSeconds ? formatDuration(runDurationSeconds) : "—"}</strong>
              </div>
            </div>
            <div className="pipeline-run-terminal">
              {runLogEntries.length === 0 ? <div className="terminal-line terminal-normal">No step output has been recorded yet.</div> : runLogEntries.map((entry, index) => (
                <div key={`${entry.stepName}-${index}`} className={`terminal-line ${entry.kind === "command" ? "terminal-command" : entry.kind === "error" ? "terminal-running" : "terminal-normal"}`}>
                  {entry.kind === "command" && <span className="terminal-prompt">$</span>}{entry.text}
                </div>
              ))}
            </div>
          </div>        </>
      )}

      {selectedStage && (
        <>
          <div className="pipeline-stage-detail-toolbar">
            <button type="button" onClick={clearStageSelection}>
              ← Back to run
            </button>
            <span>Stage details</span>
          </div>

          <div className="pipeline-run-pipeline-heading">
            <h2>
              {selectedStageIsCd
                ? "Continuous delivery/deployment (CD)"
                : "Continuous Integration (CI)"}
            </h2>
          </div>

          <div className="pipeline-run-stages-scroll pipeline-run-stages-scroll-compact">
            <div className="pipeline-run-stages">
              {(selectedStageIsCd ? cdStages : stages).map((stage, index, stageList) =>
                renderStage(stage, index, stageList, true),
              )}
            </div>
          </div>

          {renderStageDetails(selectedStage)}
        </>
      )}
    </div>
  );
};


function RunningStageIcon() {
  return (
    <span className="pipeline-running-stage-icon" aria-label="Running">
      {Array.from({ length: 8 }).map((_, index) => (
        <span
          key={index}
          className={`running-stage-dot running-stage-dot-${index + 1}`}
        />
      ))}
    </span>
  );
}

function FailedStageIcon() {
  return (
    <span className="pipeline-failed-stage-icon" aria-label="Failed">
      <span className="pipeline-failed-heart">♥</span>
      <span className="pipeline-failed-crack" />
    </span>
  );
}

function TerminalIcon() {
  return (
    <span className="terminal-icon" aria-hidden="true">
      ›_
    </span>
  );
}

export default PipelineRun;
