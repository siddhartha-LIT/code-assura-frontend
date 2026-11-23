import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight, CalendarDays, CheckCircle2, Cloud, Database, Network,
  PackageCheck, Settings, ShieldCheck, Target,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api } from "../../../api/client";
import type {
  AzureConnection, AzureResource, Component, ComponentRuntimePolicy,
  DeploymentEnvironment, DeploymentStrategyKey, EnvironmentComponentBinding,
  PipelineSummary, ProjectCDConfigurationWrite,
  ProjectDeploymentCapabilities,
} from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import PageLoadingSkeleton from "../../../components/PageLoadingSkeleton/PageLoadingSkeleton";
import azureMicrosoftIcon from "../../../assets/logo/azure-microsoft.svg";
import pythonIcon from "../../../assets/logo/python.svg";
import "../PipelineConfiguration/PipelineConfiguration.css";
import "./CDWizard.css";

const steps = [
  ["Environments & Components", Target], ["Azure Destinations", Cloud],
  ["Runtime & Networking", Network], ["Deployment Strategy", PackageCheck],
  ["Databases & Migrations", Database], ["Verification & Gates", ShieldCheck],
  ["Review & Save", CheckCircle2],
] as const;
const environmentProfiles: Array<{ label: string; environments: DeploymentEnvironment[] }> = [
  { label: "DEV only", environments: ["dev"] },
  { label: "DEV  ->  QA  ->  UAT  ->  PROD", environments: ["dev", "qa", "uat", "prod"] },
  { label: "DEV  ->  QA  ->  PRE-PROD  ->  PROD", environments: ["dev", "qa", "pre_prod", "prod"] },
  { label: "DEV  ->  UAT  ->  PROD", environments: ["dev", "uat", "prod"] },
  { label: "DEV  ->  PRE-PROD  ->  PROD", environments: ["dev", "pre_prod", "prod"] },
];
const systemEnvironmentIdentity: AzureResource = {
  id: "system-environment",
  name: "System environment identity",
  resource_type: "Microsoft.App/managedEnvironments/identity",
  resource_group: null,
  location: null,
  subscription_id: null,
  properties: {},
};
type CatalogComponent = Component & { pipelineName: string };
type Destination = {
  connection: string; subscription: string; resourceGroup: string;
  managedEnvironment: string; registries: Record<string, string>;
  apps: Record<string, string>; identities: Record<string, string>;
};
const emptyDestination = (): Destination => ({
  connection: "", subscription: "", resourceGroup: "", managedEnvironment: "",
  registries: {}, apps: {}, identities: {},
});
const defaultRuntime = (): ComponentRuntimePolicy => ({
  cpu: .5, memory: "1Gi", min_replicas: 1, max_replicas: 3,
  ingress: "internal", target_port: 8080, health_path: "/ready",
});
const resourceName = (id: string) => id.split("/").at(-1) ?? id;
const environmentLabel = (environment: DeploymentEnvironment) =>
  environment === "pre_prod" ? "PRE-PROD" : environment.toUpperCase();
const matrixKey = (environment: DeploymentEnvironment, componentId: string) =>
  `${environment}:${componentId}`;

const ProjectCDWizard = () => {
  const { projectId, pipelineId } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const canWrite = auth.state === "disabled" || auth.can("pipeline:write");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [projectName, setProjectName] = useState("Project");
  const [pipelines, setPipelines] = useState<PipelineSummary[]>([]);
  const [components, setComponents] = useState<CatalogComponent[]>([]);
  const [connections, setConnections] = useState<AzureConnection[]>([]);
  const [selectedEnvironments, setSelectedEnvironments] =
    useState<DeploymentEnvironment[]>(["dev"]);
  const [selectedComponents, setSelectedComponents] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<Record<string, Destination>>({
    dev: emptyDestination(),
  });
  const [inventory, setInventory] = useState<Record<string, AzureResource[]>>({});
  const [runtime, setRuntime] = useState<Record<string, ComponentRuntimePolicy>>({});
  const [strategies, setStrategies] =
    useState<Record<string, DeploymentStrategyKey>>({});
  const [trafficPercentages, setTrafficPercentages] = useState<Record<string, number>>({});
  const [trafficSteps, setTrafficSteps] = useState<Record<string, string>>({});
  const [strategyIntervals, setStrategyIntervals] = useState<Record<string, number>>({});
  const [experimentDurations, setExperimentDurations] = useState<Record<string, number>>({});
  const [capabilities, setCapabilities] = useState<ProjectDeploymentCapabilities | null>(null);
  const [databaseTargets, setDatabaseTargets] = useState<Record<string, string>>({});
  const [migrationJobs, setMigrationJobs] = useState<Record<string, string>>({});
  const [secretReferences, setSecretReferences] = useState<Record<string, string>>({});
  const [approvalDeploy, setApprovalDeploy] = useState(false);
  const [approvalPromotion, setApprovalPromotion] = useState(true);
  const [approvalEmails, setApprovalEmails] = useState("");
  const [smokePath, setSmokePath] = useState("");
  const [dependencies, setDependencies] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    Promise.all([
      api.getProject(projectId), api.listPipelines(projectId, 0, 100),
      api.listAzureConnections(0, 100),
      api.listProjectCDConfigurations(projectId),
      api.getProjectDeploymentCapabilities(projectId),
    ]).then(async ([project, pipelinePage, connectionPage, configurationItems, capabilityValue]) => {
      const catalog = (await Promise.all(pipelinePage.items.map(async (pipeline) => {
        const component = (await api.listComponents(pipeline.id, 0, 100)).at(-1);
        return component ? [{ ...component, pipelineName: pipeline.name }] : [];
      }))).flat();
      if (!active) return;
      setProjectName(project.name);
      setPipelines(pipelinePage.items);
      setComponents(catalog);
      setConnections(connectionPage.items.filter((item) => item.status === "connected"));
      setCapabilities(capabilityValue);
      const latest = configurationItems.length
        ? configurationItems.reduce((current, item) =>
          item.version > current.version ? item : current)
        : undefined;
      if (!latest) {
        setSelectedComponents(catalog.map((item) => item.id));
        setRuntime(Object.fromEntries(catalog.map((item) => [matrixKey("dev", item.id), defaultRuntime()])));
        setStrategies(Object.fromEntries(catalog.map((item) => [matrixKey("dev", item.id), "single_revision"])));
        return;
      }
      const catalogIds = new Set(catalog.map((item) => item.id));
      setSelectedEnvironments(latest.environments);
      const restoredComponents = latest.component_ids.filter((id) => catalogIds.has(id));
      const restoredComponentIds = new Set(restoredComponents);
      setSelectedComponents(restoredComponents);
      const restoredDestinations: Record<string, Destination> = {};
      const restoredRuntime: Record<string, ComponentRuntimePolicy> = {};
      const restoredStrategies: Record<string, DeploymentStrategyKey> = {};
      const restoredTraffic: Record<string, number> = {};
      const restoredTrafficSteps: Record<string, string> = {};
      const restoredIntervals: Record<string, number> = {};
      const restoredExperimentDurations: Record<string, number> = {};
      const restoredDatabases: Record<string, string> = {};
      const restoredJobs: Record<string, string> = {};
      const restoredSecrets: Record<string, string> = {};
      for (const binding of latest.bindings) {
        const target = restoredDestinations[binding.environment] ?? emptyDestination();
        restoredDestinations[binding.environment] = {
          connection: binding.azure_connection_id,
          subscription: binding.subscription_id,
          resourceGroup: binding.resource_group,
          managedEnvironment: binding.managed_environment_resource_id,
          registries: { ...target.registries, [binding.component_id]: binding.registry_resource_id },
          apps: { ...target.apps, [binding.component_id]: binding.container_app_resource_id },
          identities: { ...target.identities, [binding.component_id]: binding.identity_resource_ids[0] ?? "" },
        };
        const key = matrixKey(binding.environment, binding.component_id);
        restoredRuntime[key] = binding.runtime;
        restoredStrategies[key] = binding.strategy;
        if (binding.traffic_percentage) restoredTraffic[key] = binding.traffic_percentage;
        if (binding.traffic_steps?.length) restoredTrafficSteps[key] = binding.traffic_steps.join(",");
        if (binding.interval_seconds) restoredIntervals[key] = binding.interval_seconds;
        if (binding.experiment_duration_seconds) restoredExperimentDurations[key] = binding.experiment_duration_seconds;
        const migration = binding.migrations[0];
        if (migration) {
          restoredDatabases[key] = migration.database_target_id;
          restoredJobs[key] = migration.job_resource_id;
          restoredSecrets[key] = migration.secret_reference;
        } else if (binding.secret_references[0]) {
          restoredSecrets[key] = binding.secret_references[0];
        }
      }
      setDestinations(restoredDestinations);
      setRuntime(restoredRuntime);
      setStrategies(restoredStrategies);
      setTrafficPercentages(restoredTraffic);
      setTrafficSteps(restoredTrafficSteps);
      setStrategyIntervals(restoredIntervals);
      setExperimentDurations(restoredExperimentDurations);
      setDatabaseTargets(restoredDatabases);
      setMigrationJobs(restoredJobs);
      setSecretReferences(restoredSecrets);
      setDependencies(Object.fromEntries(restoredComponents.map((componentId) => [
        componentId,
        latest.dependencies.filter((item) => item.component_id === componentId && restoredComponentIds.has(item.depends_on_component_id)).map((item) => item.depends_on_component_id),
      ])));
      setApprovalDeploy(Boolean(latest.approval_policy.required_before_deploy));
      setApprovalPromotion(Boolean(latest.approval_policy.required_before_promotion));
      setApprovalEmails(Array.isArray(latest.approval_policy.notification_emails)
        ? latest.approval_policy.notification_emails.join(", ") : "");
      const restoredSmokePath = latest.bindings.find((item) => item.smoke_checks[0])?.smoke_checks[0];
      if (restoredSmokePath) setSmokePath(restoredSmokePath);
      const discovered = await Promise.allSettled(latest.environments.map(async (environment) => {
        const target = restoredDestinations[environment];
        if (!target?.connection || !target.subscription) return null;
        const [subscriptions, groups, environments, apps, registries, jobs, identities] = await Promise.all([
          api.listAzureSubscriptions(target.connection),
          api.listAzureResources(target.connection, "resource-groups", target.subscription),
          api.listAzureResources(target.connection, "container-app-environments", target.subscription),
          api.listAzureResources(target.connection, "container-apps", target.subscription),
          api.listAzureResources(target.connection, "registries", target.subscription),
          api.listAzureResources(target.connection, "container-app-jobs", target.subscription),
          api.listAzureResources(target.connection, "managed-identities", target.subscription),
        ]);
        return { environment, subscriptions, groups, environments, apps, registries, jobs, identities };
      }));
      if (!active) return;
      const restoredInventory: Record<string, AzureResource[]> = {};
      let discoveryFailed = false;
      for (const result of discovered) {
        if (result.status === "rejected") { discoveryFailed = true; continue; }
        if (!result.value) continue;
        const value = result.value;
        restoredInventory[`${value.environment}:subscriptions`] = value.subscriptions;
        restoredInventory[`${value.environment}:groups`] = value.groups;
        restoredInventory[`${value.environment}:environments`] = value.environments;
        restoredInventory[`${value.environment}:apps`] = value.apps;
        restoredInventory[`${value.environment}:registries`] = value.registries;
        restoredInventory[`${value.environment}:jobs`] = value.jobs;
        restoredInventory[`${value.environment}:identities`] = value.identities;
      }
      setInventory(restoredInventory);
      if (discoveryFailed) {
        setError("Some saved Azure destinations could not be rediscovered. Validate the Azure connection and retry.");
      }
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Unable to load CD data.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId]);

  const selectedCatalog = useMemo(
    () => components.filter((item) => selectedComponents.includes(item.id)),
    [components, selectedComponents],
  );
  const setDestination = (environment: DeploymentEnvironment, change: Partial<Destination>) =>
    setDestinations((current) => ({
      ...current,
      [environment]: { ...(current[environment] ?? emptyDestination()), ...change },
    }));
  const discover = async (
    environment: DeploymentEnvironment, connection: string, subscription: string,
  ) => {
    if (!connection || !subscription) return;
    try {
      const [groups, environments, apps, registries, jobs, identities] = await Promise.all([
        api.listAzureResources(connection, "resource-groups", subscription),
        api.listAzureResources(connection, "container-app-environments", subscription),
        api.listAzureResources(connection, "container-apps", subscription),
        api.listAzureResources(connection, "registries", subscription),
        api.listAzureResources(connection, "container-app-jobs", subscription),
        api.listAzureResources(connection, "managed-identities", subscription),
      ]);
      setInventory((current) => ({ ...current,
        [`${environment}:groups`]: groups, [`${environment}:environments`]: environments,
        [`${environment}:apps`]: apps, [`${environment}:registries`]: registries,
        [`${environment}:jobs`]: jobs, [`${environment}:identities`]: identities,
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Azure discovery failed.");
    }
  };
  const validationError = () => {
    if (step === 1 && (!selectedEnvironments.length || !selectedComponents.length))
      return "Select at least one environment and component.";
    if (step === 2 && selectedEnvironments.some((environment) => {
      const target = destinations[environment];
      return !target?.connection || !target.subscription || !target.resourceGroup ||
        !target.managedEnvironment || selectedComponents.some((component) =>
          !target.apps[component] || !target.registries[component]);
    })) return "Complete every environment/component Azure destination.";
    if (step === 4 && selectedEnvironments.includes("prod") &&
      selectedComponents.some((component) => {
        const key = matrixKey("prod", component);
        return (strategies[key] ?? "single_revision") !== "single_revision" &&
          (runtime[key] ?? defaultRuntime()).ingress === "none";
      })) return "Blue/Green, Canary and A/B require Container Apps ingress.";
    if (step === 5 && selectedEnvironments.some((environment) =>
      selectedComponents.some((component) => {
        const key = matrixKey(environment, component);
        return Boolean(databaseTargets[key]) !==
          Boolean(migrationJobs[key] && secretReferences[key]);
      })))
      return "Each database target requires a migration job and secret reference.";
    if (step === 6 && approvalEmails.split(",").map((item) => item.trim())
      .filter(Boolean).some((item) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item)))
      return "Enter valid comma-separated approval email addresses.";
    return "";
  };
  const next = () => {
    const message = validationError();
    if (message) setError(message);
    else { setError(""); setStep((current) => Math.min(7, current + 1)); }
  };
  const publish = async () => {
    if (!projectId) return;
    const message = validationError();
    if (message) { setError(message); return; }
    setSaving(true); setError("");
    const bindings: EnvironmentComponentBinding[] = selectedEnvironments.flatMap(
      (environment) => selectedCatalog.map((component) => {
        const target = destinations[environment];
        const key = matrixKey(environment, component.id);
        const selectedStrategy = environment === "prod"
          ? (strategies[key] ?? "single_revision") : "single_revision";
        return {
          environment, component_id: component.id,
          azure_connection_id: target.connection, subscription_id: target.subscription,
          resource_group: target.resourceGroup,
          managed_environment_resource_id: target.managedEnvironment,
          container_app_resource_id: target.apps[component.id],
          registry_resource_id: target.registries[component.id],
          identity_resource_ids: target.identities[component.id]
            ? [target.identities[component.id]] : [],
          secret_references: secretReferences[key] ? [secretReferences[key]] : [],
          runtime: runtime[key] ?? defaultRuntime(),
          strategy: selectedStrategy,
          traffic_percentage: ["canary", "ab"].includes(selectedStrategy)
            ? (trafficPercentages[key] ?? (selectedStrategy === "canary" ? 10 : 50))
            : null,
          traffic_steps: selectedStrategy === "canary"
            ? (trafficSteps[key] ?? "10,25,50,100").split(",").map((item) => Number(item.trim())).filter(Boolean)
            : [],
          interval_seconds: selectedStrategy === "canary" ? (strategyIntervals[key] ?? 600) : null,
          experiment_duration_seconds: selectedStrategy === "ab" ? (experimentDurations[key] ?? 604800) : null,
          manual_cutover: selectedStrategy === "blue_green",
          migrations: databaseTargets[key] ? [{
            database_target_id: databaseTargets[key],
            job_resource_id: migrationJobs[key], owner_component_id: component.id,
            secret_reference: secretReferences[key], expected_revision: null,
          }] : [],
          smoke_checks: smokePath ? [smokePath] : [],
        };
      }),
    );
    const payload: ProjectCDConfigurationWrite = {
      environments: selectedEnvironments, component_ids: selectedComponents,
      bindings, dependencies: selectedComponents.flatMap((componentId) =>
        (dependencies[componentId] ?? []).filter((dependsOnComponentId) =>
          selectedComponents.includes(dependsOnComponentId)).map((dependsOnComponentId) => ({
          component_id: componentId,
          depends_on_component_id: dependsOnComponentId,
        }))),
      approval_policy: {
        required_before_deploy: approvalDeploy,
        required_before_promotion: approvalPromotion,
        notification_emails: approvalEmails.split(",").map((item) => item.trim()).filter(Boolean),
      },
    };
    try {
      await api.publishProjectCDConfiguration(projectId, payload);
      navigate(`/devops/projects/${projectId}/pipelines/${pipelineId}/cd`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save configuration.");
    } finally { setSaving(false); }
  };

  if (!projectId) return <div className="cdw-state">Project context is required.</div>;
  if (loading) return <PageLoadingSkeleton label="Loading project delivery configuration" compact />;
  return <div className="pipeline-config-page">
    <aside className="pipeline-config-nav"><h3>CONTINUOUS DELIVERY</h3>
      <button type="button" className="pipeline-config-nav-item active">
        <Settings size={18}/><span>CD Configure</span>
      </button>
      <Link className="pipeline-config-nav-item" to={`/devops/projects/${projectId}`}>
        <Target size={18}/><span>Project Overview</span>
      </Link>
      <Link className="pipeline-config-nav-item" to={`/devops/projects/${projectId}/pipelines/${pipelineId}/cd`}>
        <CalendarDays size={18}/><span>Configuration History</span>
      </Link>
    </aside>
    <main className="pipeline-config-main cdw-original-main">
      <div className="pipeline-stepper cdw-original-stepper">{steps.map(
        ([name, Icon], index) => {
          const number = index + 1; const complete = step > number; const active = step === number;
          return <div className="cdw-step-wrap" key={name}>
            <div className={`pipeline-step ${active ? "active" : complete ? "completed" : ""}`}>
              <div className="pipeline-step-circle"><Icon size={19}/></div>
              <span className="pipeline-step-number">STEP {number}</span><strong>{name}</strong>
              <span className={`pipeline-step-status ${active ? "in-progress" : ""}`}>
                {active ? "In Progress" : complete ? "Completed" : "Pending"}
              </span>
            </div>{index < 6 && <div className={`pipeline-step-line ${complete ? "active" : active ? "in-progress" : ""}`}/>} 
          </div>;
        },
      )}</div>
      <section className="pipeline-summary-card cd-pipeline-summary-card">
        <div className="pipeline-summary-top"><div className="pipeline-created">
          <CalendarDays size={14}/><span>New immutable project CD configuration</span>
        </div></div>
        <div className="cd-summary-stack"><h2>{projectName}</h2><span className="cd-summary-divider"/>
          <span><img className="cd-summary-icon" src={pythonIcon} alt=""/>{pipelines.length} CI pipelines</span>
          <span className="cd-summary-divider"/><span><img className="cd-summary-icon cd-summary-icon-wide" src={azureMicrosoftIcon} alt=""/>{components.length} components</span>
        </div><p>Project orchestration across independent component releases. Saving starts no deployment.</p>
      </section>
      {error && <div className="cd-validation-error" role="alert">{error}</div>}
      <section className="component-config-card">
        {step === 1 && <><Title n={1} title="Environments and Components" text="Choose the exact project deployment scope."/>
          <div className="cdw-environment-catalog">{environmentProfiles.map((profile) => { const selected = profile.environments.length === selectedEnvironments.length && profile.environments.every((environment, index) => selectedEnvironments[index] === environment); return <button type="button" key={profile.label} className={selected ? "selected" : ""} onClick={() => setSelectedEnvironments(profile.environments)}><strong>{profile.label}</strong><span>{profile.environments.length} environment{profile.environments.length === 1 ? "" : "s"}</span><small>{selected ? "SELECTED" : "AVAILABLE"}</small></button>; })}</div>
          <div className="cdw-component-grid">{components.map((component) =>
            <label key={component.id} className={selectedComponents.includes(component.id) ? "selected" : ""}>
              <input type="checkbox" checked={selectedComponents.includes(component.id)} onChange={() => {
                const next = selectedComponents.includes(component.id)
                  ? selectedComponents.filter((id) => id !== component.id)
                  : [...selectedComponents, component.id];
                const selected = new Set(next);
                setSelectedComponents(next);
                setDependencies((current) => Object.fromEntries(next.map((componentId) => [
                  componentId,
                  (current[componentId] ?? []).filter((dependencyId) => selected.has(dependencyId)),
                ])));
              }}/>
              <strong>{component.pipelineName}</strong><span>{component.component}  /  {component.language} {component.language_version}</span>
            </label>)}</div></>}
        {step === 2 && <><Title n={2} title="Azure Destinations" text="One managed environment per SDLC environment; one Container App per component."/>
          {selectedEnvironments.map((environment) => {
            const target = destinations[environment] ?? emptyDestination();
            const inResourceGroup = (item: AzureResource) => !target.resourceGroup ||
              item.resource_group?.toLowerCase() === target.resourceGroup.toLowerCase();
            const inManagedEnvironment = (item: AzureResource) => {
              if (!target.managedEnvironment) return true;
              const environmentId = String(
                item.properties.environmentId ?? item.properties.managedEnvironmentId ??
                item.properties.managed_environment_id ?? "",
              );
              return !environmentId || environmentId.toLowerCase() === target.managedEnvironment.toLowerCase();
            };
            return <section className="cdw-matrix-card" key={environment}><h3>{environmentLabel(environment)}</h3><Grid>
              <Field label="Azure connection"><select value={target.connection} onChange={async (event) => {
                const connection = event.target.value; setDestination(environment, { ...emptyDestination(), connection });
                if (connection) {
                  const subscriptions = await api.listAzureSubscriptions(connection);
                  setInventory((current) => ({
                    ...current, [`${environment}:subscriptions`]: subscriptions,
                  }));
                }
              }}><option value="">Select connection</option>{connections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
              <Field label="Subscription"><select value={target.subscription} disabled={!target.connection} onChange={(event) => {
                const subscription = event.target.value; setDestination(environment, { subscription, resourceGroup: "", managedEnvironment: "", registries: {}, apps: {}, identities: {} }); void discover(environment, target.connection, subscription);
              }}><option value="">Select subscription</option>{(inventory[`${environment}:subscriptions`] ?? []).map((item) => <option key={item.id} value={item.subscription_id ?? item.id}>{item.name}</option>)}</select></Field>
              <Resource label="Resource group" value={target.resourceGroup} items={inventory[`${environment}:groups`] ?? []} nameValue set={(resourceGroup) => setDestination(environment, { resourceGroup, managedEnvironment: "", registries: {}, apps: {}, identities: {} })}/>
              <Resource label="ACA managed environment" value={target.managedEnvironment} items={inventory[`${environment}:environments`] ?? []} set={(managedEnvironment) => setDestination(environment, { managedEnvironment, apps: {} })}/>
            </Grid><div className="cdw-binding-list">{selectedCatalog.map((component) => <section className="cdw-matrix-card" key={component.id}><h3>{component.pipelineName}</h3><Grid>
              <Resource label="Container App" value={target.apps[component.id] ?? ""} items={(inventory[`${environment}:apps`] ?? []).filter((item) => inResourceGroup(item) && inManagedEnvironment(item))} set={(value) => setDestination(environment, { apps: { ...target.apps, [component.id]: value } })}/>
              <Resource label="Authorized ACR" value={target.registries[component.id] ?? ""} items={(inventory[`${environment}:registries`] ?? []).filter(inResourceGroup)} set={(value) => setDestination(environment, { registries: { ...target.registries, [component.id]: value } })}/>
              <Resource label="Managed identity" value={target.identities[component.id] ?? ""} items={[systemEnvironmentIdentity, ...(inventory[`${environment}:identities`] ?? []).filter(inResourceGroup)]} set={(value) => setDestination(environment, { identities: { ...target.identities, [component.id]: value } })}/>
            </Grid></section>)}</div></section>;
          })}</>}
        {step === 3 && <><Title n={3} title="Runtime and Networking" text="Independent runtime, ingress, scaling, port, and health settings."/>{selectedEnvironments.flatMap((environment) => selectedCatalog.map((component) => {
          const key = matrixKey(environment, component.id);
          const value = runtime[key] ?? defaultRuntime();
          const update = (change: Partial<ComponentRuntimePolicy>) => setRuntime((current) => ({ ...current, [key]: { ...value, ...change } }));
          return <section className="cdw-matrix-card" key={key}><h3>{environmentLabel(environment)}  /  {component.pipelineName}</h3><Grid>
            <Field label="CPU"><input type="number" min="0.25" max="4" step="0.25" value={value.cpu} onChange={(e) => update({ cpu: Number(e.target.value) })}/></Field>
            <Field label="Memory"><select value={value.memory} onChange={(e) => update({ memory: e.target.value })}><option>512Mi</option><option>1Gi</option><option>2Gi</option><option>4Gi</option></select></Field>
            <Field label="Ingress"><select value={value.ingress} onChange={(e) => update({ ingress: e.target.value as ComponentRuntimePolicy["ingress"] })}><option value="external">External</option><option value="internal">Internal</option><option value="none">None</option></select></Field>
            <Field label="Port"><input type="number" value={value.target_port ?? ""} disabled={value.ingress === "none"} onChange={(e) => update({ target_port: e.target.value ? Number(e.target.value) : null })}/></Field>
            <Field label="Min / max replicas"><div className="cdw-pair"><input type="number" min="0" value={value.min_replicas} onChange={(e) => update({ min_replicas: Number(e.target.value) })}/><input type="number" min="1" value={value.max_replicas} onChange={(e) => update({ max_replicas: Number(e.target.value) })}/></div></Field>
            <Field label="HTTP health path (blank uses TCP)"><input value={value.health_path ?? ""} onChange={(e) => update({ health_path: e.target.value || null })}/></Field>
          </Grid></section>;
        }))}</>}
        {step === 4 && <><Title n={4} title="Deployment Strategy" text="Production strategy per component. Non-production environments use Single Revision."/>{!selectedEnvironments.includes("prod") ? <div className="cdw-strategy-note"><ShieldCheck/>PROD is not selected. Every selected environment will use Single Revision.</div> : <div className="cdw-strategy-editors">{selectedCatalog.map((component) => { const key = matrixKey("prod", component.id); const runtimeValue = runtime[key] ?? defaultRuntime(); return <StrategyEditor key={key} title={`PROD  /  ${component.pipelineName}`} targetApp={resourceName(destinations.prod?.apps[component.id] ?? "Container App not selected")} strategy={strategies[key] ?? "single_revision"} supported={new Set(capabilities?.supported_strategies ?? ["single_revision"])} percentage={trafficPercentages[key]} runtime={runtimeValue} approvalRequired={approvalPromotion} setStrategy={(value) => setStrategies((current) => ({ ...current, [key]: value }))} setPercentage={(value) => setTrafficPercentages((current) => ({ ...current, [key]: value }))} setRuntime={(change) => setRuntime((current) => ({ ...current, [key]: { ...runtimeValue, ...change } }))}/>; })}</div>}</>}
        {step === 5 && <><Title n={5} title="Databases and Migrations" text="Optional explicit database owner and authorized migration job per environment and component."/>{selectedEnvironments.flatMap((environment) => selectedCatalog.map((component) => { const key = matrixKey(environment, component.id); const target = destinations[environment] ?? emptyDestination(); const inTarget = (item: AzureResource) => item.resource_group?.toLowerCase() === target.resourceGroup.toLowerCase() && (!String(item.properties.environmentId ?? "") || String(item.properties.environmentId).toLowerCase() === target.managedEnvironment.toLowerCase()); return <section className="cdw-matrix-card" key={key}><h3>{environmentLabel(environment)}  /  {component.pipelineName}</h3><Grid>
            <Field label="Database target resource ID"><input value={databaseTargets[key] ?? ""} onChange={(e) => setDatabaseTargets((current) => ({ ...current, [key]: e.target.value }))}/></Field>
            <Resource label="ACA migration job" value={migrationJobs[key] ?? ""} items={(inventory[`${environment}:jobs`] ?? []).filter(inTarget)} set={(value) => setMigrationJobs((current) => ({ ...current, [key]: value }))}/>
            <Field label="Key Vault secret reference"><input disabled={!databaseTargets[key]} value={secretReferences[key] ?? ""} onChange={(e) => setSecretReferences((current) => ({ ...current, [key]: e.target.value }))}/></Field>
          </Grid></section>; }))}<section className="cdw-matrix-card"><h3>Component dependencies</h3><div className="cdw-component-grid">{selectedCatalog.map((component) => <div key={component.id}><strong>{component.pipelineName} waits for</strong>{selectedCatalog.filter((candidate) => candidate.id !== component.id).map((candidate) => <label key={candidate.id}><input type="checkbox" checked={(dependencies[component.id] ?? []).includes(candidate.id)} onChange={() => setDependencies((current) => ({ ...current, [component.id]: (current[component.id] ?? []).includes(candidate.id) ? (current[component.id] ?? []).filter((id) => id !== candidate.id) : [...(current[component.id] ?? []), candidate.id] }))}/>{candidate.pipelineName}</label>)}</div>)}</div></section></>}
        {step === 6 && <><Title n={6} title="Verification and Gates" text="Health, smoke, deployment, and promotion controls."/><Grid>
          <Field label="Smoke check path"><input value={smokePath} onChange={(e) => setSmokePath(e.target.value)}/></Field>
          <label className="cdw-toggle"><input type="checkbox" checked={approvalDeploy} onChange={(e) => setApprovalDeploy(e.target.checked)}/> Approval before deploy</label>
          <label className="cdw-toggle"><input type="checkbox" checked={approvalPromotion} onChange={(e) => setApprovalPromotion(e.target.checked)}/> Approval before promotion</label>
          {(approvalDeploy || approvalPromotion) && <Field label="Approval notification emails"><input type="email" multiple placeholder="approver@company.com, owner@company.com" value={approvalEmails} onChange={(event) => setApprovalEmails(event.target.value)}/></Field>}
          <Read label="QAOps" value="Blocked until authenticated QAOps evidence is connected"/>
        </Grid></>}
        {step === 7 && <><Title n={7} title="Review and Save" text="Publish an immutable version. No Azure mutation or deployment occurs."/><div className="cdw-review">
          <Read label="Environments" value={selectedEnvironments.map(environmentLabel).join("  ->  ")}/>
          <Read label="Components" value={selectedCatalog.map((item) => item.pipelineName).join(", ")}/>
          <Read label="Target bindings" value={`${selectedEnvironments.length * selectedComponents.length}`}/>
          <Read label="Managed environments" value={selectedEnvironments.map((item) => `${environmentLabel(item)}: ${resourceName(destinations[item]?.managedEnvironment ?? "missing")}`).join("  /  ")}/>
          <Read label="Migration jobs" value={`${selectedEnvironments.flatMap((environment) => selectedComponents.map((id) => matrixKey(environment, id))).filter((key) => databaseTargets[key]).length}`}/>
          <Read label="Production strategies" value={selectedEnvironments.includes("prod") ? selectedCatalog.map((component) => `${component.pipelineName}: ${(strategies[matrixKey("prod", component.id)] ?? "single_revision").replaceAll("_", " ")}`).join("  /  ") : "PROD not selected"}/>
          <Read label="Approvals" value={`Deploy ${approvalDeploy ? "required" : "optional"}; promotion ${approvalPromotion ? "required" : "optional"}`}/>
        </div><ul className="cdw-attest"><li>Every component retains its independent immutable release digest.</li><li>Each environment contains multiple independent Container Apps and jobs.</li><li>Saving performs no deployment or Azure write.</li></ul></>}
      </section>
      <footer className="pipeline-config-actions"><button type="button" className="pipeline-cancel-button" onClick={() => step === 1 ? navigate(`/devops/projects/${projectId}`) : setStep(step - 1)}>Back</button>{step < 7
        ? <button type="button" className="pipeline-save-button" onClick={next}>Continue<ArrowRight size={15}/></button>
        : <button type="button" className="pipeline-save-button" disabled={saving || !canWrite} onClick={() => void publish()}>{saving ? "Saving..." : "Save configuration"}</button>}
      </footer>
    </main>
  </div>;
};

const Title = ({ n, title, text }: { n: number; title: string; text: string }) =>
  <div className="config-card-heading"><div className="config-step-number">{n}</div><div><h2>{title}</h2><p>{text}</p></div></div>;
const Grid = ({ children }: { children: ReactNode }) => <div className="component-fields">{children}</div>;
const Field = ({ label, children }: { label: string; children: ReactNode }) => <div className="component-field"><label>{label}</label><div className="select-field">{children}</div></div>;
const Read = ({ label, value }: { label: string; value: string }) => <div className="component-field"><label>{label}</label><div className="select-field cdw-readonly"><strong>{value}</strong></div></div>;
const StrategyEditor = ({ title, targetApp, strategy, supported, percentage, runtime, approvalRequired, setStrategy, setPercentage, setRuntime }: { title: string; targetApp: string; strategy: DeploymentStrategyKey; supported: Set<string>; percentage?: number; runtime: ComponentRuntimePolicy; approvalRequired: boolean; setStrategy: (value: DeploymentStrategyKey) => void; setPercentage: (value: number) => void; setRuntime: (change: Partial<ComponentRuntimePolicy>) => void }) => {
  const newWeight = strategy === "canary" ? (percentage ?? 10) : (percentage ?? 50);
  const revisionMode = strategy === "single_revision" ? "Single Revision" : "Multiple Revisions";
  const trafficMode = strategy === "single_revision" ? "Latest healthy revision" : strategy === "blue_green" ? "Atomic revision cutover" : "Weighted revision traffic";
  return <section className="cdw-strategy-editor"><header><div><strong>{title}</strong><span>{targetApp}  /  Azure Container Apps</span></div></header><div className="cdw-strategy-basics"><Read label="Deployment method" value="Native / Managed"/><Field label="Deployment strategy"><select value={strategy} onChange={(event) => setStrategy(event.target.value as DeploymentStrategyKey)}><option value="single_revision">Zero-Downtime / Single Revision</option><option value="blue_green" disabled={!supported.has("blue_green")}>Blue/Green</option><option value="canary" disabled={!supported.has("canary")}>Canary</option><option value="ab" disabled={!supported.has("ab")}>A/B traffic split</option></select></Field><Read label="Revision mode" value={revisionMode}/><Read label="Traffic strategy" value={trafficMode}/></div>
    {strategy === "single_revision" && <div className="cdw-traffic-panel"><p>A new immutable revision is health-checked before Azure moves 100% traffic to it.</p><div className="cdw-feature-row"><span><b>100% cutover</b>Latest healthy revision</span><span><b>Health first</b>No traffic before verification</span><span><b>Safe failure</b>Current revision remains active</span></div></div>}
    {strategy === "blue_green" && <div className="cdw-traffic-panel"><p>Azure keeps Blue and Green as revisions of this same Container App. Green is health-checked before atomic cutover.</p><div className="cdw-traffic-bars"><TrafficBar label="Blue  /  previous" value={0}/><TrafficBar label="Green  /  new" value={100}/></div><div className="cdw-feature-row"><span><b>Cutover</b>Automatic after health</span><span><b>Approval gate</b>{approvalRequired ? "Required before promotion" : "Not required"}</span><span><b>Rollback</b>Previous digest retained</span></div><small>Failure before cutover keeps Blue active. Rollback restores 100% traffic to the verified previous revision.</small></div>}
    {["canary", "ab"].includes(strategy) && <div className="cdw-traffic-panel"><p>{strategy === "canary" ? "Send a controlled percentage to the new revision; the verified previous revision receives the remainder." : "Split production traffic between variant A (previous revision) and variant B (new revision)."}</p><label className="cdw-traffic-control"><span>{strategy === "canary" ? "New revision" : "Variant B"} traffic</span><input type="range" min="1" max="99" value={newWeight} onChange={(event) => setPercentage(Number(event.target.value))}/><input type="number" min="1" max="99" value={newWeight} onChange={(event) => setPercentage(Math.min(99, Math.max(1, Number(event.target.value))))}/><b>%</b></label><div className="cdw-traffic-bars"><TrafficBar label={strategy === "canary" ? "Previous revision" : "Variant A  /  previous"} value={100 - newWeight}/><TrafficBar label={strategy === "canary" ? "New revision" : "Variant B  /  new"} value={newWeight}/></div><div className="cdw-feature-row"><span><b>Health gate</b>New revision verified first</span><span><b>Approval gate</b>{approvalRequired ? "Required before promotion" : "Not required"}</span><span><b>Failure action</b>Keep previous traffic</span></div><small>Weights total 100% and are persisted. Timed stages and automated experiment winners require the promotion controller.</small></div>}
    <div className="cdw-autoscale-card"><header><div><b>Auto Scaling</b><span>Same backend runtime policy configured in Step 3.</span></div><em>{runtime.max_replicas > runtime.min_replicas ? "Enabled" : "Fixed replicas"}</em></header><div className="cdw-autoscale-fields"><Field label="Minimum replicas"><input type="number" min="0" max={runtime.max_replicas} value={runtime.min_replicas} onChange={(event) => setRuntime({ min_replicas: Number(event.target.value) })}/></Field><Field label="Maximum replicas"><input type="number" min={Math.max(1, runtime.min_replicas)} max="300" value={runtime.max_replicas} onChange={(event) => setRuntime({ max_replicas: Number(event.target.value) })}/></Field><Field label="CPU per replica"><input type="number" min="0.25" max="4" step="0.25" value={runtime.cpu} onChange={(event) => setRuntime({ cpu: Number(event.target.value) })}/></Field><Field label="Memory per replica"><select value={runtime.memory} onChange={(event) => setRuntime({ memory: event.target.value })}><option>512Mi</option><option>1Gi</option><option>2Gi</option><option>4Gi</option></select></Field></div></div>
  </section>;
};
const TrafficBar = ({ label, value }: { label: string; value: number }) => <div><span>{label}</span><div><i style={{ width: `${value}%` }}/></div><strong>{value}%</strong></div>;
const Resource = ({ label, value, set, items, nameValue = false }: { label: string; value: string; set: (value: string) => void; items: AzureResource[]; nameValue?: boolean }) => <Field label={label}><select value={value} onChange={(event) => set(event.target.value)}><option value="">Select {label.toLowerCase()}</option>{items.map((item) => <option key={item.id} value={nameValue ? item.name : item.id}>{item.name}</option>)}</select></Field>;
export default ProjectCDWizard;
