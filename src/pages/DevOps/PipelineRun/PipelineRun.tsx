import {
  Box,
  Check,
  Circle,
  Clock3,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Layers3,
  Loader2,
  MoreHorizontal,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  TestTube2,
} from "lucide-react";
import type { ComponentType } from "react";

import "./PipelineRun.css";

type StepStatus = "passed" | "running" | "pending";

interface PipelineStep {
  name: string;
  status: StepStatus;
  duration: string;
}

interface PipelineStage {
  name: string;
  completed: number;
  total: number;
  status: "Passed" | "Running" | "Pending";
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
    completed: 2,
    total: 5,
    status: "Running",
    duration: "02m 55s",
    icon: TestTube2,
    steps: [
      { name: "Unit tests", status: "passed", duration: "0m 38s" },
      { name: "Coverage", status: "passed", duration: "1m 05s" },
      { name: "Integration tests", status: "running", duration: "1m 12s" },
      { name: "API tests", status: "pending", duration: "" },
      { name: "Migration / DB tests", status: "pending", duration: "" },
    ],
  },
  {
    name: "SECURITY",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: ShieldCheck,
    steps: [
      { name: "Secret scan", status: "pending", duration: "0m 38s" },
      { name: "SAST", status: "pending", duration: "1m 05s" },
      { name: "SCA / dependency scan", status: "pending", duration: "1m 12s" },
      { name: "License + SBOM", status: "pending", duration: "0m 44s" },
      { name: "Container / IaC scan", status: "pending", duration: "0m 33s" },
    ],
  },
  {
    name: "PACKAGE",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: Box,
    steps: [
      { name: "Build Docker image", status: "pending", duration: "0m 38s" },
      { name: "Generate metadata", status: "pending", duration: "1m 05s" },
      { name: "Sign artifact", status: "pending", duration: "1m 12s" },
      { name: "Push to registry", status: "pending", duration: "0m 44s" },
      { name: "Capture digest", status: "pending", duration: "0m 33s" },
    ],
  },
  {
    name: "QUALITY GATE",
    completed: 0,
    total: 5,
    status: "Pending",
    duration: "",
    icon: Sparkles,
    steps: [
      { name: "Test gate", status: "pending", duration: "0m 38s" },
      { name: "Security gate", status: "pending", duration: "1m 05s" },
      { name: "Compliance gate", status: "pending", duration: "1m 12s" },
      { name: "Rollback readiness", status: "pending", duration: "0m 44s" },
      { name: "Promotion allowed", status: "pending", duration: "0m 33s" },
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

const PipelineRun = () => {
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

      <div className="pipeline-run-pipeline-heading">
        <h2>Continuous Integration (CI)</h2>
      </div>

      <div className="pipeline-run-stages-scroll">
        <div className="pipeline-run-stages">
          {stages.map((stage, index) => {
            const StageIcon = stage.icon;

            return (
              <div className="pipeline-stage-wrapper" key={stage.name}>
                <div
                  className={`pipeline-stage-card pipeline-stage-${stage.status.toLowerCase()}`}
                >
                  <div className="pipeline-stage-status-circle">
                    {stage.status === "Passed" && (
                      <span className="stage-complete-symbol">
                        <Check size={18} strokeWidth={3} />
                      </span>
                    )}

                    {stage.status === "Running" && (
                      <Loader2
                        size={19}
                        strokeWidth={2.4}
                        className="pipeline-stage-spinner"
                      />
                    )}

                    {stage.status === "Pending" && (
                      <Circle size={19} strokeWidth={2} />
                    )}
                  </div>

                  <div className="pipeline-stage-connector-dot" />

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
                    <span
                      className={`pipeline-stage-status ${
                        stage.status === "Passed"
                          ? "passed"
                          : stage.status === "Running"
                            ? "running"
                            : "pending"
                      }`}
                    >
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
                              <Loader2
                                size={10}
                                strokeWidth={2.5}
                                className="step-spinner"
                              />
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

                {index < stages.length - 1 && (
                  <div className="pipeline-stage-flow-arrow" />
                )}

                <button
                  type="button"
                  className={`pipeline-stage-view-all ${
                    stage.status === "Pending" ? "disabled" : ""
                  }`}
                  disabled={stage.status === "Pending"}
                >
                  <Layers3 size={13} />
                  View all
                  <span className="view-all-arrow">›</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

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
    </div>
  );
};

function TerminalIcon() {
  return (
    <span className="terminal-icon" aria-hidden="true">
      ›_
    </span>
  );
}

export default PipelineRun;
