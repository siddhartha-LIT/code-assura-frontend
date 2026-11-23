import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowRight, Boxes, CheckCircle2, CircleOff,
  Cloud, ExternalLink, FolderKanban, Gauge, GitBranch, HeartPulse,
  History, Layers3, LockKeyhole, Plus, RefreshCw, Rocket, Server,
  ShieldAlert, ShieldCheck, XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { api } from "../../../api/client";
import type { ExecutionStatus, PipelineSummary, Project, RunSummary } from "../../../api/types";
import "./Dashboard.css";
import "./DashboardTrends.css";

type RangeDays = 7 | 14 | 30;
interface DashboardRun extends RunSummary { projectId: string; projectName: string; pipelineName: string }
interface PipelineContext { pipeline: PipelineSummary; project: Project }
interface Snapshot {
  projects: Project[];
  projectTotal: number;
  pipelineContexts: PipelineContext[];
  queriedPipelineIds: Set<string>;
  runs: DashboardRun[];
  runTotals: Record<string, number>;
  incomplete: boolean;
}

const MAX_PROJECTS = 100;
const MAX_PIPELINES = 32;
const RUNS_PER_PIPELINE = 50;
const REQUEST_DEDUPE_MS = 2_000;
const dashboardRequests = new Map<string, { startedAt: number; promise: Promise<unknown> }>();

const dedupeDashboardRequest = <T,>(key: string, request: () => Promise<T>): Promise<T> => {
  const existing = dashboardRequests.get(key);
  if (existing && Date.now() - existing.startedAt < REQUEST_DEDUPE_MS) {
    return existing.promise as Promise<T>;
  }
  const promise = request();
  dashboardRequests.set(key, { startedAt: Date.now(), promise });
  void promise.catch(() => {
    if (dashboardRequests.get(key)?.promise === promise) dashboardRequests.delete(key);
  });
  return promise;
};
const EXECUTION_STATUSES: ExecutionStatus[] = [
  "PASSED", "FAILED", "RUNNING", "PENDING", "QUEUED",
  "WAITING_APPROVAL", "SKIPPED", "CANCELLED", "BLOCKED",
];
const formatDate = (value: string | null) => value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
const formatDuration = (seconds: number | null) => seconds == null ? "—" : `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;
const inRange = (date: string, days: number) => Date.parse(date) >= Date.now() - days * 86_400_000;
const localDateKey = (value: Date) => [
  value.getFullYear(),
  String(value.getMonth() + 1).padStart(2, "0"),
  String(value.getDate()).padStart(2, "0"),
].join("-");
const runStartTime = (run: RunSummary) => run.started_at ?? run.created_at;
const inLocalDateRange = (value: string, days: number) => {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  return Date.parse(value) >= start.getTime();
};

interface ExecutionTrendRow {
  key: string;
  label: string;
  fullLabel: string;
  total: number;
  counts: Record<ExecutionStatus, number>;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rangeDays, setRangeDays] = useState<RangeDays>(14);
  const [projectScope, setProjectScope] = useState("all");
  const [refreshedAt, setRefreshedAt] = useState<Date | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const projectPage = await dedupeDashboardRequest(
        `projects:0:${MAX_PROJECTS}`,
        () => api.listProjects(0, MAX_PROJECTS),
      );
      const pipelineContexts = projectPage.items.flatMap((project) => project.pipelines.map((pipeline) => ({ project, pipeline })));
      const queried = pipelineContexts.slice(0, MAX_PIPELINES);
      setSnapshot({
        projects: projectPage.items,
        projectTotal: projectPage.total,
        pipelineContexts,
        queriedPipelineIds: new Set(),
        runs: [],
        runTotals: {},
        incomplete: projectPage.total > projectPage.items.length || pipelineContexts.length > queried.length,
      });
      const results = await Promise.allSettled(queried.map(async ({ project, pipeline }) => {
        const page = await dedupeDashboardRequest(
          `runs:${pipeline.id}:0:${RUNS_PER_PIPELINE}`,
          () => api.listRuns(pipeline.id, 0, RUNS_PER_PIPELINE),
        );
        return { pipelineId: pipeline.id, total: page.total, runs: page.items.map((run): DashboardRun => ({ ...run, projectId: project.id, projectName: project.name, pipelineName: pipeline.name })) };
      }));
      const fulfilled = results.filter((result): result is PromiseFulfilledResult<{ pipelineId: string; total: number; runs: DashboardRun[] }> => result.status === "fulfilled");
      setSnapshot({
        projects: projectPage.items,
        projectTotal: projectPage.total,
        pipelineContexts,
        queriedPipelineIds: new Set(fulfilled.map((result) => result.value.pipelineId)),
        runs: fulfilled.flatMap((result) => result.value.runs).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
        runTotals: Object.fromEntries(fulfilled.map((result) => [result.value.pipelineId, result.value.total])),
        incomplete: projectPage.total > projectPage.items.length || pipelineContexts.length > queried.length || fulfilled.length < queried.length,
      });
      setRefreshedAt(new Date());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load engineering data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboard();
  }, [loadDashboard]);

  const scopedProjects = useMemo(() => snapshot?.projects.filter((project) => projectScope === "all" || project.id === projectScope) ?? [], [projectScope, snapshot]);
  const scopedPipelines = useMemo(() => snapshot?.pipelineContexts.filter(({ project }) => projectScope === "all" || project.id === projectScope) ?? [], [projectScope, snapshot]);
  const scopedPipelineIds = useMemo(() => new Set(scopedPipelines.map(({ pipeline }) => pipeline.id)), [scopedPipelines]);
  const scopedRuns = useMemo(() => snapshot?.runs.filter((run) => scopedPipelineIds.has(run.pipeline_id) && inRange(run.created_at, rangeDays)) ?? [], [rangeDays, scopedPipelineIds, snapshot]);
  const statusCount = (status: string) => scopedRuns.filter((run) => run.status === status).length;
  const runningRuns = scopedRuns.filter((run) => run.status === "RUNNING" || run.status === "QUEUED").length;
  const failedRuns = statusCount("FAILED");
  const configuredPipelines = scopedPipelines.filter(({ pipeline }) => pipeline.current_config_version_id).length;
  const projectsNeedingConfiguration = scopedProjects.filter((project) => project.pipelines.length === 0 || project.pipelines.every((pipeline) => !pipeline.current_config_version_id));

  const trendRuns = useMemo(() => snapshot?.runs.filter((run) =>
    scopedPipelineIds.has(run.pipeline_id) && inLocalDateRange(runStartTime(run), rangeDays)
  ) ?? [], [rangeDays, scopedPipelineIds, snapshot]);
  const chartRows = useMemo<ExecutionTrendRow[]>(() => {
    const rows = Array.from({ length: rangeDays }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (rangeDays - index - 1));
      return {
        key: localDateKey(date),
        label: date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        fullLabel: date.toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric", year: "numeric" }),
        total: 0,
        counts: Object.fromEntries(EXECUTION_STATUSES.map((status) => [status, 0])) as Record<ExecutionStatus, number>,
      };
    });
    const rowMap = new Map(rows.map((row) => [row.key, row]));
    trendRuns.forEach((run) => {
      const row = rowMap.get(localDateKey(new Date(runStartTime(run))));
      if (!row) return;
      row.counts[run.status] += 1;
      row.total += 1;
    });
    return rows;
  }, [rangeDays, trendRuns]);
  const trendStatusCount = (status: ExecutionStatus) => trendRuns.filter((run) => run.status === status).length;

  const attentionItems = useMemo(() => {
    const failures = scopedRuns.filter((run) => run.status === "FAILED").slice(0, 3).map((run) => ({ id: run.id, tone: "critical", title: `${run.pipelineName} failed`, meta: `${run.projectName} · ${formatDate(run.finished_at ?? run.created_at)}`, action: () => navigate(`/devops/projects/${run.projectId}/pipelines/${run.pipeline_id}/runs/${run.id}`) }));
    const configuration = projectsNeedingConfiguration.slice(0, 1).map((project) => ({ id: `project-${project.id}`, tone: "warning", title: `${project.name} needs pipeline configuration`, meta: "No configured pipeline is available", action: () => navigate(`/devops/projects/${project.id}`) }));
    return [...failures, ...configuration];
  }, [navigate, projectsNeedingConfiguration, scopedRuns]);

  if (!snapshot) {
    if (loading) return <div className="command-state"><RefreshCw className="spin" size={24} />Loading engineering command center...</div>;
    return <div className="command-state error"><AlertTriangle size={25} /><strong>Dashboard unavailable</strong><span>{error || "Unable to load engineering data."}</span><button type="button" onClick={() => void loadDashboard()}>Try again</button></div>;
  }
  if (snapshot.projects.length === 0) return <div className="command-state empty"><FolderKanban size={34} /><h1>Create your first project</h1><p>Start by adding a project, then configure its CI pipeline.</p><button type="button" onClick={() => navigate("/devops/new-project")}><Plus size={16} /> Create Project</button></div>;

  const completedRuns = scopedRuns.filter((run) => run.status === "PASSED" || run.status === "FAILED");
  const passRate = completedRuns.length
    ? Math.round(completedRuns.filter((run) => run.status === "PASSED").length / completedRuns.length * 100)
    : null;
  const pipelineCoverage = scopedPipelines.length
    ? Math.round(configuredPipelines / scopedPipelines.length * 100)
    : null;
  const knownKpis = [
    { label: "Projects", value: projectScope === "all" ? snapshot.projectTotal : scopedProjects.length, description: `${scopedPipelines.length} pipelines in scope`, icon: Boxes, tone: "indigo", path: "/devops/projects" },
    { label: "Active runs", value: runningRuns, description: "Running and queued now", icon: Activity, tone: "blue", path: projectScope !== "all" ? `/devops/projects/${projectScope}` : "/devops/projects" },
    { label: "Failed runs", value: failedRuns, description: `Within the ${rangeDays}-day window`, icon: XCircle, tone: "red", path: projectScope !== "all" ? `/devops/projects/${projectScope}` : "/devops/projects" },
    { label: "Delivery performance", value: passRate == null ? "—" : `${passRate}%`, description: "Passed completed executions", icon: Gauge, tone: "green", path: projectScope !== "all" ? `/devops/projects/${projectScope}` : "/devops/projects" },
    { label: "Security posture", value: "Run-scoped", description: "Reports available per execution", icon: ShieldCheck, tone: "violet", path: "/devops/security" },
    { label: "Pipeline readiness", value: pipelineCoverage == null ? "—" : `${pipelineCoverage}%`, description: `${configuredPipelines} of ${scopedPipelines.length} configured`, icon: Rocket, tone: "cyan", path: "/devops/projects" },
  ];

  return <div className="command-center">
    <header className="command-header">
      <div className="command-heading">
        <span className="command-eyebrow"><Activity size={14} /> CodeAssura AI · Delivery Intelligence</span>
        <h1>Engineering Command Center</h1>
        <p>Operational clarity across projects, pipelines, delivery risk and engineering readiness.</p>
        <span className="command-live"><i /> Projects and pipeline runs connected{loading ? " · refreshing run intelligence" : ""}</span>
      </div>
      <div className="command-header-actions">
        <div className="command-controls">
          <label>Project<select value={projectScope} onChange={(event) => setProjectScope(event.target.value)}><option value="all">All projects</option>{snapshot.projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label>
          <label>Date range<select value={rangeDays} onChange={(event) => setRangeDays(Number(event.target.value) as RangeDays)}><option value={7}>Last 7 days</option><option value={14}>Last 14 days</option><option value={30}>Last 30 days</option></select></label>
          <button type="button" className="icon-button" onClick={() => void loadDashboard()} disabled={loading} title="Refresh data"><RefreshCw className={loading ? "spin" : ""} size={17} /></button>
        </div>
        <div className="command-quick-actions">
          <button type="button" className="secondary" onClick={() => navigate("/devops/projects")}>View projects</button>
          <button type="button" onClick={() => navigate("/devops/new-project")}><Plus size={16} /> New project</button>
        </div>
        <small>Updated {refreshedAt ? refreshedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "after run data loads"}</small>
      </div>
    </header>

    {(error || snapshot.incomplete) && <div className="command-notice"><AlertTriangle size={16} />{error || `Run intelligence is bounded to ${MAX_PIPELINES} pipelines and ${RUNS_PER_PIPELINE} recent runs per pipeline.`}</div>}

    <section className="command-kpis" aria-label="Engineering performance summary">{knownKpis.map(({ label, value, description, icon: Icon, tone, path }) => <button type="button" className={`command-kpi ${tone}`} key={label} onClick={() => navigate(path)}><span className="kpi-icon"><Icon size={20} /></span><span className="kpi-copy"><small>{label}</small><strong>{value}</strong><em>{description}</em></span><ArrowRight size={16} /></button>)}</section>

    <div className="command-grid command-grid-primary command-intelligence-row">
      <section className="command-panel deployments-panel">
        <PanelTitle icon={Cloud} title="Deployment Intelligence" subtitle="Promotion path and environment readiness" action="Deployment workspace" onAction={() => navigate("/devops/deployments")} />
        <div className="deployment-flow">{["DEV", "QA", "UAT", "PROD"].map((environment, index) => <div className="deployment-step" key={environment}><span><Cloud size={17} /></span><div><strong>{environment}</strong><small>{environment === "QA" ? "QA environment · QAOps planned" : "Awaiting deployment data"}</small></div>{index < 3 && <ArrowRight size={17} />}</div>)}</div>
        <div className="integration-banner"><CircleOff size={19} /><div><strong>Deployment integration required</strong><span>Environment health, release strategy, image digest, promotion and rollback data are not exposed by the current backend.</span></div><button type="button" onClick={() => navigate("/devops/integrations")}>Review integrations</button></div>
      </section>
      <section className="command-panel attention-panel"><PanelTitle icon={AlertTriangle} title="Needs Attention" subtitle="Real failures and configuration gaps" />
        {attentionItems.length ? <div className="attention-list">{attentionItems.map((item) => <button type="button" key={item.id} onClick={item.action}><span className={item.tone} /><div><strong>{item.title}</strong><small>{item.meta}</small></div><ArrowRight size={15} /></button>)}</div> : <div className="compact-empty success"><CheckCircle2 size={24} /><strong>No loaded issues</strong><span>No failed executions or project configuration gaps in this view.</span></div>}
      </section>
    </div>

    <div className="command-grid command-grid-primary command-analytics-row">
      <ExecutionTrends rows={chartRows} runs={trendRuns} rangeDays={rangeDays} onRangeChange={setRangeDays} loading={loading} passed={trendStatusCount("PASSED")} failed={trendStatusCount("FAILED")} running={trendStatusCount("RUNNING")} />
      <section className="command-panel distribution-panel"><PanelTitle icon={Gauge} title="Execution Health" subtitle="Actual loaded run status distribution" />
        <div className="distribution-total"><strong>{scopedRuns.length}</strong><span>executions in scope</span></div>
        <StatusBar label="Passed" value={statusCount("PASSED")} total={scopedRuns.length} tone="passed" />
        <StatusBar label="Failed" value={failedRuns} total={scopedRuns.length} tone="failed" />
        <StatusBar label="Running / queued" value={runningRuns} total={scopedRuns.length} tone="running" />
        <StatusBar label="Other states" value={Math.max(0, scopedRuns.length - statusCount("PASSED") - failedRuns - runningRuns)} total={scopedRuns.length} tone="other" />
        <p className="data-explanation">Counts reflect the selected project and date range. Running work is not treated as a completed outcome.</p>
      </section>
    </div>

    <div className="command-grid command-grid-secondary">
      <section className="command-panel security-panel"><PanelTitle icon={ShieldCheck} title="Security Intelligence" subtitle="Run-level evidence with honest aggregation boundaries" action="Open DevSecOps" onAction={() => navigate("/devops/security")} />
        <div className="security-brief"><span><ShieldAlert size={22} /></span><div><strong>Security reports are available per pipeline run</strong><p>Cross-project vulnerability totals are intentionally not inferred without an authorized findings API.</p></div></div>
        <div className="scanner-row"><span>Execution scanners</span>{["Semgrep", "Bandit", "Trivy", "Gitleaks", "pip-audit"].map((scanner) => <b key={scanner}>{scanner}</b>)}</div>
      </section>
      <section className="command-panel readiness-panel"><PanelTitle icon={Layers3} title="Release & Operations Readiness" subtitle="Capability status without simulated operational data" />
        <div className="readiness-list">
          <button type="button" onClick={() => navigate("/devops/releases")}><GitBranch /><span><strong>Releases & approvals</strong><small>Promotion and rollback API required</small></span><b>Integration</b><ArrowRight /></button>
          <button type="button" onClick={() => navigate("/devops/security")}><LockKeyhole /><span><strong>DevSecOps → QA Environment → QAOps</strong><small>QAOps handoff is not connected</small></span><b>Planned</b><ArrowRight /></button>
          <button type="button" onClick={() => navigate("/devops/operations")}><HeartPulse /><span><strong>Environment health</strong><small>Monitoring and health contracts required</small></span><b>Integration</b><ArrowRight /></button>
          <button type="button" onClick={() => navigate("/devops/assessment")}><Gauge /><span><strong>DORA intelligence</strong><small>Deployment and incident data required</small></span><b>Integration</b><ArrowRight /></button>
        </div>
      </section>
    </div>

    <section className="command-panel table-panel"><PanelTitle icon={History} title="Recent Pipeline Runs" subtitle={`Latest real executions · ${rangeDays}-day filter`} />
      {scopedRuns.length ? <div className="command-table-wrap"><table><thead><tr><th>Pipeline</th><th>Project</th><th>Branch</th><th>Trigger</th><th>Status</th><th>Duration</th><th>Started</th><th /></tr></thead><tbody>{scopedRuns.slice(0, 10).map((run) => <tr key={run.id}><td><strong>{run.pipelineName}</strong></td><td>{run.projectName}</td><td><span className="branch"><GitBranch size={14} />{run.source_branch ?? "—"}</span></td><td>{run.trigger_type ?? "—"}</td><td><span className={`status ${run.status.toLowerCase()}`}>{run.status}</span></td><td>{formatDuration(run.duration_seconds)}</td><td>{formatDate(run.started_at ?? run.created_at)}</td><td><button type="button" onClick={() => navigate(`/devops/projects/${run.projectId}/pipelines/${run.pipeline_id}/runs/${run.id}`)}>Inspect <ExternalLink size={13} /></button></td></tr>)}</tbody></table></div> : <div className="compact-empty"><History size={22} /><strong>No pipeline runs in this range</strong><span>Choose a longer date range or another project.</span></div>}
    </section>

    <div className="command-grid command-grid-bottom">
      <section className="command-panel project-health"><PanelTitle icon={FolderKanban} title="Project Portfolio" subtitle="Configuration and latest loaded execution" action="All projects" onAction={() => navigate("/devops/projects")} />
        <div className="project-list">{scopedProjects.slice(0, 6).map((project) => { const latest = scopedRuns.find((run) => run.projectId === project.id); return <button type="button" key={project.id} onClick={() => navigate(`/devops/projects/${project.id}`)}><span className="project-icon-tile"><FolderKanban size={18} /></span><span><strong>{project.name}</strong><small>{project.pipelines.length} pipeline{project.pipelines.length === 1 ? "" : "s"}</small></span><b className={`status ${latest?.status.toLowerCase() ?? "pending"}`}>{latest?.status ?? (project.pipelines.length ? "NO RUN" : "SETUP")}</b></button>; })}</div>
      </section>
      <section className="command-panel activity-feed"><PanelTitle icon={Activity} title="Recent Activity" subtitle="Derived from projects and pipeline runs" />
        {[...scopedRuns.slice(0, 4).map((run) => ({ id: run.id, icon: run.status === "FAILED" ? XCircle : CheckCircle2, title: `${run.pipelineName} ${run.status.toLowerCase()}`, meta: `${run.projectName} · ${formatDate(run.created_at)}` })), ...scopedProjects.slice(0, 2).map((project) => ({ id: project.id, icon: FolderKanban, title: `${project.name} created`, meta: formatDate(project.created_at) }))].slice(0, 5).map((item) => { const Icon = item.icon; return <div key={`${item.id}-${item.title}`}><span><Icon size={16} /></span><p><strong>{item.title}</strong><small>{item.meta}</small></p></div>; })}
      </section>
      <section className="command-panel integration-panel"><PanelTitle icon={Server} title="Unified Integration Status" subtitle="Authoritative source availability" action="Manage" onAction={() => navigate("/devops/integrations")} />
        <div className="integration-status-list"><div><span className="connected"><i />Projects API</span><b>Connected</b></div><div><span className="connected"><i />Pipeline runs API</span><b>Connected</b></div><div><span><i />Deployments & health</span><b>Awaiting API</b></div><div><span><i />Security aggregation</span><b>Awaiting API</b></div><div><span><i />QAOps handoff</span><b>Awaiting integration</b></div></div>
      </section>
    </div>
  </div>;
};

const PanelTitle = ({ icon: Icon, title, subtitle, action, onAction }: { icon: typeof Activity; title: string; subtitle: string; action?: string; onAction?: () => void }) => <div className="panel-title"><span><Icon size={18} /></span><div><h2>{title}</h2><p>{subtitle}</p></div>{action && <button type="button" onClick={onAction}>{action}<ArrowRight size={13} /></button>}</div>;

const TREND_SERIES: Array<{ key: string; label: string; statuses: ExecutionStatus[] }> = [
  { key: "passed", label: "Passed", statuses: ["PASSED"] },
  { key: "failed", label: "Failed", statuses: ["FAILED"] },
  { key: "running", label: "Running", statuses: ["RUNNING"] },
  { key: "pending", label: "Pending / queued", statuses: ["PENDING", "QUEUED", "WAITING_APPROVAL"] },
  { key: "skipped", label: "Skipped", statuses: ["SKIPPED"] },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
  { key: "blocked", label: "Blocked", statuses: ["BLOCKED"] },
];

const STATUS_LABELS: Record<ExecutionStatus, string> = {
  PASSED: "Passed",
  FAILED: "Failed",
  RUNNING: "Running",
  PENDING: "Pending",
  QUEUED: "Queued",
  WAITING_APPROVAL: "Waiting approval",
  SKIPPED: "Skipped",
  CANCELLED: "Cancelled",
  BLOCKED: "Blocked",
};

const ExecutionTrends = ({
  rows,
  runs,
  rangeDays,
  onRangeChange,
  loading,
  passed,
  failed,
  running,
}: {
  rows: ExecutionTrendRow[];
  runs: DashboardRun[];
  rangeDays: RangeDays;
  onRangeChange: (range: RangeDays) => void;
  loading: boolean;
  passed: number;
  failed: number;
  running: number;
}) => {
  const maximum = Math.max(1, ...rows.map((row) => row.total));
  const scaleMaximum = Math.max(4, Math.ceil(maximum / 4) * 4);
  const ticks = [scaleMaximum, scaleMaximum * 0.75, scaleMaximum * 0.5, scaleMaximum * 0.25, 0];
  const labelInterval = Math.max(1, Math.ceil(rangeDays / 7));

  return <section className="command-panel trend-panel" aria-busy={loading}>
    <div className="trend-heading">
      <div className="panel-title"><span><Activity size={18} /></span><div><h2>CI/CD Execution Trends</h2><p>Local start date; creation date is used only for runs that have not started</p></div></div>
      <div className="trend-range" aria-label="Execution trend date range">
        {([7, 14, 30] as RangeDays[]).map((range) => <button type="button" className={rangeDays === range ? "active" : ""} key={range} onClick={() => onRangeChange(range)}>{range}D</button>)}
      </div>
    </div>

    <div className="trend-summary" aria-label="Execution summary">
      <div><span>Total executions</span><strong>{runs.length}</strong></div>
      <div className="passed"><span>Successful</span><strong>{passed}</strong></div>
      <div className="failed"><span>Failed</span><strong>{failed}</strong></div>
      <div className="running"><span>Currently running</span><strong>{running}</strong></div>
    </div>

    {loading && <div className="trend-refreshing"><RefreshCw className="spin" size={12} /> Refreshing execution data</div>}
    {runs.length ? <>
      <div className="execution-chart-shell">
        <span className="execution-chart-y-title">Executions</span>
        <div className="execution-chart-y-axis" aria-hidden="true">{ticks.map((tick) => <span key={tick}>{tick}</span>)}</div>
        <div className="execution-chart-plot">
          <div className="execution-chart-grid" aria-hidden="true">{ticks.map((tick) => <i key={tick} />)}</div>
          <div className="execution-chart-bars">
            {rows.map((row, index) => {
              const tooltipStatuses = EXECUTION_STATUSES.filter((status) =>
                ["PASSED", "FAILED", "RUNNING"].includes(status) || row.counts[status] > 0
              );
              return <div className="execution-trend-day" key={row.key}>
                <div
                  className="execution-trend-bar-slot"
                  role="img"
                  tabIndex={row.total ? 0 : -1}
                  aria-label={`${row.fullLabel}: ${row.total} total executions`}
                >
                  {row.total > 0 && <div className="execution-trend-stack" style={{ "--stack-height": `${row.total / scaleMaximum * 100}%` } as CSSProperties}>
                    {TREND_SERIES.map((series) => {
                      const count = series.statuses.reduce((sum, status) => sum + row.counts[status], 0);
                      return count ? <i className={series.key} key={series.key} style={{ "--segment-size": `${count / row.total * 100}%` } as CSSProperties} /> : null;
                    })}
                  </div>}
                  {row.total > 0 && <div className="execution-tooltip" role="tooltip">
                    <strong>{row.fullLabel}</strong>
                    <div className="execution-tooltip-total"><span>Total runs</span><b>{row.total}</b></div>
                    {tooltipStatuses.map((status) => <div key={status}><span className={status.toLowerCase()}>{STATUS_LABELS[status]}</span><b>{row.counts[status]}</b></div>)}
                  </div>}
                </div>
                <time dateTime={row.key}>{index % labelInterval === 0 || index === rows.length - 1 ? row.label : ""}</time>
              </div>;
            })}
          </div>
        </div>
        <span className="execution-chart-x-title">Run start date</span>
      </div>
      <div className="execution-legend" aria-label="Execution status legend">{TREND_SERIES.map((series) => <span className={series.key} key={series.key}>{series.label}</span>)}</div>
    </> : <div className="trend-empty"><History size={24} /><strong>No executions in this date range</strong><span>Try a longer range or select another project. No counts are estimated.</span></div>}
  </section>;
};

const StatusBar = ({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) => <div className="status-bar"><div><span>{label}</span><strong>{value}</strong></div><div><i className={tone} style={{ width: `${total ? value / total * 100 : 0}%` }} /></div></div>;
export default Dashboard;
