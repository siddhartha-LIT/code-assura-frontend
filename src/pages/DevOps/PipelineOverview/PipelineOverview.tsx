import { useEffect, useState } from "react";
import {
  Activity, Archive, ArrowRight, Box, CalendarDays, CheckCircle2, Clock3,
  Code2, GitBranch, GitPullRequest, History, PlayCircle, Save, Settings, X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { api } from "../../../api/client";
import type { Component, Pipeline, PipelineRetentionPolicyUpdate, PipelineTrigger, Project, Repository, RunSummary } from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import "./PipelineOverview.css";
import "./PipelineOverviewRetention.css";

interface OverviewData {
  project: Project;
  pipeline: Pipeline;
  repository?: Repository;
  component?: Component;
  triggers: PipelineTrigger[];
  latestRun?: RunSummary;
}

const formatDate = (value?: string | null) => value
  ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
  : "Not available";

const hasSavedCdDemo = (projectId: string, pipelineId: string) => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(`orvion:cd-demo:${projectId}:${pipelineId}`) ?? "{}") as { saved?: boolean };
    return draft.saved === true;
  } catch {
    return false;
  }
};

const PipelineOverview = () => {
  const { projectId, pipelineId } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retentionEditing, setRetentionEditing] = useState(false);
  const [retentionSaving, setRetentionSaving] = useState(false);
  const [retentionError, setRetentionError] = useState("");
  const [retentionDraft, setRetentionDraft] = useState<PipelineRetentionPolicyUpdate | null>(null);

  useEffect(() => {
    if (!projectId || !pipelineId) return;
    let active = true;
    Promise.all([
      api.getProject(projectId), api.getPipeline(pipelineId), api.listRepositories(pipelineId, 0, 1),
      api.listComponents(pipelineId, 0, 1), api.listTriggers(pipelineId, 0, 100), api.listRuns(pipelineId, 0, 1),
    ]).then(([project, pipeline, repositories, components, triggers, runs]) => {
      if (active) {
        setData({ project, pipeline, repository: repositories.items[0], component: components[0], triggers, latestRun: runs.items[0] });
        setRetentionDraft({
          enabled: pipeline.retention_policy.enabled,
          keep_days: pipeline.retention_policy.keep_days,
          keep_last_runs: pipeline.retention_policy.keep_last_runs,
          log_retention_days: pipeline.retention_policy.log_retention_days,
          artifact_retention_days: pipeline.retention_policy.artifact_retention_days,
        });
      }
    }).catch((loadError: unknown) => {
      if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load pipeline workspace.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pipelineId, projectId]);

  if (loading) return <PageLoadingSkeleton label="Loading pipeline workspace" compact />;
  if (error || !data || !projectId || !pipelineId) return <div className="pipeline-workspace-state" role="alert">{error || "Pipeline context is missing."}</div>;

  const enabledTriggers = data.triggers.filter((trigger) => trigger.enabled);
  const branch = enabledTriggers[0]?.branch ?? data.repository?.default_branch;
  const ciConfigured = Boolean(data.pipeline.current_config_version_id);
  const latestRun = data.latestRun;
  const base = `/devops/projects/${projectId}/pipelines/${pipelineId}`;
  const cdDemoSaved = hasSavedCdDemo(projectId, pipelineId);
  const retention = data.pipeline.retention_policy;
  const canWrite = auth.state === "disabled" || auth.can("pipeline:write");

  const editRetention = () => {
    setRetentionDraft({
      enabled: retention.enabled,
      keep_days: retention.keep_days,
      keep_last_runs: retention.keep_last_runs,
      log_retention_days: retention.log_retention_days,
      artifact_retention_days: retention.artifact_retention_days,
    });
    setRetentionError("");
    setRetentionEditing(true);
  };

  const saveRetention = async () => {
    if (!retentionDraft) return;
    if (retentionDraft.log_retention_days > retentionDraft.keep_days || retentionDraft.artifact_retention_days > retentionDraft.keep_days) {
      setRetentionError("Log and artifact retention cannot exceed run retention.");
      return;
    }
    setRetentionSaving(true);
    setRetentionError("");
    try {
      const pipeline = await api.updatePipelineRetention(pipelineId, retentionDraft);
      setData((current) => current ? { ...current, pipeline } : current);
      setRetentionEditing(false);
    } catch (saveError: unknown) {
      setRetentionError(saveError instanceof Error ? saveError.message : "Unable to save retention policy.");
    } finally {
      setRetentionSaving(false);
    }
  };

  return <div className="pipeline-overview-page">
    <header className="pipeline-overview-header">
      <div><span>PIPELINE WORKSPACE</span><h1>{data.pipeline.name}</h1><p>{data.pipeline.description || `Delivery pipeline for ${data.project.name}.`}</p></div>
      <div><button type="button" className="secondary" onClick={() => navigate(`/devops/projects/${projectId}`)}>Back to pipelines</button><button type="button" onClick={() => navigate(`${base}/configure/ci`)}><Settings size={15} /> CI Configuration</button></div>
    </header>

    <section className="pipeline-overview-summary">
      <article><Box size={19} /><span>Project</span><strong>{data.project.name}</strong></article>
      <article><GitPullRequest size={19} /><span>Repository</span><strong>{data.repository?.full_name ?? "Not connected"}</strong></article>
      <article><GitBranch size={19} /><span>Configured branch</span><strong>{branch ?? "Not configured"}</strong></article>
      <article><Code2 size={19} /><span>Language / runtime</span><strong>{data.component ? `${data.component.language} ${data.component.language_version}` : "Not configured"}</strong></article>
    </section>

    <div className="pipeline-overview-grid">
      <section className="pipeline-overview-card">
        <div className="pipeline-overview-card-title"><Settings size={17} /><div><h2>Configuration status</h2><p>Backend-persisted CI state and browser-session CD demo state.</p></div></div>
        <div className="pipeline-config-status"><span><CheckCircle2 size={16} /> CI Configuration</span><strong className={ciConfigured ? "ready" : "pending"}>{ciConfigured ? "Configured" : "Not configured"}</strong></div>
        <div className="pipeline-config-status"><span><Clock3 size={16} /> CD Configuration</span><strong className="pending">{cdDemoSaved ? "Demo draft · not deployed" : "Demo available · not configured"}</strong></div>
        <div className="pipeline-config-status"><span><Activity size={16} /> Triggers</span><strong>{enabledTriggers.length ? enabledTriggers.map((trigger) => trigger.trigger_type.replaceAll("_", " ")).join(", ") : "Not configured"}</strong></div>
      </section>

      <section className="pipeline-overview-card latest-run-card">
        <div className="pipeline-overview-card-title"><PlayCircle size={17} /><div><h2>Latest pipeline run</h2><p>Execution status is supplied by the backend.</p></div></div>
        {latestRun ? <><span className={`pipeline-overview-run-status ${latestRun.status.toLowerCase()}`}>{latestRun.status}</span><strong>{formatDate(latestRun.started_at ?? latestRun.created_at)}</strong><p>{latestRun.source_branch ?? "Branch unavailable"} / {latestRun.trigger_type ?? "Trigger unavailable"}</p><button type="button" onClick={() => navigate(`${base}/runs/${latestRun.id}`)}>Open pipeline execution <ArrowRight size={13} /></button></> : <div className="pipeline-overview-empty"><History size={21} /><strong>No runs yet</strong><span>Creating or configuring a pipeline never starts execution automatically.</span></div>}
      </section>
    </div>

    <section className="pipeline-overview-card pipeline-retention-card">
      <div className="pipeline-overview-card-title">
        <Archive size={17} />
        <div>
          <h2>Retention &amp; storage</h2>
          <p>Jenkins-style build history and artifact lifecycle controls.</p>
        </div>
        <span className={`pipeline-retention-state ${retention.enabled ? "enabled" : ""}`}>{retention.enabled ? "Enabled" : "Disabled"}</span>
        {!retentionEditing && <button type="button" className="pipeline-retention-configure" disabled={!canWrite} title={!canWrite ? "pipeline:write permission required" : undefined} onClick={editRetention}><Settings size={14} /> Configure</button>}
      </div>
      {retentionEditing && retentionDraft ? <div className="pipeline-retention-editor">
        <label className="pipeline-retention-toggle"><input type="checkbox" checked={retentionDraft.enabled} onChange={(event) => setRetentionDraft({ ...retentionDraft, enabled: event.target.checked })} /><span>Enable automatic retention policy</span></label>
        <div className="pipeline-retention-fields">
          <label>Keep runs (days)<input type="number" min="1" max="3650" value={retentionDraft.keep_days} onChange={(event) => setRetentionDraft({ ...retentionDraft, keep_days: Number(event.target.value) })} /></label>
          <label>Always keep latest runs<input type="number" min="1" max="10000" value={retentionDraft.keep_last_runs} onChange={(event) => setRetentionDraft({ ...retentionDraft, keep_last_runs: Number(event.target.value) })} /></label>
          <label>Execution logs (days)<input type="number" min="1" max="3650" value={retentionDraft.log_retention_days} onChange={(event) => setRetentionDraft({ ...retentionDraft, log_retention_days: Number(event.target.value) })} /></label>
          <label>Build artifacts (days)<input type="number" min="1" max="3650" value={retentionDraft.artifact_retention_days} onChange={(event) => setRetentionDraft({ ...retentionDraft, artifact_retention_days: Number(event.target.value) })} /></label>
        </div>
        {retentionError && <div className="pipeline-retention-error" role="alert">{retentionError}</div>}
        <div className="pipeline-retention-editor-actions"><button type="button" className="secondary" disabled={retentionSaving} onClick={() => setRetentionEditing(false)}><X size={14} /> Cancel</button><button type="button" disabled={retentionSaving} onClick={() => void saveRetention()}><Save size={14} /> {retentionSaving ? "Saving..." : "Save policy"}</button></div>
      </div> : <div className="pipeline-retention-summary">
        <div><span>Run history</span><strong>{retention.enabled ? `${retention.keep_days} days` : "Preserved"}</strong><small>{retention.enabled ? `Always keep latest ${retention.keep_last_runs}` : "Automatic cleanup disabled"}</small></div>
        <div><span>Execution logs</span><strong>{retention.enabled ? `${retention.log_retention_days} days` : "Preserved"}</strong><small>{retention.enabled ? "Policy configured" : "Automatic cleanup disabled"}</small></div>
        <div><span>Build artifacts</span><strong>{retention.enabled ? `${retention.artifact_retention_days} days` : "Preserved"}</strong><small>{retention.enabled ? "Policy configured" : "Automatic cleanup disabled"}</small></div>
        <div><span>Release evidence</span><strong>Protected</strong><small>Audit history remains immutable</small></div>
      </div>}
      <div className="pipeline-retention-note">
        Settings are persisted per pipeline. Immutable release and audit evidence is never removed.
        Scheduled cleanup execution remains disabled until the controlled purge worker is enabled.
      </div>
    </section>

    <section className="pipeline-overview-card pipeline-overview-actions"><div className="pipeline-overview-card-title"><CalendarDays size={17} /><div><h2>Pipeline workspace</h2><p>Open a focused area without losing project or pipeline context.</p></div></div><div>
      <button type="button" onClick={() => navigate(`${base}/configure/ci`)}>CI Configuration <ArrowRight size={13} /></button>
      <button type="button" onClick={() => navigate(`${base}/configure/cd`)}>CD Configuration <ArrowRight size={13} /></button>
      <button type="button" onClick={() => navigate(`${base}/runs`)}>Runs / Build History <ArrowRight size={13} /></button>
      {latestRun && <button type="button" onClick={() => navigate(`${base}/runs/${latestRun.id}`)}>Current execution <ArrowRight size={13} /></button>}
    </div></section>
  </div>;
};

export default PipelineOverview;
