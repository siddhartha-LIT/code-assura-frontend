import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Cloud, GitBranch, History, Layers3, ShieldCheck } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { ApiError, api } from "../../../api/client";
import type { AzureConnection, AzureRunnerBinding, AzureRunnerReadiness, CDConfiguration, DeploymentStrategy, DeploymentTarget, Pipeline, PipelineSummary, Project, ProjectCDConfiguration } from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import "./ContinuousDelivery.css";

export type ContinuousDeliveryView = "configurations" | "environments" | "strategies";
interface Props { view: ContinuousDeliveryView }
const label = (value: string) => value.replaceAll("_", " ");
const date = (value: string) => new Date(value).toLocaleString();
const resourceName = (value: string) => value.split("/").filter(Boolean).at(-1) ?? value;

const ContinuousDelivery = ({ view }: Props) => {
  const { projectId: routeProjectId, pipelineId: routePipelineId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = routeProjectId ?? searchParams.get("project_id") ?? "";
  const pipelineId = routePipelineId ?? searchParams.get("pipeline_id") ?? "";
  const globalContext = !routeProjectId || !routePipelineId;
  const auth = useAuth();
  const canWrite = auth.state === "disabled" || auth.can("pipeline:write");
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [configurations, setConfigurations] = useState<CDConfiguration[]>([]);
  const [projectConfigurations, setProjectConfigurations] = useState<Array<ProjectCDConfiguration & { strategy_key: string }>>([]);
  const [targets, setTargets] = useState<DeploymentTarget[]>([]);
  const [strategies, setStrategies] = useState<DeploymentStrategy[]>([]);
  const [connections, setConnections] = useState<AzureConnection[]>([]);
  const [runnerBinding, setRunnerBinding] = useState<AzureRunnerBinding | null>(null);
  const [runnerReadiness, setRunnerReadiness] = useState<AzureRunnerReadiness | null>(null);
  const [runnerUnavailable, setRunnerUnavailable] = useState("");
  const [projects, setProjects] = useState<Project[]>([]); const [pipelines, setPipelines] = useState<PipelineSummary[]>([]);
  const [contextLoading, setContextLoading] = useState(globalContext);
  const [loadedContext, setLoadedContext] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!globalContext) return;
    let active = true;
    api.listProjects(0, 100).then(async (page) => {
      if (!active) return;
      const projectItems = [...page.items].sort((a, b) => a.name.localeCompare(b.name));
      setProjects(projectItems);
      if (!projectId && projectItems.length === 1) { setSearchParams({ project_id: projectItems[0].id }, { replace: true }); return; }
      const selectedProject = projectItems.find((item) => item.id === projectId);
      if (!selectedProject) { setPipelines([]); return; }
      const pipelinePage = await api.listPipelines(selectedProject.id, 0, 100);
      if (!active) return;
      const pipelineItems = [...pipelinePage.items].sort((a, b) => a.name.localeCompare(b.name));
      setPipelines(pipelineItems);
      if (!pipelineId && pipelineItems.length === 1) { setSearchParams({ project_id: selectedProject.id, pipeline_id: pipelineItems[0].id }, { replace: true }); return; }
      if (pipelineId && !pipelineItems.some((item) => item.id === pipelineId)) setSearchParams({ project_id: selectedProject.id }, { replace: true });
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load authorized CD context."); }).finally(() => { if (active) setContextLoading(false); });
    return () => { active = false; };
  }, [globalContext, pipelineId, projectId, setSearchParams]);

  useEffect(() => {
    if (!pipelineId || !projectId) return;
    let active = true;
    Promise.all([api.getPipeline(pipelineId), api.listCDConfigurations(pipelineId), api.listDeploymentTargets(pipelineId), api.listDeploymentStrategies(), api.listAzureConnections(), api.listProjectCDConfigurations(projectId)])
      .then(([pipelineValue, configurationItems, targetItems, strategyItems, connectionPage, projectConfigurationItems]) => {
        if (!active) return;
        setPipeline(pipelineValue);
        setConfigurations([...configurationItems].sort((a, b) => b.version - a.version));
        setProjectConfigurations(projectConfigurationItems.map((item) => ({
          ...item,
          strategy_key: item.environments.map((environment) =>
            environment === "pre_prod" ? "PRE-PROD" : environment.toUpperCase()).join("  ->  "),
        })).sort((a, b) => b.version - a.version));
        setTargets(targetItems);
        setStrategies(strategyItems);
        setConnections(connectionPage.items);
        setError("");
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load continuous-delivery data."); })
      .finally(() => { if (active) { setLoadedContext(`${projectId}:${pipelineId}`); setLoading(false); } });
    return () => { active = false; };
  }, [pipelineId, projectId]);

  useEffect(() => {
    let active = true;
    Promise.all([api.getAzureRunnerBinding(), api.getAzureRunnerReadiness()])
      .then(([binding, readiness]) => {
        if (!active) return;
        setRunnerBinding(binding); setRunnerReadiness(readiness); setRunnerUnavailable("");
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setRunnerBinding(null); setRunnerReadiness(null);
        setRunnerUnavailable(reason instanceof ApiError && reason.status === 404
          ? "Runner readiness becomes available after the Phase 4 backend contract and migration are activated."
          : reason instanceof Error ? reason.message : "Runner readiness is unavailable.");
      });
    return () => { active = false; };
  }, []);

  const connectionById = useMemo(() => new Map(connections.map((connection) => [connection.id, connection])), [connections]);
  const base = `/devops/projects/${projectId ?? ""}/pipelines/${pipelineId ?? ""}`;
  const title = view === "configurations" ? "CD configurations" : view === "environments" ? "Deployment environments" : "Deployment strategies";
  const globalQuery = new URLSearchParams(); if (projectId) globalQuery.set("project_id", projectId); if (pipelineId) globalQuery.set("pipeline_id", pipelineId);
  const viewPath = (target: ContinuousDeliveryView) => routeProjectId && routePipelineId ? `${base}/${target === "configurations" ? "cd" : target}` : `/devops/cd/${target}?${globalQuery.toString()}`;
  const selectProject = (value: string) => { setContextLoading(true); setError(""); setSearchParams(value ? { project_id: value } : {}); };
  const selectPipeline = (value: string) => { setError(""); setSearchParams(value ? { project_id: projectId, pipeline_id: value } : { project_id: projectId }); };
  const contextControls = globalContext ? <div className="cd-context-controls"><label><span>Project</span><select value={projects.some((item) => item.id === projectId) ? projectId : ""} disabled={contextLoading} onChange={(event) => selectProject(event.target.value)}><option value="">Select project</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label><span>Pipeline</span><select value={pipelines.some((item) => item.id === pipelineId) ? pipelineId : ""} disabled={contextLoading || !projectId} onChange={(event) => selectPipeline(event.target.value)}><option value="">Select pipeline</option>{pipelines.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div> : null;

  if (contextLoading && !pipelineId) return <PageLoadingSkeleton label="Loading authorized CD context" compact />;
  if (!pipelineId) return <div className="cd-workspace-page"><header className="cd-workspace-header"><div><span>CONTINUOUS DELIVERY</span><h1>{title}</h1><p>Select an authorized project and pipeline.</p></div>{contextControls}</header>{error && <div className="cd-workspace-error" role="alert">{error}</div>}<section className="cd-workspace-card"><div className="cd-empty"><strong>{projectId && pipelines.length === 0 ? "No pipelines available" : "Pipeline context required"}</strong><span>{projectId ? "Create or select an authorized pipeline to continue." : "Choose a project, then select its pipeline."}</span></div></section></div>;
  if (loading || loadedContext !== `${projectId}:${pipelineId}`) return <PageLoadingSkeleton label="Loading continuous-delivery data" compact />;
  return <div className="cd-workspace-page">
    <header className="cd-workspace-header"><div><span>CONTINUOUS DELIVERY</span><h1>{title}</h1><p>{pipeline?.name ?? "Pipeline"}  /  backend-authoritative configuration only</p></div>
      <div className="cd-header-actions">{contextControls}{view === "configurations" && pipelineId && (canWrite ? <Link className="cd-primary-action" to={`${base}/configure/cd`}>Create configuration version <ArrowRight size={15} /></Link> : <button className="cd-primary-action" disabled title="pipeline:write permission required">Create configuration version</button>)}</div>
    </header>
    <nav className="cd-view-tabs" aria-label="Continuous delivery views">
      <Link className={view === "configurations" ? "active" : ""} to={viewPath("configurations")}><History size={15} />Configurations</Link>
      <Link className={view === "environments" ? "active" : ""} to={viewPath("environments")}><Cloud size={15} />Environments</Link>
      <Link className={view === "strategies" ? "active" : ""} to={viewPath("strategies")}><GitBranch size={15} />Strategies</Link>
    </nav>
    {error && <div className="cd-workspace-error" role="alert">{error}</div>}

    {!error && view === "configurations" && <section className="cd-workspace-card">
      <div className="cd-card-heading"><History size={18} /><div><h2>Saved project versions</h2><p>Immutable multi-environment configurations from the project CD API.</p></div></div>
      {projectConfigurations.length === 0 ? <div className="cd-empty"><strong>No saved CD configuration</strong><span>Create the first backend-persisted version from the existing wizard.</span></div> : <div className="cd-version-list">
        {projectConfigurations.map((configuration, index) => <details key={configuration.id} open={index === 0}>
          <summary><span><strong>Version {configuration.version}</strong>{index === 0 && <em>Latest</em>}</span><span>{label(configuration.strategy_key)}  /  {date(configuration.created_at)}</span></summary>
          <div className="cd-detail-grid">
            <span><small>Environments</small><strong>{configuration.environments.length}</strong></span>
            <span><small>Components</small><strong>{configuration.component_ids.length}</strong></span>
            <span><small>Target bindings</small><strong>{configuration.bindings.length}</strong></span>
            <span><small>Promotion approval</small><strong>{configuration.approval_policy.required_before_promotion ? "Required" : "Not required"}</strong></span>
            <span><small>Dependencies</small><strong>{configuration.dependencies.length}</strong></span>
            <span><small>Execution</small><strong>Not started by configuration save</strong></span>
            <span><small>Edit flow</small><strong>{canWrite ? <Link to={`${base}/configure/cd?base=${encodeURIComponent(configuration.id)}`}>Create version from v{configuration.version}</Link> : "pipeline:write required"}</strong></span>
          </div>
        </details>)}
      </div>}
    </section>}

    {!error && view === "environments" && <>
      <section className="cd-workspace-card"><div className="cd-card-heading"><Cloud size={18} /><div><h2>Authorized Azure targets</h2><p>Targets returned for this pipeline and authenticated organization.</p></div></div>
        {targets.length === 0 ? <div className="cd-empty"><strong>No authorized deployment target</strong><span>Create and validate a DEV target through CD configuration.</span></div> : <div className="cd-target-grid">{targets.map((target) => <article key={target.id}>
          <div><strong>{target.environment.toUpperCase()}</strong><span>Validated {date(target.validated_at)}</span></div><dl>
            <div><dt>Azure connection</dt><dd>{connectionById.get(target.azure_connection_id)?.name ?? target.azure_connection_id}</dd></div>
            <div><dt>Subscription</dt><dd>{target.subscription_id}</dd></div><div><dt>Resource group</dt><dd>{target.resource_group}</dd></div>
            <div><dt>Container App</dt><dd>{resourceName(target.container_app_resource_id)}</dd></div><div><dt>Environment</dt><dd>{resourceName(target.container_app_environment_resource_id)}</dd></div>
            <div><dt>Registry</dt><dd>{resourceName(target.acr_resource_id)}</dd></div>
          </dl></article>)}</div>}
      </section>
      <section className="cd-workspace-card"><div className="cd-card-heading"><ShieldCheck size={18} /><div><h2>Azure runner readiness</h2><p>Read-only status; execution remains disabled.</p></div></div>
        {runnerBinding && runnerReadiness ? <><div className="cd-runner-summary"><strong>{label(runnerReadiness.status)}</strong><span>Execution {runnerBinding.execution_enabled ? "enabled" : "disabled"}</span><span>Checked {date(runnerReadiness.checked_at)}</span></div>
          <div className="cd-check-list">{runnerReadiness.checks.map((check) => <div key={check.name}><span>{label(check.name)}</span><strong className={check.status}>{label(check.status)}</strong><small>{check.detail}</small></div>)}</div></>
          : <div className="cd-empty"><strong>Runner status unavailable</strong><span>{runnerUnavailable}</span></div>}
      </section>
    </>}

    {!error && view === "strategies" && <section className="cd-workspace-card"><div className="cd-card-heading"><Layers3 size={18} /><div><h2>Available strategies</h2><p>Definitions supplied by the backend; no deployment is started here.</p></div></div>
      <div className="cd-strategy-grid">{strategies.map((strategy) => { const versions = configurations.filter((item) => item.strategy_key === strategy.key).map((item) => item.version); return <article key={`${strategy.key}:${strategy.version}`}>
        <div><strong>{strategy.display_name}</strong><em className={strategy.execution_available ? "available" : "disabled"}>{strategy.execution_available ? "Execution available" : "Execution disabled"}</em></div>
        <p>{strategy.description}</p><span>{strategy.provider}  /  definition v{strategy.version}  /  {strategy.environments.map((item) => item.toUpperCase()).join(", ")}</span>
        <small>{versions.length ? `Used by configuration version${versions.length > 1 ? "s" : ""} ${versions.join(", ")}` : "Not used by a saved configuration"}</small>
      </article>; })}</div>
    </section>}
    <aside className="cd-safety-note">Deployment, database migration, rollback, approval, and promotion actions are unavailable because no safe UI execution contract is connected. This workspace performs reads and configuration version publishing only.</aside>
  </div>;
};

export default ContinuousDelivery;
