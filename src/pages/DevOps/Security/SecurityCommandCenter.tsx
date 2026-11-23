import {
  Activity, AlertTriangle, ArrowRight, BarChart3, CheckCircle2,
  ChevronLeft, ChevronRight, ClipboardCheck, Clock3,
  FileCheck2, Filter, History, Info, ListFilter, LockKeyhole,
  RefreshCw, Search, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles,
  Target, TriangleAlert, X, XCircle,
} from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../../../api/client";
import type { Project } from "../../../api/types";

import { mapSecurityFinding, securityDataProvider } from "./securityProvider";
import type {
  FindingStatus, SecurityFinding, SecurityScanner, SecuritySeverity, SecuritySnapshot,
} from "./securityTypes";
import "./SecurityCommandCenter.css";

const getMinimumExceptionDate = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

type SecurityPage = "overview" | "findings" | "analytics" | "policies" | "remediation" | "compliance" | "audit";

const PAGE_SIZE = 7;
const severityOrder: Record<SecuritySeverity, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3, UNKNOWN: 4 };
const severityColors: Record<SecuritySeverity, string> = {
  CRITICAL: "#dc2626", HIGH: "#f97316", MEDIUM: "#f59e0b", LOW: "#2563eb", UNKNOWN: "#94a3b8",
};
const routeMap: Record<SecurityPage, string> = {
  overview: "/devops/security",
  findings: "/devops/security/findings",
  analytics: "/devops/security/analytics",
  policies: "/devops/security/policies",
  remediation: "/devops/security/remediation",
  compliance: "/devops/security/compliance",
  audit: "/devops/security/audit",
};
const pageTitles: Record<SecurityPage, [string, string]> = {
  overview: ["Security Command Center", "Prioritized security posture from authorized pipeline scanner results."],
  findings: ["Security Findings", "Explore normalized findings across supported scanners."],
  analytics: ["Vulnerability Analytics", "Understand severity, scanner, project and execution patterns."],
  policies: ["Policies & Gates", "Read-only representation of the pipeline security policy concepts."],
  remediation: ["Risk Remediation", "Prioritize findings and review recommended engineering actions."],
  compliance: ["Compliance Evidence", "Pipeline evidence inventory—not a certification or attestation."],
  audit: ["Security Audit History", "Scanner and gate activity from authorized pipeline executions."],
};

const SecurityCommandCenter = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [snapshot, setSnapshot] = useState<SecuritySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const projectContext = searchParams.get("project") ?? "ALL";
  const [availableProjects, setAvailableProjects] = useState<Project[]>([]);
  const [selectedFinding, setSelectedFinding] = useState<SecurityFinding | null>(null);

  const page = useMemo<SecurityPage>(() => {
    const entry = (Object.entries(routeMap) as Array<[SecurityPage, string]>)
      .filter(([, route]) => route !== "/devops/security")
      .find(([, route]) => location.pathname.startsWith(route));
    return entry?.[0] ?? "overview";
  }, [location.pathname]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [security, projectPage] = await Promise.all([
        securityDataProvider.loadSnapshot(projectContext === "ALL" ? undefined : projectContext), api.listProjects(0, 100),
      ]);
      setSnapshot(security);
      setAvailableProjects([...projectPage.items].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load security data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    let timer = 0;
    const refresh = () => Promise.all([securityDataProvider.loadSnapshot(projectContext === "ALL" ? undefined : projectContext), api.listProjects(0, 100)])
      .then(([result, projectPage]) => { if (active) { setSnapshot(result); setAvailableProjects([...projectPage.items].sort((a, b) => a.name.localeCompare(b.name))); setError(""); timer = window.setTimeout(() => void refresh(), result.activeRuns > 0 ? 10_000 : 60_000); } })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load security data."); })
      .finally(() => { if (active) setLoading(false); });
    void refresh();
    return () => { active = false; window.clearTimeout(timer); };
  }, [projectContext]);

  if (loading && !snapshot) return <SecurityState icon={<RefreshCw className="security-spin" />} title="Loading Security Command Center" copy="Loading authorized pipeline security data." />;
  if (error || !snapshot) return <SecurityState icon={<TriangleAlert />} title="Security data unavailable" copy={error || "The security API returned no data."} action={<button type="button" onClick={() => void load()}>Try again</button>} />;

  const [title, description] = pageTitles[page];
  const projects = availableProjects;
  const selectProject = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === "ALL") next.delete("project"); else next.set("project", value);
    setSearchParams(next);
  };
  const scopedSnapshot: SecuritySnapshot = snapshot;
  const navigateSecurity = (target: SecurityPage) => {
    const query = searchParams.toString();
    navigate(`${routeMap[target]}${query ? `?${query}` : ""}`);
  };
  return <div className="security-command-page">
    <header className="security-command-header">
      <div>
        <div className="security-heading-kicker"><ShieldCheck size={14} /> DevSecOps & Compliance <span>LIVE DATA</span></div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="security-workspace-actions">
        <label className="project-context-select"><span>Project context</span><select value={projects.some((project) => project.id === projectContext) || projectContext === "ALL" ? projectContext : "ALL"} onChange={(event) => selectProject(event.target.value)}><option value="ALL">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
        <button type="button" className="review-findings-action" onClick={() => navigateSecurity("findings")}>Review findings <ArrowRight size={14} /></button>
        <div className="security-demo-disclosure"><Sparkles size={17} /><div><strong>Authorized pipeline data</strong><span>Normalized findings only; detected secret values are never persisted.</span></div></div>
      </div>
    </header>

    <nav className="security-section-tabs" aria-label="Security module sections">
      {(Object.keys(routeMap) as SecurityPage[]).map((item) => <button type="button" key={item} className={page === item ? "active" : ""} onClick={() => navigateSecurity(item)}>{pageTitles[item][0]}</button>)}
    </nav>

    <main className="security-command-content">
      {page === "overview" && <Overview snapshot={scopedSnapshot} projectCount={projectContext === "ALL" ? projects.length : 1} onNavigate={navigateSecurity} onInvestigate={setSelectedFinding} />}
      {page === "findings" && <FindingsExplorer projectId={projectContext === "ALL" ? undefined : projectContext} onSelect={setSelectedFinding} />}
      {page === "analytics" && <Analytics snapshot={scopedSnapshot} />}
      {page === "policies" && <Policies gates={scopedSnapshot.gates} />}
      {page === "remediation" && <Remediation findings={scopedSnapshot.findings} onChanged={load} />}
      {page === "compliance" && <Compliance snapshot={scopedSnapshot} />}
      {page === "audit" && <AuditHistory snapshot={scopedSnapshot} />}
    </main>
    {selectedFinding && <FindingDrawer finding={selectedFinding} scannerRun={snapshot.scannerRuns.find((run) => run.scanner === selectedFinding.scanner && run.project === selectedFinding.project)} onClose={() => setSelectedFinding(null)} />}
  </div>;
};

const Overview = ({ snapshot, projectCount, onNavigate, onInvestigate }: { snapshot: SecuritySnapshot; projectCount: number; onNavigate: (page: SecurityPage) => void; onInvestigate: (finding: SecurityFinding) => void }) => {
  const active = snapshot.findings.filter((item) => item.status !== "RESOLVED");
  const count = (severity: SecuritySeverity) => active.filter((item) => item.severity === severity).length;
  const scannerCounts = countBy(snapshot.scannerRuns, (item) => item.scanner);
  const failedGates = snapshot.gates.filter((gate) => gate.status === "FAILED");
  const scanProjects = new Set(snapshot.scannerRuns.map((run) => run.project));
  const scanCoverage = projectCount ? Math.round(scanProjects.size / projectCount * 100) : 0;
  const donut = donutStyle(["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((severity) => ({
    color: severityColors[severity as SecuritySeverity], value: count(severity as SecuritySeverity),
  })));

  return <>
    <section className="security-posture-strip">
      <button type="button" className="posture-stat critical" onClick={() => onNavigate("findings")}><span><ShieldAlert /></span><div><small>CRITICAL RISKS</small><strong>{count("CRITICAL")}</strong><em>Immediate investigation</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat high" onClick={() => onNavigate("findings")}><span><TriangleAlert /></span><div><small>HIGH PRIORITY FINDINGS</small><strong>{count("HIGH")}</strong><em>Engineering action required</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat gates" onClick={() => onNavigate("policies")}><span><LockKeyhole /></span><div><small>FAILED SECURITY GATES</small><strong>{failedGates.length}</strong><em>Policy decisions to review</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat coverage" onClick={() => onNavigate("analytics")}><span><Target /></span><div><small>SCAN COVERAGE</small><strong>{scanCoverage}%</strong><em>{snapshot.scannerRunsTotal} executions</em></div><ArrowRight /></button>
    </section>

    <section className="investigation-workbench">
      <header><div><span><Search size={17} /></span><div><p>SECURITY INVESTIGATION & TRIAGE</p><h2>Priority findings requiring analyst attention</h2></div></div><button type="button" onClick={() => onNavigate("findings")}>Open full explorer <ArrowRight size={14} /></button></header>
      <div className="investigation-table-wrap"><table className="investigation-table"><thead><tr><th>Severity</th><th>Finding / Rule</th><th>Affected service</th><th>Scanner</th><th>Source location</th><th>Detected</th><th>Investigation</th></tr></thead><tbody>{[...active].sort(compareSeverity).slice(0, 6).map((item) => <tr key={item.id} tabIndex={0} onClick={() => onInvestigate(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onInvestigate(item); }}><td><SeverityBadge severity={item.severity} /></td><td><strong>{item.title}</strong><small>{item.rule}</small></td><td>{item.project}</td><td><span className="scanner-chip">{item.scanner}</span></td><td><code>{item.sourceLocation}</code></td><td>{relativeTime(item.detectedAt)}</td><td><button type="button" onClick={(event) => { event.stopPropagation(); onInvestigate(item); }}>Investigate <ArrowRight size={13} /></button></td></tr>)}{!active.length && <tr><td colSpan={7}><div className="security-table-empty"><ShieldCheck size={24} /><strong>No persisted security findings yet</strong><span>Run a new pipeline to capture normalized scanner evidence.</span></div></td></tr>}</tbody></table></div>
    </section>

    <SecurityGateFlow snapshot={snapshot} />

    <section className="intelligence-section">
      <header className="section-heading"><div><p>VULNERABILITY INTELLIGENCE</p><h2>Risk distribution and security signal quality</h2><span>Views derived from authorized normalized scanner results.</span></div><button type="button" onClick={() => onNavigate("analytics")}>Deep-dive analytics <ArrowRight size={14} /></button></header>
      <div className="intelligence-grid">
        <SecurityCard className="severity-card" title="Severity distribution" subtitle="Active findings by priority" icon={<Target />}><div className="severity-donut-layout"><div className="severity-donut" style={donut}><div><strong>{active.length}</strong><span>Active</span></div></div><div className="severity-legend">{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((severity) => <div key={severity}><i style={{ background: severityColors[severity] }} /><span>{capitalize(severity)}</span><strong>{count(severity)}</strong></div>)}</div></div></SecurityCard>
        <SecurityCard title="Scanner coverage" subtitle="Persisted scanner executions" icon={<BarChart3 />}>{snapshot.scannerRuns.length ? <HorizontalBars data={scannerCounts} /> : <div className="security-table-empty"><Activity size={22} /><strong>No scanner evidence yet</strong><span>Run a new pipeline to populate this view.</span></div>}</SecurityCard>
        <SecurityCard className="intelligence-trend" title="Findings trend" subtitle="Pipeline scan outcomes · last 14 days" icon={<Activity />}><SecurityTrend runs={snapshot.scannerRuns} /></SecurityCard>
      </div>
    </section>
  </>;
};

const SecurityGateFlow = ({ snapshot }: { snapshot: SecuritySnapshot }) => {
  type GateState = "PASSED" | "FAILED" | "NO DATA";
  const gateState = (scanners: string[]): GateState => {
    const results = snapshot.gates.filter((gate) => { const gateId = gate.gate.toLowerCase().replaceAll("_", "-"); return scanners.some((scanner) => gateId.includes(scanner.toLowerCase())); });
    if (results.some((gate) => gate.status === "FAILED")) return "FAILED";
    return results.length ? "PASSED" : "NO DATA";
  };
  const controls: Array<{ name: string; detail: string; state: GateState; icon: ReactNode }> = [
    { name: "Secret Detection", detail: "Gitleaks", state: gateState(["Gitleaks"]), icon: <Search /> },
    { name: "SAST", detail: "Semgrep · Bandit", state: gateState(["Semgrep", "Bandit"]), icon: <ShieldCheck /> },
    { name: "Dependency Scan", detail: "pip-audit / npm-audit", state: gateState(["pip-audit", "npm-audit"]), icon: <ListFilter /> },
    { name: "Container Scan", detail: "Trivy", state: gateState(["Trivy"]), icon: <ShieldAlert /> },
    { name: "Policy Evaluation", detail: "Configured gates", state: !snapshot.gates.length ? "NO DATA" : snapshot.gates.some((gate) => gate.status === "FAILED") ? "FAILED" : "PASSED", icon: <ClipboardCheck /> },
  ];
  return <section className="security-gate-workspace">
    <header className="section-heading"><div><p>SECURITY CONTROL PATH</p><h2>Pipeline security gates</h2><span>A logical policy view. Individual scanners may execute independently or in parallel; arrows do not assert runtime sequencing.</span></div><span className="demo-fixture-pill">LIVE RESULTS</span></header>
    <div className="security-gate-flow">{controls.map((control, index) => <div className="gate-flow-segment" key={control.name}><article className={control.state.toLowerCase().replace(" ", "-")}><span>{control.icon}</span><div><strong>{control.name}</strong><small>{control.detail}</small></div><b>{control.state}</b></article>{index < controls.length - 1 && <div className="gate-connector"><i /><ArrowRight size={13} /></div>}</div>)}</div>
  </section>;
};

const FindingsExplorer = ({ projectId, onSelect }: { projectId?: string; onSelect: (finding: SecurityFinding) => void }) => {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const severity = (params.get("severity") ?? "ALL") as SecuritySeverity | "ALL";
  const scanner = (params.get("scanner") ?? "ALL") as SecurityScanner | "ALL";
  const page = Math.max(1, Number(params.get("findingPage") ?? 1));
  const [findings, setFindings] = useState<SecurityFinding[]>([]);
  const [total, setTotal] = useState(0);
  const [loadingFindings, setLoadingFindings] = useState(true);
  const [findingsError, setFindingsError] = useState("");
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const update = (key: string, value: string) => { const next = new URLSearchParams(params); if (!value || value === "ALL") next.delete(key); else next.set(key, value); if (key !== "findingPage") next.delete("findingPage"); setParams(next); };
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setLoadingFindings(true); setFindingsError("");
      void api.listSecurityFindings(projectId, (page - 1) * PAGE_SIZE, PAGE_SIZE, { severity: severity === "ALL" ? undefined : severity, scanner: scanner === "ALL" ? undefined : scanner, search: query.trim() || undefined }).then((result) => { if (active) { setFindings(result.items.map(mapSecurityFinding)); setTotal(result.total); } }).catch((error: unknown) => { if (active) setFindingsError(error instanceof Error ? error.message : "Unable to load findings"); }).finally(() => { if (active) setLoadingFindings(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [page, projectId, query, scanner, severity]);
  const scanners: SecurityScanner[] = ["Gitleaks", "Semgrep", "Bandit", "pip-audit", "npm-audit", "Trivy"];

  return <>
    <div className="findings-toolbar">
      <label className="security-search"><Search size={15} /><input value={query} onChange={(event) => update("q", event.target.value)} placeholder="Search rule, project, scanner or vulnerability ID" /></label>
      <label><Filter size={14} /><select value={severity} onChange={(event) => update("severity", event.target.value)}><option value="ALL">All severities</option>{Object.keys(severityOrder).map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><SlidersHorizontal size={14} /><select value={scanner} onChange={(event) => update("scanner", event.target.value)}><option value="ALL">All scanners</option>{scanners.map((item) => <option key={item}>{item}</option>)}</select></label>
    </div>
    <section className="security-table-card">
      <header><div><ListFilter size={18} /><span><strong>Findings explorer</strong><small>{total} matching findings</small></span></div><span className="sanitized-badge"><ShieldCheck size={13} /> Normalized data only</span></header>
      <div className="security-table-scroll"><table><thead><tr><th>Finding</th><th>Severity</th><th>Scanner</th><th>Project</th><th>Source location</th><th>Status</th><th>Detected</th><th /></tr></thead><tbody>{findings.map((item) => <tr key={item.id} tabIndex={0} onClick={() => onSelect(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSelect(item); }}><td><strong>{item.title}</strong><small>{item.rule}</small></td><td><SeverityBadge severity={item.severity} /></td><td><span className="scanner-chip">{item.scanner}</span></td><td>{item.project}</td><td><code>{item.sourceLocation}</code></td><td><StatusBadge status={item.status} /></td><td>{shortDate(item.detectedAt)}</td><td><button type="button" className="table-open" onClick={(event) => { event.stopPropagation(); onSelect(item); }}>Investigate <ArrowRight size={13} /></button></td></tr>)}</tbody></table></div>
      {!loadingFindings && !findings.length && <div className="security-table-empty"><Search size={24} /><strong>{findingsError || "No persisted findings match these filters"}</strong><span>{findingsError ? "Retry or check backend connectivity." : "Run a pipeline or clear the current filters."}</span></div>}
      {loadingFindings && <div className="security-table-empty"><RefreshCw className="security-spin" size={24} /><strong>Loading findings</strong></div>}
      <footer><span>Showing {findings.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, total)} of {total}</span><div><button type="button" disabled={page <= 1} onClick={() => update("findingPage", String(page - 1))}><ChevronLeft size={15} /></button><b>Page {Math.min(page, pageCount)} of {pageCount}</b><button type="button" disabled={page >= pageCount} onClick={() => update("findingPage", String(page + 1))}><ChevronRight size={15} /></button></div></footer>
    </section>
  </>;
};

const Analytics = ({ snapshot }: { snapshot: SecuritySnapshot }) => {
  const severityByProject = useMemo(() => Array.from(new Set(snapshot.findings.map((item) => item.project))).map((project) => ({ project, counts: countBy(snapshot.findings.filter((item) => item.project === project), (item) => item.severity) })), [snapshot.findings]);
  const scannerCounts = useMemo(() => countBy(snapshot.scannerRuns, (item) => item.scanner), [snapshot.scannerRuns]);
  const fixed = snapshot.findings.filter((item) => item.status === "RESOLVED").length;
  return <div className="analytics-layout">
    <div className="analytics-highlight"><div><span><BarChart3 size={18} /></span><strong>{snapshot.findings.length}</strong><small>Total findings</small></div><div><span><CheckCircle2 size={18} /></span><strong>{fixed}</strong><small>Marked resolved</small></div><div><span><Clock3 size={18} /></span><strong>{snapshot.findings.filter((item) => item.status === "ACKNOWLEDGED").length}</strong><small>Acknowledged</small></div><div><span><ShieldAlert size={18} /></span><strong>{snapshot.gates.filter((item) => item.status === "FAILED").length}</strong><small>Failed gates</small></div></div>
    <div className="analytics-grid">
      <SecurityCard title="Severity by project" subtitle="Normalized findings grouped by project" icon={<BarChart3 />}>
        {severityByProject.length ? <div className="project-severity-chart">{severityByProject.map(({ project, counts }) => { const total = Object.values(counts).reduce((sum, value) => sum + value, 0); return <div key={project}><span>{project}</span><div>{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((level) => counts[level] ? <i key={level} title={`${level}: ${counts[level]}`} style={{ background: severityColors[level], width: `${counts[level] / total * 100}%` }} /> : null)}</div><strong>{total}</strong></div>; })}</div> : <div className="security-table-empty"><ShieldCheck size={22} /><strong>No persisted findings</strong><span>Findings appear after a new scanner report is normalized.</span></div>}
        <div className="compact-legend">{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((level) => <span key={level}><i style={{ background: severityColors[level] }} />{capitalize(level)}</span>)}</div>
      </SecurityCard>
      <SecurityCard title="Scanner coverage" subtitle="Persisted executions by scanner" icon={<Target />}>{snapshot.scannerRuns.length ? <HorizontalBars data={scannerCounts} /> : <div className="security-table-empty"><Activity size={22} /><strong>No scanner executions</strong><span>Run a new pipeline to populate this view.</span></div>}</SecurityCard>
      <SecurityCard className="analytics-trend" title="Scanner execution history" subtitle="Pass/fail outcomes from pipeline executions" icon={<Activity />}><SecurityTrend runs={snapshot.scannerRuns} /></SecurityCard>
      <SecurityCard title="Interpretation notes" subtitle="How to read the live data" icon={<Info />}><div className="interpretation-list"><p><i />Only normalized reports persisted by the backend are displayed.</p><p><i />A failed scan result remains distinct from an unresolved finding.</p><p><i />Active runs refresh every ten seconds.</p><p><i />Historical runs without durable reports are intentionally excluded.</p></div></SecurityCard>
    </div>
  </div>;
};

const Policies = ({ gates }: { gates: SecuritySnapshot["gates"] }) => {
  const policies = [
    { scanner: "Bandit", rule: "HIGH severity fails", detail: "A HIGH issue blocks the security stage.", tone: "high" },
    { scanner: "Semgrep", rule: "ERROR maps to HIGH", detail: "Semgrep ERROR results are treated as HIGH and fail the stage.", tone: "high" },
    { scanner: "Trivy", rule: "HIGH / CRITICAL fail", detail: "Repository and image findings at either level block the gate.", tone: "critical" },
    { scanner: "Gitleaks", rule: "Any detection fails", detail: "Any detected credential pattern blocks the gate. Secret values are never shown here.", tone: "critical" },
    { scanner: "pip-audit", rule: "Report-only", detail: "Findings are captured for review; unknown severity is not promoted automatically.", tone: "neutral" },
  ];
  return <>
    <div className="read-only-banner"><LockKeyhole size={18} /><div><strong>Versioned policy view</strong><span>Gate outcomes are linked to persisted pipeline policy versions. Editing policies is not exposed here.</span></div><span>READ ONLY</span></div>
    <section className="policy-grid">{policies.map((policy) => <article key={policy.scanner}><header><span className={policy.tone}><ShieldCheck size={18} /></span><div><strong>{policy.scanner}</strong><small>Pipeline security control</small></div></header><h2>{policy.rule}</h2><p>{policy.detail}</p><footer><CheckCircle2 size={14} /> Evaluated during the security stage</footer></article>)}</section>
    <SecurityCard title="Recent gate evaluations" subtitle="Persisted policy outcomes" icon={<ClipboardCheck />}>
      <div className="gate-evaluation-table">{gates.map((gate) => <div key={gate.id}><span className={gate.status.toLowerCase()}>{gate.status === "PASSED" ? <CheckCircle2 /> : <XCircle />}{gate.status}</span><strong>{gate.gate}</strong><span>{gate.project}</span><small>{gate.reason}</small><time>{shortDate(gate.evaluatedAt)}</time></div>)}</div>
    </SecurityCard>
  </>;
};

const Remediation = ({ findings, onChanged }: { findings: SecurityFinding[]; onChanged: () => Promise<void> }) => {
  const [busy, setBusy] = useState("");
  const [workflowError, setWorkflowError] = useState("");
  const [dialog, setDialog] = useState<{ item: SecurityFinding; action: "assign" | "exception" } | null>(null);
  const [assignee, setAssignee] = useState("");
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [minimumExceptionDate, setMinimumExceptionDate] = useState("");
  const queue = [...findings].sort(compareSeverity);
  const act = async (item: SecurityFinding, action: "assign" | "acknowledge" | "resolve" | "reopen" | "exception", values: { assignee?: string; reason?: string; expiresAt?: string } = {}) => {
    setBusy(item.id); setWorkflowError("");
    try { await api.updateSecurityFinding(item.id, { action, assignee: values.assignee, reason: values.reason, expires_at: values.expiresAt ? new Date(values.expiresAt).toISOString() : undefined }); setDialog(null); await onChanged(); }
    catch (error) { setWorkflowError(error instanceof Error ? error.message : "Workflow update failed"); }
    finally { setBusy(""); }
  };
  const openDialog = (item: SecurityFinding, action: "assign" | "exception") => {
    const minimumDate = getMinimumExceptionDate();
    setAssignee(item.assignedTo ?? "");
    setReason("");
    setMinimumExceptionDate(action === "exception" ? minimumDate : "");
    setExpiresAt(action === "exception" ? minimumDate : "");
    setDialog({ item, action });
  };
  return <>
    {workflowError && <div className="local-demo-banner"><Info size={16} />{workflowError}</div>}
    <section className="remediation-board">
      {(["OPEN", "ACKNOWLEDGED", "EXCEPTION", "RESOLVED"] as FindingStatus[]).map((status) => { const items = queue.filter((item) => item.status === status); return <div className="remediation-column" key={status}><header><span>{status.replace("_", " ")}</span><b>{items.length}</b></header><div>{items.map((item) => <article key={item.id}><div><SeverityBadge severity={item.severity} /><span>{item.scanner}</span></div><h3>{item.title}</h3><p>{item.recommendedAction}</p><footer><span>{item.assignedTo ?? item.project}</span><div>{!item.assignedTo && <button disabled={busy === item.id} type="button" onClick={() => openDialog(item, "assign")}>Assign</button>}{status === "OPEN" && <button disabled={busy === item.id} type="button" onClick={() => void act(item, "acknowledge")}>Acknowledge</button>}{status === "ACKNOWLEDGED" && <><button disabled={busy === item.id} type="button" onClick={() => void act(item, "resolve")}>Resolve</button><button disabled={busy === item.id} type="button" onClick={() => openDialog(item, "exception")}>Exception</button></>}{(status === "RESOLVED" || status === "EXCEPTION") && <button disabled={busy === item.id} type="button" onClick={() => void act(item, "reopen")}>Reopen</button>}</div></footer></article>)}{!items.length && <div className="remediation-empty"><ShieldCheck size={18} /><span>No {status.toLowerCase()} findings</span></div>}</div></div>; })}
    </section>
    {dialog && <div className="security-modal-backdrop" role="presentation" onMouseDown={() => setDialog(null)}><form className="security-modal" onMouseDown={(event) => event.stopPropagation()} onSubmit={(event) => { event.preventDefault(); void act(dialog.item, dialog.action, { assignee, reason, expiresAt }); }}><header><div><small>FINDING WORKFLOW</small><h2>{dialog.action === "assign" ? "Assign finding" : "Request exception"}</h2><p>{dialog.item.title}</p></div><button type="button" onClick={() => setDialog(null)} aria-label="Close"><X size={18} /></button></header>{dialog.action === "assign" ? <label>Assignee<input autoFocus required value={assignee} onChange={(event) => setAssignee(event.target.value)} placeholder="Email or user ID" /></label> : <><label>Business justification<textarea autoFocus required value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain why the exception is required" /></label><label>Expires on<input required type="date" min={minimumExceptionDate} value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} /></label></>}<footer><button type="button" onClick={() => setDialog(null)}>Cancel</button><button type="submit" disabled={busy === dialog.item.id}>{busy ? "Saving…" : dialog.action === "assign" ? "Assign finding" : "Create exception"}</button></footer></form></div>}
  </>;
};

const Compliance = ({ snapshot }: { snapshot: SecuritySnapshot }) => {
  const [framework, setFramework] = useState(snapshot.complianceCoverage[0]?.framework ?? "");
  const coverage = snapshot.complianceCoverage.find((item) => item.framework === framework);
  const evidence = snapshot.evidence.filter((item) => !framework || item.frameworkControls[framework]?.length);
  return <>
  <div className="compliance-notice"><FileCheck2 size={21} /><div><strong>Evidence coverage—not certification</strong><span>Framework mappings use authorized pipeline evidence and do not claim certification, attestation, or control effectiveness.</span></div><select aria-label="Selected compliance framework" value={framework} onChange={(event) => setFramework(event.target.value)}>{snapshot.complianceCoverage.map((item) => <option key={item.framework}>{item.framework}</option>)}</select></div>
  <div className="compliance-summary"><article><span><FileCheck2 /></span><div><strong>{evidence.length}</strong><small>Mapped evidence</small></div></article><article><span><Activity /></span><div><strong>{coverage ? `${coverage.coveragePercent}%` : "0%"}</strong><small>Evidence coverage</small></div></article><article><span><AlertTriangle /></span><div><strong>{evidence.filter((item) => item.status === "REVIEW_REQUIRED").length}</strong><small>Review required</small></div></article></div>
  <SecurityCard title="Evidence inventory" subtitle={`${framework || "Framework"} mappings with immutable run provenance`} icon={<ClipboardCheck />}>
    <div className="evidence-table"><div className="evidence-head"><span>Evidence / controls</span><span>Project</span><span>Provenance</span><span>Captured</span><span>Status</span></div>{evidence.map((item) => <div key={item.id}><span><strong>{item.title}</strong><small>{(item.frameworkControls[framework] ?? []).join(", ") || "Not mapped"}</small></span><span>{item.project}</span><span><code>{item.runId.slice(0, 8)}</code><small>{item.commitSha?.slice(0, 12) ?? "commit unavailable"} / {item.imageDigest?.slice(-19) ?? "digest unavailable"} / {item.source}</small></span><span>{shortDate(item.capturedAt)}</span><span className={`evidence-status ${item.status.toLowerCase()}`}>{item.status.replace("_", " ")}</span></div>)}</div>
  </SecurityCard>
  <SecurityCard title="Scanner history" subtitle="Recent authorized security executions" icon={<History />}>
    <div className="scanner-history">{snapshot.scannerRuns.slice(0, 10).map((run) => <div key={run.id}><span className={run.status.toLowerCase()}>{run.status === "PASSED" ? <CheckCircle2 /> : <XCircle />}</span><strong>{run.scanner}</strong><span>{run.project}</span><small>{run.findings} findings · {run.durationSeconds}s</small><time>{dateTime(run.executedAt)}</time></div>)}</div>
  </SecurityCard>
  </>;
};

const AuditHistory = ({ snapshot }: { snapshot: SecuritySnapshot }) => <>
  <div className="audit-summary"><span><History size={20} /></span><div><strong>Immutable security timeline</strong><p>Scanner and remediation events are persisted as append-only audit records.</p></div><b>{snapshot.auditEvents.length} EVENTS</b></div>
  <section className="audit-timeline">{snapshot.auditEvents.map((event) => <article key={event.id}><div className={`audit-marker ${event.tone}`}><i /></div><div className="audit-event"><header><span>{event.action}</span><time>{dateTime(event.occurredAt)}</time></header><p>{event.detail}</p><footer><span>{event.actor}</span><i /> <span>{event.project}</span><b>RECORDED</b></footer></div></article>)}</section>
</>;

const SecurityCard = ({ title, subtitle, icon, action, className = "", children }: { title: string; subtitle: string; icon: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) => <section className={`security-card ${className}`}><header className="security-card-header"><span>{icon}</span><div><h2>{title}</h2><p>{subtitle}</p></div>{action}</header>{children}</section>;

const HorizontalBars = ({ data, tone = "blue" }: { data: Record<string, number>; tone?: "blue" | "mixed" }) => {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const maximum = Math.max(...rows.map(([, value]) => value), 1);
  const colors = ["#2563eb", "#7c3aed", "#0891b2", "#f97316", "#16a34a"];
  return <div className="horizontal-bars">{rows.map(([label, value], index) => <div key={label}><span>{label}</span><div><i style={{ width: `${value / maximum * 100}%`, background: tone === "mixed" ? colors[index % colors.length] : undefined }} /></div><strong>{value}</strong></div>)}</div>;
};

const SecurityTrend = ({ runs }: { runs: SecuritySnapshot["scannerRuns"] }) => {
  const days = Array.from({ length: 14 }, (_, index) => { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (13 - index)); const matching = runs.filter((run) => localDateKey(run.executedAt) === localDateKey(date.toISOString())); return { date, passed: matching.filter((run) => run.status === "PASSED").length, failed: matching.filter((run) => run.status === "FAILED").length }; });
  const maximum = Math.max(...days.map((day) => day.passed + day.failed), 1);
  return <div className="security-trend"><div className="trend-plot"><div className="trend-grid"><i /><i /><i /><i /></div>{days.map((day) => <div className="security-trend-day" key={day.date.toISOString()}><div className="trend-column" style={{ height: `${Math.max(4, (day.passed + day.failed) / maximum * 100)}%` }}><i className="passed" style={{ height: `${day.passed + day.failed ? day.passed / (day.passed + day.failed) * 100 : 0}%` }} /><i className="failed" style={{ height: `${day.passed + day.failed ? day.failed / (day.passed + day.failed) * 100 : 0}%` }} /></div><time>{day.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</time><div className="trend-tip"><strong>{day.date.toLocaleDateString(undefined, { month: "long", day: "numeric" })}</strong><span>Passed <b>{day.passed}</b></span><span>Failed <b>{day.failed}</b></span></div></div>)}</div><div className="trend-legend"><span><i className="passed" />Passed</span><span><i className="failed" />Failed</span></div></div>;
};

const FindingDrawer = ({ finding, scannerRun, onClose }: { finding: SecurityFinding; scannerRun?: SecuritySnapshot["scannerRuns"][number]; onClose: () => void }) => {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  const evidence = finding.scanner === "Gitleaks"
    ? "A credential-shaped pattern was detected. The matched value is intentionally never persisted."
    : `A normalized ${finding.scanner} result identified this rule at the supplied source location. Raw scanner output is not included.`;
  return <div className="finding-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="finding-drawer" role="dialog" aria-modal="true" aria-label={`Security investigation ${finding.id}`}>
    <header><div><small>SECURITY INVESTIGATION · {finding.id}</small><h2>{finding.title}</h2><p>{finding.project} · detected {relativeTime(finding.detectedAt)}</p></div><button type="button" onClick={onClose} aria-label="Close security investigation"><X size={18} /></button></header>
    <div className="drawer-badges"><SeverityBadge severity={finding.severity} /><span className="scanner-chip">{finding.scanner}</span><StatusBadge status={finding.status} /></div>
    <div className="investigation-summary"><span><ShieldAlert size={17} /></span><div><strong>{finding.severity === "CRITICAL" ? "Immediate investigation recommended" : "Engineering review recommended"}</strong><p>Prioritization is derived from normalized scanner severity and policy context.</p></div></div>
    <section><div className="drawer-section-title"><span>01</span><h3>Finding identity</h3></div><dl><div><dt>Rule</dt><dd>{finding.rule}</dd></div><div><dt>Vulnerability ID</dt><dd>{finding.vulnerabilityId ?? "Not supplied"}</dd></div><div><dt>Scanner</dt><dd>{finding.scanner}</dd></div><div><dt>Affected service</dt><dd>{finding.project}</dd></div><div className="drawer-wide-field"><dt>Source location</dt><dd><code>{finding.sourceLocation}</code></dd></div><div><dt>Detected</dt><dd>{dateTime(finding.detectedAt)}</dd></div></dl></section>
    <section><div className="drawer-section-title"><span>02</span><h3>Sanitized evidence</h3></div><div className="evidence-callout"><FileCheck2 size={17} /><p>{evidence}</p></div></section>
    <section><div className="drawer-section-title"><span>03</span><h3>Description</h3></div><p>{finding.description}</p></section>
    <section className="drawer-action"><div className="drawer-section-title"><span>04</span><h3>Remediation guidance</h3></div><p>{finding.recommendedAction}</p></section>
    <section><div className="drawer-section-title"><span>05</span><h3>Related execution</h3></div><div className="related-execution"><div><span>Related scan</span><strong>{scannerRun ? `${scannerRun.scanner} · ${scannerRun.id}` : "No linked scan available"}</strong><small>{scannerRun ? `${scannerRun.status} · ${dateTime(scannerRun.executedAt)}` : "Unavailable"}</small></div><div><span>Related pipeline run</span><strong>Unavailable in this response</strong><small>Use the evidence view for run provenance.</small></div></div></section>
    <footer><ShieldCheck size={15} /> Synthetic and sanitized. No raw secret values or private reports are present.</footer>
  </aside></div>;
};

const SeverityBadge = ({ severity }: { severity: SecuritySeverity }) => <span className={`severity-badge ${severity.toLowerCase()}`}><i />{severity}</span>;
const StatusBadge = ({ status }: { status: FindingStatus }) => <span className={`finding-status ${status.toLowerCase()}`}>{status.replace("_", " ")}</span>;
const SecurityState = ({ icon, title, copy, action }: { icon: ReactNode; title: string; copy: string; action?: ReactNode }) => <div className="security-state"><span>{icon}</span><h1>{title}</h1><p>{copy}</p>{action}</div>;
const countBy = <T,>(items: T[], selector: (item: T) => string) => items.reduce<Record<string, number>>((result, item) => { const key = selector(item); result[key] = (result[key] ?? 0) + 1; return result; }, {});
const compareSeverity = (a: SecurityFinding, b: SecurityFinding) => severityOrder[a.severity] - severityOrder[b.severity] || Date.parse(b.detectedAt) - Date.parse(a.detectedAt);
const capitalize = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
const shortDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const dateTime = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const relativeTime = (value: string) => { const days = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 86_400_000)); return days === 0 ? "Today" : days === 1 ? "1 day ago" : `${days} days ago`; };
const localDateKey = (value: string) => { const date = new Date(value); return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`; };
const donutStyle = (segments: Array<{ color: string; value: number }>): CSSProperties => { const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1; let offset = 0; const stops = segments.map((segment) => { const start = offset; offset += segment.value / total * 100; return `${segment.color} ${start}% ${offset}%`; }); return { background: `conic-gradient(${stops.join(",")})` }; };

export default SecurityCommandCenter;
