import {
  ArrowLeft,
  Box,
  Check,
  Circle,
  Clock3,
  Copy,
  Download,
  RefreshCw,
  Search,
  FileCode2,
  GitBranch,
  GitPullRequest,
  Logs,
  Layers3,
  Hourglass,
  MoreHorizontal,
  Package,
  Settings,
  ShieldCheck,
  TestTube2,
  X,
} from "lucide-react";
import heartCrackIcon from "../../../assets/logo/heart-crack.svg";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import { useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { api } from "../../../api/client";
import { TERMINAL_STATUSES } from "../../../api/types";
import type { DeploymentEnvironment, ExecutionStatus, ProjectCDConfiguration, ProjectDeployment, ProjectReleaseBundle, Release, ResolvedDefinition, RunArtifact, RunLogRecord, StageRun, StepRun } from "../../../api/types";
import type { PipelineRunOutletContext } from "../PipelineRunLayout/PipelineRunLayout";

import runningStepIcon from "../../../assets/pipeline/running-step.svg";
import failedStepIcon from "../../../assets/pipeline/failed-step.svg";
import sourceStageIcon from "../../../assets/pipeline/source.svg";
import validateStageIcon from "../../../assets/pipeline/validate.svg";
import buildStageIcon from "../../../assets/pipeline/build.svg";
import testStageIcon from "../../../assets/pipeline/test.svg";
import securityStageIcon from "../../../assets/pipeline/security.svg";
import packageStageIcon from "../../../assets/pipeline/package.svg";
import deployStageIcon from "../../../assets/pipeline/deploy.svg";
import {
  dependencyStrategies,
  getStepVisualStatus,
  type StepVisualStatus,
} from "./dependencyStatus";

import "./PipelineRun.css";

interface PipelineStep {
  id: string;
  name: string;
  status: StepVisualStatus;
  duration: string;
  stdout?: string;
  stderr?: string;
  logEntries?: StepRun["log_entries"];
  logsTruncated?: boolean;
  command?: string[] | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  elapsedSeconds?: number;
}

interface PipelineStage {
  id?: string;
  runId: string;
  name: string;
  completed: number;
  total: number;
  status: "Passed" | "Running" | "Pending" | "Failed" | "Skipped";
  duration: string;
  startedAt?: string | null;
  finishedAt?: string | null;
  elapsedSeconds?: number;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  steps: PipelineStep[];
}

const getStageStatusClass = (status: PipelineStage["status"]) => {
  switch (status) {
    case "Passed":
      return "passed";
    case "Running":
      return "running";
    case "Failed":
      return "failed";
    case "Skipped":
      return "pending";
    default:
      return "pending";
  }
};


const getStageId = (stage: PipelineStage) => stage.id ?? stage.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const isDeliveryLabel = (value: string) =>
  /^(continuous\s+delivery|cd\b|dev\b|qa\b|uat\b|pre-prod\b|staging\b|prod\b|production\b|deploy|release)/i
    .test(value.trim());

const getStatus = (status: ExecutionStatus): PipelineStage["status"] => {
  if (status === "PASSED") return "Passed";
  if (status === "RUNNING") return "Running";
  if (status === "SKIPPED") return "Skipped";
  if (status === "PENDING" || status === "QUEUED" || status === "WAITING_APPROVAL") return "Pending";
  return "Failed";
};

const formatDuration = (durationSeconds: number) => {
  const safeSeconds = Number.isFinite(durationSeconds)
    ? Math.max(0, Math.floor(durationSeconds))
    : 0;
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  const minuteAndSecond = `${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}h ${minuteAndSecond}`
    : minuteAndSecond;
};

const timestampMs = (value?: string | null) => {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const elapsedSeconds = (
  startedAt: string | null | undefined,
  finishedAt: string | null | undefined,
  fallbackSeconds: number | null | undefined,
  isLive: boolean,
  currentTime: number,
) => {
  const start = timestampMs(startedAt);
  const finish = timestampMs(finishedAt);
  if (start != null) {
    const end = isLive ? currentTime : finish;
    if (end != null) return Math.max(0, (end - start) / 1000);
  }
  return fallbackSeconds != null && Number.isFinite(fallbackSeconds)
    ? Math.max(0, fallbackSeconds)
    : null;
};

const getRunStageIcon = (name: string): PipelineStage["icon"] => {
  const upperName = name.toUpperCase();
  if (upperName.includes("TEST")) return TestTube2;
  if (upperName.includes("SECURITY")) return ShieldCheck;
  if (upperName.includes("PACKAGE") || upperName.includes("BUILD")) return Package;
  if (upperName.includes("DEPLOY")) return Box;
  return FileCode2;
};

const getGroupIconAsset = (name: string) => {
  const upperName = name.toUpperCase();
  if (upperName.includes("SOURCE")) return sourceStageIcon;
  if (upperName.includes("VALIDATE")) return validateStageIcon;
  if (upperName.includes("SECURITY")) return securityStageIcon;
  if (upperName.includes("TEST")) return testStageIcon;
  if (upperName.includes("PACKAGE")) return packageStageIcon;
  if (upperName.includes("DEV") || upperName.includes("DEPLOY")) return deployStageIcon;
  if (upperName.includes("BUILD")) return buildStageIcon;
  return sourceStageIcon;
};

const mapStep = (
  step: StepRun,
  currentTime: number,
  selectedDependencyStrategy?: string,
): PipelineStep => {
  const durationSeconds = elapsedSeconds(
    step.started_at,
    step.finished_at,
    step.duration_seconds,
    step.status === "RUNNING",
    currentTime,
  );
  return {
    id: step.id,
    name: step.name,
    status: getStepVisualStatus(
      step.status,
      step.step_definition_id,
      selectedDependencyStrategy,
    ),
    duration: durationSeconds == null ? "" : formatDuration(durationSeconds),
    stdout: step.stdout,
    stderr: step.stderr,
    logEntries: step.log_entries,
    logsTruncated: step.logs_truncated,
    command: step.command,
    startedAt: step.started_at,
    finishedAt: step.finished_at,
    elapsedSeconds: durationSeconds ?? undefined,
  };
};

const mapStage = (stage: StageRun, currentTime: number): PipelineStage => {
  const selectedDependencyStrategy = stage.stage_definition_id === "dependency_file_validation"
    ? stage.steps.find(
        (step) => step.status === "PASSED" && dependencyStrategies.includes(
          step.step_definition_id as (typeof dependencyStrategies)[number],
        ),
      )?.step_definition_id
    : undefined;
  const steps = stage.steps.map((step) => mapStep(
    step,
    currentTime,
    selectedDependencyStrategy,
  ));
  const stepDurations = steps
    .map((step) => step.elapsedSeconds)
    .filter((duration): duration is number => duration != null);
  const durationSeconds = elapsedSeconds(
    stage.started_at,
    stage.finished_at,
    stage.duration_seconds,
    stage.status === "RUNNING",
    currentTime,
  ) ?? (stepDurations.length ? stepDurations.reduce((total, duration) => total + duration, 0) : null);
  return {
    id: stage.stage_definition_id,
    runId: stage.id,
    name: stage.name,
    completed: stage.counters.completed_steps,
    total: stage.counters.total_steps,
    status: getStatus(stage.status),
    duration: durationSeconds == null ? "" : formatDuration(durationSeconds),
    startedAt: stage.started_at,
    finishedAt: stage.finished_at,
    elapsedSeconds: durationSeconds ?? undefined,
    icon: getRunStageIcon(stage.name),
    steps,
  };
};

const getGroupDurationSeconds = (
  stages: PipelineStage[],
  currentTime: number,
) => {
  const starts = stages
    .map((stage) => timestampMs(stage.startedAt))
    .filter((timestamp): timestamp is number => timestamp != null);
  const fallbackDurations = stages
    .map((stage) => stage.elapsedSeconds)
    .filter((duration): duration is number => duration != null);
  if (!starts.length) {
    return fallbackDurations.length
      ? fallbackDurations.reduce((total, duration) => total + duration, 0)
      : null;
  }

  const start = Math.min(...starts);
  if (stages.some((stage) => stage.status === "Running")) {
    return Math.max(0, (currentTime - start) / 1000);
  }

  const finishes = stages
    .map((stage) => timestampMs(stage.finishedAt))
    .filter((timestamp): timestamp is number => timestamp != null);
  if (finishes.length) return Math.max(0, (Math.max(...finishes) - start) / 1000);
  return fallbackDurations.length
    ? fallbackDurations.reduce((total, duration) => total + duration, 0)
    : null;
};

const REPORT_PATHS = new Set([
  ".sdlc/ruff.json",
  ".sdlc/mypy.json",
  ".sdlc/junit.xml",
  ".sdlc/coverage.xml",
  ".sdlc/gitleaks.json",
  ".sdlc/semgrep.json",
  ".sdlc/bandit.json",
  ".sdlc/pip-audit.json",
  ".sdlc/trivy-repository.json",
  ".sdlc/trivy-image.json",
]);

type JsonRecord = Record<string, unknown>;
type ReportField = { label: string; value: string };
type ReportFinding = { fields: ReportField[] };
type ReportView = { headline: string; findings: ReportFinding[]; raw: string };
type LoadedReport = { artifact: RunArtifact; view?: ReportView; error?: string };

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const displayValue = (value: unknown): string => {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    const values: string[] = value.map(displayValue).filter(Boolean);
    return values.length ? values.join(", ") : "";
  }
  return "";
};

const reportFields = (values: Array<[string, unknown]>): ReportField[] =>
  values
    .map(([label, value]) => ({ label, value: displayValue(value) }))
    .filter((field) => field.value !== "");

const sensitiveKey = /secret|password|token|credential|api[_-]?key|private[_-]?key|authorization|match/i;

const redactJson = (value: unknown, key = ""): unknown => {
  if (sensitiveKey.test(key) && value != null) return "[REDACTED]";
  if (Array.isArray(value)) return value.map((item) => redactJson(item));
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, childValue]) => [
        childKey,
        redactJson(childValue, childKey),
      ]),
    );
  }
  return value;
};

const redactText = (content: string) => content.replace(
  /(secret|password|token|credential|api[_-]?key|private[_-]?key|authorization)\s*[:=]\s*([^\s,;]+)/gi,
  "$1=[REDACTED]",
);

const jsonArray = (value: unknown) => Array.isArray(value)
  ? value.filter(isRecord)
  : [];

const buildJsonReportView = (artifact: RunArtifact, parsed: unknown): ReportView => {
  const redacted = redactJson(parsed);
  const root = isRecord(redacted) ? redacted : {};
  const path = artifact.relative_path.replace(/\\/g, "/");
  let findings: ReportFinding[] = [];

  if (path.endsWith("ruff.json")) {
    findings = jsonArray(redacted).map((item) => {
      const location = isRecord(item.location) ? item.location : {};
      return { fields: reportFields([
        ["File", item.filename],
        ["Line", location.row],
        ["Column", location.column],
        ["Rule", item.code],
        ["Message", item.message],
        ["Fixable", item.fix ? "Yes" : "No"],
      ]) };
    });
  } else if (path.endsWith("mypy.json")) {
    findings = jsonArray(redacted).map((item) => ({ fields: reportFields([
      ["File", item.file],
      ["Line", item.line],
      ["Column", item.column],
      ["Code", item.code],
      ["Message", item.message],
    ]) }));
  } else if (path.endsWith("gitleaks.json")) {
    const entries = jsonArray(redacted).length ? jsonArray(redacted) : jsonArray(root.findings);
    findings = entries.map((item) => ({ fields: reportFields([
      ["Rule", item.RuleID ?? item.Rule ?? item.rule_id],
      ["Description", item.Description ?? item.description],
      ["File", item.File ?? item.file],
      ["Line", item.StartLine ?? item.Line ?? item.line],
    ]) }));
  } else if (path.endsWith("semgrep.json")) {
    findings = jsonArray(root.results).map((item) => {
      const extra = isRecord(item.extra) ? item.extra : {};
      const start = isRecord(item.start) ? item.start : {};
      return { fields: reportFields([
        ["Rule", item.check_id],
        ["Severity", extra.severity],
        ["File", item.path],
        ["Line", start.line],
        ["Message", extra.message],
      ]) };
    });
  } else if (path.endsWith("bandit.json")) {
    findings = jsonArray(root.results).map((item) => ({ fields: reportFields([
      ["Severity", item.issue_severity],
      ["Confidence", item.issue_confidence],
      ["Test ID", item.test_id],
      ["File", item.filename],
      ["Line", item.line_number],
      ["Issue", item.issue_text],
    ]) }));
  } else if (path.endsWith("pip-audit.json")) {
    const dependencies = jsonArray(redacted).length ? jsonArray(redacted) : jsonArray(root.dependencies);
    const seen = new Set<string>();
    findings = dependencies.flatMap((dependency) =>
      jsonArray(dependency.vulns ?? dependency.vulnerabilities).flatMap((vulnerability) => {
        const vulnerabilityId = vulnerability.id ?? vulnerability.vulnerability_id;
        const key = `${displayValue(dependency.name)}\u0000${displayValue(dependency.version)}\u0000${displayValue(vulnerabilityId)}`;
        if (seen.has(key)) return [];
        seen.add(key);
        return [{ fields: reportFields([
          ["Dependency", dependency.name],
          ["Installed version", dependency.version],
          ["Vulnerability", vulnerabilityId],
          ["Fixed versions", vulnerability.fix_versions ?? vulnerability.fixed_versions],
          ["Severity", "Unavailable"],
          ["Gate", "Report only"],
        ]) }];
      }),
    );
  } else if (path.includes("trivy-")) {
    findings = jsonArray(root.Results ?? root.results).flatMap((result) =>
      jsonArray(result.Vulnerabilities ?? result.vulnerabilities).map((vulnerability) => ({
        fields: reportFields([
          ["Target", result.Target ?? result.target],
          ["Vulnerability", vulnerability.VulnerabilityID ?? vulnerability.vulnerability_id],
          ["Package", vulnerability.PkgName ?? vulnerability.package],
          ["Installed version", vulnerability.InstalledVersion ?? vulnerability.installed_version],
          ["Fixed version", vulnerability.FixedVersion ?? vulnerability.fixed_version],
          ["Severity", vulnerability.Severity ?? vulnerability.severity],
        ]),
      })),
    );
  }

  return {
    headline: `${findings.length} finding${findings.length === 1 ? "" : "s"}`,
    findings,
    raw: JSON.stringify(redacted, null, 2),
  };
};

const buildXmlReportView = (artifact: RunArtifact, content: string): ReportView => {
  const redacted = redactText(content);
  const document = new DOMParser().parseFromString(redacted, "application/xml");
  const root = document.documentElement;
  if (root.nodeName === "parsererror") {
    return { headline: "Report text", findings: [], raw: redacted };
  }
  const path = artifact.relative_path.replace(/\\/g, "/");
  const attributes = path.endsWith("coverage.xml")
    ? ["line-rate", "branch-rate", "lines-covered", "lines-valid"]
    : ["tests", "failures", "errors", "skipped", "time"];
  const fields = reportFields(attributes.map((attribute) => [attribute, root.getAttribute(attribute)]));
  return {
    headline: path.endsWith("coverage.xml") ? "Coverage summary" : "Test summary",
    findings: fields.length ? [{ fields }] : [],
    raw: redacted,
  };
};

const buildReportView = (artifact: RunArtifact, content: string): ReportView => {
  if (artifact.content_type.includes("json") || artifact.name.endsWith(".json")) {
    try {
      return buildJsonReportView(artifact, JSON.parse(content));
    } catch {
      return { headline: "Report text", findings: [], raw: redactText(content) };
    }
  }
  return buildXmlReportView(artifact, content);
};

const getStageLogRows = (stage: PipelineStage) => stage.steps.flatMap((step) => {
  const timestamp = step.startedAt ? new Date(step.startedAt).toLocaleTimeString() : "—";
  const entries = step.logEntries?.length
    ? step.logEntries
    : [
        ...(step.stdout ?? "").split(/\r?\n/).filter(Boolean).map((message) => ({ message, level: "INFO", created_at: undefined })),
        ...(step.stderr ?? "").split(/\r?\n/).filter(Boolean).map((message) => ({ message, level: "ERROR", created_at: undefined })),
      ];
  return entries.map((entry) => ({
    ...entry,
    timestamp: entry.created_at ? new Date(entry.created_at).toLocaleTimeString() : timestamp,
    stepName: step.name,
  }));
});

const formatStageLogs = (stage: PipelineStage, stepRunId?: string) => {
  const stepName = stepRunId
    ? stage.steps.find((step) => step.id === stepRunId)?.name
    : undefined;
  const rows = getStageLogRows(stage).filter(
    (entry) => !stepName || entry.stepName === stepName,
  );
  if (!rows.length) return "No output has been recorded.\n";
  return `${rows.map((entry) =>
    `${entry.timestamp} [${entry.level}] [${stage.name}] [${entry.stepName}] ${entry.message}`
  ).join("\n")}\n`;
};

const filenamePart = (value: string) =>
  value.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "logs";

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
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("logs");
  const [copyStatus, setCopyStatus] = useState<"idle" | "success" | "error">("idle");
  const [logSearch, setLogSearch] = useState("");
  const [logLevel, setLogLevel] = useState("all");
  const [logStep, setLogStep] = useState("all");
  const [showFullLogs, setShowFullLogs] = useState(false);
  const [retryingStageId, setRetryingStageId] = useState("");
  const [retryError, setRetryError] = useState("");
  const [logFollowState, setLogFollowState] = useState({ stageId: "", following: true });
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const [reportState, setReportState] = useState<{
    runId: string;
    loading: boolean;
    error: string;
    reports: LoadedReport[];
  }>({ runId: "", loading: false, error: "", reports: [] });
  const [rawReportIds, setRawReportIds] = useState<Set<string>>(() => new Set());
  const [artifactState, setArtifactState] = useState<{
    runId: string;
    loading: boolean;
    error: string;
    artifacts: RunArtifact[];
  }>({ runId: "", loading: false, error: "", artifacts: [] });
  const [resolvedDefinition, setResolvedDefinition] = useState<ResolvedDefinition | null>(null);
  const [releaseState, setReleaseState] = useState<{
    runId: string;
    loading: boolean;
    error: string;
    items: Release[];
  }>({ runId: "", loading: false, error: "", items: [] });
  const [deliveryRecords, setDeliveryRecords] = useState<{
    configurations: ProjectCDConfiguration[];
    bundles: ProjectReleaseBundle[];
    deployments: ProjectDeployment[];
  }>({ configurations: [], bundles: [], deployments: [] });
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const logFollowingRef = useRef(true);
  const previousLogStageId = useRef<string | null>(null);
  const reportRequestRunId = useRef<string | null>(null);
  const {
    run,
    runError,
    isLoadingRun,
    runActionError,
    refreshRun,
    runLogRecords,
    selectLogScope,
    loadCompleteLogs,
  } = useOutletContext<PipelineRunOutletContext>();
  const currentRunId = run?.id;
  const runIsActive = Boolean(run && (
    !TERMINAL_STATUSES.includes(run.status) ||
    run.stages.some((stage) => stage.status === "RUNNING")
  ));
  const stages = useMemo(
    () => run?.stages.map((stage) => mapStage(stage, currentTime)) ?? [],
    [currentTime, run],
  );
  useEffect(() => {
    if (!runIsActive) return;
    const interval = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [runIsActive]);
  useEffect(() => {
    if (!run) return;
    void api.getResolvedDefinition(run.config_version_id)
      .then(setResolvedDefinition)
      .catch(() => setResolvedDefinition(null));
  }, [run?.config_version_id]);
  useEffect(() => {
    if (!currentRunId) return;
    let active = true;
    void api.listRunReleases(currentRunId)
      .then((items) => {
        if (active) setReleaseState({ runId: currentRunId, loading: false, error: "", items });
      })
      .catch((error: unknown) => {
        if (active) {
          setReleaseState({
            runId: currentRunId,
            loading: false,
            error: error instanceof Error ? error.message : "Release evidence is unavailable.",
            items: [],
          });
        }
      });
    return () => { active = false; };
  }, [currentRunId, run?.status]);
  useEffect(() => {
    if (!projectId) return;
    let active = true;
    const load = () => Promise.all([
      api.listProjectCDConfigurations(projectId),
      api.listProjectReleaseBundles(projectId),
      api.listProjectDeployments(projectId),
    ]).then(([configurations, bundles, deployments]) => {
      if (active) setDeliveryRecords({ configurations, bundles, deployments });
    }).catch(() => undefined);
    void load();
    const timer = window.setInterval(() => { void load(); }, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [projectId]);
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
  const baseCdStageGroups = useMemo(() => stageGroups.filter((group) =>
    isDeliveryLabel(group.name) || isDeliveryLabel(group.id)
  ), [stageGroups]);
  const ciStageGroups = useMemo(() => stageGroups.filter((group) =>
    !isDeliveryLabel(group.name) && !isDeliveryLabel(group.id)
  ), [stageGroups]);
  const environmentCdStageGroups = useMemo(() => {
    const releaseId = releaseState.items[0]?.id;
    const bundle = releaseId
      ? deliveryRecords.bundles.find((item) => item.items.some((entry) => entry.release_id === releaseId))
      : undefined;
    const chainDeployments = bundle
      ? deliveryRecords.deployments.filter((item) => item.bundle_id === bundle.id)
      : [];
    const configuration = deliveryRecords.configurations.find((item) =>
      chainDeployments.some((deployment) => deployment.configuration_id === item.id))
      ?? deliveryRecords.configurations[0];
    if (!configuration) return [];
    const label = (environment: DeploymentEnvironment) =>
      environment === "pre_prod" ? "PRE-PROD" : environment.toUpperCase();
    const statusFor = (deployment?: ProjectDeployment): PipelineStage["status"] => {
      if (!deployment || deployment.status === "BLOCKED" || deployment.status === "PENDING") return "Pending";
      if (deployment.status === "RUNNING") return "Running";
      if (deployment.status === "SUCCEEDED" || deployment.status === "SIMULATED") return "Passed";
      if (deployment.status === "CANCELLED") return "Skipped";
      return "Failed";
    };
    const stage = (
      environment: DeploymentEnvironment,
      group: "deploy" | "gate",
      name: string,
      index: number,
      deployment?: ProjectDeployment,
    ): PipelineStage => {
      const status = statusFor(deployment);
      const start = deployment?.created_at ?? null;
      const finish = deployment && ["SUCCEEDED", "FAILED", "PARTIALLY_DEPLOYED", "CANCELLED", "SIMULATED"].includes(deployment.status)
        ? deployment.updated_at : null;
      const seconds = start && finish
        ? Math.max(0, (Date.parse(finish) - Date.parse(start)) / 1000) : 0;
      const evidence = deployment
        ? [
            ...deployment.component_records.flatMap((record) => Array.isArray(record.events) ? record.events.map(String) : []),
            ...deployment.migration_records.flatMap((record) => Array.isArray(record.log_entries) ? record.log_entries.map((entry) => String((entry as Record<string, unknown>).content ?? "")) : []),
            ...deployment.blockers,
          ].filter(Boolean).join("\n")
        : `Waiting for ${label(environment)} promotion`;
      const id = `${environment}-${group}-${index}`;
      return {
        id,
        runId: currentRunId ?? "",
        name,
        completed: status === "Passed" ? 1 : 0,
        total: 1,
        status,
        duration: formatDuration(seconds),
        startedAt: start,
        finishedAt: finish,
        elapsedSeconds: seconds,
        icon: getRunStageIcon(name),
        steps: [{
          id: `${id}-step`, name, status: status.toLowerCase() as StepVisualStatus,
          duration: formatDuration(seconds), stdout: evidence, stderr: status === "Failed" ? evidence : "",
          startedAt: start, finishedAt: finish, elapsedSeconds: seconds,
        }],
      };
    };
    return configuration.environments.filter((environment) => environment !== "dev").flatMap((environment) => {
      const deployment = chainDeployments.find((item) => item.environment === environment);
      const deployNames = ["Deployment Precheck", "Migration Precheck", "Run Migration Job", "Verify Migration", "Deploy Immutable Image"];
      const gateNames = ["Verify ACA Revision", "Validate Deployment", "Health & Smoke Tests", "Approval Gate", "Promotion Readiness"];
      return [
        { id: environment, name: label(environment), stages: deployNames.map((name, index) => stage(environment, "deploy", name, index, deployment)) },
        { id: `${environment}_gate`, name: `${label(environment)} GATE`, stages: gateNames.map((name, index) => stage(environment, "gate", name, index, deployment)) },
      ];
    });
  }, [currentRunId, deliveryRecords, releaseState.items]);
  const cdStageGroups = useMemo(
    () => [...baseCdStageGroups, ...environmentCdStageGroups],
    [baseCdStageGroups, environmentCdStageGroups],
  );
  const allStageGroups = useMemo(
    () => [...stageGroups, ...environmentCdStageGroups],
    [environmentCdStageGroups, stageGroups],
  );
  const allStages = useMemo(
    () => allStageGroups.flatMap((group) => group.stages),
    [allStageGroups],
  );

  const selectedGroupId = searchParams.get("group");
  const selectedGroup = selectedGroupId
    ? allStageGroups.find((group) => group.id === selectedGroupId)
    : undefined;
  const selectedStageId = searchParams.get("stage");
  const selectedStageFromUrl = (selectedGroup?.stages ?? allStages).find(
    (stage) => getStageId(stage) === selectedStageId,
  );
  const selectedStage = selectedStageFromUrl ?? selectedGroup?.stages[0];
  const selectedStageKey = selectedStage ? getStageId(selectedStage) : null;
  const selectedStepRunId = logStep === "all"
    ? undefined
    : selectedStage?.steps.find((step) => step.name === logStep)?.id;
  const selectedStageLogVersion = selectedStage?.steps.map((step) =>
    `${step.logEntries?.length ?? 0}:${step.stdout?.length ?? 0}:${step.stderr?.length ?? 0}`
  ).join("|") ?? "";
  const isFollowingSelectedStage = logFollowState.stageId !== selectedStageKey ||
    logFollowState.following;

  useEffect(() => {
    selectLogScope(selectedStage?.runId, selectedStepRunId);
  }, [selectedStage?.runId, selectedStepRunId]);

  const setStageSearchParams = useCallback((stage: PipelineStage, groupId?: string) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("stage", getStageId(stage));
      if (groupId) next.set("group", groupId);
      else next.delete("group");
      return next;
    });
  }, [setSearchParams]);

  const applyStageSelection = (stage: PipelineStage, groupId?: string) => {
    setShowFullLogs(false);
    setCopyStatus("idle");
    setLogSearch("");
    setLogLevel("all");
    setLogStep("all");
    setActiveTab("logs");
    setStageSearchParams(stage, groupId);
  };

  const applyGroupSelection = (groupId: string) => {
    setShowFullLogs(false);
    setCopyStatus("idle");
    setLogSearch("");
    setLogLevel("all");
    setLogStep("all");
    setActiveTab("logs");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("group", groupId);
      next.delete("stage");
      return next;
    });
  };

  useEffect(() => {
    const stageChanged = previousLogStageId.current !== selectedStageKey;
    if (stageChanged) {
      previousLogStageId.current = selectedStageKey;
      logFollowingRef.current = true;
    }

    if (activeTab !== "logs" || (!stageChanged && !logFollowingRef.current)) return;
    const frame = window.requestAnimationFrame(() => {
      const container = logContainerRef.current;
      if (container) container.scrollTop = container.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeTab, selectedStageKey, selectedStageLogVersion]);

  if (!run) {
    return (
      <div className="pipeline-run-page">
        <p role={runError ? "alert" : undefined}>
          {runError || (isLoadingRun ? "Loading run..." : "Run data is unavailable.")}
        </p>
        {runError && (
          <button type="button" onClick={() => void refreshRun().catch(() => undefined)}>
            <RefreshCw size={13} /> Retry
          </button>
        )}
      </div>
    );
  }

  const latestRelease = releaseState.runId === run.id ? releaseState.items[0] : undefined;
  const fallbackRunDurations = stages
    .map((stage) => stage.elapsedSeconds)
    .filter((duration): duration is number => duration != null);
  const runDurationSeconds = elapsedSeconds(
    run.started_at,
    run.finished_at,
    run.duration_seconds,
    runIsActive,
    currentTime,
  ) ?? (fallbackRunDurations.length
    ? fallbackRunDurations.reduce((total, duration) => total + duration, 0)
    : null);
  const stepNames = new Map(
    stages.flatMap((stage) => stage.steps.map((step) => [step.id, step.name] as const)),
  );
  const formatRunRecords = (records: RunLogRecord[]) => `${records.map((entry) =>
    `${entry.created_at ? new Date(entry.created_at).toLocaleTimeString() : "—"} [${entry.level}] [${stepNames.get(entry.step_run_id) ?? entry.step_run_id}] ${entry.message}`
  ).join("\n")}\n`;
  const runLogEntries = runLogRecords.map((entry) => ({
    kind: entry.stream === "stderr" || entry.level === "ERROR" ? "error" : "output",
    text: entry.message,
    stepName: stepNames.get(entry.step_run_id) ?? entry.step_run_id,
    sequence: entry.run_sequence,
  }));

  const downloadPipelineLogs = async () => {
    const records = await loadCompleteLogs();
    const blob = new Blob([formatRunRecords(records)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pipeline-${filenamePart(run.id)}.log`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyPipelineLogs = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API is unavailable");
      await navigator.clipboard.writeText(formatRunRecords(runLogRecords));
      setCopyStatus("success");
    } catch {
      setCopyStatus("error");
    }
  };

  const loadArtifacts = async () => {
    const runId = run.id;
    if (artifactState.runId === runId && (artifactState.loading || artifactState.artifacts.length)) return;
    setArtifactState({ runId, loading: true, error: "", artifacts: [] });
    try {
      const artifacts = await api.listRunArtifacts(runId, 0, 100);
      setArtifactState({ runId, loading: false, error: "", artifacts: artifacts.items });
    } catch (error) {
      setArtifactState({
        runId,
        loading: false,
        error: error instanceof Error ? error.message : "Unable to load artifacts.",
        artifacts: [],
      });
    }
  };

  const loadReports = async () => {
    const runId = run.id;
    if (reportRequestRunId.current === runId) return;
    reportRequestRunId.current = runId;
    setRawReportIds(new Set());
    setReportState({ runId, loading: true, error: "", reports: [] });
    try {
      const artifacts = await api.listRunArtifacts(runId, 0, 100);
      const supported = artifacts.items.filter((artifact) =>
        REPORT_PATHS.has(artifact.relative_path.replace(/\\/g, "/")),
      );
      const reports = await Promise.all(supported.map(async (artifact): Promise<LoadedReport> => {
        try {
          const content = await api.getRunArtifactContent(runId, artifact.id);
          return { artifact, view: buildReportView(artifact, content) };
        } catch (error) {
          return {
            artifact,
            error: error instanceof Error ? error.message : "Unable to load this report.",
          };
        }
      }));
      if (reportRequestRunId.current === runId) {
        setReportState({ runId, loading: false, error: "", reports });
      }
    } catch (error) {
      if (reportRequestRunId.current === runId) {
        setReportState({
          runId,
          loading: false,
          error: error instanceof Error ? error.message : "Unable to load reports.",
          reports: [],
        });
      }
    } finally {
      if (reportRequestRunId.current === runId) reportRequestRunId.current = null;
    }
  };

  const selectDetailTab = (tab: string) => {
    setActiveTab(tab);
    if (tab === "artifacts") void loadArtifacts();
    if (tab === "reports") void loadReports();
  };

  const toggleRawReport = (artifactId: string) => {
    setRawReportIds((current) => {
      const next = new Set(current);
      if (next.has(artifactId)) next.delete(artifactId);
      else next.add(artifactId);
      return next;
    });
  };

  const downloadReport = (artifact: RunArtifact) => {
    const link = document.createElement("a");
    link.href = api.getRunArtifactDownloadUrl(run.id, artifact.id);
    link.download = artifact.name;
    link.click();
  };

  const selectStage = (stage: PipelineStage, groupId?: string) => {
    applyStageSelection(stage, groupId);
  };

  const clearStageSelection = () => {
    setCopyStatus("idle");
    setLogSearch("");
    setLogLevel("all");
    setLogStep("all");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("group");
      next.delete("stage");
      return next;
    });
    setActiveTab("logs");
  };

  const toggleFullLogs = () => {
    if (selectedStage) clearStageSelection();
    setShowFullLogs((current) => !current);
  };

  const handleLogScroll = () => {
    const container = logContainerRef.current;
    if (!container || !selectedStageKey) return;
    const following = container.scrollHeight - container.scrollTop - container.clientHeight < 64;
    logFollowingRef.current = following;
    setLogFollowState((current) =>
      current.stageId === selectedStageKey && current.following === following
        ? current
        : { stageId: selectedStageKey, following },
    );
  };

  const jumpToLatestLog = () => {
    const container = logContainerRef.current;
    if (!container || !selectedStageKey) return;
    logFollowingRef.current = true;
    setLogFollowState({ stageId: selectedStageKey, following: true });
    container.scrollTop = container.scrollHeight;
  };

  const retryStage = async (stage: PipelineStage) => {
    const stageId = getStageId(stage);
    if (stage.status !== "Failed" || retryingStageId) return;
    setRetryingStageId(stageId);
    setRetryError("");
    try {
      const retry = await api.retryStage(run.id, stageId);
      navigate(`/devops/projects/${projectId}/pipelines/${run.pipeline_id}/runs/${retry.id}`);
    } catch (error) {
      setRetryError(error instanceof Error ? error.message : "Unable to retry this stage.");
    } finally {
      setRetryingStageId("");
    }
  };

  const renderStage = (
    stage: PipelineStage,
    index: number,
    stageList: PipelineStage[],
    compact = false,
    groupId?: string,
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
          onClick={() => selectStage(stage, groupId)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              selectStage(stage, groupId);
            }
          }}
          className={`pipeline-stage-card pipeline-stage-${statusClass} ${
            compact ? "pipeline-stage-card-compact" : ""
          } ${
            selectedStageKey === getStageId(stage)
              ? "pipeline-stage-card-selected"
              : ""
          }`}
        >
          {!compact && <div className="pipeline-stage-status-circle">
            {/* {stage.status === "Passed" && (
              <span className="pipeline-stage-success-icon" aria-hidden="true">
                <img src={completedStagePng} alt="" className="pipeline-stage-status-image" />
                <span className="pipeline-stage-success-icon-mask">
                  <img src={heartCircleCheckIcon} alt="" />
                </span>
              </span>
            )} */}

            {stage.status === "Running" && <RunningStageIcon />}

            {stage.status === "Failed" && <FailedStageIcon />}

            {stage.status === "Pending" && (
              <span className="pipeline-stage-pending-icon">
                <Hourglass size={24} strokeWidth={1.7} />
              </span>
            )}
          </div>}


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
                        src={runningStepIcon}
                        alt=""
                        className="pipeline-step-running-gif"
                      />
                    </span>
                  )}

                  {step.status === "failed" && (
                    <span className="step-failed">
                      <img src={failedStepIcon} alt="" aria-hidden="true" className="pipeline-step-failed-icon" />
                    </span>
                  )}

                  {(step.status === "pending" ||
                    step.status === "not-present" ||
                    step.status === "not-applicable") && (
                    <span
                      aria-label={step.status.replace("-", " ")}
                      title={step.status.replace("-", " ")}
                    >
                      <Circle size={11} strokeWidth={1.5} />
                    </span>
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
              selectStage(stage, groupId);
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

  const renderGroupFlow = (groups: typeof stageGroups) => (
    <div className="pipeline-run-groups">
      {groups.map((group, groupIndex) => {
        const groupStages = group.stages;
        const groupStatus: PipelineStage["status"] = groupStages.some((stage) => stage.status === "Running")
          ? "Running"
          : groupStages.some((stage) => stage.status === "Failed")
            ? "Failed"
            : groupStages.every((stage) => stage.status === "Passed" || stage.status === "Skipped")
              ? groupStages.every((stage) => stage.status === "Skipped") ? "Skipped" : "Passed"
              : "Pending";
        const completedStages = groupStages.filter((stage) => stage.status === "Passed" || stage.status === "Skipped").length;
        const groupDurationSeconds = getGroupDurationSeconds(groupStages, currentTime);
        const groupDuration = groupDurationSeconds == null ? "" : formatDuration(groupDurationSeconds);
        const groupIconAsset = getGroupIconAsset(group.name);

        return (
          <div className="pipeline-run-group-wrapper" key={group.id}>
            <section className={`pipeline-run-group-card pipeline-run-group-${getStageStatusClass(groupStatus)}`}>
              {/* <div className="pipeline-run-group-status-circle">
                {groupStatus === "Passed" && <img src={completedStagePng} alt="" className="pipeline-run-group-status-image" />}
                {groupStatus === "Running" && <RunningStageIcon />}
                {groupStatus === "Failed" && <FailedStageIcon />}
                {(groupStatus === "Pending" || groupStatus === "Skipped") && (
                  <span className="pipeline-run-group-pending-icon"><Hourglass size={24} strokeWidth={1.7} /></span>
                )}
              </div> */}

              <div className="pipeline-run-group-content">
                <div className="pipeline-run-group-header">
                  <div className="pipeline-run-group-title">
                    <img src={groupIconAsset} alt="" className="pipeline-run-group-title-icon" />
                    <strong title={group.name}>{group.name}</strong>
                  </div>
                  <span className="pipeline-run-group-count">{completedStages}/{groupStages.length}</span>
                </div>

                <div className="pipeline-run-group-summary">
                  <span className={`pipeline-run-group-status ${getStageStatusClass(groupStatus)}`}>
                    <span className="status-small-dot" />
                    {groupStatus}
                  </span>
                  {groupDuration && <span className="pipeline-run-group-duration"><Clock3 size={11} />{groupDuration}</span>}
                </div>

                <div className="pipeline-run-group-stages">
                  {groupStages.map((stage) => (
                    <div className="pipeline-run-group-stage" key={getStageId(stage)}>
                      <div className="pipeline-run-group-stage-indicator">
                        {stage.status === "Passed" && <span className="group-stage-passed"><Check size={9} strokeWidth={3} /></span>}
                        {stage.status === "Running" && <span className="group-stage-running"><RunningStageIcon /></span>}
                        {stage.status === "Failed" && <span className="group-stage-failed"><X size={8} strokeWidth={3} /></span>}
                        {(stage.status === "Pending" || stage.status === "Skipped") && <Circle size={10} strokeWidth={1.5} />}
                      </div>
                      <span
                        className={`pipeline-run-group-stage-name ${stage.status === "Running" ? "running" : stage.status === "Failed" ? "failed" : ""}`}
                        title={stage.name}
                      >
                        {stage.name}
                      </span>
                      {stage.duration && <span className="pipeline-run-group-stage-duration">({stage.duration})</span>}
                    </div>
                  ))}
                </div>

              </div>
            </section>
            <button
              type="button"
              className="pipeline-run-group-view-all"
              onClick={() => applyGroupSelection(group.id)}
            >
              <Layers3 size={15} />
              View all
              <span className="view-all-arrow">›</span>
            </button>
            {groupIndex < groups.length - 1 && <div className="pipeline-group-flow-arrow" aria-hidden="true" />}
          </div>
        );
      })}
    </div>
  );



  const renderStageDetails = (stage: PipelineStage) => {
    const StageIcon = stage.icon;
    const report = getStageReport(stage);
    const artifacts = artifactState.runId === run.id
      ? artifactState.artifacts.filter((artifact) => artifact.stage_definition_id === getStageId(stage))
      : [];
    const normalizedSearch = logSearch.trim().toLowerCase();
    const logRows = getStageLogRows(stage).filter((entry) => (
      (logLevel === "all" || entry.level.toLowerCase() === logLevel)
      && (logStep === "all" || entry.stepName === logStep)
      && (!normalizedSearch || entry.message.toLowerCase().includes(normalizedSearch))
    ));
    const logText = formatStageLogs(stage, selectedStepRunId);
    const scopedReports = reportState.runId === run.id
      ? reportState.reports.filter((item) => item.artifact.stage_definition_id === getStageId(stage))
      : [];

    const downloadLogs = async () => {
      const records = await loadCompleteLogs(stage.runId, selectedStepRunId);
      const stepNames = new Map(stage.steps.map((step) => [step.id, step.name]));
      const completeLogText = records.length
        ? `${records.map((entry) =>
          `${entry.created_at ? new Date(entry.created_at).toLocaleTimeString() : "—"} [${entry.level}] [${stage.name}] [${stepNames.get(entry.step_run_id) ?? entry.step_run_id}] ${entry.message}`
        ).join("\n")}\n`
        : logText;
      const blob = new Blob([completeLogText], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pipeline-${filenamePart(run.id)}-${filenamePart(stage.name)}.log`;
      link.click();
      URL.revokeObjectURL(url);
    };

    const copyLogs = async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard API is unavailable");
        await navigator.clipboard.writeText(logText);
        setCopyStatus("success");
      } catch {
        setCopyStatus("error");
      }
    };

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
                      : stage.status === "Skipped"
                        ? "Stage was not applicable and was skipped."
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
                        src={runningStepIcon}
                        alt=""
                        className="pipeline-step-running-gif"
                      />
                    </span>
                  )}

                  {step.status === "failed" && (
                    <span className="step-failed">
                      <img src={failedStepIcon} alt="" aria-hidden="true" className="pipeline-step-failed-icon" />
                    </span>
                  )}

                  {(step.status === "pending" ||
                    step.status === "not-present" ||
                    step.status === "not-applicable") && (
                    <span
                      aria-label={step.status.replace("-", " ")}
                      title={step.status.replace("-", " ")}
                    >
                      <Circle size={11} strokeWidth={1.5} />
                    </span>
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
              {["logs", "artifacts", "report", "reports"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={activeTab === tab ? "active" : ""}
                  onClick={() => selectDetailTab(tab)}
                >
                  {tab === "logs"
                    ? "Logs"
                    : tab === "artifacts"
                      ? "Artifacts"
                      : tab === "report"
                        ? "Stage Report"
                        : "Reports"}
                </button>
              ))}
            </div>

            <div className="stage-details-actions">
              {activeTab === "logs" &&
                stage.status === "Running" &&
                !isFollowingSelectedStage && (
                  <button type="button" onClick={jumpToLatestLog}>
                    Jump to latest
                  </button>
                )}
              <button
                type="button"
                onClick={() => void retryStage(stage)}
                disabled={stage.status !== "Failed" || Boolean(retryingStageId)}
              >
                <RefreshCw size={13} />
                {retryingStageId === getStageId(stage) ? "Retrying..." : "Retry stage"}
              </button>
              <button type="button" onClick={downloadLogs}>
                <Download size={13} />
                Download logs
              </button>
              <button type="button" onClick={() => void copyLogs()}>
                <Copy size={13} />
                {copyStatus === "success" ? "Copied" : copyStatus === "error" ? "Copy failed" : "Copy logs"}
              </button>
            </div>
          </div>
          {retryError && <p role="alert" className="pipeline-api-error">{retryError}</p>}

          {activeTab === "logs" && <div className="stage-details-filter-row">
            <label className="stage-details-search">
              <Search size={14} />
              <input
                placeholder={`Search ${stage.name.toLowerCase()} logs...`}
                value={logSearch}
                onChange={(event) => setLogSearch(event.target.value)}
              />
            </label>
            <select value={logLevel} onChange={(event) => setLogLevel(event.target.value)}>
              <option value="all">All levels</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
            <select value={logStep} onChange={(event) => setLogStep(event.target.value)}>
              <option value="all">All steps</option>
              {stage.steps.map((step) => (
                <option key={step.name} value={step.name}>
                  {step.name}
                </option>
              ))}
            </select>
          </div>}

          {activeTab === "logs" && (
            <>
              <div
                className="stage-details-log-table"
                ref={logContainerRef}
                onScroll={handleLogScroll}
              >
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
            </>
          )}

          {activeTab === "artifacts" && (
            <div className="stage-details-resource-panel">
              <h3>Artifacts</h3>
              <div className="stage-resource-list">
                {artifactState.runId === run.id && artifactState.loading ? <p>Loading artifacts...</p>
                  : artifactState.runId === run.id && artifactState.error ? <p role="alert">{artifactState.error}</p>
                    : artifacts.length ? artifacts.map((artifact) => (
                      <div className="stage-resource-item" key={artifact.id}>
                        <Package size={15} />
                        <span>{artifact.name}</span>
                        <button type="button" aria-label={`Download ${artifact.name}`} onClick={() => downloadReport(artifact)}>
                          <Download size={13} />
                        </button>
                      </div>
                    )) : <p>No artifacts are available for this stage.</p>}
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

          {activeTab === "reports" && (
            <div className="stage-details-resource-panel stage-reports-panel">
              <h3>{stage.name} Reports</h3>
              {reportState.runId === run.id && reportState.loading ? (
                <p>Loading generated reports...</p>
              ) : reportState.runId === run.id && reportState.error ? (
                <p role="alert" className="stage-report-error">{reportState.error}</p>
              ) : scopedReports.length === 0 ? (
                <p>No generated report is available for this stage.</p>
              ) : (
                <div className="stage-generated-report-groups">
                  <section className="stage-generated-report-group">
                    <h4>{stage.name}</h4>
                    {scopedReports.map(({ artifact, view, error }) => (
                      <article className="stage-generated-report" key={artifact.id}>
                            <div className="stage-generated-report-header">
                              <div>
                                <strong>{artifact.name}</strong>
                                <span>{view?.headline ?? artifact.relative_path}</span>
                              </div>
                              <div className="stage-generated-report-actions">
                                {view && (
                                  <button type="button" onClick={() => toggleRawReport(artifact.id)}>
                                    {rawReportIds.has(artifact.id) ? "Hide Raw" : "View Raw"}
                                  </button>
                                )}
                                <button type="button" onClick={() => downloadReport(artifact)}>
                                  <Download size={12} />
                                  Download report
                                </button>
                              </div>
                            </div>
                            {error ? (
                              <p role="alert" className="stage-report-error">{error}</p>
                            ) : view ? (
                              <>
                                {view.findings.length === 0 ? (
                                  <p>No findings were reported.</p>
                                ) : (
                                  <div className="stage-generated-findings">
                                    {view.findings.slice(0, 100).map((finding, findingIndex) => (
                                      <div className="stage-generated-finding" key={findingIndex}>
                                        {finding.fields.map((field) => (
                                          <div key={`${field.label}-${field.value}`}>
                                            <span>{field.label}</span>
                                            <strong>{field.value}</strong>
                                          </div>
                                        ))}
                                      </div>
                                    ))}
                                    {view.findings.length > 100 && (
                                      <p>Showing the first 100 of {view.findings.length} findings. View Raw for the complete report.</p>
                                    )}
                                  </div>
                                )}
                                {rawReportIds.has(artifact.id) && (
                                  <pre className="stage-generated-report-raw">{view.raw}</pre>
                                )}
                              </>
                            ) : null}
                      </article>
                    ))}
                  </section>
                </div>
              )}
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
          <span>{runDurationSeconds == null ? "—" : formatDuration(runDurationSeconds)}</span>
        </div>
        <div className="pipeline-run-title-row">
          <h1>Pipeline run</h1>
          <div className="pipeline-run-card-actions">
            <button
              type="button"
              className={`pipeline-run-full-logs-button ${showFullLogs ? "active" : ""}`}
              onClick={toggleFullLogs}
              aria-pressed={showFullLogs}
            >
              <Logs size={14} />
              Full logs
            </button>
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
      <section className="pipeline-release-evidence" aria-label="Immutable release evidence">
        <div>
          <span className="pipeline-release-label">Immutable release</span>
          <strong>
            {releaseState.runId !== run.id || releaseState.loading
              ? "Checking release evidence"
              : latestRelease
                ? latestRelease.status.toUpperCase()
                : "NOT CREATED"}
          </strong>
        </div>
        <div>
          <span>Published image</span>
          <code title={latestRelease?.image_reference ?? run.runtime_outputs.image_digest}>
            {latestRelease?.image_reference
              ?? run.runtime_outputs.image_digest
              ?? "No verified immutable digest"}
          </code>
        </div>
        <div>
          <span>Source commit</span>
          <code>{latestRelease?.source_commit ?? run.source_commit ?? "Unavailable"}</code>
        </div>
        <div>
          <span>Run / created</span>
          <strong>
            {run.id.slice(0, 8)} · {latestRelease
              ? new Date(latestRelease.created_at).toLocaleString()
              : "No release timestamp"}
          </strong>
        </div>
        {releaseState.error && <p role="status">{releaseState.error}</p>}
      </section>

      {!selectedStage && !showFullLogs && (
        <>
          {ciStageGroups.length > 0 && (
            <>
              <div className="pipeline-run-pipeline-heading"><h2>Continuous Integration (CI)</h2></div>
              {renderGroupFlow(ciStageGroups)}
            </>
          )}

          {cdStageGroups.length > 0 && (
            <section className="pipeline-run-cd-section">
              <div className="pipeline-run-pipeline-heading pipeline-run-cd-heading">
                <h2>Continuous delivery/deployment (CD)</h2>
              </div>
              {renderGroupFlow(cdStageGroups)}
            </section>
          )}
        </>
      )}

      {!selectedStage && showFullLogs && (
        <div className="pipeline-run-logs-section pipeline-run-full-logs-section">
            <div className="pipeline-run-logs-heading">
              <div className="pipeline-run-logs-title">
                <button type="button" className="pipeline-run-logs-back" onClick={toggleFullLogs}>
                  <ArrowLeft size={13} /> Back to stages
                </button>
                <TerminalIcon />
                <h2>Full logs</h2>
                <span>Step logs</span>
              </div>
              <div className="pipeline-run-logs-status">
                <button type="button" onClick={() => void downloadPipelineLogs()}><Download size={13} /> Download logs</button>
                <button type="button" onClick={() => void copyPipelineLogs()}><Copy size={13} /> {copyStatus === "success" ? "Copied" : copyStatus === "error" ? "Copy failed" : "Copy logs"}</button>
                <span className={`pipeline-run-status-badge ${run.status.toLowerCase()}`}><span className="pipeline-run-status-dot" />{run.status}</span>
                <strong>{runDurationSeconds == null ? "—" : formatDuration(runDurationSeconds)}</strong>
              </div>
            </div>
            <div className="pipeline-run-terminal">
              {runLogEntries.length === 0 ? <div className="terminal-line terminal-normal">No step output has been recorded yet.</div> : runLogEntries.map((entry, index) => (
                <div key={`${entry.stepName}-${index}`} className={`terminal-line ${entry.kind === "command" ? "terminal-command" : entry.kind === "error" ? "terminal-running" : "terminal-normal"}`}>
                  {entry.kind === "command" && <span className="terminal-prompt">$</span>}{entry.text}
                </div>
              ))}
            </div>
          </div>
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
              {selectedGroup ? selectedGroup.name : "Pipeline"}
            </h2>
          </div>

          <div className="pipeline-run-stages-scroll pipeline-run-stages-scroll-compact">
            <div className="pipeline-run-stages">
              {(selectedGroup?.stages ?? stages).map((stage, index, stageList) =>
                renderStage(stage, index, stageList, true, selectedGroup?.id),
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
      <img src={heartCrackIcon} alt="" aria-hidden="true" />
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
