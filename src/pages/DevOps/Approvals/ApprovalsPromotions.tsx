import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Clock3, GitBranch, LockKeyhole,
  Play, RefreshCw, ShieldCheck, XCircle,
} from "lucide-react";

import { api } from "../../../api/client";
import type {
  DeploymentApproval, DeploymentEnvironment, Project, ProjectCDConfiguration,
  ProjectDeployment, ProjectDeploymentCapabilities,
} from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import "./ApprovalsPromotions.css";

type ApprovalItem = {
  project: Project;
  configuration?: ProjectCDConfiguration;
  capabilities: ProjectDeploymentCapabilities;
  deployment: ProjectDeployment;
  approvals: DeploymentApproval[];
};

type PromotionChain = {
  key: string;
  project: Project;
  configuration?: ProjectCDConfiguration;
  capabilities: ProjectDeploymentCapabilities;
  deployments: ApprovalItem[];
};

const canonicalEnvironments: DeploymentEnvironment[] = ["dev", "qa", "uat", "pre_prod", "prod"];
const gateFor = (environment: ProjectDeployment["environment"]): DeploymentApproval["gate"] =>
  environment === "prod" ? "production" : environment === "pre_prod" ? "pre_production" :
    environment === "uat" ? "uat" : environment === "qa" ? "qa" : "pre_deploy";
const environmentLabel = (environment: DeploymentEnvironment) =>
  environment === "pre_prod" ? "PRE-PROD" : environment.toUpperCase();
const shortDigest = (value: string) => value.length > 22
  ? `${value.slice(0, 12)}...${value.slice(-8)}` : value;
const isApprovalPending = (deployment?: ProjectDeployment) =>
  deployment?.blockers.includes("required deployment approval has not been supplied") ?? false;

const loadApprovalItems = async (): Promise<ApprovalItem[]> => {
  const projectPage = await api.listProjects(0, 100);
  const projectRecords = await Promise.all(projectPage.items.map(async (project) => {
    const [deployments, configurations, capabilities] = await Promise.all([
      api.listProjectDeployments(project.id),
      api.listProjectCDConfigurations(project.id),
      api.getProjectDeploymentCapabilities(project.id),
    ]);
    return { project, deployments, configurations, capabilities };
  }));
  const records = await Promise.all(projectRecords.flatMap((record) =>
    record.deployments.map(async (deployment) => ({
      project: record.project,
      configuration: record.configurations.find((item) => item.id === deployment.configuration_id),
      capabilities: record.capabilities,
      deployment,
      approvals: await api.listDeploymentApprovals(record.project.id, deployment.id),
    })),
  ));
  return records.sort((a, b) =>
    new Date(b.deployment.updated_at).getTime() - new Date(a.deployment.updated_at).getTime());
};

const chainStatus = (chain: PromotionChain) => {
  if (chain.deployments.some(({ deployment }) => deployment.status === "FAILED" || deployment.status === "PARTIALLY_DEPLOYED")) return "FAILED";
  if (chain.deployments.some(({ approvals }) => approvals.at(-1)?.decision === "REJECTED")) return "REJECTED";
  if (chain.deployments.some(({ deployment }) => isApprovalPending(deployment))) return "AWAITING APPROVAL";
  if (chain.deployments.some(({ deployment }) => deployment.status === "RUNNING")) return "RUNNING";
  const expected = chain.configuration?.environments.length ?? chain.deployments.length;
  return chain.deployments.filter(({ deployment }) => deployment.status === "SUCCEEDED").length === expected
    ? "COMPLETED" : "IN PROGRESS";
};

const ApprovalsPromotions = () => {
  const auth = useAuth();
  const canApprove = auth.state === "disabled" || auth.can("pipeline:execute");
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState("");
  const [error, setError] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<"pending" | "history">("pending");

  const refresh = useCallback(async () => setItems(await loadApprovalItems()), []);

  useEffect(() => {
    let active = true;
    loadApprovalItems().then((records) => { if (active) setItems(records); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load approvals."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!items.some(({ deployment }) => deployment.status === "RUNNING")) return;
    const timer = window.setInterval(() => { void refresh(); }, 5000);
    return () => window.clearInterval(timer);
  }, [items, refresh]);

  const chains = useMemo(() => {
    const grouped = new Map<string, PromotionChain>();
    items.forEach((item) => {
      const key = `${item.project.id}:${item.deployment.configuration_id}:${item.deployment.bundle_id}`;
      const chain = grouped.get(key) ?? {
        key, project: item.project, configuration: item.configuration,
        capabilities: item.capabilities, deployments: [],
      };
      chain.deployments.push(item); grouped.set(key, chain);
    });
    return [...grouped.values()].sort((a, b) => {
      const aTime = Math.max(...a.deployments.map(({ deployment }) => new Date(deployment.updated_at).getTime()));
      const bTime = Math.max(...b.deployments.map(({ deployment }) => new Date(deployment.updated_at).getTime()));
      return bTime - aTime;
    });
  }, [items]);
  const pending = useMemo(() => chains.filter((chain) =>
    chain.deployments.some(({ deployment }) => isApprovalPending(deployment))), [chains]);
  const history = useMemo(() => chains.filter((chain) =>
    chain.deployments.some(({ approvals }) => approvals.length > 0)), [chains]);
  const visible = filter === "pending" ? pending : history;
  const approvedCount = items.filter(({ approvals }) => approvals.at(-1)?.decision === "APPROVED").length;
  const rejectedCount = items.filter(({ approvals }) => approvals.at(-1)?.decision === "REJECTED").length;

  const decide = async (item: ApprovalItem, decision: DeploymentApproval["decision"]) => {
    setActingId(item.deployment.id); setError("");
    try {
      await api.recordDeploymentApproval(item.project.id, item.deployment.id, {
        gate: gateFor(item.deployment.environment), decision,
        reason: reasons[item.deployment.id]?.trim() ||
          `${decision === "APPROVED" ? "Approved" : "Rejected"} from approvals workspace`,
      });
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to record approval.");
    } finally { setActingId(""); }
  };

  const resume = async (item: ApprovalItem) => {
    setActingId(item.deployment.id); setError("");
    try {
      await api.executeProjectDeployment(item.project.id, item.deployment.id);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to resume promotion.");
    } finally { setActingId(""); }
  };

  if (loading) return <PageLoadingSkeleton label="Loading promotion chains" compact />;
  return <main className="approval-page">
    <header><div><span>RELEASE GOVERNANCE</span><h1>Approvals & Promotions</h1><p>Approve and follow immutable bundles across selected environments.</p></div>
      <button type="button" onClick={() => { setError(""); void refresh().catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to refresh approvals.")); }}><RefreshCw size={15}/>Refresh</button></header>
    {error && <div className="approval-error" role="alert"><AlertTriangle size={16}/>{error}</div>}
    <section className="approval-summary">
      <article><Clock3/><span>Pending</span><strong>{pending.length}</strong></article>
      <article><CheckCircle2/><span>Approved</span><strong>{approvedCount}</strong></article>
      <article><XCircle/><span>Rejected</span><strong>{rejectedCount}</strong></article>
    </section>
    <nav className="approval-tabs"><button className={filter === "pending" ? "active" : ""} onClick={() => setFilter("pending")}>Pending approvals</button><button className={filter === "history" ? "active" : ""} onClick={() => setFilter("history")}>Promotion history</button></nav>
    <section className="approval-list">
      {visible.length === 0 ? <div className="approval-empty"><ShieldCheck/><strong>{filter === "pending" ? "No approval is waiting" : "No promotion history recorded"}</strong><span>Only persisted deployment and approval records are shown.</span></div> : visible.map((chain) => {
        const environments = chain.configuration?.environments ?? canonicalEnvironments.filter((environment) => chain.deployments.some(({ deployment }) => deployment.environment === environment));
        const approvalTarget = chain.deployments.find(({ deployment }) => isApprovalPending(deployment));
        const rejectedTarget = chain.deployments.find(({ deployment, approvals }) =>
          deployment.status === "BLOCKED" && approvals.at(-1)?.decision === "REJECTED");
        const decisionTarget = approvalTarget ?? rejectedTarget;
        const resumeTarget = chain.deployments.find(({ deployment }) => ["FAILED", "PARTIALLY_DEPLOYED"].includes(deployment.status));
        const latestDecision = chain.deployments.flatMap(({ approvals }) => approvals).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
        return <article key={chain.key} className="approval-card promotion-card">
          <header><div><span>{chain.project.name}</span><strong>Bundle <code>{chain.deployments[0].deployment.bundle_id.slice(0, 8)}</code></strong></div><em className={chainStatus(chain).toLowerCase().replaceAll(" ", "-")}>{chainStatus(chain)}</em></header>
          <div className="promotion-timeline">{environments.map((environment, index) => {
            const record = chain.deployments.find(({ deployment }) => deployment.environment === environment);
            const status = record?.deployment.status ?? "WAITING";
            return <div className="promotion-step-wrap" key={environment}>
              <div className={`promotion-step ${status.toLowerCase().replaceAll("_", "-")}`}><span>{index + 1}</span><strong>{environmentLabel(environment)}</strong><small>{isApprovalPending(record?.deployment) ? "APPROVAL" : status.replaceAll("_", " ")}</small></div>
              {index < environments.length - 1 && <i/>}
            </div>;
          })}</div>
          <div className="approval-meta"><span>{chain.deployments[0].deployment.component_ids.length} component(s)</span><span>Configuration v{chain.configuration?.version ?? "?"}</span><span>{new Date(chain.deployments[0].deployment.updated_at).toLocaleString()}</span></div>
          <div className="approval-digests">{chain.deployments[0].deployment.component_records.map((record, index) => <div key={String(record.component_id ?? index)}><span>{String(record.component_id ?? `component-${index + 1}`).slice(0, 8)}</span><code>{shortDigest(String(record.image_digest ?? "digest unavailable"))}</code></div>)}</div>
          {decisionTarget && <><textarea maxLength={1000} placeholder="Decision reason (optional)" value={reasons[decisionTarget.deployment.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [decisionTarget.deployment.id]: event.target.value }))}/><div className="approval-actions">{approvalTarget && <button className="reject" disabled={!canApprove || Boolean(actingId)} onClick={() => void decide(approvalTarget, "REJECTED")}><XCircle size={15}/>Reject</button>}<button className="approve" disabled={!canApprove || Boolean(actingId)} onClick={() => void decide(decisionTarget, "APPROVED")}><CheckCircle2 size={15}/>{decisionTarget === rejectedTarget ? "Approve & resume" : "Approve & promote"}</button></div></>}
          {resumeTarget && <div className="approval-actions"><button className="resume" disabled={!canApprove || !chain.capabilities.execution_available || Boolean(actingId)} title={chain.capabilities.reason ?? undefined} onClick={() => void resume(resumeTarget)}><Play size={15}/>Resume from {environmentLabel(resumeTarget.deployment.environment)}</button></div>}
          {latestDecision && !decisionTarget && <div className="approval-decision"><LockKeyhole size={14}/><strong>{latestDecision.decision}</strong><span>{latestDecision.reason || "No reason supplied"}</span><time>{new Date(latestDecision.created_at).toLocaleString()}</time></div>}
        </article>;
      })}
    </section>
    <aside className="approval-promotion-note"><GitBranch/><div><strong>Immutable sequential promotion</strong><span>Approval resumes the same bundle and digests. Rejection or deployment failure stops the chain; failed environments can be resumed idempotently.</span></div></aside>
  </main>;
};

export default ApprovalsPromotions;
