import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, CalendarDays, Check, Cloud, Clock3, Database, Network, Rocket, Settings, ShieldCheck, Target } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { api } from "../../../api/client";
import type { AzureConnection, AzureResource, CDConfiguration, DeploymentEnvironment, DeploymentStrategy, DeploymentStrategyKey, DeploymentTarget } from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import azureMicrosoftIcon from "../../../assets/logo/azure-microsoft.svg";
import fastApiIcon from "../../../assets/logo/fastapi.svg";
import pythonIcon from "../../../assets/logo/python.svg";
import "../PipelineConfiguration/PipelineConfiguration.css";
import "./CDWizard.css";

const steps = [
  ["Environment & Target", Target], ["Azure Destination", Cloud], ["Runtime & Networking", Network],
  ["Deployment Strategy", Rocket], ["Database Migration Policy", Database],
  ["Verification & Approval Gates", ShieldCheck], ["Review & Save", Check],
] as const;

const environmentCatalog = [
  { id: "dev", label: "DEV", description: "Development validation" },
  { id: "qa", label: "QA", description: "QAOps verification" },
  { id: "uat", label: "UAT", description: "Business acceptance" },
  { id: "prod", label: "PROD", description: "Production release" },
] as const;

const CDWizard = () => {
  const { projectId, pipelineId } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const canWrite = auth.state === "disabled" || auth.can("pipeline:write");
  const baseId = search.get("base");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pipelineName, setPipelineName] = useState("Pipeline");
  const [connections, setConnections] = useState<AzureConnection[]>([]);
  const [strategies, setStrategies] = useState<DeploymentStrategy[]>([]);
  const [targets, setTargets] = useState<DeploymentTarget[]>([]);
  const [versions, setVersions] = useState<CDConfiguration[]>([]);
  const [subscriptions, setSubscriptions] = useState<AzureResource[]>([]);
  const [groups, setGroups] = useState<AzureResource[]>([]);
  const [registries, setRegistries] = useState<AzureResource[]>([]);
  const [environments, setEnvironments] = useState<AzureResource[]>([]);
  const [apps, setApps] = useState<AzureResource[]>([]);
  const [targetId, setTargetId] = useState("");
  const [selectedEnvironments, setSelectedEnvironments] = useState<string[]>(["dev"]);
  const [connectionId, setConnectionId] = useState("");
  const [subscription, setSubscription] = useState("");
  const [resourceGroup, setResourceGroup] = useState("");
  const [registryId, setRegistryId] = useState("");
  const [acaEnvironmentId, setAcaEnvironmentId] = useState("");
  const [containerAppId, setContainerAppId] = useState("");
  const [strategyKey, setStrategyKey] = useState<DeploymentStrategyKey>("single_revision");
  const [migrationEnabled, setMigrationEnabled] = useState(false);
  const [migrationTool, setMigrationTool] = useState<"alembic" | "flyway" | "liquibase">("alembic");
  const [migrationOperation, setMigrationOperation] = useState<"upgrade_head" | "migrate">("upgrade_head");
  const [secretReference, setSecretReference] = useState("");
  const [migrationTimeout, setMigrationTimeout] = useState(900);
  const [verifySchema, setVerifySchema] = useState(true);
  const [healthRequired, setHealthRequired] = useState(true);
  const [healthPath, setHealthPath] = useState("/ready");
  const [healthTimeout, setHealthTimeout] = useState(60);
  const [approvalDeploy, setApprovalDeploy] = useState(false);
  const [approvalPromotion, setApprovalPromotion] = useState(true);

  const baseVersion = useMemo(() => versions.find((item) => item.id === baseId), [baseId, versions]);
  const strategy = strategies.find((item) => item.key === strategyKey);
  const selectedConnection = connections.find((item) => item.id === connectionId);
  const selectedTarget = targets.find((item) => item.id === targetId);
  const supportedEnvironments = useMemo(() => new Set<DeploymentEnvironment>(strategies.flatMap((item) => item.environments)), [strategies]);
  const routeBase = `/devops/projects/${projectId ?? ""}/pipelines/${pipelineId ?? ""}`;

  useEffect(() => {
    if (!pipelineId) return;
    let active = true;
    Promise.all([api.getPipeline(pipelineId), api.listAzureConnections(), api.listDeploymentStrategies(), api.listDeploymentTargets(pipelineId), api.listCDConfigurations(pipelineId)])
      .then(([pipeline, connectionPage, strategyItems, targetItems, configurationItems]) => {
        if (!active) return;
        setPipelineName(pipeline.name); setConnections(connectionPage.items.filter((item) => item.status === "connected"));
        setStrategies(strategyItems); setTargets(targetItems); setVersions(configurationItems);
        const base = configurationItems.find((item) => item.id === baseId);
        const target = targetItems.find((item) => item.id === base?.deployment_target_id) ?? targetItems[0];
        if (base) {
          setStrategyKey(base.strategy_key); setHealthRequired(base.health_policy.required); setHealthPath(base.health_policy.path);
          setHealthTimeout(base.health_policy.timeout_seconds); setApprovalDeploy(base.approval_policy.required_before_deploy);
          setApprovalPromotion(base.approval_policy.required_before_promotion);
          if (base.migration_policy) { setMigrationEnabled(base.migration_policy.enabled); setMigrationTool(base.migration_policy.tool); setMigrationOperation(base.migration_policy.operation); setSecretReference(base.migration_policy.secret_reference ?? ""); setMigrationTimeout(base.migration_policy.timeout_seconds); setVerifySchema(base.migration_policy.verify_schema); }
        }
        if (target) { setTargetId(target.id); setConnectionId(target.azure_connection_id); setSubscription(target.subscription_id); setResourceGroup(target.resource_group); setRegistryId(target.acr_resource_id); setAcaEnvironmentId(target.container_app_environment_resource_id); setContainerAppId(target.container_app_resource_id); }
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load CD configuration."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [baseId, pipelineId]);

  useEffect(() => {
    if (!connectionId) return;
    api.listAzureSubscriptions(connectionId).then(setSubscriptions).catch((reason: Error) => setError(reason.message));
  }, [connectionId]);
  useEffect(() => {
    if (!connectionId || !subscription) return;
    Promise.all([
      api.listAzureResources(connectionId, "resource-groups", subscription), api.listAzureResources(connectionId, "registries", subscription),
      api.listAzureResources(connectionId, "container-app-environments", subscription), api.listAzureResources(connectionId, "container-apps", subscription),
    ]).then(([groupItems, registryItems, environmentItems, appItems]) => { setGroups(groupItems); setRegistries(registryItems); setEnvironments(environmentItems); setApps(appItems); }).catch((reason: Error) => setError(reason.message));
  }, [connectionId, subscription]);

  const validate = () => {
    if (step === 1 && !pipelineId) return "Pipeline context is required.";
    if (step === 1 && (selectedEnvironments.length !== 1 || selectedEnvironments[0] !== "dev")) return "The current backend contract requires DEV as the selected environment.";
    if (step === 2 && (!connectionId || !subscription || !resourceGroup || !registryId || !acaEnvironmentId || !containerAppId)) return "Select every authorized Azure destination field.";
    if (step === 4 && (!strategy || !strategy.execution_available)) return "Select a backend strategy available for execution.";
    if (step === 5 && migrationEnabled && (!secretReference.trim() || migrationTimeout < 30 || migrationTimeout > 3600)) return "Migration requires a server-side secret reference and a 30-3600 second timeout.";
    if (step === 6 && healthRequired && (!healthPath.startsWith("/") || healthTimeout < 1)) return "Health path must start with / and timeout must be positive.";
    return "";
  };
  const next = () => { const message = validate(); setError(message); if (!message) setStep((value) => Math.min(7, value + 1)); };
  const publish = async () => {
    const message = validate(); if (message || !pipelineId || !canWrite) { setError(message || "Your role cannot publish CD configuration."); return; }
    setSaving(true); setError("");
    try {
      const targetPayload = { azure_connection_id: connectionId, subscription_id: subscription, resource_group: resourceGroup, acr_resource_id: registryId, container_app_environment_resource_id: acaEnvironmentId, container_app_resource_id: containerAppId, environment: "dev" as const };
      const target = selectedTarget ? await api.updateDeploymentTarget(pipelineId, selectedTarget.id, targetPayload) : await api.createDeploymentTarget(pipelineId, targetPayload);
      await api.publishCDConfiguration(pipelineId, {
        deployment_target_id: target.id, environment: "dev", strategy_key: strategyKey, strategy_version: strategy?.version ?? 1, release_digest: null,
        migration_policy: migrationEnabled ? { enabled: true, tool: migrationTool, operation: migrationOperation, secret_reference: secretReference, timeout_seconds: migrationTimeout, verify_schema: verifySchema } : null,
        health_policy: { required: healthRequired, path: healthPath, timeout_seconds: healthTimeout },
        approval_policy: { required_before_deploy: approvalDeploy, required_before_promotion: approvalPromotion },
      });
      navigate(`${routeBase}/cd`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to publish configuration."); }
    finally { setSaving(false); }
  };

  if (loading) return <PageLoadingSkeleton label="Loading CD policy" compact />;
  return <div className="pipeline-config-page">
    <aside className="pipeline-config-sidebar">
      <button type="button" className="pipeline-config-nav-item" onClick={() => navigate(`${routeBase}/configure/ci`)}><Settings size={18}/><span>CI Configure</span></button>
      <button type="button" className="pipeline-config-nav-item active"><Settings size={18}/><span>CD Configure</span></button>
      <button type="button" className="pipeline-config-nav-item" onClick={() => navigate("/devops/integrations/cloud-providers/azure")}><Cloud size={18}/><span>Azure Integrations</span></button>
      <button type="button" className="pipeline-config-nav-item" onClick={() => navigate(`${routeBase}/cd`)}><Clock3 size={18}/><span>Version History</span></button>
    </aside>
    <main className="pipeline-config-main cdw-original-main">
      <div className="pipeline-stepper cdw-original-stepper">{steps.map(([name, Icon], index) => { const number=index+1; const completed=step>number; const active=step===number; return <div className="cdw-step-wrap" key={name}><div className={`pipeline-step ${active?"active":completed?"completed":""}`}><div className="pipeline-step-circle"><Icon size={19}/></div><span className="pipeline-step-number">STEP {number}</span><strong>{name}</strong><span className={`pipeline-step-status ${active?"in-progress":""}`}>{active?"In Progress":completed?"Completed":"Pending"}</span></div>{index<steps.length-1&&<div className={`pipeline-step-line ${completed?"active":active?"in-progress":""}`}/>}</div>; })}</div>
      <section className="pipeline-summary-card cd-pipeline-summary-card">
        <div className="pipeline-summary-top"><div className="pipeline-created"><CalendarDays size={14}/><span>{baseVersion?`Creating from configuration v${baseVersion.version}`:"New configuration version"}</span></div><span className="pipeline-more">---</span></div>
        <div className="cd-summary-stack"><h2>{pipelineName}</h2><span className="cd-summary-divider"/><span><img className="cd-summary-icon" src={pythonIcon} alt=""/>Python</span><span className="cd-summary-divider"/><span><img className="cd-summary-icon" src={fastApiIcon} alt=""/>FastAPI</span><span className="cd-summary-divider"/><span><img className="cd-summary-icon cd-summary-icon-wide" src={azureMicrosoftIcon} alt=""/>OCI Container</span></div>
        <p>Versioned DEV delivery policy. CI owns image build and ACR publishing; saving never starts a deployment.</p>
      </section>
      {error && <div className="cd-validation-error" role="alert">{error}</div>}
      <section className="component-config-card">
      {step === 1 && <><Title n={1} title="Environment & Deployment Target" text="Choose only environments supported by the backend capability response."/>
        <div className="cdw-environment-catalog">{environmentCatalog.map((environment) => { const supported=supportedEnvironments.has(environment.id as DeploymentEnvironment); const selected=selectedEnvironments.includes(environment.id); return <button type="button" key={environment.id} disabled={!supported} className={selected?"selected":""} onClick={()=>setSelectedEnvironments((current)=>current.includes(environment.id)?current.filter((item)=>item!==environment.id):[...current,environment.id])}><strong>{environment.label}</strong><span>{environment.description}</span><small>{supported?(selected?"SELECTED":"AVAILABLE"):"MISSING BACKEND CONTRACT"}</small></button>; })}</div>
        <div className="cdw-selected-environments">{selectedEnvironments.map((environmentId) => { const environment=environmentCatalog.find((item)=>item.id===environmentId); const target=targets.find((item)=>item.environment===environmentId); return <article key={environmentId}><span>{environment?.label}</span><strong>{target?target.container_app_resource_id.split("/").at(-1):"Target not configured"}</strong><small>{target?"READY":"NOT_CONFIGURED"}</small></article>; })}</div><Grid>
        <Read label="Organization / project / pipeline" value={`${auth.session?.organization?.display_name ?? "Current organization"} / ${projectId ?? "-"} / ${pipelineName}`}/>
        <Read label="Environment" value="DEV (backend-supported)"/><Read label="Target type" value="Azure Container Apps"/>
        <Field label="Existing target"><select value={targetId} onChange={(e) => { const value=e.target.value; setTargetId(value); const target=targets.find((item)=>item.id===value); if(target){setSubscriptions([]);setConnectionId(target.azure_connection_id);setSubscription(target.subscription_id);setResourceGroup(target.resource_group);setRegistryId(target.acr_resource_id);setAcaEnvironmentId(target.container_app_environment_resource_id);setContainerAppId(target.container_app_resource_id);}}}><option value="">Create target on publish</option>{targets.map((item)=><option key={item.id} value={item.id}>{item.environment.toUpperCase()}  /  {item.container_app_resource_id.split("/").at(-1)}</option>)}</select></Field>
        <Disabled label="Release source reference" reason="Backend release-source eligibility contract is missing; no image is stored in CD."/><Read label="Promotion predecessor" value="None for DEV"/>
      </Grid></>}
      {step === 2 && <><Title n={2} title="Azure Destination" text="Select existing organization-authorized resources. Credentials remain in Cloud Providers."/><Grid>
        <Field label="Azure connection"><select value={connectionId} onChange={(e)=>{setSubscriptions([]);setConnectionId(e.target.value);setSubscription("");}}><option value="">Select connection</option>{connections.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        <Read label="Authentication" value={selectedConnection?.authentication_method.replaceAll("_", " ") ?? "Select a connection"}/>
        <Field label="Subscription"><select value={subscription} onChange={(e)=>setSubscription(e.target.value)} disabled={!connectionId}><option value="">Select subscription</option>{subscriptions.map((item)=><option key={item.id} value={item.subscription_id ?? item.id}>{item.name}</option>)}</select></Field>
        <SelectResource label="Resource group" value={resourceGroup} set={setResourceGroup} items={groups} nameValue/><SelectResource label="Container Apps environment" value={acaEnvironmentId} set={setAcaEnvironmentId} items={environments}/><SelectResource label="Container App" value={containerAppId} set={setContainerAppId} items={apps}/><SelectResource label="Authorized ACR" value={registryId} set={setRegistryId} items={registries}/>
      </Grid><Link className="cdw-inline-link" to="/devops/integrations/cloud-providers">Manage connections in Cloud Providers</Link></>}
      {step === 3 && <><Title n={3} title="Runtime & Networking" text="The backend does not yet accept runtime/network policy fields."/><Grid>{["Container port and ingress", "Transport and revision mode", "Replica and compute limits", "Managed identity references", "Configuration and secret references", "Domain, certificate and VNet references"].map((name)=><Disabled key={name} label={name} reason="Awaiting backend schema/capabilities"/>)}</Grid></>}
      {step === 4 && <><Title n={4} title="Deployment Strategy" text="Choose an available backend definition. Live traffic never belongs in this wizard."/><div className="cdw-strategies">{strategies.map((item)=><button type="button" key={`${item.key}:${item.version}`} disabled={!item.execution_available} className={strategyKey===item.key?"selected":""} onClick={()=>setStrategyKey(item.key)}><strong>{item.display_name}</strong><span>{item.description}</span><small>Definition v{item.version}  /  {item.execution_available?"available":"execution unavailable"}</small></button>)}</div><Disabled label="Strategy-specific rollout defaults" reason="Backend schema does not yet persist canary steps, bake times, or rollback policy"/></>}
      {step === 5 && <><Title n={5} title="Database Migration Policy" text="Only server-supported, bounded migration fields are persisted."/><label className="cdw-toggle"><input type="checkbox" checked={migrationEnabled} onChange={(e)=>setMigrationEnabled(e.target.checked)}/> Enable migration policy</label>{migrationEnabled&&<Grid><Field label="Tool"><select value={migrationTool} onChange={(e)=>setMigrationTool(e.target.value as typeof migrationTool)}><option>alembic</option><option>flyway</option><option>liquibase</option></select></Field><Field label="Operation"><select value={migrationOperation} onChange={(e)=>setMigrationOperation(e.target.value as typeof migrationOperation)}><option value="upgrade_head">upgrade_head</option><option value="migrate">migrate</option></select></Field><Field label="Secret reference"><input value={secretReference} onChange={(e)=>setSecretReference(e.target.value)} placeholder="Server-side reference ID"/></Field><Field label="Timeout (seconds)"><input type="number" min={30} max={3600} value={migrationTimeout} onChange={(e)=>setMigrationTimeout(Number(e.target.value))}/></Field><label className="cdw-toggle"><input type="checkbox" checked={verifySchema} onChange={(e)=>setVerifySchema(e.target.checked)}/> Verify schema</label><Read label="Timing / failure" value="Before traffic  /  fail deployment"/></Grid>}</>}
      {step === 6 && <><Title n={6} title="Verification & Approval Gates" text="Persist supported health and approval requirements; unavailable integrations remain disabled."/><Grid><label className="cdw-toggle"><input type="checkbox" checked={healthRequired} onChange={(e)=>setHealthRequired(e.target.checked)}/> Health required</label><Field label="Health path"><input disabled={!healthRequired} value={healthPath} onChange={(e)=>setHealthPath(e.target.value)}/></Field><Field label="Timeout (seconds)"><input disabled={!healthRequired} type="number" min={1} value={healthTimeout} onChange={(e)=>setHealthTimeout(Number(e.target.value))}/></Field><label className="cdw-toggle"><input type="checkbox" checked={approvalDeploy} onChange={(e)=>setApprovalDeploy(e.target.checked)}/> Approval before deploy</label><label className="cdw-toggle"><input type="checkbox" checked={approvalPromotion} onChange={(e)=>setApprovalPromotion(e.target.checked)}/> Approval before promotion</label><Disabled label="QAOps, security and metric gates" reason="Integration contracts are not available"/><Disabled label="Approval role, SoD and expiry" reason="Approval policy schema is not available"/></Grid></>}
      {step === 7 && <><Title n={7} title="Review & Save" text="Publishing creates a new immutable configuration version and performs no deployment."/><div className="cdw-review"><Read label="Scope" value={`${selectedEnvironments.map((item)=>item.toUpperCase()).join("  ->  ")}  /  Azure Container Apps`}/><Read label="Destination" value={`${resourceGroup || "-"} / ${containerAppId.split("/").at(-1) || "-"}`}/><Read label="Strategy" value={`${strategy?.display_name ?? strategyKey} v${strategy?.version ?? 1}`}/><Read label="Migration" value={migrationEnabled?`${migrationTool}  /  ${migrationOperation}`:"Disabled"}/><Read label="Health" value={healthRequired?`${healthPath}  /  ${healthTimeout}s`:"Not required"}/><Read label="Approvals" value={`Deploy ${approvalDeploy?"required":"not required"}; promotion ${approvalPromotion?"required":"not required"}`}/></div><Disabled label="Version note and semantic diff" reason="Backend version-note/diff contract is missing"/><ul className="cdw-attest"><li>Build once and promote the same immutable digest.</li><li>CD stores policy; Deployments performs live operations.</li><li>Secrets remain server-side and no deployment starts on save.</li></ul></>}
      </section>
      <footer className="pipeline-config-actions"><button type="button" className="pipeline-cancel-button" onClick={()=>step===1?navigate(`${routeBase}/cd`):setStep(step-1)}>Back</button>{step<7?<button type="button" className="pipeline-save-button" onClick={next}>Continue<ArrowRight size={15}/></button>:<button type="button" className="pipeline-save-button" disabled={saving||!canWrite} title={!canWrite?"pipeline:write permission required":undefined} onClick={()=>void publish()}>{saving?"Publishing...":"Publish version"}</button>}</footer>
    </main>
  </div>;
};

const Title=({n,title,text}:{n:number;title:string;text:string})=><div className="config-card-heading"><div className="config-step-number">{n}</div><div><h2>{title}</h2><p>{text}</p></div></div>;
const Grid=({children}:{children:ReactNode})=><div className="component-fields">{children}</div>;
const Field=({label,children}:{label:string;children:ReactNode})=><div className="component-field"><label>{label}</label><div className="select-field">{children}</div></div>;
const Read=({label,value}:{label:string;value:string})=><div className="component-field"><label>{label}</label><div className="select-field cdw-readonly"><strong>{value}</strong></div></div>;
const Disabled=({label,reason}:{label:string;reason:string})=><div className="component-field"><label>{label}</label><div className="select-field cdw-unavailable"><strong>Unavailable</strong><small>{reason}</small></div></div>;
const SelectResource=({label,value,set,items,nameValue=false}:{label:string;value:string;set:(v:string)=>void;items:AzureResource[];nameValue?:boolean})=><Field label={label}><select value={value} onChange={(e)=>set(e.target.value)}><option value="">Select {label.toLowerCase()}</option>{items.map((item)=><option key={item.id} value={nameValue?item.name:item.id}>{item.name}</option>)}</select></Field>;
export default CDWizard;
