import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Clock3, FileText, GitCommit, HeartPulse, History, LockKeyhole, Pause, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { api } from "../../../api/client";
import type { CDConfiguration, DeploymentTarget, Release } from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import "./Deployments.css";

const short = (value: string) => value.length > 24 ? `${value.slice(0, 14)}...${value.slice(-8)}` : value;
const Deployments = () => {
  const { pipelineId } = useParams();
  const auth = useAuth();
  const canExecute = auth.state === "disabled" || auth.can("pipeline:execute");
  const [loading, setLoading] = useState(Boolean(pipelineId));
  const [error, setError] = useState("");
  const [pipelineName, setPipelineName] = useState("Pipeline");
  const [releases, setReleases] = useState<Release[]>([]);
  const [configurations, setConfigurations] = useState<CDConfiguration[]>([]);
  const [targets, setTargets] = useState<DeploymentTarget[]>([]);
  const [releaseId, setReleaseId] = useState("");
  const [configurationId, setConfigurationId] = useState("");
  const selectedRelease = releases.find((item) => item.id === releaseId);
  const selectedConfiguration = configurations.find((item) => item.id === configurationId);
  const selectedTarget = targets.find((item) => item.id === selectedConfiguration?.deployment_target_id);

  useEffect(() => {
    if (!pipelineId) return;
    let active = true;
    Promise.all([api.getPipeline(pipelineId), api.listRuns(pipelineId, 0, 100), api.listCDConfigurations(pipelineId), api.listDeploymentTargets(pipelineId)])
      .then(async ([pipeline, runPage, configs, targetItems]) => {
        const releaseGroups = await Promise.all(runPage.items.map((run) => api.listRunReleases(run.id).catch(() => [])));
        if (!active) return;
        setPipelineName(pipeline.name); setReleases(releaseGroups.flat().filter((item) => item.status === "ready"));
        setConfigurations([...configs].sort((a,b)=>b.version-a.version)); setTargets(targetItems);
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load deployment inputs."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pipelineId]);

  const compatibleConfigurations = useMemo(() => configurations.filter((item) => !selectedRelease || item.deployment_target_id === selectedRelease.deployment_target_id), [configurations, selectedRelease]);
  if (!pipelineId) return <main className="deploy-page"><header><span>DEPLOYMENTS</span><h1>Deployment operations</h1><p>Select a project pipeline to inspect approved releases and deployment policy.</p></header><section className="deploy-empty"><LockKeyhole/><strong>Pipeline context required</strong><span>The backend has no organization-wide deployment list API.</span><Link to="/devops/projects">Choose a project</Link></section></main>;
  if (loading) return <PageLoadingSkeleton label="Loading approved release handoff" compact />;
  return <main className="deploy-page">
    <header><span>DEPLOYMENTS</span><h1>{pipelineName}</h1><p>Release-specific live operations  /  organization and pipeline scoped</p></header>
    {error && <div className="deploy-error" role="alert">{error}</div>}
    <section className="deploy-card"><div className="deploy-heading"><History/><div><h2>New deployment</h2><p>Select an approved immutable CI release and compatible CD policy.</p></div></div>
      <div className="deploy-selectors"><label><span>Approved CI release</span><select value={releaseId} onChange={(e)=>{setReleaseId(e.target.value);setConfigurationId("");}}><option value="">Select release</option>{releases.map((item)=><option key={item.id} value={item.id}>{short(item.image_digest)}  /  {item.source_commit.slice(0,8)}</option>)}</select></label><label><span>CD configuration</span><select value={configurationId} disabled={!releaseId} onChange={(e)=>setConfigurationId(e.target.value)}><option value="">Select configuration</option>{compatibleConfigurations.map((item)=><option key={item.id} value={item.id}>v{item.version}  /  {item.environment.toUpperCase()}  /  {item.strategy_key.replaceAll("_"," ")}</option>)}</select></label></div>
      {releases.length===0&&<div className="deploy-empty compact"><strong>No approved releases</strong><span>Create a backend release with a verified immutable digest from a successful CI run.</span></div>}
      {selectedRelease&&<div className="deploy-handoff"><div><GitCommit/><span>Commit</span><strong>{selectedRelease.source_commit}</strong></div><div><FileText/><span>Immutable image digest</span><strong>{selectedRelease.image_digest}</strong></div><div><SlidersHorizontal/><span>Environment / target</span><strong>{selectedConfiguration?`${selectedConfiguration.environment.toUpperCase()} / ${selectedTarget?.container_app_resource_id.split("/").at(-1)??"unresolved"}`:"Select configuration"}</strong></div></div>}
      <button type="button" className="deploy-primary" disabled title="Deployment create API is not available">Deploy selected release</button>
      {!canExecute&&<small className="deploy-permission">pipeline:execute permission is also required.</small>}
    </section>
    <section className="deploy-card"><div className="deploy-heading"><Clock3/><div><h2>Deployment overview and history</h2><p>Backend-authoritative deployment records only.</p></div></div><div className="deploy-empty compact"><strong>No deployment history contract</strong><span>History remains empty until list/get deployment APIs are available; no synthetic status is shown.</span></div></section>
    <section className="deploy-card"><div className="deploy-heading"><Activity/><div><h2>Deployment detail</h2><p>Runtime controls activate only for a server-returned deployment and capabilities.</p></div></div>
      <nav className="deploy-tabs">{[[Activity,"Overview"],[SlidersHorizontal,"Revisions & Traffic"],[HeartPulse,"Health"],[FileText,"Logs"],[Clock3,"Events"],[LockKeyhole,"Approvals"]].map(([Icon,label])=>{const C=Icon as typeof Activity;return <button key={label as string} type="button" disabled><C size={14}/>{label as string}</button>})}</nav>
      <div className="deploy-runtime"><div><AlertTriangle/><strong>Live deployment API unavailable</strong><span>Revision names, health, logs, events and traffic are intentionally not inferred from CD configuration.</span></div><aside><button disabled><Pause/>Pause</button><button disabled><Activity/>Resume</button><button disabled><RotateCcw/>Rollback</button><label>Canary traffic<input type="range" disabled value="0" readOnly/><span>Unavailable</span></label></aside></div>
    </section>
    <aside className="deploy-note">Traffic adjustment, rollout promotion and rollback belong here-not in the CD wizard-and remain disabled until the backend returns runtime state, permissions and operation capabilities.</aside>
  </main>;
};
export default Deployments;
