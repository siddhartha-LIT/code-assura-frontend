import {
  Activity, AlertTriangle, ArrowDown, ArrowRight, BarChart3, CheckCircle2,
  ChevronLeft, ChevronRight, ClipboardCheck, Clock3,
  FileCheck2, Filter, History, Info, ListFilter, LockKeyhole,
  RefreshCw, Search, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles,
  Target, TriangleAlert, X, XCircle,
} from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { securityDataProvider } from "./securityProvider";
import type {
  FindingStatus, SecurityFinding, SecurityScanner, SecuritySeverity, SecuritySnapshot,
} from "./securityTypes";
import "./SecurityCommandCenter.css";

type SecurityPage = "overview" | "findings" | "analytics" | "policies" | "remediation" | "compliance" | "audit";
type FindingSort = "severity" | "newest" | "project";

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
  overview: ["Security Command Center", "Prioritized security posture across a synthetic sprint environment."],
  findings: ["Security Findings", "Explore normalized, sanitized demo findings across supported scanners."],
  analytics: ["Vulnerability Analytics", "Understand synthetic severity, scanner, project and execution patterns."],
  policies: ["Policies & Gates", "Read-only representation of the pipeline security policy concepts."],
  remediation: ["Risk Remediation", "Prioritize demo findings and review recommended engineering actions."],
  compliance: ["Compliance Evidence", "A demo evidence inventory—not a certification or attestation."],
  audit: ["Security Audit History", "A local timeline of synthetic scanner, gate and review activity."],
};

const SecurityCommandCenter = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [snapshot, setSnapshot] = useState<SecuritySnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [projectContext, setProjectContext] = useState("ALL");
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
      setSnapshot(await securityDataProvider.loadSnapshot());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the demo security dataset.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    securityDataProvider.loadSnapshot()
      .then((result) => { if (active) setSnapshot(result); })
      .catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load the demo security dataset."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading && !snapshot) return <SecurityState icon={<RefreshCw className="security-spin" />} title="Preparing demo command center" copy="Loading synthetic, non-sensitive security data." />;
  if (error || !snapshot) return <SecurityState icon={<TriangleAlert />} title="Demo dataset unavailable" copy={error || "The local provider returned no data."} action={<button type="button" onClick={() => void load()}>Try again</button>} />;

  const [title, description] = pageTitles[page];
  const projects = Array.from(new Set(snapshot.findings.map((item) => item.project))).sort();
  const scopedSnapshot: SecuritySnapshot = projectContext === "ALL" ? snapshot : {
    ...snapshot,
    findings: snapshot.findings.filter((item) => item.project === projectContext),
    scannerRuns: snapshot.scannerRuns.filter((item) => item.project === projectContext),
    gates: snapshot.gates.filter((item) => item.project === projectContext),
    evidence: snapshot.evidence.filter((item) => item.project === projectContext),
    auditEvents: snapshot.auditEvents.filter((item) => item.project === projectContext),
  };
  return <div className="security-command-page">
    <header className="security-command-header">
      <div>
        <div className="security-heading-kicker"><ShieldCheck size={14} /> DevSecOps & Compliance <span>DEMO MODE</span></div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="security-workspace-actions">
        <label className="project-context-select"><span>Project context</span><select value={projectContext} onChange={(event) => setProjectContext(event.target.value)}><option value="ALL">All demo projects</option>{projects.map((project) => <option key={project}>{project}</option>)}</select></label>
        <button type="button" className="review-findings-action" onClick={() => navigate(routeMap.findings)}>Review findings <ArrowRight size={14} /></button>
        <div className="security-demo-disclosure"><Sparkles size={17} /><div><strong>Synthetic demonstration data</strong><span>No customer reports or raw secrets are accessed.</span></div></div>
      </div>
    </header>

    <nav className="security-section-tabs" aria-label="Security module sections">
      {(Object.keys(routeMap) as SecurityPage[]).map((item) => <button type="button" key={item} className={page === item ? "active" : ""} onClick={() => navigate(routeMap[item])}>{pageTitles[item][0]}</button>)}
    </nav>

    <main className="security-command-content">
      {page === "overview" && <Overview snapshot={scopedSnapshot} onNavigate={(target) => navigate(routeMap[target])} onInvestigate={setSelectedFinding} />}
      {page === "findings" && <FindingsExplorer findings={scopedSnapshot.findings} projects={projectContext === "ALL" ? projects : [projectContext]} onSelect={setSelectedFinding} />}
      {page === "analytics" && <Analytics snapshot={scopedSnapshot} />}
      {page === "policies" && <Policies gates={scopedSnapshot.gates} />}
      {page === "remediation" && <Remediation findings={scopedSnapshot.findings} />}
      {page === "compliance" && <Compliance snapshot={scopedSnapshot} />}
      {page === "audit" && <AuditHistory snapshot={scopedSnapshot} />}
    </main>
    {selectedFinding && <FindingDrawer finding={selectedFinding} scannerRun={snapshot.scannerRuns.find((run) => run.scanner === selectedFinding.scanner && run.project === selectedFinding.project)} onClose={() => setSelectedFinding(null)} />}
  </div>;
};

const Overview = ({ snapshot, onNavigate, onInvestigate }: { snapshot: SecuritySnapshot; onNavigate: (page: SecurityPage) => void; onInvestigate: (finding: SecurityFinding) => void }) => {
  const active = snapshot.findings.filter((item) => item.status !== "RESOLVED");
  const count = (severity: SecuritySeverity) => active.filter((item) => item.severity === severity).length;
  const scannerCounts = countBy(active, (item) => item.scanner);
  const failedGates = snapshot.gates.filter((gate) => gate.status === "FAILED");
  const scanProjects = new Set(snapshot.scannerRuns.map((run) => run.project));
  const allProjects = new Set(snapshot.findings.map((item) => item.project));
  const scanCoverage = allProjects.size ? Math.round(scanProjects.size / allProjects.size * 100) : 0;
  const donut = donutStyle(["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((severity) => ({
    color: severityColors[severity as SecuritySeverity], value: count(severity as SecuritySeverity),
  })));

  return <>
    <section className="security-posture-strip">
      <button type="button" className="posture-stat critical" onClick={() => onNavigate("findings")}><span><ShieldAlert /></span><div><small>CRITICAL RISKS</small><strong>{count("CRITICAL")}</strong><em>Immediate investigation</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat high" onClick={() => onNavigate("findings")}><span><TriangleAlert /></span><div><small>HIGH PRIORITY FINDINGS</small><strong>{count("HIGH")}</strong><em>Engineering action required</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat gates" onClick={() => onNavigate("policies")}><span><LockKeyhole /></span><div><small>FAILED SECURITY GATES</small><strong>{failedGates.length}</strong><em>Policy decisions to review</em></div><ArrowRight /></button>
      <button type="button" className="posture-stat coverage" onClick={() => onNavigate("analytics")}><span><Target /></span><div><small>SCAN COVERAGE</small><strong>{scanCoverage}%</strong><em>{snapshot.scannerRuns.length} demo executions</em></div><ArrowRight /></button>
    </section>

    <section className="investigation-workbench">
      <header><div><span><Search size={17} /></span><div><p>SECURITY INVESTIGATION & TRIAGE</p><h2>Priority findings requiring analyst attention</h2></div></div><button type="button" onClick={() => onNavigate("findings")}>Open full explorer <ArrowRight size={14} /></button></header>
      <div className="investigation-table-wrap"><table className="investigation-table"><thead><tr><th>Severity</th><th>Finding / Rule</th><th>Affected service</th><th>Scanner</th><th>Source location</th><th>Detected</th><th>Investigation</th></tr></thead><tbody>{[...active].sort(compareSeverity).slice(0, 6).map((item) => <tr key={item.id} tabIndex={0} onClick={() => onInvestigate(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onInvestigate(item); }}><td><SeverityBadge severity={item.severity} /></td><td><strong>{item.title}</strong><small>{item.rule}</small></td><td>{item.project}</td><td><span className="scanner-chip">{item.scanner}</span></td><td><code>{item.sourceLocation}</code></td><td>{relativeTime(item.detectedAt)}</td><td><button type="button" onClick={(event) => { event.stopPropagation(); onInvestigate(item); }}>Investigate <ArrowRight size={13} /></button></td></tr>)}</tbody></table></div>
    </section>

    <SecurityGateFlow snapshot={snapshot} />

    <section className="intelligence-section">
      <header className="section-heading"><div><p>VULNERABILITY INTELLIGENCE</p><h2>Risk distribution and security signal quality</h2><span>Meaningful views derived only from the selected synthetic context.</span></div><button type="button" onClick={() => onNavigate("analytics")}>Deep-dive analytics <ArrowRight size={14} /></button></header>
      <div className="intelligence-grid">
        <SecurityCard className="severity-card" title="Severity distribution" subtitle="Active findings by priority" icon={<Target />}><div className="severity-donut-layout"><div className="severity-donut" style={donut}><div><strong>{active.length}</strong><span>Active</span></div></div><div className="severity-legend">{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((severity) => <div key={severity}><i style={{ background: severityColors[severity] }} /><span>{capitalize(severity)}</span><strong>{count(severity)}</strong></div>)}</div></div></SecurityCard>
        <SecurityCard title="Scanner coverage" subtitle="Normalized signal volume" icon={<BarChart3 />}><HorizontalBars data={scannerCounts} /></SecurityCard>
        <SecurityCard className="intelligence-trend" title="Findings trend" subtitle="Synthetic scan outcomes · last 14 days" icon={<Activity />}><SecurityTrend runs={snapshot.scannerRuns} /></SecurityCard>
      </div>
    </section>
  </>;
};

const SecurityGateFlow = ({ snapshot }: { snapshot: SecuritySnapshot }) => {
  type GateState = "PASSED" | "FAILED" | "REPORT ONLY";
  const active = snapshot.findings.filter((item) => item.status !== "RESOLVED");
  const hasRisk = (scanners: SecurityScanner[], severities: SecuritySeverity[]) => active.some((item) => scanners.includes(item.scanner) && severities.includes(item.severity));
  const controls: Array<{ name: string; detail: string; state: GateState; icon: ReactNode }> = [
    { name: "Secret Detection", detail: "Gitleaks", state: active.some((item) => item.scanner === "Gitleaks") ? "FAILED" : "PASSED", icon: <Search /> },
    { name: "SAST", detail: "Semgrep · Bandit", state: hasRisk(["Semgrep", "Bandit"], ["CRITICAL", "HIGH"]) ? "FAILED" : "PASSED", icon: <ShieldCheck /> },
    { name: "Dependency Scan", detail: "pip-audit", state: "REPORT ONLY", icon: <ListFilter /> },
    { name: "Container Scan", detail: "Trivy", state: hasRisk(["Trivy"], ["CRITICAL", "HIGH"]) ? "FAILED" : "PASSED", icon: <ShieldAlert /> },
    { name: "Policy Evaluation", detail: "Configured gates", state: snapshot.gates.some((gate) => gate.status === "FAILED") ? "FAILED" : "PASSED", icon: <ClipboardCheck /> },
  ];
  return <section className="security-gate-workspace">
    <header className="section-heading"><div><p>SECURITY CONTROL PATH</p><h2>Pipeline security gates</h2><span>A logical policy view. Individual scanners may execute independently or in parallel; arrows do not assert runtime sequencing.</span></div><span className="demo-fixture-pill">DEMO FIXTURE</span></header>
    <div className="security-gate-flow">{controls.map((control, index) => <div className="gate-flow-segment" key={control.name}><article className={control.state.toLowerCase().replace(" ", "-")}><span>{control.icon}</span><div><strong>{control.name}</strong><small>{control.detail}</small></div><b>{control.state}</b></article>{index < controls.length - 1 && <div className="gate-connector"><i /><ArrowRight size={13} /></div>}</div>)}</div>
  </section>;
};

const FindingsExplorer = ({ findings, projects, onSelect }: { findings: SecurityFinding[]; projects: string[]; onSelect: (finding: SecurityFinding) => void }) => {
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState<SecuritySeverity | "ALL">("ALL");
  const [scanner, setScanner] = useState<SecurityScanner | "ALL">("ALL");
  const [project, setProject] = useState("ALL");
  const [sort, setSort] = useState<FindingSort>("severity");
  const [page, setPage] = useState(1);
  const scanners = Array.from(new Set(findings.map((item) => item.scanner)));
  const filtered = useMemo(() => findings.filter((item) => {
    const text = `${item.title} ${item.rule} ${item.project} ${item.scanner} ${item.vulnerabilityId ?? ""}`.toLowerCase();
    return (severity === "ALL" || item.severity === severity) && (scanner === "ALL" || item.scanner === scanner) && (project === "ALL" || item.project === project) && text.includes(query.trim().toLowerCase());
  }).sort((a, b) => sort === "severity" ? compareSeverity(a, b) : sort === "newest" ? Date.parse(b.detectedAt) - Date.parse(a.detectedAt) : a.project.localeCompare(b.project)), [findings, project, query, scanner, severity, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((Math.min(page, pageCount) - 1) * PAGE_SIZE, Math.min(page, pageCount) * PAGE_SIZE);
  const updateFilter = (action: () => void) => { action(); setPage(1); };

  return <>
    <div className="findings-toolbar">
      <label className="security-search"><Search size={15} /><input value={query} onChange={(event) => updateFilter(() => setQuery(event.target.value))} placeholder="Search rule, project, scanner or vulnerability ID" /></label>
      <label><Filter size={14} /><select value={severity} onChange={(event) => updateFilter(() => setSeverity(event.target.value as SecuritySeverity | "ALL"))}><option value="ALL">All severities</option>{Object.keys(severityOrder).map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><SlidersHorizontal size={14} /><select value={scanner} onChange={(event) => updateFilter(() => setScanner(event.target.value as SecurityScanner | "ALL"))}><option value="ALL">All scanners</option>{scanners.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><Target size={14} /><select value={project} onChange={(event) => updateFilter(() => setProject(event.target.value))}><option value="ALL">All projects</option>{projects.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label><ArrowDown size={14} /><select value={sort} onChange={(event) => setSort(event.target.value as FindingSort)}><option value="severity">Priority first</option><option value="newest">Newest first</option><option value="project">Project A–Z</option></select></label>
    </div>
    <section className="security-table-card">
      <header><div><ListFilter size={18} /><span><strong>Findings explorer</strong><small>{filtered.length} matching synthetic findings</small></span></div><span className="sanitized-badge"><ShieldCheck size={13} /> Sanitized data only</span></header>
      <div className="security-table-scroll"><table><thead><tr><th>Finding</th><th>Severity</th><th>Scanner</th><th>Project</th><th>Source location</th><th>Status</th><th>Detected</th><th /></tr></thead><tbody>{pageItems.map((item) => <tr key={item.id} tabIndex={0} onClick={() => onSelect(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSelect(item); }}><td><strong>{item.title}</strong><small>{item.rule}</small></td><td><SeverityBadge severity={item.severity} /></td><td><span className="scanner-chip">{item.scanner}</span></td><td>{item.project}</td><td><code>{item.sourceLocation}</code></td><td><StatusBadge status={item.status} /></td><td>{shortDate(item.detectedAt)}</td><td><button type="button" className="table-open" onClick={(event) => { event.stopPropagation(); onSelect(item); }}>Investigate <ArrowRight size={13} /></button></td></tr>)}</tbody></table></div>
      {!pageItems.length && <div className="security-table-empty"><Search size={24} /><strong>No findings match these filters</strong><span>Try clearing a filter or using a broader search.</span></div>}
      <footer><span>Showing {pageItems.length ? (Math.min(page, pageCount) - 1) * PAGE_SIZE + 1 : 0}–{Math.min(Math.min(page, pageCount) * PAGE_SIZE, filtered.length)} of {filtered.length}</span><div><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={15} /></button><b>Page {Math.min(page, pageCount)} of {pageCount}</b><button type="button" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight size={15} /></button></div></footer>
    </section>
  </>;
};

const Analytics = ({ snapshot }: { snapshot: SecuritySnapshot }) => {
  const severityByProject = useMemo(() => Array.from(new Set(snapshot.findings.map((item) => item.project))).map((project) => ({ project, counts: countBy(snapshot.findings.filter((item) => item.project === project), (item) => item.severity) })), [snapshot.findings]);
  const scannerCounts = useMemo(() => countBy(snapshot.findings, (item) => item.scanner), [snapshot.findings]);
  const fixed = snapshot.findings.filter((item) => item.status === "RESOLVED").length;
  return <div className="analytics-layout">
    <div className="analytics-highlight"><div><span><BarChart3 size={18} /></span><strong>{snapshot.findings.length}</strong><small>Total synthetic findings</small></div><div><span><CheckCircle2 size={18} /></span><strong>{fixed}</strong><small>Marked resolved</small></div><div><span><Clock3 size={18} /></span><strong>{snapshot.findings.filter((item) => item.status === "IN_REVIEW").length}</strong><small>In review</small></div><div><span><ShieldAlert size={18} /></span><strong>{snapshot.gates.filter((item) => item.status === "FAILED").length}</strong><small>Failed demo gates</small></div></div>
    <div className="analytics-grid">
      <SecurityCard title="Severity by project" subtitle="Synthetic findings grouped by demo project" icon={<BarChart3 />}>
        <div className="project-severity-chart">{severityByProject.map(({ project, counts }) => { const total = Object.values(counts).reduce((sum, value) => sum + value, 0); return <div key={project}><span>{project}</span><div>{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((level) => counts[level] ? <i key={level} title={`${level}: ${counts[level]}`} style={{ background: severityColors[level], width: `${counts[level] / total * 100}%` }} /> : null)}</div><strong>{total}</strong></div>; })}</div>
        <div className="compact-legend">{(["CRITICAL", "HIGH", "MEDIUM", "LOW"] as SecuritySeverity[]).map((level) => <span key={level}><i style={{ background: severityColors[level] }} />{capitalize(level)}</span>)}</div>
      </SecurityCard>
      <SecurityCard title="Scanner coverage" subtitle="Finding volume by normalized source" icon={<Target />}><HorizontalBars data={scannerCounts} /></SecurityCard>
      <SecurityCard className="analytics-trend" title="Scanner execution history" subtitle="Pass/fail outcomes from the synthetic provider" icon={<Activity />}><SecurityTrend runs={snapshot.scannerRuns} /></SecurityCard>
      <SecurityCard title="Interpretation notes" subtitle="How to read this demonstration" icon={<Info />}><div className="interpretation-list"><p><i />Counts represent synthetic records, not customer risk.</p><p><i />A failed scan result remains distinct from an unresolved finding.</p><p><i />Currently executing scans would not be counted as completed outcomes.</p><p><i />Future production aggregation requires tenant-authorized backend endpoints.</p></div></SecurityCard>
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
    <div className="read-only-banner"><LockKeyhole size={18} /><div><strong>Read-only policy view</strong><span>This demonstration reflects existing policy concepts and cannot modify the backend policy engine.</span></div><span>NO PERSISTENCE</span></div>
    <section className="policy-grid">{policies.map((policy) => <article key={policy.scanner}><header><span className={policy.tone}><ShieldCheck size={18} /></span><div><strong>{policy.scanner}</strong><small>Pipeline security control</small></div></header><h2>{policy.rule}</h2><p>{policy.detail}</p><footer><CheckCircle2 size={14} /> Evaluated during the security stage</footer></article>)}</section>
    <SecurityCard title="Recent gate evaluations" subtitle="Synthetic examples only" icon={<ClipboardCheck />}>
      <div className="gate-evaluation-table">{gates.map((gate) => <div key={gate.id}><span className={gate.status.toLowerCase()}>{gate.status === "PASSED" ? <CheckCircle2 /> : <XCircle />}{gate.status}</span><strong>{gate.gate}</strong><span>{gate.project}</span><small>{gate.reason}</small><time>{shortDate(gate.evaluatedAt)}</time></div>)}</div>
    </SecurityCard>
  </>;
};

const Remediation = ({ findings }: { findings: SecurityFinding[] }) => {
  const [localStatus, setLocalStatus] = useState<Record<string, FindingStatus>>({});
  const queue = findings.filter((item) => item.status !== "RESOLVED").sort(compareSeverity);
  return <>
    <div className="local-demo-banner"><Info size={16} />Changes below exist only in this browser session. Nothing is written to the backend.</div>
    <section className="remediation-board">
      {(["OPEN", "IN_REVIEW", "RESOLVED"] as FindingStatus[]).map((status) => { const items = queue.filter((item) => (localStatus[item.id] ?? item.status) === status); return <div className="remediation-column" key={status}><header><span>{status.replace("_", " ")}</span><b>{items.length}</b></header><div>{items.map((item) => <article key={item.id}><div><SeverityBadge severity={item.severity} /><span>{item.scanner}</span></div><h3>{item.title}</h3><p>{item.recommendedAction}</p><footer><span>{item.project}</span>{status !== "RESOLVED" && <button type="button" onClick={() => setLocalStatus((current) => ({ ...current, [item.id]: status === "OPEN" ? "IN_REVIEW" : "RESOLVED" }))}>{status === "OPEN" ? "Start review" : "Mark resolved"}<ArrowRight size={12} /></button>}</footer></article>)}</div></div>; })}
    </section>
  </>;
};

const Compliance = ({ snapshot }: { snapshot: SecuritySnapshot }) => <>
  <div className="compliance-notice"><FileCheck2 size={21} /><div><strong>Evidence inventory—not certification</strong><span>This synthetic demonstration does not claim SOC 2, HIPAA, PCI-DSS, ISO 27001, or any other certification.</span></div></div>
  <div className="compliance-summary"><article><span><FileCheck2 /></span><div><strong>{snapshot.evidence.length}</strong><small>Evidence items</small></div></article><article><span><Activity /></span><div><strong>{snapshot.scannerRuns.length}</strong><small>Scanner executions</small></div></article><article><span><AlertTriangle /></span><div><strong>{snapshot.evidence.filter((item) => item.status === "REVIEW_REQUIRED").length}</strong><small>Review required</small></div></article></div>
  <SecurityCard title="Evidence inventory" subtitle="Sanitized synthetic records" icon={<ClipboardCheck />}>
    <div className="evidence-table"><div className="evidence-head"><span>Evidence</span><span>Project</span><span>Source</span><span>Captured</span><span>Status</span></div>{snapshot.evidence.map((item) => <div key={item.id}><span><strong>{item.title}</strong><small>{item.category}</small></span><span>{item.project}</span><span className="scanner-chip">{item.source}</span><span>{shortDate(item.capturedAt)}</span><span className={`evidence-status ${item.status.toLowerCase()}`}>{item.status.replace("_", " ")}</span></div>)}</div>
  </SecurityCard>
  <SecurityCard title="Scanner history" subtitle="Recent synthetic security executions" icon={<History />}>
    <div className="scanner-history">{snapshot.scannerRuns.slice(0, 10).map((run) => <div key={run.id}><span className={run.status.toLowerCase()}>{run.status === "PASSED" ? <CheckCircle2 /> : <XCircle />}</span><strong>{run.scanner}</strong><span>{run.project}</span><small>{run.findings} findings · {run.durationSeconds}s</small><time>{dateTime(run.executedAt)}</time></div>)}</div>
  </SecurityCard>
</>;

const AuditHistory = ({ snapshot }: { snapshot: SecuritySnapshot }) => <>
  <div className="audit-summary"><span><History size={20} /></span><div><strong>Local demonstration timeline</strong><p>Events are synthetic and are not an immutable production audit log.</p></div><b>{snapshot.auditEvents.length} EVENTS</b></div>
  <section className="audit-timeline">{snapshot.auditEvents.map((event) => <article key={event.id}><div className={`audit-marker ${event.tone}`}><i /></div><div className="audit-event"><header><span>{event.action}</span><time>{dateTime(event.occurredAt)}</time></header><p>{event.detail}</p><footer><span>{event.actor}</span><i /> <span>{event.project}</span><b>DEMO</b></footer></div></article>)}</section>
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
    ? "A credential-shaped pattern was detected. The matched value is intentionally removed from this demonstration."
    : `A normalized ${finding.scanner} result identified this rule at the supplied source location. Raw scanner output is not included.`;
  return <div className="finding-drawer-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="finding-drawer" role="dialog" aria-modal="true" aria-label={`Security investigation ${finding.id}`}>
    <header><div><small>SECURITY INVESTIGATION · DEMO {finding.id}</small><h2>{finding.title}</h2><p>{finding.project} · detected {relativeTime(finding.detectedAt)}</p></div><button type="button" onClick={onClose} aria-label="Close security investigation"><X size={18} /></button></header>
    <div className="drawer-badges"><SeverityBadge severity={finding.severity} /><span className="scanner-chip">{finding.scanner}</span><StatusBadge status={finding.status} /></div>
    <div className="investigation-summary"><span><ShieldAlert size={17} /></span><div><strong>{finding.severity === "CRITICAL" ? "Immediate investigation recommended" : "Engineering review recommended"}</strong><p>This prioritization is derived from synthetic severity and policy context.</p></div></div>
    <section><div className="drawer-section-title"><span>01</span><h3>Finding identity</h3></div><dl><div><dt>Rule</dt><dd>{finding.rule}</dd></div><div><dt>Vulnerability ID</dt><dd>{finding.vulnerabilityId ?? "Not supplied"}</dd></div><div><dt>Scanner</dt><dd>{finding.scanner}</dd></div><div><dt>Affected service</dt><dd>{finding.project}</dd></div><div className="drawer-wide-field"><dt>Source location</dt><dd><code>{finding.sourceLocation}</code></dd></div><div><dt>Detected</dt><dd>{dateTime(finding.detectedAt)}</dd></div></dl></section>
    <section><div className="drawer-section-title"><span>02</span><h3>Sanitized evidence</h3></div><div className="evidence-callout"><FileCheck2 size={17} /><p>{evidence}</p></div></section>
    <section><div className="drawer-section-title"><span>03</span><h3>Description</h3></div><p>{finding.description}</p></section>
    <section className="drawer-action"><div className="drawer-section-title"><span>04</span><h3>Remediation guidance</h3></div><p>{finding.recommendedAction}</p></section>
    <section><div className="drawer-section-title"><span>05</span><h3>Related execution</h3></div><div className="related-execution"><div><span>Related scan</span><strong>{scannerRun ? `${scannerRun.scanner} · ${scannerRun.id}` : "No linked scan in fixture"}</strong><small>{scannerRun ? `${scannerRun.status} · ${dateTime(scannerRun.executedAt)}` : "Unavailable"}</small></div><div><span>Related pipeline run</span><strong>Not linked in demo fixture</strong><small>No production run relationship is implied.</small></div></div></section>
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
