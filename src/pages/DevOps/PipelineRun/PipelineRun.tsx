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
  Sparkles,
  TestTube2,
} from "lucide-react";
import { useState } from "react";
import type { ComponentType } from "react";
import { useSearchParams } from "react-router-dom";

import runningStepGif from "../../../assets/pipeline/running-step.gif";
import completedStagePng from "../../../assets/pipeline/completed-stage.png";

import "./PipelineRun.css";

type StepStatus = "passed" | "running" | "pending" | "failed";

interface PipelineStep {
  name: string;
  status: StepStatus;
  duration: string;
}

interface PipelineStage {
  name: string;
  completed: number;
  total: number;
  status: "Passed" | "Running" | "Pending" | "Failed";
  duration: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  steps: PipelineStep[];
}

const stages: PipelineStage[] = [
  {
    name: "SOURCE",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "04m 12s",
    icon: FileCode2,
    steps: [
      { name: "Repository connection", status: "passed", duration: "0m 38s" },
      { name: "Checkout code", status: "passed", duration: "1m 05s" },
      { name: "Fetch submodules", status: "passed", duration: "1m 12s" },
      { name: "Branch / commit validation", status: "passed", duration: "0m 44s" },
      { name: "Trigger identified", status: "passed", duration: "0m 33s" },
    ],
  },
  {
    name: "VALIDATE",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "03m 47s",
    icon: ClipboardCheckIcon,
    steps: [
      { name: "Workload profile check", status: "passed", duration: "0m 52s" },
      { name: "Runtime / framework", status: "passed", duration: "0m 41s" },
      { name: "Dependency files check", status: "passed", duration: "0m 58s" },
      { name: "Dockerfile / IaC detection", status: "passed", duration: "0m 29s" },
      { name: "Secrets references", status: "passed", duration: "0m 47s" },
    ],
  },
  {
    name: "BUILD",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "02m 47s",
    icon: Package,
    steps: [
      { name: "Setup Python runtime", status: "passed", duration: "0m 22s" },
      { name: "Restore cache", status: "passed", duration: "0m 51s" },
      { name: "Install dependencies", status: "passed", duration: "0m 58s" },
      { name: "Lint / format / type check", status: "passed", duration: "0m 19s" },
      { name: "Build application package", status: "passed", duration: "0m 17s" },
    ],
  },
  {
    name: "TEST",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "02m 55s",
    icon: TestTube2,
    steps: [
      { name: "Unit tests", status: "passed", duration: "0m 38s" },
      { name: "Coverage", status: "passed", duration: "1m 05s" },
      { name: "Integration tests", status: "passed", duration: "1m 12s" },
      { name: "API tests", status: "passed", duration: "0m 31s" },
      { name: "Migration / DB tests", status: "passed", duration: "0m 19s" },
    ],
  },
  {
    name: "SECURITY",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "02m 36s",
    icon: ShieldCheck,
    steps: [
      { name: "Secret scan", status: "passed", duration: "0m 38s" },
      { name: "SAST", status: "passed", duration: "1m 05s" },
      { name: "SCA / dependency scan", status: "passed", duration: "1m 12s" },
      { name: "License + SBOM", status: "passed", duration: "0m 44s" },
      { name: "Container / IaC scan", status: "passed", duration: "0m 33s" },
    ],
  },
  {
    name: "PACKAGE",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "02m 21s",
    icon: Box,
    steps: [
      { name: "Build Docker image", status: "passed", duration: "0m 38s" },
      { name: "Generate metadata", status: "passed", duration: "1m 05s" },
      { name: "Sign artifact", status: "passed", duration: "1m 12s" },
      { name: "Push to registry", status: "passed", duration: "0m 44s" },
      { name: "Capture digest", status: "passed", duration: "0m 33s" },
    ],
  },
  {
    name: "QUALITY GATE",
    completed: 5,
    total: 5,
    status: "Passed",
    duration: "01m 54s",
    icon: Sparkles,
    steps: [
      { name: "Test gate", status: "passed", duration: "0m 38s" },
      { name: "Security gate", status: "passed", duration: "1m 05s" },
      { name: "Compliance gate", status: "passed", duration: "1m 12s" },
      { name: "Rollback readiness", status: "passed", duration: "0m 44s" },
      { name: "Promotion allowed", status: "passed", duration: "0m 33s" },
    ],
  },
];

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

function ClipboardCheckIcon({
  size = 18,
  strokeWidth = 1.8,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="m9 13 2 2 4-4" />
    </svg>
  );
}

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


const getStageId = (stage: PipelineStage) =>
  stage.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const allStages = [...stages, ...cdStages];

const getStageArtifacts = (stage: PipelineStage) => {
  const base = stage.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return [
    `${base}-report.json`,
    `${base}-metadata.json`,
    `${base}-evidence.zip`,
  ];
};

const getStageEnvironment = (stage: PipelineStage) => {
  if (stage.name === "DEV" || stage.name === "DEV GATE") {
    return [
      ["Environment", "Development"],
      ["Region", "East US"],
      ["Cluster", "dev-aks-cluster"],
      ["Namespace", "backend-api-dev"],
      ["Deployment", "backend-api"],
    ];
  }

  if (stage.name === "QA" || stage.name === "QA GATE") {
    return [
      ["Environment", "QA"],
      ["Region", "East US"],
      ["Cluster", "qa-aks-cluster"],
      ["Namespace", "backend-api-qa"],
      ["Deployment", "backend-api"],
    ];
  }

  if (
    stage.name === "UAT / PRE-PROD" ||
    stage.name === "PROD GATE" ||
    stage.name === "PRODUCTION"
  ) {
    return [
      ["Environment", stage.name === "PRODUCTION" ? "Production" : "UAT / Pre-Prod"],
      ["Region", "East US"],
      ["Cluster", "prod-aks-cluster"],
      ["Namespace", "backend-api-prod"],
      ["Deployment", "backend-api"],
    ];
  }

  return [
    ["Runner", "Nexa CI Runner"],
    ["Branch", "main"],
    ["Runtime", "Node.js 20.x"],
    ["Repository", "backend-api"],
    ["Commit", "a3ffc123"],
  ];
};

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
  const isCdFlowEnabled = false;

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
    const artifacts = getStageArtifacts(stage);
    const environment = getStageEnvironment(stage);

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

              {stage.steps.map((step, index) => (
                <div className="stage-log-table-row" key={step.name}>
                  <span>{index + 1}</span>
                  <span>10:2{index}:0{index}.231</span>
                  <span className="stage-log-info">
                    {step.status === "failed" ? "ERROR" : step.status === "running" ? "RUN" : "INFO"}
                  </span>
                  <span>[{stage.name}]</span>
                  <span>[{step.name}]</span>
                  <span>
                    {step.status === "failed"
                      ? `${step.name} failed. Processing stopped.`
                      : step.status === "running"
                        ? `${step.name} is currently running...`
                        : `${step.name} completed successfully.`}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "artifacts" && (
            <div className="stage-details-resource-panel">
              <h3>Artifacts</h3>
              <div className="stage-resource-list">
                {artifacts.map((artifact) => (
                  <div className="stage-resource-item" key={artifact}>
                    <Package size={15} />
                    <span>{artifact}</span>
                    <button type="button">
                      <Download size={13} />
                    </button>
                  </div>
                ))}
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
          <span className="pipeline-run-status-badge">
            <span className="pipeline-run-status-dot" />
            Running
          </span>

          <span>Triggered by <strong>bash</strong></span>
          <span className="pipeline-run-separator">•</span>
          <span>main</span>
          <span className="pipeline-run-separator">•</span>
          <span>2m 21s elapsed</span>
        </div>

        <div className="pipeline-run-title-row">
          <h1>feat: add multi-region failover support</h1>

          <div className="pipeline-run-card-actions">
            <button
              type="button"
              className="pipeline-run-icon-button"
              aria-label="Pipeline settings"
            >
              <Settings size={15} />
            </button>

            <button
              type="button"
              className="pipeline-run-icon-button"
              aria-label="More pipeline actions"
            >
              <MoreHorizontal size={16} />
            </button>
          </div>
        </div>

        <div className="pipeline-run-meta">
          <span><GitBranch size={12} /> a3ffc123</span>
          <span>•</span>
          <span><GitBranch size={12} /> main</span>
          <span>•</span>
          <span><GitPullRequest size={12} /> Veeranke Rajesh</span>
        </div>
      </div>

      {!selectedStage && (
        <>
          <div className="pipeline-run-pipeline-heading">
            <h2>Continuous Integration (CI)</h2>
          </div>

          <div className="pipeline-run-stages-scroll">
            <div className="pipeline-run-stages">
              {stages.map((stage, index) =>
                renderStage(stage, index, stages),
              )}
            </div>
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
            <h2>Test</h2>
            <span>Step logs</span>
          </div>

          <div className="pipeline-run-logs-status">
            <span className="pipeline-run-status-badge">
              <span className="pipeline-run-status-dot" />
              Running
            </span>
            <strong>02m 47s</strong>
          </div>
        </div>

        <div className="pipeline-run-terminal">
          <div className="terminal-line terminal-command">
            <span className="terminal-prompt">$</span>
            jest --maxWorkers=4 --coverage --ci
          </div>

          <div className="terminal-line terminal-success">
            PASS&nbsp;&nbsp; src/auth/queue.test.ts (312 tests)
          </div>

          <div className="terminal-line terminal-success">
            PASS&nbsp;&nbsp; src/api/webhooks.test.ts (48 tests)
          </div>

          <div className="terminal-line terminal-running">
            Running&nbsp;&nbsp; src/db/cache.spec.ts...
          </div>

          <div className="terminal-line terminal-normal">
            Coverage: 87.2% statements | 81.3% branches | 89.1% lines
          </div>
        </div>
      </div>
        </>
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
