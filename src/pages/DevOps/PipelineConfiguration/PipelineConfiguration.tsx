import {
  ArrowRight,
  CalendarDays,
  Cloud,
  Check,
  ChevronDown,
  CircleCheck,
  CircleX,
  Clock3,
  Database,
  Globe,
  GitBranch,
  GitPullRequest,
  Layers,
  Loader2,
  Settings,
  Shield,
  Target,
  Zap,
  X,
  Eye,
  EyeOff,
  Info,
  Save,
  TestTube2,
} from "lucide-react";

import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";

import { api } from "../../../api/client";
import azureMicrosoftIcon from "../../../assets/logo/azure-microsoft.svg";
import fastApiIcon from "../../../assets/logo/fastapi.svg";
import pythonIcon from "../../../assets/logo/python.svg";
import type {
  ComponentLanguage,
  ComponentFramework,
  ComponentOptions,
  ComponentType,
  Component,
  DatabaseType,
  MigrationTool,
  Credential,
  PipelineTrigger,
  Repository,
  TriggerOptions,
  TriggerType,
  Pipeline,
  AzureConnection,
  AzureResource,
  DeploymentStrategy,
  DeploymentTarget,
} from "../../../api/types";
import ComingSoon from "../ComingSoon/ComingSoon";

import "./PipelineConfiguration.css";

type PipelineStep = 1 | 2 | 3;

const triggerPresentation: Record<TriggerType, { label: string; description: string; icon: LucideIcon }> = {
  push: { label: "Push", description: "Trigger on code push", icon: GitBranch },
  pull_request: { label: "Pull Request", description: "Trigger on PR events", icon: GitPullRequest },
  manual: { label: "Manual", description: "Trigger manually", icon: ArrowRight },
};

const generateWebhookSecret = () => Array.from(
  crypto.getRandomValues(new Uint8Array(32)),
  (value) => value.toString(16).padStart(2, "0"),
).join("");

const validateDockerfileDirectory = (value: string) => {
  if (!value) return "Enter a Dockerfile directory.";
  if (/^[A-Za-z]:/.test(value)) return "Dockerfile directory cannot be a Windows drive path.";
  if (value.startsWith("/") || value.startsWith("\\")) return "Dockerfile directory must be a relative path.";
  if (value.includes("..")) return "Dockerfile directory cannot contain '..'.";
  return "";
};

const Toggle = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    aria-pressed={checked}
    style={{
      width: 38,
      height: 22,
      padding: 2,
      border: "none",
      borderRadius: 12,
      background: checked ? "#367ff1" : "#cbd7e6",
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: checked ? "flex-end" : "flex-start",
      flexShrink: 0,
    }}
  >
    <span style={{ width: 18, height: 18, borderRadius: "50%", background: "#ffffff", display: "block" }} />
  </button>
);

const CDConfiguration = ({
  projectId,
  pipelineId,
}: {
  projectId?: string;
  pipelineId?: string;
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  type CdStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
  type Strategy = "Single revision" | "Blue/Green" | "Canary";

  const [cdStep, setCdStep] = useState<CdStep>(1);
  const [cdError, setCdError] = useState("");
  const [pipelineDetails, setPipelineDetails] = useState<Pipeline | null>(null);
  const deploymentTarget = "Azure Container Apps";
  const cloudProvider = "Microsoft Azure";
  const [deploymentMethod, setDeploymentMethod] = useState("Native / Managed");
  const revisionMode = "Single Revision";
  const trafficStrategy = "Latest Revision";
  const environmentFlow = "DEV";

  const [azureConnection, setAzureConnection] = useState("");
  const [authenticationMethod, setAuthenticationMethod] = useState("");
  const [subscription, setSubscription] = useState("");
  const [resourceGroup, setResourceGroup] = useState("");
  const [containerAppsEnvironment, setContainerAppsEnvironment] = useState("");
  const [containerAppBaseName, setContainerAppBaseName] = useState("");
  const [azureValidated, setAzureValidated] = useState(false);
  const [azureConnections, setAzureConnections] = useState<AzureConnection[]>([]);
  const [azureSubscriptions, setAzureSubscriptions] = useState<AzureResource[]>([]);
  const [resourceGroups, setResourceGroups] = useState<AzureResource[]>([]);
  const [registries, setRegistries] = useState<AzureResource[]>([]);
  const [containerAppsEnvironments, setContainerAppsEnvironments] = useState<AzureResource[]>([]);
  const [containerApps, setContainerApps] = useState<AzureResource[]>([]);
  const [acrResourceId, setAcrResourceId] = useState("");
  const [deploymentStrategies, setDeploymentStrategies] = useState<DeploymentStrategy[]>([]);
  const [existingTarget, setExistingTarget] = useState<DeploymentTarget | null>(null);
  const [cdSaving, setCdSaving] = useState(false);
  const [savedVersion, setSavedVersion] = useState<number | null>(null);

  // Cloud authentication modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);

  const [servicePrincipalConfig, setServicePrincipalConfig] = useState({
    connectionName: "",
    tenantId: "",
    clientId: "",
    clientSecret: "",
    subscriptionId: "",
    resourceGroup: "",
    description: "",
  });

  const [managedIdentityConfig, setManagedIdentityConfig] = useState({
    connectionName: "",
    identityType: "User Assigned",
    subscriptionId: "",
    resourceGroup: "",
    managedIdentity: "",
    description: "",
  });

  const [oidcConfig, setOidcConfig] = useState({
    connectionName: "",
    tenantId: "",
    clientId: "",
    subscriptionId: "",
    resourceGroup: "",
    issuerUrl: "",
    subjectIdentifier: "",
    audience: "api://AzureADTokenExchange",
    description: "",
  });

  const [managedIdentityResolved, setManagedIdentityResolved] =
    useState(false);
  const [oidcFederationVerified, setOidcFederationVerified] =
    useState(false);

  const [readinessProbePath, setReadinessProbePath] = useState("/ready");

  const [registryIdentity, setRegistryIdentity] = useState("backend-containerapp-mi");
  const [registryIngress, setRegistryIngress] = useState("Enabled");
  const [registryTargetPort, setRegistryTargetPort] = useState("8080");
  const [registryMinReplicas, setRegistryMinReplicas] = useState("1");
  const [registryTrafficStrategy, setRegistryTrafficStrategy] = useState("Latest Revision");
  const [ciPushAccess, setCiPushAccess] = useState(true);
  const [containerPullAccess, setContainerPullAccess] = useState(true);
  const [registryValidated, setRegistryValidated] = useState(false);

  const [promotionPolicy, setPromotionPolicy] = useState({
    buildOnce: true,
    promoteSameDigest: true,
    devQaAuto: true,
    qaUatApproval: false,
    uatProdApproval: false,
    rollback: true,
  });

  const [strategy, setStrategy] = useState<Strategy | "">("");
  const [strategyRevisionMode, setStrategyRevisionMode] = useState("Single Revision");
  const [strategyTrafficStrategy, setStrategyTrafficStrategy] = useState("Latest Revision");
  const [activeRevision, setActiveRevision] = useState("Blue");
  const [previewRevision, setPreviewRevision] = useState("Green");
  const [previewLabel, setPreviewLabel] = useState("green");
  const [cutover, setCutover] = useState("Manual Approval");
  const [keepPreviousRevision, setKeepPreviousRevision] = useState("30 minutes");
  const [autoRollback, setAutoRollback] = useState(true);
  const [stableTraffic, setStableTraffic] = useState("90");
  const [canaryTraffic, setCanaryTraffic] = useState("10");
  const [promotionSteps, setPromotionSteps] = useState("10% → 25% → 50% → 100%");
  const [bakeTime, setBakeTime] = useState("10");
  const [autoPromote, setAutoPromote] = useState(true);
  const [failureAction, setFailureAction] = useState("Rollback");
  const [revisionA, setRevisionA] = useState("backend-api-v24");
  const [trafficA, setTrafficA] = useState("50");
  const [revisionB, setRevisionB] = useState("backend-api-v25");
  const [trafficB, setTrafficB] = useState("50");
  const [experimentDuration, setExperimentDuration] = useState("7 days");
  const [winnerSelection, setWinnerSelection] = useState("Manual Review");
  const [autoScalingEnabled, setAutoScalingEnabled] = useState(false);
  const [scalingMode, setScalingMode] = useState("Automatic");
  const [scalingMin, setScalingMin] = useState("1");
  const [scalingDesired, setScalingDesired] = useState("3");
  const [scalingMax, setScalingMax] = useState("10");
  const [metricType, setMetricType] = useState("CPU Utilization");
  const [targetThreshold, setTargetThreshold] = useState("70");
  const [cooldownPeriod, setCooldownPeriod] = useState("60");

  useEffect(() => {
    if (!pipelineId) return;
    let active = true;
    api.getPipeline(pipelineId)
      .then((pipeline) => { if (active) setPipelineDetails(pipeline); })
      .catch((error: Error) => { if (active) setCdError(error.message || "Unable to load pipeline."); });
    return () => { active = false; };
  }, [pipelineId]);

  useEffect(() => {
    if (!pipelineId) return;
    let active = true;
    Promise.all([
      api.listAzureConnections(),
      api.listDeploymentStrategies(),
      api.listDeploymentTargets(pipelineId),
      api.listCDConfigurations(pipelineId),
    ]).then(([connections, strategies, targets, configurations]) => {
      if (!active) return;
      setAzureConnections(connections.items.filter((item) => item.status === "connected"));
      setDeploymentStrategies(strategies);
      const target = targets.find((item) => item.environment === "dev") ?? null;
      setExistingTarget(target);
      if (target) {
        setAzureConnection(target.azure_connection_id);
        const selectedConnection = connections.items.find((item) => item.id === target.azure_connection_id);
        if (selectedConnection) {
          setAuthenticationMethod(selectedConnection.authentication_method === "managed_identity" ? "Managed Identity" : selectedConnection.authentication_method === "workload_identity" ? "Workload Identity / Service Principal" : "Local Azure CLI");
        }
        setSubscription(target.subscription_id);
        setResourceGroup(target.resource_group);
        setAcrResourceId(target.acr_resource_id);
        setContainerAppsEnvironment(target.container_app_environment_resource_id);
        setContainerAppBaseName(target.container_app_resource_id);
        setAzureValidated(true);
      }
      if (configurations[0]) {
        const latest = configurations[0];
        setSavedVersion(latest.version);
        setStrategy(latest.strategy_key === "blue_green" ? "Blue/Green" : latest.strategy_key === "canary" ? "Canary" : "Single revision");
        setReadinessProbePath(latest.health_policy.path);
        setPromotionPolicy((previous) => ({ ...previous, qaUatApproval: latest.approval_policy.required_before_promotion }));
      }
    }).catch((error: Error) => {
      if (active) setCdError(error.message || "Unable to load deployment configuration.");
    });
    return () => { active = false; };
  }, [pipelineId]);

  useEffect(() => {
    const selected = azureConnections.find((item) => item.id === azureConnection);
    if (!selected) return;
    api.listAzureSubscriptions(selected.id)
      .then(setAzureSubscriptions)
      .catch((error: Error) => setCdError(error.message || "Unable to discover Azure subscriptions."));
  }, [azureConnection, azureConnections]);

  const selectAzureConnection = (value: string) => {
    setAzureConnection(value);
    setSubscription("");
    setAzureValidated(false);
    const selected = azureConnections.find((item) => item.id === value);
    setAuthenticationMethod(selected?.authentication_method === "managed_identity" ? "Managed Identity" : selected?.authentication_method === "workload_identity" ? "Workload Identity / Service Principal" : selected ? "Local Azure CLI" : "");
  };

  useEffect(() => {
    if (!azureConnection || !subscription) return;
    Promise.all([
      api.listAzureResources(azureConnection, "resource-groups", subscription),
      api.listAzureResources(azureConnection, "registries", subscription),
      api.listAzureResources(azureConnection, "container-app-environments", subscription),
      api.listAzureResources(azureConnection, "container-apps", subscription),
    ]).then(([groups, registryItems, environments, apps]) => {
      setResourceGroups(groups);
      setRegistries(registryItems);
      setContainerAppsEnvironments(environments);
      setContainerApps(apps);
    }).catch((error: Error) => setCdError(error.message || "Unable to discover Azure deployment resources."));
  }, [azureConnection, subscription]);

  const cdSteps = [
    { number: 1, title: "Deployment", subtitle: "Target", icon: Target },
    { number: 2, title: "Deployment", subtitle: "Strategy", icon: Cloud },
    { number: 3, title: "Cloud", subtitle: "Configuration", icon: Layers },
    { number: 4, title: "Safety", subtitle: "Policy", icon: Shield },
  ] as const;

  const validateCdStep = () => {
    if (cdStep === 1 && (!cloudProvider || !deploymentTarget || !deploymentMethod || !environmentFlow)) {
      return "Complete every deployment target field before continuing.";
    }
    if (cdStep === 2 && !strategy) return "Select a deployment strategy before continuing.";
    if (cdStep === 3 && (!azureConnection || !authenticationMethod || !subscription.trim() || !resourceGroup.trim() || !containerAppsEnvironment.trim() || !containerAppBaseName.trim())) {
      return "Select a validated Azure connection, subscription, resource group, Container Apps environment, and application.";
    }
    if (cdStep === 4 && !readinessProbePath.startsWith("/")) {
      return "The readiness path must be application-relative and start with /.";
    }
    return "";
  };

  const handleCdSaveAndNext = async () => {
    const error = validateCdStep();
    setCdError(error);
    if (error) return;
    if (cdStep < 4) {
      setCdStep((previousStep) => (previousStep + 1) as CdStep);
      return;
    }
    if (!pipelineId) {
      setCdError("A pipeline context is required to save CD configuration.");
      return;
    }
    setCdSaving(true);
    try {
      const targetPayload = {
        azure_connection_id: azureConnection,
        subscription_id: subscription,
        resource_group: resourceGroup,
        acr_resource_id: acrResourceId,
        container_app_environment_resource_id: containerAppsEnvironment,
        container_app_resource_id: containerAppBaseName,
        environment: "dev" as const,
      };
      const target = existingTarget
        ? await api.updateDeploymentTarget(pipelineId, existingTarget.id, targetPayload)
        : await api.createDeploymentTarget(pipelineId, targetPayload);
      setExistingTarget(target);
      const strategyKey = strategy === "Blue/Green" ? "blue_green" : strategy === "Canary" ? "canary" : "single_revision";
      const definition = deploymentStrategies.find((item) => item.key === strategyKey);
      const configuration = await api.publishCDConfiguration(pipelineId, {
        deployment_target_id: target.id,
        environment: "dev",
        strategy_key: strategyKey,
        strategy_version: definition?.version ?? 1,
        release_digest: null,
        migration_policy: null,
        health_policy: { required: true, path: readinessProbePath || "/ready", timeout_seconds: 60 },
        approval_policy: {
          required_before_deploy: false,
          required_before_promotion: promotionPolicy.qaUatApproval || promotionPolicy.uatProdApproval,
        },
      });
      setSavedVersion(configuration.version);
      navigate(`/devops/projects/${projectId}/pipelines/${pipelineId}/cd`);
    } catch (error) {
      setCdError(error instanceof Error ? error.message : "Unable to save CD configuration.");
    } finally {
      setCdSaving(false);
    }
  };

  const handleCdBack = () => {
    if (cdStep > 1) {
      setCdStep((previousStep) => (previousStep - 1) as CdStep);
      return;
    }

    navigate(pipelineId
      ? `/devops/projects/${projectId}/pipelines/${pipelineId}`
      : `/devops/projects/${projectId ?? ""}`);
  };

  const handleCdExit = () => {
    navigate(pipelineId
      ? `/devops/projects/${projectId}/pipelines/${pipelineId}`
      : `/devops/projects/${projectId ?? ""}`);
  };

  const handleAuthenticationMethodChange = (value: string) => {
    setAuthenticationMethod(value);
    setShowClientSecret(false);
    setAzureValidated(false);
  };

  const closeAuthenticationModal = () => {
    setAuthModalOpen(false);
    setShowClientSecret(false);
  };

  const handleTestAuthentication = () => {
    if (authenticationMethod === "Managed Identity") {
      setManagedIdentityResolved(true);
    }

    if (authenticationMethod === "Workload Identity / OIDC") {
      setOidcFederationVerified(true);
    }

    setAzureValidated(true);
  };

  const handleSaveAuthentication = () => {
    setAzureValidated(true);
    setAuthModalOpen(false);
    setShowClientSecret(false);
  };

  const authModalField = (
    label: string,
    control: ReactNode,
    required = true
  ) => (
    <div className="cloud-auth-modal-field">
      <label>
        {label} {required && <span>*</span>}
      </label>
      {control}
    </div>
  );

  const authModalInput = (
    value: string,
    onChange: (value: string) => void,
    type = "text"
  ) => (
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );

  const authModalSelect = (
    value: string,
    onChange: (value: string) => void,
    options: string[]
  ) => (
    <div className="cloud-auth-modal-select">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      <ChevronDown size={16} />
    </div>
  );

  const renderAuthenticationModal = () => {
    if (!authModalOpen) {
      return null;
    }

    const renderServicePrincipalModal = () => (
      <div className="cloud-auth-modal-overlay" onClick={closeAuthenticationModal}>
        <div
          className="cloud-auth-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="cloud-auth-modal-header">
            <div className="cloud-auth-modal-title-wrap">
              <div className="cloud-auth-modal-title-icon">
                <Settings size={20} />
              </div>
              <h2>Service Principal Configuration</h2>
            </div>

            <button
              type="button"
              className="cloud-auth-modal-close"
              onClick={closeAuthenticationModal}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <div className="cloud-auth-info-box">
            <Info size={22} />
            <div>
              <strong>
                Use Azure service principal authentication with client credentials.
              </strong>
              <span>
                Service principal authentication uses Azure client credentials and
                should be used only when workload identity or managed identity is
                not available.
              </span>
            </div>
          </div>

          <div className="cloud-auth-modal-fields">
            {authModalField(
              "Connection Name",
              authModalInput(
                servicePrincipalConfig.connectionName,
                (value) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    connectionName: value,
                  }))
              )
            )}

            {authModalField(
              "Authentication Method",
              authModalSelect(authenticationMethod, handleAuthenticationMethodChange, [
                "Service Principal",
                "Managed Identity",
                "Workload Identity / OIDC",
              ])
            )}

            {authModalField(
              "Tenant ID",
              authModalInput(
                servicePrincipalConfig.tenantId,
                (value) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    tenantId: value,
                  }))
              )
            )}

            {authModalField(
              "Client / Application ID",
              authModalInput(
                servicePrincipalConfig.clientId,
                (value) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    clientId: value,
                  }))
              )
            )}

            <div className="cloud-auth-modal-field">
              <label>
                Client Secret <span>*</span>
              </label>

              <div className="cloud-auth-password-input">
                <input
                  type={showClientSecret ? "text" : "password"}
                  value={servicePrincipalConfig.clientSecret}
                  onChange={(event) =>
                    setServicePrincipalConfig((previous) => ({
                      ...previous,
                      clientSecret: event.target.value,
                    }))
                  }
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowClientSecret((previous) => !previous)
                  }
                  aria-label={
                    showClientSecret
                      ? "Hide client secret"
                      : "Show client secret"
                  }
                >
                  {showClientSecret ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {authModalField(
              "Subscription ID",
              authModalInput(
                servicePrincipalConfig.subscriptionId,
                (value) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    subscriptionId: value,
                  }))
              )
            )}

            {authModalField(
              "Default Resource Group",
              authModalSelect(
                servicePrincipalConfig.resourceGroup,
                (value) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    resourceGroup: value,
                  })),
                ["rg-platform", "rg-production", "rg-staging"]
              )
            )}

            {authModalField(
              "Description",
              <textarea
                value={servicePrincipalConfig.description}
                onChange={(event) =>
                  setServicePrincipalConfig((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
              />,
              false
            )}
          </div>

          <div className="cloud-auth-validation-box">
            <div>
              <CircleCheck size={18} />
              <span>Credentials verified</span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Connected to Microsoft Azure</span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Subscription access validated</span>
            </div>
          </div>

          <div className="cloud-auth-modal-actions">
            <button
              type="button"
              className="cloud-auth-test-button"
              onClick={handleTestAuthentication}
            >
              <TestTube2 size={17} />
              <span>Test Azure Login</span>
            </button>

            <button
              type="button"
              className="cloud-auth-save-button"
              onClick={handleSaveAuthentication}
            >
              <Save size={17} />
              <span>Save Connection</span>
            </button>
          </div>
        </div>
      </div>
    );

    const renderManagedIdentityModal = () => (
      <div className="cloud-auth-modal-overlay" onClick={closeAuthenticationModal}>
        <div
          className="cloud-auth-modal managed-identity-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="cloud-auth-modal-header">
            <div className="cloud-auth-modal-title-wrap">
              <div className="cloud-auth-modal-title-icon">
                <Shield size={20} />
              </div>
              <h2>Managed Identity Configuration</h2>
            </div>

            <button
              type="button"
              className="cloud-auth-modal-close"
              onClick={closeAuthenticationModal}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <div className="cloud-auth-info-box">
            <Info size={22} />
            <div>
              <span>
                Managed identity works when the platform runtime is hosted on
                Azure. It enables secure, secretless authentication to Microsoft
                Azure using Azure Managed Identity.
              </span>
            </div>
          </div>

          <div className="cloud-auth-modal-fields">
            {authModalField(
              "Connection Name",
              authModalInput(
                managedIdentityConfig.connectionName,
                (value) =>
                  setManagedIdentityConfig((previous) => ({
                    ...previous,
                    connectionName: value,
                  }))
              )
            )}

            {authModalField(
              "Authentication Method",
              authModalSelect(authenticationMethod, handleAuthenticationMethodChange, [
                "Service Principal",
                "Managed Identity",
                "Workload Identity / OIDC",
              ])
            )}

            <div className="cloud-auth-modal-field">
              <label>
                Identity Type <span>*</span>
              </label>

              <div className="cloud-auth-radio-group">
                {["System Assigned", "User Assigned"].map((type) => (
                  <label
                    key={type}
                    className={`cloud-auth-radio ${
                      managedIdentityConfig.identityType === type
                        ? "selected"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="identity-type"
                      value={type}
                      checked={managedIdentityConfig.identityType === type}
                      onChange={() =>
                        setManagedIdentityConfig((previous) => ({
                          ...previous,
                          identityType: type,
                        }))
                      }
                    />
                    <span>{type}</span>
                  </label>
                ))}
              </div>
            </div>

            {authModalField(
              "Subscription ID",
              authModalInput(
                managedIdentityConfig.subscriptionId,
                (value) =>
                  setManagedIdentityConfig((previous) => ({
                    ...previous,
                    subscriptionId: value,
                  }))
              )
            )}

            {authModalField(
              "Default Resource Group",
              authModalSelect(
                managedIdentityConfig.resourceGroup,
                (value) =>
                  setManagedIdentityConfig((previous) => ({
                    ...previous,
                    resourceGroup: value,
                  })),
                ["rg-platform", "rg-production", "rg-staging"]
              )
            )}

            {authModalField(
              "Managed Identity",
              authModalSelect(
                managedIdentityConfig.managedIdentity,
                (value) =>
                  setManagedIdentityConfig((previous) => ({
                    ...previous,
                    managedIdentity: value,
                  })),
                ["lohiyai-deploy-mi", "backend-containerapp-mi", "platform-managed-mi"]
              )
            )}

            {authModalField(
              "Description",
              <textarea
                value={managedIdentityConfig.description}
                onChange={(event) =>
                  setManagedIdentityConfig((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
              />,
              false
            )}
          </div>

          <div className="cloud-auth-validation-box">
            <div>
              <CircleCheck size={18} />
              <span>
                {managedIdentityResolved
                  ? "Managed identity resolved"
                  : "Managed identity not resolved"}
              </span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Connected to Microsoft Azure</span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Subscription access validated</span>
            </div>
          </div>

          <div className="cloud-auth-modal-actions">
            <button
              type="button"
              className="cloud-auth-test-button"
              onClick={handleTestAuthentication}
            >
              <TestTube2 size={17} />
              <span>Test Connection</span>
            </button>

            <button
              type="button"
              className="cloud-auth-save-button"
              onClick={handleSaveAuthentication}
            >
              <Save size={17} />
              <span>Save Connection</span>
            </button>
          </div>
        </div>
      </div>
    );

    const renderOidcModal = () => (
      <div className="cloud-auth-modal-overlay" onClick={closeAuthenticationModal}>
        <div
          className="cloud-auth-modal oidc-modal"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="cloud-auth-modal-header">
            <div className="cloud-auth-modal-title-wrap">
              <div className="cloud-auth-modal-title-icon">
                <Zap size={20} />
              </div>
              <h2>Workload Identity / OIDC Configuration</h2>
            </div>

            <button
              type="button"
              className="cloud-auth-modal-close"
              onClick={closeAuthenticationModal}
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          <div className="cloud-auth-info-box">
            <Info size={22} />
            <div>
              <span>
                Workload Identity / OIDC enables secure, passwordless
                authentication from the platform to Microsoft Azure.
              </span>
            </div>
          </div>

          <div className="cloud-auth-modal-fields">
            {authModalField(
              "Connection Name",
              authModalInput(
                oidcConfig.connectionName,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    connectionName: value,
                  }))
              )
            )}

            {authModalField(
              "Authentication Method",
              authModalSelect(authenticationMethod, handleAuthenticationMethodChange, [
                "Service Principal",
                "Managed Identity",
                "Workload Identity / OIDC",
              ])
            )}

            {authModalField(
              "Tenant ID",
              authModalInput(
                oidcConfig.tenantId,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    tenantId: value,
                  }))
              )
            )}

            {authModalField(
              "Client / Application ID",
              authModalInput(
                oidcConfig.clientId,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    clientId: value,
                  }))
              )
            )}

            {authModalField(
              "Subscription ID",
              authModalInput(
                oidcConfig.subscriptionId,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    subscriptionId: value,
                  }))
              )
            )}

            {authModalField(
              "Default Resource Group",
              authModalSelect(
                oidcConfig.resourceGroup,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    resourceGroup: value,
                  })),
                ["rg-platform", "rg-production", "rg-staging"]
              )
            )}

            {authModalField(
              "OIDC Issuer URL",
              authModalInput(
                oidcConfig.issuerUrl,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    issuerUrl: value,
                  }))
              )
            )}

            {authModalField(
              "Subject Identifier",
              authModalInput(
                oidcConfig.subjectIdentifier,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    subjectIdentifier: value,
                  }))
              )
            )}

            {authModalField(
              "Audience",
              authModalInput(
                oidcConfig.audience,
                (value) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    audience: value,
                  }))
              )
            )}

            {authModalField(
              "Description",
              <textarea
                value={oidcConfig.description}
                onChange={(event) =>
                  setOidcConfig((previous) => ({
                    ...previous,
                    description: event.target.value,
                  }))
                }
              />,
              false
            )}
          </div>

          <div className="cloud-auth-validation-box">
            <div>
              <CircleCheck size={18} />
              <span>
                {oidcFederationVerified
                  ? "OIDC federation verified"
                  : "OIDC federation not verified"}
              </span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Connected to Microsoft Azure</span>
            </div>
            <div>
              <CircleCheck size={18} />
              <span>Subscription access validated</span>
            </div>
          </div>

          <div className="cloud-auth-modal-actions">
            <button
              type="button"
              className="cloud-auth-test-button"
              onClick={handleTestAuthentication}
            >
              <TestTube2 size={17} />
              <span>Test OIDC Login</span>
            </button>

            <button
              type="button"
              className="cloud-auth-save-button"
              onClick={handleSaveAuthentication}
            >
              <Save size={17} />
              <span>Save Connection</span>
            </button>
          </div>
        </div>
      </div>
    );

    if (authenticationMethod === "Managed Identity") {
      return renderManagedIdentityModal();
    }

    if (authenticationMethod === "Workload Identity / OIDC") {
      return renderOidcModal();
    }

    return renderServicePrincipalModal();
  };

  const renderSelect = (
  value: string,
  onChange: (value: string) => void,
  options: string[],
  disabled = false
) => (
  <div
    className="select-field"
    style={{
      position: "relative",
      opacity: disabled ? 0.65 : 1,
    }}
  >
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      style={{
        width: "100%",
        height: "100%",
        border: "none",
        outline: "none",
        background: "transparent",
        color: value ? "#172033" : "#8292a7",
        font: "inherit",
        appearance: "none",
        cursor: disabled ? "not-allowed" : "pointer",
        paddingRight: 28,
      }}
    >
      <option value="" disabled>
        Select
      </option>

      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>

    <ChevronDown
      size={17}
      style={{
        position: "absolute",
        right: 12,
        pointerEvents: "none",
      }}
    />
  </div>
);

  const renderInput = (
    value: string,
    onChange: (value: string) => void,
    placeholder = ""
  ) => (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      style={{
        width: "100%",
        height: 40,
        boxSizing: "border-box",
        border: "1px solid #cbd8e7",
        borderRadius: 6,
        padding: "0 13px",
        background: "#ffffff",
        color: "#172033",
        font: "inherit",
        outline: "none",
      }}
    />
  );

  const renderOptionSelect = (
    value: string,
    onChange: (value: string) => void,
    options: { value: string; label: string }[],
    disabled = false,
  ) => (
    <div className="select-field" style={{ position: "relative", opacity: disabled ? 0.65 : 1 }}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        style={{ width: "100%", height: "100%", border: "none", outline: "none", background: "transparent", color: value ? "#172033" : "#8292a7", font: "inherit", appearance: "none", cursor: disabled ? "not-allowed" : "pointer", paddingRight: 28 }}
      >
        <option value="">Select</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown size={17} style={{ position: "absolute", right: 12, pointerEvents: "none" }} />
    </div>
  );

  const infoBox = (children: ReactNode) => (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        padding: "11px 13px",
        borderRadius: 6,
        background: "#eef6ff",
        color: "#2355a7",
        fontSize: 12,
        lineHeight: 1.45,
      }}
    >
      <CircleCheck size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>{children}</span>
    </div>
  );

  const field = (
    label: string,
    control: ReactNode,
    required = true
  ) => (
    <div className="component-field">
      <label>
        {label} {required && <span>*</span>}
      </label>
      {control}
    </div>
  );

  const renderAutoScaling = (expandedByDefault = false) => (
    <section
      style={{
        marginTop: 14,
        border: "1px solid #d8e2ee",
        borderRadius: 8,
        background: "#ffffff",
        padding: 15,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <strong style={{ fontSize: 14 }}>Auto Scaling</strong>
        <Toggle
          checked={autoScalingEnabled || expandedByDefault}
          onChange={setAutoScalingEnabled}
        />
        <span style={{ fontSize: 12, fontWeight: 600 }}>
          Enable Auto Scaling
        </span>
        <span style={{ fontSize: 12, color: "#8292a7" }}>
          Automatically scale your container app based on configured metrics and thresholds.
        </span>
      </div>

      {(autoScalingEnabled || expandedByDefault) && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
              gap: 12,
              marginTop: 16,
            }}
          >
            {field("Scaling Mode", renderSelect(scalingMode, setScalingMode, ["Automatic", "Manual"]), true)}
            {field("Minimum Replicas", renderSelect(scalingMin, setScalingMin, ["1", "2", "3"]), true)}
            {field("Desired Replicas", renderSelect(scalingDesired, setScalingDesired, ["1", "2", "3", "5"]), true)}
            {field("Maximum Replicas", renderSelect(scalingMax, setScalingMax, ["5", "10", "20"]), true)}
            {field("Metric Type", renderSelect(metricType, setMetricType, ["CPU Utilization", "Memory Utilization"]), true)}
            {field("Target Threshold", renderInput(targetThreshold, setTargetThreshold), true)}
            {field("Cooldown Period", renderInput(cooldownPeriod, setCooldownPeriod), true)}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginTop: 14,
            }}
          >
            <div style={{ padding: 14, borderRadius: 8, background: "#eef6ff", border: "1px solid #d8e9ff" }}>
              <strong style={{ color: "#2458c6", fontSize: 13 }}>Scale-out Behavior</strong>
              <p style={{ margin: "6px 0 0", color: "#627692", fontSize: 12 }}>
                When CPU utilization is above {targetThreshold}%, the app will scale out up to {scalingMax} replicas.
              </p>
            </div>
            <div style={{ padding: 14, borderRadius: 8, background: "#eef6ff", border: "1px solid #d8e9ff" }}>
              <strong style={{ color: "#2458c6", fontSize: 13 }}>Scale-in Behavior</strong>
              <p style={{ margin: "6px 0 0", color: "#627692", fontSize: 12 }}>
                When CPU utilization is below {targetThreshold}%, the app will scale in toward {scalingMin} replica.
              </p>
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            {infoBox(
              `Your application will automatically scale between ${scalingMin} and ${scalingMax} replicas based on ${metricType.toLowerCase()}, targeting ${targetThreshold}% with a ${cooldownPeriod}-second cooldown period.`
            )}
          </div>
        </>
      )}
    </section>
  );

  const renderStrategyConfiguration = () => {
    if (!strategy) {
      return (
        <div
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: 8,
            background: "#eef6ff",
            color: "#2458c6",
            fontSize: 12,
          }}
        >
          Select a deployment strategy to configure strategy-specific options.
        </div>
      );
    }

    if (strategy === "Single revision") {
      return (
        <>
          <div
            style={{
              marginTop: 14,
              padding: 20,
              border: "1px solid #cfe1ff",
              borderRadius: 12,
              background: "#eef6ff",
            }}
          >
            <h3 style={{ margin: 0, color: "#2458c6", fontSize: 16 }}>
              Single Revision Deployment
            </h3>
            <p style={{ margin: "5px 0 20px", color: "#526781", fontSize: 13 }}>
              A new revision is deployed alongside the current one and traffic moves to the new revision only after successful health validation.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 18,
              }}
            >
              {[
                ["Rollout Behavior", "100% traffic to latest healthy revision"],
                ["Automatic Cutover", "Switches traffic after successful health checks"],
                ["Rollback on Failure", "Automatically rolls back to previous healthy revision"],
              ].map(([title, description]) => (
                <div key={title} style={{ borderRight: "1px solid #d8e6f8", paddingRight: 14 }}>
                  <strong style={{ display: "block", fontSize: 13, color: "#2458c6" }}>{title}</strong>
                  <span style={{ display: "block", marginTop: 4, fontSize: 11, color: "#71839b" }}>{description}</span>
                </div>
              ))}
            </div>
          </div>
          {renderAutoScaling(false)}
        </>
      );
    }

    if (strategy === "Blue/Green") {
      return (
        <>
          <div
            style={{
              marginTop: 14,
              padding: 16,
              border: "1px solid #d8e2ee",
              borderRadius: 9,
              background: "#ffffff",
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "0.95fr 1fr", gap: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ padding: 16, borderRadius: 9, background: "#edf5ff", border: "1px solid #cfe1ff", textAlign: "center" }}>
                  <strong style={{ color: "#2458c6" }}>Blue</strong>
                  <span style={{ display: "block", marginTop: 15, fontSize: 12, color: "#2458c6" }}>Production Traffic</span>
                  <strong style={{ display: "block", marginTop: 2, fontSize: 26, color: "#2458c6" }}>100%</strong>
                  <span style={{ fontSize: 11, color: "#526781" }}>Handles all live traffic</span>
                </div>
                <div style={{ padding: 16, borderRadius: 9, background: "#effcf4", border: "1px solid #c8efd9", textAlign: "center" }}>
                  <strong style={{ color: "#14783d" }}>Green</strong>
                  <span style={{ display: "block", marginTop: 15, fontSize: 12, color: "#14783d" }}>Ready for Preview</span>
                  <strong style={{ display: "block", marginTop: 2, fontSize: 26, color: "#14783d" }}>0%</strong>
                  <span style={{ fontSize: 11, color: "#526781" }}>Available for testing and validation</span>
                </div>
              </div>

              <div style={{ borderLeft: "1px solid #dce5ef", paddingLeft: 18 }}>
                <h3 style={{ margin: "0 0 12px", fontSize: 14 }}>Blue/Green Strategy Configuration</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  {field("Active Revision", renderSelect(activeRevision, setActiveRevision, ["Blue", "Green"]))}
                  {field("Preview Revision", renderSelect(previewRevision, setPreviewRevision, ["Green", "Blue"]))}
                  {field("Preview Label", renderInput(previewLabel, setPreviewLabel))}
                  {field("Cutover", renderSelect(cutover, setCutover, ["Manual Approval", "Automatic"]))}
                  {field("Keep Previous Revision", renderSelect(keepPreviousRevision, setKeepPreviousRevision, ["30 minutes", "1 hour", "2 hours"]))}
                  <div className="component-field">
                    <label>Auto Rollback</label>
                    <div style={{ height: 40, display: "flex", alignItems: "center", gap: 8 }}>
                      <Toggle checked={autoRollback} onChange={setAutoRollback} />
                      <span style={{ fontSize: 12 }}>{autoRollback ? "On" : "Off"}</span>
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 12 }}>
                  {infoBox("Production traffic is currently on Blue. The Green revision is available for preview and testing. After validation, you can promote Green to production using the configured cutover method.")}
                </div>
              </div>
            </div>
          </div>
          {renderAutoScaling(false)}
        </>
      );
    }

    if (strategy === "Canary") {
      return (
        <>
          <div
            style={{
              marginTop: 14,
              padding: 18,
              border: "1px solid #d8e2ee",
              borderRadius: 9,
              background: "#ffffff",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Canary Strategy Configuration</h3>
              <span style={{ fontSize: 12, color: "#71839b" }}>Configure traffic allocation and promotion settings for your canary deployment.</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.4fr 0.8fr 0.9fr 1fr", gap: 10, marginTop: 16 }}>
              {field("Stable Revision Traffic", renderInput(stableTraffic, setStableTraffic))}
              {field("Canary Revision Traffic", renderInput(canaryTraffic, setCanaryTraffic))}
              {field("Promotion Steps", renderSelect(promotionSteps, setPromotionSteps, ["10% → 25% → 50% → 100%", "10% → 50% → 100%", "25% → 50% → 100%"]))}
              {field("Bake Time", renderInput(bakeTime, setBakeTime))}
              <div className="component-field">
                <label>Auto Promote</label>
                <div style={{ height: 40, display: "flex", alignItems: "center", gap: 8 }}>
                  <Toggle checked={autoPromote} onChange={setAutoPromote} />
                  <span style={{ fontSize: 12 }}>{autoPromote ? "On" : "Off"}</span>
                </div>
              </div>
              {field("Failure Action", renderSelect(failureAction, setFailureAction, ["Rollback", "Pause", "Continue"]))}
            </div>

            <div style={{ marginTop: 14 }}>
              <label style={{ display: "block", marginBottom: 7, fontSize: 12, fontWeight: 600 }}>Traffic Split Preview</label>
              <div style={{ display: "flex", height: 22, overflow: "hidden", borderRadius: 11, background: "#eef2ff" }}>
                <div style={{ width: `${Math.max(0, Math.min(100, Number(stableTraffic) || 0))}%`, background: "#3159eb", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600 }}>{stableTraffic}%</div>
                <div style={{ width: `${Math.max(0, Math.min(100, Number(canaryTraffic) || 0))}%`, background: "#8b5cf6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600 }}>{canaryTraffic}%</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: "#627692" }}>
                <span>● Stable Revision ({stableTraffic}%)</span>
                <span>● Canary Revision ({canaryTraffic}%)</span>
              </div>
            </div>
          </div>
          {renderAutoScaling(true)}
        </>
      );
    }

    return (
      <>
        <div
          style={{
            marginTop: 14,
            padding: 18,
            border: "1px solid #d8e2ee",
            borderRadius: 9,
            background: "#ffffff",
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15 }}>A/B Traffic Split Configuration</h3>
          <p style={{ margin: "5px 0 16px", color: "#71839b", fontSize: 12 }}>
            Deploy two revisions and split traffic between them. Monitor performance and promote the winner.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.7fr 1.2fr 0.7fr 0.9fr", gap: 12 }}>
            {field("Revision A", renderSelect(revisionA, setRevisionA, ["backend-api-v24", "backend-api-v23"]))}
            {field("Traffic (Revision A)", renderInput(trafficA, setTrafficA))}
            {field("Revision B", renderSelect(revisionB, setRevisionB, ["backend-api-v25", "backend-api-v24"]))}
            {field("Traffic (Revision B)", renderInput(trafficB, setTrafficB))}
            {field("Experiment Duration", renderSelect(experimentDuration, setExperimentDuration, ["7 days", "3 days", "14 days"]))}
          </div>
          <div style={{ width: "220px", marginTop: 12 }}>
            {field("Winner Selection", renderSelect(winnerSelection, setWinnerSelection, ["Manual Review", "Automatic"]))}
          </div>

          <div style={{ marginTop: 12 }}>
            <label style={{ display: "block", marginBottom: 7, fontSize: 12, fontWeight: 600 }}>Traffic Distribution</label>
            <div style={{ display: "flex", height: 22, overflow: "hidden", borderRadius: 11 }}>
              <div style={{ width: `${Math.max(0, Math.min(100, Number(trafficA) || 0))}%`, background: "#3159eb", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600 }}>{trafficA}%</div>
              <div style={{ width: `${Math.max(0, Math.min(100, Number(trafficB) || 0))}%`, background: "#8b5cf6", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 600 }}>{trafficB}%</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: "#627692" }}>
              <span>● Revision A ({revisionA})</span>
              <span>● Revision B ({revisionB})</span>
            </div>
          </div>
        </div>
        {renderAutoScaling(true)}
      </>
    );
  };

  return (
    <div className="pipeline-config-page">
      <aside className="pipeline-config-sidebar">
        <button
          type="button"
          className="pipeline-config-nav-item"
          onClick={() => navigate(
            pipelineId
              ? `/devops/projects/${projectId ?? ""}/pipelines/${pipelineId}/configure/ci`
              : `/devops/projects/${projectId ?? ""}/configure?mode=ci`,
            { state: location.state },
          )}
        >
          <Settings size={18} />
          <span>CI Configure</span>
        </button>

        <button
          type="button"
          className="pipeline-config-nav-item active"
        >
          <Settings size={18} />
          <span>CD Configure</span>
        </button>

        <button type="button" className="pipeline-config-nav-item" onClick={() => navigate("/devops/integrations/cloud-providers/azure")}>
          <Clock3 size={18} />
          <span>Azure Integrations</span>
        </button>

        <button type="button" className="pipeline-config-nav-item" onClick={() => navigate(`${pipelineId ? `/devops/projects/${projectId ?? ""}/pipelines/${pipelineId}/cd` : `/devops/projects/${projectId ?? ""}`}`)}>
          <Clock3 size={18} />
          <span>Version History</span>
        </button>
      </aside>

      <main className="pipeline-config-main">
        <div className="cd-demo-toolbar">
          <div>
            <span className="cd-demo-eyebrow">CD CONFIGURATION</span>
            <h1>{pipelineDetails?.name ?? "Pipeline deployment configuration"}</h1>
            <p>Publish a backend-persisted configuration version. Saving never starts a deployment.</p>
          </div>
          <button type="button" onClick={handleCdExit}>Back to Pipeline Overview</button>
        </div>

        <div className="cd-demo-notice" role="status">
          <Info size={18} />
          <div><strong>Authorized Azure discovery only.</strong><span>Options come from the connected backend APIs. Deployment, migration, approval, promotion, and pipeline execution actions are not invoked.</span></div>
        </div>

        <div
          className="pipeline-stepper"
          style={{
            width: "100%",
            maxWidth: "100%",
            marginBottom: 25,
            alignItems: "flex-start",
          }}
        >
          {cdSteps.map((step, index) => {
            const Icon = step.icon;
            const isActive = cdStep === step.number;
            const isCompleted = cdStep > step.number;

            return (
              <div
                key={step.number}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  flex: index < cdSteps.length - 1 ? 1 : 0,
                  minWidth: 0,
                }}
              >
                <div
                  className={`pipeline-step ${isActive ? "active" : isCompleted ? "completed" : ""}`}
                  style={{ width: "auto", minWidth: 78, flex: "0 0 78px" }}
                >
                  <div
                    className="pipeline-step-circle"
                    style={
                      isCompleted
                        ? { border: "2px solid #20b968", background: "#20b968", color: "#ffffff" }
                        : undefined
                    }
                  >
                    <Icon size={19} />
                  </div>

                  <span className="pipeline-step-number">STEP {step.number}</span>

                  <strong>
                    {step.title}
                    <br />
                    {step.subtitle}
                  </strong>

                  <span
                    className="pipeline-step-status"
                    style={
                      isActive
                        ? { border: "none", background: "#dceaff", color: "#2864e8" }
                        : isCompleted
                          ? { border: "1px solid #c9efd9", background: "#effcf4", color: "#20a85f" }
                          : undefined
                    }
                  >
                    {isActive ? "In Progress" : isCompleted ? "Completed" : "Pending"}
                  </span>
                </div>

                {index < cdSteps.length - 1 && (
                  <div
                    className={`pipeline-step-line ${isCompleted ? "active" : isActive ? "in-progress" : ""}`}
                    style={{ flex: 1, width: "auto", minWidth: 10 }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <section className="pipeline-summary-card cd-pipeline-summary-card">
          <div className="pipeline-summary-top">
            <div className="pipeline-created">
              <CalendarDays size={14} />
              <span>{pipelineDetails ? `Created ${new Date(pipelineDetails.created_at).toLocaleDateString()}` : "Pipeline context unavailable"}</span>
            </div>
            <span className="pipeline-more">•••</span>
          </div>
          <div className="cd-summary-stack">
            <h2>{pipelineDetails?.name ?? "Backend"}</h2>
            <span className="cd-summary-divider" />
            <span>
              <img className="cd-summary-icon" src={pythonIcon} alt="" aria-hidden="true" />
              Python
            </span>
            <span className="cd-summary-divider" />
            <span>
              <img className="cd-summary-icon" src={fastApiIcon} alt="" aria-hidden="true" />
              FastAPI
            </span>
            <span className="cd-summary-divider" />
            <span>
              <img
                className="cd-summary-icon cd-summary-icon-wide"
                src={azureMicrosoftIcon}
                alt=""
                aria-hidden="true"
              />
              OCI Container
            </span>
          </div>
          <p>Versioned DEV delivery configuration backed by the pipeline deployment-target and CD-configuration APIs.</p>
        </section>

        {cdStep === 1 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">1</div>
              <div>
                <h2>Deployment Target</h2>
                <p>Review the delivery scope supported by the current backend contract.</p>
              </div>
            </div>

            <div className="cd-supported-scope">
              {[
                ["Cloud provider", cloudProvider],
                ["Delivery target", deploymentTarget],
                ["Environment", environmentFlow],
              ].map(([name, value]) => <article key={name}><span>{name}</span><strong>{value}</strong><small>Supported scope</small></article>)}
            </div>
            <div className="cd-contract-note"><Info size={17} /><span>These values are intentionally fixed by the available backend contract, not disabled by missing pipeline context. Continue to choose a backend-provided strategy and real Azure resources.</span></div>
          </section>
        )}

        {cdStep === 3 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">3</div>
              <div>
                <h2>Azure Configuration</h2>
                <p>Connect and configure your Azure account, authentication, and Container Apps environment.</p>
              </div>
            </div>

            <div className="component-fields">
              {field("Azure Connection", renderOptionSelect(azureConnection, selectAzureConnection, azureConnections.map((item) => ({ value: item.id, label: item.name }))))}
              {field(
                "Authentication Method",
                renderSelect(
                  authenticationMethod,
                  handleAuthenticationMethodChange,
                  ["Managed Identity", "Workload Identity / OIDC", "Local Azure CLI"],
                  true,
                )
              )}
              {field("Azure Subscription", renderOptionSelect(subscription, (value) => { setSubscription(value); setAzureValidated(false); }, azureSubscriptions.map((item) => ({ value: item.subscription_id ?? item.id, label: item.name })), !azureConnection))}
              {field("Resource Group", renderOptionSelect(resourceGroup, (value) => { setResourceGroup(value); setAzureValidated(false); }, resourceGroups.map((item) => ({ value: item.name, label: item.name })), !subscription))}
              {field("Container Apps Environment", renderOptionSelect(containerAppsEnvironment, (value) => { setContainerAppsEnvironment(value); setAzureValidated(false); }, containerAppsEnvironments.filter((item) => !resourceGroup || item.resource_group?.toLowerCase() === resourceGroup.toLowerCase()).map((item) => ({ value: item.id, label: item.name })), !resourceGroup))}
              {field("Container App", renderOptionSelect(containerAppBaseName, (value) => { setContainerAppBaseName(value); setAzureValidated(false); }, containerApps.filter((item) => !resourceGroup || item.resource_group?.toLowerCase() === resourceGroup.toLowerCase()).map((item) => ({ value: item.id, label: item.name })), !containerAppsEnvironment))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
              <div>
                <button type="button" className="validate-button" onClick={() => setAzureValidated(Boolean(azureConnection && authenticationMethod && subscription && resourceGroup && containerAppsEnvironment && containerAppBaseName))} style={{ opacity: 1 }}>
                  Confirm discovered resources
                </button>
                <div style={{ marginTop: 7, color: azureValidated ? "#11a76a" : "#71839b", fontSize: 12, fontWeight: 600 }}>
                  {azureValidated ? "Discovered resources selected — backend validation occurs on save" : "Select all required discovered resources"}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end" }}>
                {infoBox("Credentials remain in the organization-scoped Azure connection. Saving performs read-only ownership and resource relationship validation.")}
              </div>
            </div>
          </section>
        )}

        {cdStep === 4 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">4</div>
              <div>
                <h2>Safety Policy</h2>
                <p>Save only policy fields supported by the current CD configuration contract.</p>
              </div>
            </div>
            <div className="component-fields">
              {field("Readiness Probe Path", renderInput(readinessProbePath, setReadinessProbePath))}
              {field("Database Migration", renderSelect("Disabled", () => undefined, ["Disabled"], true), false)}
              {field("Deployment Execution", renderSelect("Unavailable", () => undefined, ["Unavailable"], true), false)}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 15 }}>
              <Toggle checked={promotionPolicy.qaUatApproval} onChange={(value) => setPromotionPolicy((previous) => ({ ...previous, qaUatApproval: value }))} />
              <span style={{ fontSize: 12 }}>Require approval before promotion</span>
            </div>
            <div style={{ marginTop: 12 }}>{infoBox("The backend stores the approval requirement, but approval and promotion actions remain unavailable until dedicated contracts are connected.")}</div>
          </section>
        )}

        {cdStep === 5 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">5</div>
              <div>
                <h2>Container Registry</h2>
                <p>Configure your container registry for image storage and access.</p>
              </div>
            </div>
            <div className="component-fields">
              {field("Azure Container Registry", renderOptionSelect(acrResourceId, (value) => { setAcrResourceId(value); setRegistryValidated(false); }, registries.filter((item) => !resourceGroup || item.resource_group?.toLowerCase() === resourceGroup.toLowerCase()).map((item) => ({ value: item.id, label: item.name })), !resourceGroup))}
              {field("Managed Identity", renderSelect(registryIdentity, setRegistryIdentity, ["backend-containerapp-mi", "platform-managed-mi"]))}
              {field("Ingress", renderSelect(registryIngress, setRegistryIngress, ["Enabled", "Disabled"]))}
              {field("Target Port", renderInput(registryTargetPort, setRegistryTargetPort))}
              {field("Min Replicas", renderInput(registryMinReplicas, setRegistryMinReplicas))}
              {field("Traffic Strategy", renderSelect(registryTrafficStrategy, setRegistryTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"]))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 15, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Toggle checked={ciPushAccess} onChange={setCiPushAccess} /><span style={{ fontSize: 12 }}>CI Push Access</span></div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Toggle checked={containerPullAccess} onChange={setContainerPullAccess} /><span style={{ fontSize: 12 }}>Container App Pull Access</span></div>
              <button type="button" className="validate-button" onClick={() => setRegistryValidated(Boolean(acrResourceId && registryIdentity && (ciPushAccess || containerPullAccess)))} style={{ marginLeft: "auto" }}>Confirm registry selection</button>
            </div>
            {registryValidated && <div style={{ marginTop: 8, color: "#11a76a", fontSize: 12, fontWeight: 600 }}>Discovered registry selected — backend validation occurs on save.</div>}
          </section>
        )}

        {cdStep === 6 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">6</div>
              <div>
                <h2>Environment Mapping</h2>
                <p>Review the real DEV target. Additional environments remain unavailable until their backend workflows exist.</p>
              </div>
            </div>
            <div className="component-fields" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              {field("DEV", renderOptionSelect(containerAppBaseName, setContainerAppBaseName, containerApps.map((item) => ({ value: item.id, label: item.name })), true))}
              {field("QA", renderSelect("", () => undefined, [], true), false)}
              {field("UAT", renderSelect("", () => undefined, [], true), false)}
              {field("PROD", renderSelect("", () => undefined, [], true), false)}
            </div>
            <div className="cd-qaops-note">
              <TestTube2 size={18} />
              <div><strong>QAOps integration — future / pending</strong><span>QA environment handoff is represented in the promotion flow, but no QAOps service is connected or invoked.</span></div>
            </div>
          </section>
        )}

        {cdStep === 7 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">7</div>
              <div>
                <h2>Promotion Policy</h2>
                <p>Configure promotion and approval rules for your deployments.</p>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
              {[
                ["Build Once", "buildOnce"],
                ["Promote Same Digest", "promoteSameDigest"],
                ["DEV → QA Auto Promotion", "devQaAuto"],
                ["QA → UAT Approval Required", "qaUatApproval"],
                ["UAT → PROD Approval Required", "uatProdApproval"],
                ["Rollback", "rollback"],
              ].map(([label, key]) => (
                <div key={key} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Toggle
                    checked={promotionPolicy[key as keyof typeof promotionPolicy]}
                    onChange={(value) => setPromotionPolicy((previous) => ({ ...previous, [key]: value }))}
                  />
                  <span style={{ fontSize: 12, whiteSpace: "nowrap" }}>{label}</span>
                </div>
              ))}
            </div>
            <div className="cd-review-grid">
              <article><span>Target</span><strong>{cloudProvider}</strong><small>{deploymentTarget}</small></article>
              <article><span>Strategy</span><strong>{strategy || "Not selected"}</strong><small>{revisionMode} / {trafficStrategy}</small></article>
              <article><span>Azure references</span><strong>{subscription || "Not supplied"}</strong><small>{resourceGroup || "No resource group"}</small></article>
              <article><span>Delivery flow</span><strong>DEV → QA → UAT → PROD</strong><small>QAOps future / pending</small></article>
            </div>
            <div className="cd-immutable-policy">
              <Shield size={20} />
              <div><strong>Immutable promotion contract</strong><span>One image is built, identified by digest, and promoted through approved environments. Saving creates a versioned configuration only; it never starts deployment.</span></div>
            </div>
          </section>
        )}

        {cdStep === 2 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">2</div>
              <div>
                <h2>Deployment Strategy</h2>
                <p>Select the deployment method and strategy. Strategy-specific options will appear after you make a selection.</p>
              </div>
            </div>

            <div className="component-fields">
              {field("Deployment Method", renderSelect(deploymentMethod, setDeploymentMethod, ["Native / Managed"], true))}
              {field("Deployment Strategy", renderSelect(strategy, (value) => setStrategy(value as Strategy), ["", ...deploymentStrategies.map((item) => item.display_name)]))}
              {field("Revision Mode", renderSelect(strategyRevisionMode, setStrategyRevisionMode, ["Single Revision", "Multiple Revision"], !strategy))}
              {field("Traffic Strategy", renderSelect(strategyTrafficStrategy, setStrategyTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"], !strategy))}
            </div>

            {renderStrategyConfiguration()}
          </section>
        )}

        {cdError && <div className="cd-validation-error" role="alert">{cdError}</div>}
        <div className="pipeline-config-actions">
          <button type="button" className="pipeline-cancel-button" onClick={handleCdBack}>
            {cdStep === 1 ? "Back to overview" : "Previous"}
          </button>
          <button type="button" className="pipeline-save-button" onClick={handleCdSaveAndNext} disabled={cdSaving}>
            <span>{cdSaving ? "Saving…" : cdStep === 4 ? `Publish configuration${savedVersion ? ` · current v${savedVersion}` : ""}` : "Continue"}</span>
            <ArrowRight size={17} />
          </button>
        </div>

        {renderAuthenticationModal()}
      </main>
    </div>
  );
};

const PipelineConfiguration = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { projectId, pipelineId: routePipelineId } = useParams();
  const [searchParams] = useSearchParams();
  const pipelineId = routePipelineId ?? (location.state as { pipelineId?: string } | null)?.pipelineId;

  const configurationMode = location.pathname.endsWith("/configure/cd")
    ? "cd"
    : searchParams.get("mode") || "ci";
  const isCdFlowEnabled = true;

  const [currentStep, setCurrentStep] =
    useState<PipelineStep>(1);

  const [componentOptions, setComponentOptions] = useState<ComponentOptions | null>(null);
  const [savedComponent, setSavedComponent] = useState<Component | null>(null);
  const [pipelineDetails, setPipelineDetails] = useState<Pipeline | null>(null);
  const [ciAzureConnections, setCiAzureConnections] = useState<AzureConnection[]>([]);
  const [ciAzureConnectionId, setCiAzureConnectionId] = useState("");
  const [ciSubscriptions, setCiSubscriptions] = useState<AzureResource[]>([]);
  const [ciSubscriptionId, setCiSubscriptionId] = useState("");
  const [ciResourceGroups, setCiResourceGroups] = useState<AzureResource[]>([]);
  const [ciResourceGroup, setCiResourceGroup] = useState("");
  const [ciRegistries, setCiRegistries] = useState<AzureResource[]>([]);
  const [ciRegistryResourceId, setCiRegistryResourceId] = useState("");
  const [ciImageRepository, setCiImageRepository] = useState("");
  const [ciPublishMode, setCiPublishMode] = useState<"acr_task" | "local_docker">("acr_task");
  const [componentType, setComponentType] = useState<ComponentType>("backend");
  const [language, setLanguage] = useState<ComponentLanguage>("python");
  const [framework, setFramework] = useState<ComponentFramework | "">("");
  const [database, setDatabase] = useState<DatabaseType>("PostgreSQL");
  const [migrationTool, setMigrationTool] = useState<MigrationTool>("Alembic");
  const [languageVersion, setLanguageVersion] = useState("");
  const [dockerfileDirectory, setDockerfileDirectory] = useState(".");
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState("");
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [repository, setRepository] = useState<Repository | null>(null);
  const [branchOptions, setBranchOptions] = useState<string[]>([]);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);
  const [triggerOptions, setTriggerOptions] = useState<TriggerOptions | null>(null);
  const [pipelineTriggers, setPipelineTriggers] = useState<PipelineTrigger[]>([]);
  const [selectedContentType, setSelectedContentType] = useState("");

  const [credentialsModalOpen, setCredentialsModalOpen] =
    useState(false);

  const [selectedCredentialType, setSelectedCredentialType] =
    useState("Username with password");

  const [credentialFormOpen, setCredentialFormOpen] =
    useState(false);

  const [repositoryCredential, setRepositoryCredential] =
    useState("");

  const [repositoryUrl, setRepositoryUrl] =
    useState("");

  const [validationState, setValidationState] =
    useState<"idle" | "validating" | "success" | "rejected">("idle");
  const [validationMessage, setValidationMessage] = useState("");

  const [selectedTrigger, setSelectedTrigger] = useState<TriggerType | "">("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [webhookEnabled, setWebhookEnabled] = useState(true);
  const [secretToken, setSecretToken] = useState("");
  const [showSecretToken, setShowSecretToken] = useState(false);

  const [username, setUsername] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [credentialId, setCredentialId] =
    useState("");

  const [credentialDescription, setCredentialDescription] =
    useState("");

  const [savedCredentialId, setSavedCredentialId] = useState("");
  const [usernameIsSecret, setUsernameIsSecret] = useState(false);

  const [secretText, setSecretText] =
    useState("");

  useEffect(() => {
    if (configurationMode !== "ci") return;
    api.listAzureConnections(0, 100)
      .then((page) => setCiAzureConnections(page.items.filter((item) => item.status === "connected")))
      .catch(() => setCiAzureConnections([]));
    api.componentOptions()
      .then((options) => {
        setComponentOptions(options);
        const availableLanguages = options.languages_by_component.backend;
        const initialLanguage = availableLanguages[0] ?? "python";
        setLanguage(initialLanguage);
        setFramework(options.frameworks_by_component.backend[initialLanguage]?.[0] ?? "");
        setDatabase(options.databases[0] ?? "PostgreSQL");
        setMigrationTool(options.migration_tools_by_language[initialLanguage]?.[0] ?? "Alembic");
        setLanguageVersion(options.default_language_versions[initialLanguage] ?? "");
        setDockerfileDirectory(options.default_dockerfile_directory ?? ".");
      })
      .catch((error: unknown) => {
        setApiError(error instanceof Error ? error.message : "Unable to load component options.");
      });
  }, [configurationMode]);

  useEffect(() => {
    if (configurationMode !== "ci" || !pipelineId) return;
    let active = true;

    Promise.all([
      api.getPipeline(pipelineId),
      api.listComponents(pipelineId),
    ])
      .then(([pipeline, components]) => {
        if (!active) return;
        setPipelineDetails(pipeline);
        const component = components.at(-1) ?? null;
        setSavedComponent(component);
        if (component) {
          setComponentType(component.component);
          setLanguage(component.language);
          setFramework(component.framework);
          setDatabase(component.database);
          setMigrationTool(component.migration_tool);
          setLanguageVersion(component.language_version);
          setDockerfileDirectory(component.dockerfile_directory);
        }
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load pipeline configuration.");
      });

    api.listCredentials(pipelineId)
      .then((page) => {
        if (active) setCredentials(page.items.filter((credential) => credential.provider === "github"));
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load credentials.");
      });

    api.listRepositories(pipelineId)
      .then((page) => {
        const existingRepository = page.items[0];
        if (!active || !existingRepository) return;
        setRepository(existingRepository);
        setRepositoryUrl(existingRepository.repository_url);
        setSavedCredentialId(existingRepository.credential_id);
        setRepositoryCredential(existingRepository.credential_id);
        setValidationState("success");
        setValidationMessage("Connection validated successfully. Repository accessible.");
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load repositories.");
      });

    return () => { active = false; };
  }, [configurationMode, pipelineId]);

  useEffect(() => {
    if (configurationMode !== "ci" || !projectId || !savedComponent) return;
    api.listComponentRegistryBindings(projectId)
      .then((bindings) => {
        const binding = bindings.find((item) => item.component_id === savedComponent.id);
        if (!binding) return;
        setCiAzureConnectionId(binding.azure_connection_id);
        setCiSubscriptionId(binding.subscription_id);
        setCiResourceGroup(binding.resource_group);
        setCiRegistryResourceId(binding.registry_resource_id);
        setCiImageRepository(binding.image_repository);
        setCiPublishMode(binding.publish_mode);
      })
      .catch(() => undefined);
  }, [configurationMode, projectId, savedComponent]);

  useEffect(() => {
    if (!ciAzureConnectionId) return;
    api.listAzureSubscriptions(ciAzureConnectionId)
      .then((items) => setCiSubscriptions(items))
      .catch((error: Error) => {
        setCiSubscriptions([]);
        setApiError(error.message || "Unable to discover Azure subscriptions.");
      });
  }, [ciAzureConnectionId]);

  useEffect(() => {
    if (!ciAzureConnectionId || !ciSubscriptionId) return;
    Promise.all([
      api.listAzureResources(ciAzureConnectionId, "resource-groups", ciSubscriptionId),
      api.listAzureResources(ciAzureConnectionId, "registries", ciSubscriptionId),
    ]).then(([groups, registries]) => {
      setApiError("");
      setCiResourceGroups(groups);
      setCiRegistries(registries);
    }).catch((error: Error) => {
      setCiResourceGroups([]);
      setCiRegistries([]);
      setApiError(error.message || "Unable to discover Azure registry resources.");
    });
  }, [ciAzureConnectionId, ciSubscriptionId]);

  useEffect(() => {
    if (!repository) return;
    const credential = credentials.find((item) => item.id === repository.credential_id);
    if (credential) {
      // Keep the credential label synchronized with the repository loaded from the API.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRepositoryCredential(credential.credential_name);
    }
  }, [credentials, repository]);

  useEffect(() => {
    if (configurationMode !== "ci" || currentStep !== 3 || !pipelineId || !repository?.id) return;
    let active = true;
    // Branch loading starts when the repository changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoadingBranches(true);

    api.listBranches(repository.id)
      .then((branches) => {
        if (!active) return;
        setBranchOptions(branches);
        setSelectedBranch((current) =>
          branches.includes(current)
            ? current
            : branches.includes(repository.default_branch)
              ? repository.default_branch
              : ""
        );
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load repository branches.");
      })
      .finally(() => {
        if (active) setIsLoadingBranches(false);
      });

    Promise.all([
      api.triggerOptions(),
      api.listTriggers(pipelineId, 0, 100),
    ])
      .then(([options, triggers]) => {
        if (!active) return;
        const existingTrigger = triggers.find((trigger) => trigger.repository_id === repository.id);
        setTriggerOptions(options);
        setPipelineTriggers(triggers);
        setSelectedContentType((current) => options.content_types.includes(current) ? current : (options.content_types[0] ?? ""));
        setSelectedTrigger((current) =>
          options.trigger_types.includes(current as TriggerType)
            ? current
            : existingTrigger?.trigger_type ?? options.trigger_types[0] ?? ""
        );
        if (existingTrigger) setSelectedBranch(existingTrigger.branch);
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load trigger options.");
      });

    return () => { active = false; };
  }, [configurationMode, currentStep, pipelineId, repository?.id, repository?.default_branch]);

  const handleSaveAndNext = () => {
    void saveCurrentStep();
  };

  const saveCurrentStep = async () => {
    if (!pipelineId) {
      setApiError("Pipeline information is missing. Create the pipeline again to continue.");
      return;
    }
    setIsSaving(true);
    setApiError("");
    try {
      if (currentStep === 1) {
        if (!componentOptions || !framework) {
          throw new Error("Component options are still loading or incomplete.");
        }
        const normalizedDockerfileDirectory = dockerfileDirectory.trim();
        const dockerfileDirectoryError = validateDockerfileDirectory(normalizedDockerfileDirectory);
        if (dockerfileDirectoryError) {
          throw new Error(dockerfileDirectoryError);
        }
        const configurationChanged = !savedComponent
          || savedComponent.component !== componentType
          || savedComponent.language !== language
          || savedComponent.framework !== framework
          || savedComponent.database !== database
          || savedComponent.migration_tool !== migrationTool
          || savedComponent.language_version !== languageVersion
          || savedComponent.dockerfile_directory !== normalizedDockerfileDirectory;
        const createdComponent = configurationChanged
          ? await api.createComponent({
            pipeline_id: pipelineId,
            component: componentType,
            language,
            framework,
            artifact_type: componentOptions.artifact_types[0],
            database,
            migration_tool: migrationTool,
            language_version: languageVersion,
            dockerfile_directory: normalizedDockerfileDirectory,
          })
          : savedComponent;
        setSavedComponent(createdComponent);
        if (ciRegistryResourceId) {
          if (!projectId || !ciAzureConnectionId || !ciSubscriptionId || !ciResourceGroup || !ciImageRepository.trim()) {
            throw new Error("Complete every registry field or clear the optional registry selection.");
          }
          const registry = ciRegistries.find((item) => item.id === ciRegistryResourceId);
          const loginServer = String(registry?.properties.loginServer ?? "").trim();
          if (!loginServer) throw new Error("The selected registry did not return an Azure login server.");
          await api.saveComponentRegistryBinding(projectId, createdComponent.id, {
            component_id: createdComponent.id,
            pipeline_id: pipelineId,
            azure_connection_id: ciAzureConnectionId,
            subscription_id: ciSubscriptionId,
            resource_group: ciResourceGroup,
            registry_resource_id: ciRegistryResourceId,
            login_server: loginServer,
            image_repository: ciImageRepository.trim().toLowerCase(),
            publish_mode: ciPublishMode,
          });
        }
        setCurrentStep(2);
        return;
      }

      if (currentStep === 2) {
        if (validationState !== "success" || !repository) {
          throw new Error("Validate the repository URL with the selected GitHub credential before continuing.");
        }
        setCurrentStep(3);
        return;
      }

      if (!repository?.id) {
        throw new Error("Connect a repository before configuring triggers.");
      }
      if (!selectedBranch) {
        throw new Error("Select a repository branch before continuing.");
      }
      if (!selectedTrigger) {
        throw new Error("Select a trigger type before continuing.");
      }

      if (!pipelineTriggers.some((trigger) => trigger.repository_id === repository.id && trigger.branch === selectedBranch && trigger.trigger_type === selectedTrigger)) {
        if ((selectedTrigger === "push" || selectedTrigger === "pull_request") && !secretToken) {
          throw new Error("Generate or enter the GitHub webhook secret.");
        }
        const createdTrigger = await api.createTrigger({
          pipeline_id: pipelineId,
          repository_id: repository.id,
          trigger_type: selectedTrigger,
          branch: selectedBranch,
          ...(selectedTrigger === "push" || selectedTrigger === "pull_request" ? {
            secret_token: secretToken || null,
            content_type: selectedContentType || undefined,
            enabled: webhookEnabled,
          } : {}),
        });
        setPipelineTriggers((items) => [...items, createdTrigger]);
      }

      navigate("/devops/projects");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Unable to save pipeline configuration.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    navigate("/devops/projects");
  };

  const handleCredentialAdd = () => {
    setCredentialsModalOpen(true);
  };

  const handleSelectCredentialType = (
    type: "Username with password" | "Secret text"
  ) => {
    setSelectedCredentialType(type);
    setCredentialsModalOpen(false);
    setCredentialFormOpen(true);
  };

  const handleCreateCredential = () => {
    if (!credentialId.trim() || !username.trim() || !password) {
      setApiError("Enter a credential name, GitHub username, and personal access token.");
      return;
    }
    setApiError("");
    setSavedCredentialId("");
    setRepositoryCredential(`${credentialId.trim()} (GitHub PAT)`);
    setCredentialFormOpen(false);
  };

  const handleValidateRepository = async () => {
    if (!pipelineId) {
      setValidationState("rejected");
      setValidationMessage("Pipeline information is missing. Return to the pipeline and reopen configuration.");
      return;
    }
    if (!repositoryUrl.trim()) {
      setValidationState("rejected");
      setValidationMessage("Enter the GitHub repository HTTPS URL before validating.");
      return;
    }
    setApiError("");
    setValidationMessage("");
    setValidationState("validating");
    try {
      const normalizedUrl = repositoryUrl.trim();
      const parsedUrl = new URL(normalizedUrl);
      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "github.com" || parsedUrl.port || parsedUrl.search || parsedUrl.hash || !/^\/[^/]+\/[^/]+\/?$/.test(parsedUrl.pathname.replace(/\.git$/, ""))) {
        throw new Error("Use an https://github.com/owner/repository URL without query strings or fragments.");
      }

      let selectedCredentialId = savedCredentialId;
      if (!selectedCredentialId) {
        if (!credentialId.trim() || !username.trim() || !password) {
          throw new Error("Select a saved GitHub PAT or add a credential before validating.");
        }
        const credential = await api.createCredential(pipelineId, {
          credential_name: credentialId.trim(),
          provider: "github",
          username: username.trim(),
          pat_token: password,
          description: credentialDescription.trim(),
          username_is_secret: usernameIsSecret,
        });
        selectedCredentialId = credential.id;
        setSavedCredentialId(credential.id);
        setCredentials((items) => [...items, credential]);
        setRepositoryCredential(credential.credential_name);
        setPassword("");
      }

      let validatedRepository = repository;
      if (validatedRepository && validatedRepository.repository_url === normalizedUrl && validatedRepository.credential_id === selectedCredentialId) {
        await api.listBranches(validatedRepository.id);
      } else {
        validatedRepository = await api.createRepository(pipelineId, {
          provider: "github",
          credential_id: selectedCredentialId,
          repository_url: normalizedUrl,
        });
      }
      setRepository(validatedRepository);
      setRepositoryUrl(validatedRepository.repository_url);
      setValidationState("success");
      setValidationMessage("Connection validated successfully. Repository accessible.");
    } catch (error) {
      setValidationState("rejected");
      setValidationMessage(error instanceof Error ? error.message : "Repository URL and GitHub credential were rejected.");
    }
  };

  if (configurationMode === "cd") {
    if (isCdFlowEnabled) return <CDConfiguration projectId={projectId} pipelineId={pipelineId} />;
    return <ComingSoon title="CD Configuration" description="The existing CD prototype is not backend-persisted. Azure validation, deployment environments and secrets are not presented as configured." />;
  }

  return (
    <div className="pipeline-config-page">

      {/* =====================================================
          SECONDARY NAVIGATION
      ===================================================== */}
      <aside className="pipeline-config-sidebar">

        <button
          type="button"
          className="pipeline-config-nav-item active"
        >
          <Settings size={18} />
          <span>CI Configure</span>
        </button>

        <button
          type="button"
          className="pipeline-config-nav-item"
          onClick={() => navigate(pipelineId ? `/devops/projects/${projectId ?? ""}/pipelines/${pipelineId}/configure/cd` : `/devops/projects/${projectId ?? ""}/configure?mode=cd`, { state: location.state })}
        >
          <Settings size={18} />
          <span>CD Configure</span>
        </button>

        <button
          type="button"
          className="pipeline-config-nav-item"
        >
          <Clock3 size={18} />
          <span>Integrations</span>
        </button>

        <button
          type="button"
          className="pipeline-config-nav-item"
        >
          <Clock3 size={18} />
          <span>Build History</span>
        </button>

      </aside>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}
      <main className="pipeline-config-main">

        {/* =================================================
            PIPELINE STEPPER
        ================================================= */}
        <div className="pipeline-stepper">

          {/* STEP 1 */}
          <div
            className={`pipeline-step ${
              currentStep === 1
                ? "active"
                : currentStep > 1
                  ? "completed"
                  : ""
            }`}
          >
            <div className="pipeline-step-circle">
              <Settings size={20} />
            </div>

            <span className="pipeline-step-number">
              STEP 1
            </span>

            <strong>Component</strong>

            <span
              className={`pipeline-step-status ${
                currentStep === 1
                  ? "in-progress"
                  : "completed-status"
              }`}
            >
              {currentStep === 1
                ? "In Progress"
                : "Completed"}
            </span>
          </div>

          <div
            className={`pipeline-step-line ${
              currentStep >= 2
                ? "active"
                : ""
            }`}
          />

          {/* STEP 2 */}
          <div
            className={`pipeline-step ${
              currentStep === 2
                ? "active"
                : currentStep > 2
                  ? "completed"
                  : ""
            }`}
          >
            <div className="pipeline-step-circle">
              <GitBranch size={19} />
            </div>

            <span className="pipeline-step-number">
              STEP 2
            </span>

            <strong>Repository</strong>

            <span
              className={`pipeline-step-status ${
                currentStep === 2
                  ? "in-progress"
                  : currentStep > 2
                    ? "completed-status"
                    : ""
              }`}
            >
              {currentStep === 2
                ? "In Progress"
                : currentStep > 2
                  ? "Completed"
                  : "Pending"}
            </span>
          </div>

          <div
            className={`pipeline-step-line ${
              currentStep >= 3
                ? "active"
                : ""
            }`}
          />

          {/* STEP 3 */}
          <div
            className={`pipeline-step ${
              currentStep === 3
                ? "active"
                : currentStep > 3
                  ? "completed"
                  : ""
            }`}
          >

            <div className="pipeline-step-circle">
              <Zap size={19} />
            </div>

            <span className="pipeline-step-number">
              STEP 3
            </span>

            <strong>Trigger</strong>

            <span
              className={`pipeline-step-status ${
                currentStep === 3
                  ? "in-progress"
                  : currentStep > 3
                    ? "completed-status"
                    : ""
              }`}
            >
              {currentStep === 3
                ? "In Progress"
                : currentStep > 3
                  ? "Completed"
                  : "Pending"}
            </span>

          </div>

        </div>

        {/* =================================================
            PIPELINE SUMMARY
        ================================================= */}
        <section className="pipeline-summary-card">

          <div className="pipeline-summary-top">

            <div className="pipeline-created">
              <CalendarDays size={14} />

              <span>
                {pipelineDetails ? `Created ${new Date(pipelineDetails.created_at).toLocaleString()}` : "Pipeline details unavailable"}
              </span>
            </div>

            <span className="pipeline-more">
              •••
            </span>

          </div>

          <h2>{savedComponent?.component ?? pipelineDetails?.name ?? "Pipeline"}</h2>

          <p>
            {savedComponent
              ? `${savedComponent.framework} · ${savedComponent.language} ${savedComponent.language_version}`
              : pipelineDetails?.description || "Component configuration has not been saved yet."}
          </p>

        </section>

        {/* =================================================
            STEP 1
        ================================================= */}
        {currentStep === 1 && (
          <>
          <section className="component-config-card">

            <div className="config-card-heading">

              <div className="config-step-number">
                1
              </div>

              <div>
                <h2>
                  Component Configuration
                </h2>

                <p>
                  Define your application stack and
                  configuration details.
                </p>
              </div>

            </div>

            <div className="component-fields">

              <div className="component-field">
                <label>
                  Component Type <span>*</span>
                </label>

                <div className="select-field">
                  <Database size={17} />
                  <select value={componentType} disabled={!componentOptions} onChange={(event) => {
                    const nextComponent = event.target.value as ComponentType;
                    const nextLanguage = componentOptions?.languages_by_component[nextComponent][0] ?? "python";
                    setComponentType(nextComponent);
                    setLanguage(nextLanguage);
                    setFramework(componentOptions?.frameworks_by_component[nextComponent][nextLanguage]?.[0] ?? "");
                    setMigrationTool(componentOptions?.migration_tools_by_language[nextLanguage]?.[0] ?? "Alembic");
                    setLanguageVersion(componentOptions?.default_language_versions[nextLanguage] ?? "");
                  }}>
                    {(componentOptions?.components ?? []).map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Language <span>*</span>
                </label>

                <div className="select-field">
                  <Globe size={17} />
                  <select value={language} disabled={!componentOptions} onChange={(event) => {
                    const nextLanguage = event.target.value as ComponentLanguage;
                    setLanguage(nextLanguage);
                    setFramework(componentOptions?.frameworks_by_component[componentType][nextLanguage]?.[0] ?? "");
                    setMigrationTool(componentOptions?.migration_tools_by_language[nextLanguage]?.[0] ?? "Alembic");
                    setLanguageVersion(componentOptions?.default_language_versions[nextLanguage] ?? "");
                  }}>
                    {(componentOptions?.languages_by_component[componentType] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  {language === "react" ? "Node.js Version" : "Language Version"} <span>*</span>
                </label>

                <div className="select-field">
                  <select value={languageVersion} disabled={!componentOptions} onChange={(event) => setLanguageVersion(event.target.value)}>
                    {(componentOptions?.language_versions_by_language[language] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label htmlFor="dockerfile-directory">
                  Dockerfile Directory <span>*</span>
                </label>

                <div className="select-field">
                  <input
                    id="dockerfile-directory"
                    type="text"
                    value={dockerfileDirectory}
                    placeholder="."
                    aria-describedby="dockerfile-directory-help"
                    onChange={(event) => setDockerfileDirectory(event.target.value)}
                  />
                </div>
                <p id="dockerfile-directory-help" className="component-field-help">
                  Examples: ., backend, api, services/orders
                </p>
              </div>

              {apiError && <p role="alert" className="pipeline-api-error">{apiError}</p>}

            </div>

          </section>
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number"><Cloud size={18} /></div>
              <div>
                <h2>Container Registry</h2>
                <p>Optional for validation-only runs. Full CI requires an authorized component registry binding.</p>
              </div>
            </div>
            <div className="component-fields">
              <div className="component-field">
                <label>Azure Connection</label>
                <div className="select-field">
                  <select value={ciAzureConnectionId} onChange={(event) => {
                    setCiAzureConnectionId(event.target.value);
                    setCiSubscriptionId("");
                    setCiResourceGroup("");
                    setCiRegistryResourceId("");
                  }}>
                    <option value="">Validation only / configure later</option>
                    {ciAzureConnections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>
              <div className="component-field">
                <label>Subscription</label>
                <div className="select-field">
                  <select value={ciSubscriptionId} disabled={!ciAzureConnectionId} onChange={(event) => {
                    setCiSubscriptionId(event.target.value);
                    setCiResourceGroup("");
                    setCiRegistryResourceId("");
                  }}>
                    <option value="">Select subscription</option>
                    {ciSubscriptions.map((item) => <option key={item.id} value={item.subscription_id ?? item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>
              <div className="component-field">
                <label>Resource Group</label>
                <div className="select-field">
                  <select value={ciResourceGroup} disabled={!ciSubscriptionId} onChange={(event) => setCiResourceGroup(event.target.value)}>
                    <option value="">Select resource group</option>
                    {ciResourceGroups.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>
              <div className="component-field">
                <label>Authorized ACR</label>
                <div className="select-field">
                  <select value={ciRegistryResourceId} disabled={!ciSubscriptionId} onChange={(event) => setCiRegistryResourceId(event.target.value)}>
                    <option value="">Select registry</option>
                    {ciRegistries.filter((item) => !ciResourceGroup || item.resource_group?.toLowerCase() === ciResourceGroup.toLowerCase()).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>
              <div className="component-field">
                <label>Image Repository</label>
                <div className="select-field">
                  <input value={ciImageRepository} disabled={!ciRegistryResourceId} placeholder="services/vision-backend" onChange={(event) => setCiImageRepository(event.target.value)} />
                </div>
              </div>
              <div className="component-field">
                <label>Builder / Publisher</label>
                <div className="select-field">
                  <select value={ciPublishMode} disabled={!ciRegistryResourceId} onChange={(event) => setCiPublishMode(event.target.value as "acr_task" | "local_docker")}>
                    <option value="acr_task">Azure ACR Task</option>
                    <option value="local_docker">Secure Local Docker</option>
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>
            </div>
          </section>
          </>
        )}

        {/* =================================================
            STEP 2 — REPOSITORY
        ================================================= */}
        {currentStep === 2 && (
          <section className="repository-config-card">

            <div className="config-card-heading">

              <div className="config-step-number">
                2
              </div>

              <div>
                <h2>
                  Repository
                </h2>

                <p>
                  Connect your source code repository and
                  configure when the pipeline should run.
                </p>
              </div>

            </div>

            <div className="repository-inner-card">

              {/* Repository Provider */}
              <div className="repository-field">

                <label>
                  Repository Provider <span>*</span>
                </label>

                <div className="repository-select">
                  <GitBranch size={17} />

                  <span>
                    GitHub
                  </span>

                  <ChevronDown size={17} />
                </div>

              </div>

              <div className="repository-divider" />

              {/* Credentials */}
              <div className="repository-field credentials-field">

                <div className="credentials-label-row">

                  <label>
                    Credentials <span>*</span>
                  </label>

                  <button
                    type="button"
                    className="credentials-add-button"
                    onClick={handleCredentialAdd}
                  >
                    + Add
                  </button>
                </div>

                <div className="repository-select credentials-select">
                  <select
                    value={savedCredentialId || (repositoryCredential ? "__pending__" : "")}
                    onChange={(event) => {
                      const selectedId = event.target.value;
                      if (selectedId === "__pending__") {
                        setSavedCredentialId("");
                        return;
                      }
                      const selectedCredential = credentials.find((item) => item.id === selectedId);
                      setSavedCredentialId(selectedId);
                      setRepositoryCredential(selectedCredential?.credential_name ?? "");
                      setValidationState("idle");
                      setValidationMessage("");
                      setRepository(null);
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: 0,
                      outline: 0,
                      appearance: "none",
                      background: "transparent",
                      color: savedCredentialId || repositoryCredential ? "#172033" : "#8292a7",
                      font: "inherit",
                    }}
                  >
                    <option value="">none</option>
                    {repositoryCredential && !savedCredentialId && (
                      <option value="__pending__">{repositoryCredential}</option>
                    )}
                    {credentials.map((credential) => (
                      <option key={credential.id} value={credential.id}>{credential.credential_name}</option>
                    ))}
                  </select>
                  <ChevronDown size={17} />
                </div>

                <div className="credentials-warning">
                  <span className="warning-icon">
                    ▲
                  </span>

                  <span>
                    Credentials are recommended
                  </span>
                </div>

              </div>

              {/* Repository URL */}
              <div className="repository-field">

                <label>
                  Repository HTTPS URL <span>*</span>
                </label>

                <div className="repository-url-row">

                  <input
                    type="text"
                    className={`repository-url-input ${
                      validationState === "success"
                        ? "repository-url-success"
                        : validationState === "rejected"
                          ? "repository-url-rejected"
                        : ""
                    }`}
                    value={repositoryUrl}
                    onChange={(event) => {
                      setRepositoryUrl(event.target.value);
                      setValidationState("idle");
                      setValidationMessage("");
                      setRepository(null);
                      setBranchOptions([]);
                      setSelectedBranch("");
                    }}
                  />

                  <button
                    type="button"
                    className={`validate-button ${
                      validationState === "validating"
                        ? "validate-button-validating"
                        : validationState === "success"
                          ? "validate-button-success"
                          : validationState === "rejected"
                            ? "validate-button-rejected"
                            : ""
                    }`}
                    onClick={handleValidateRepository}
                    disabled={!repositoryUrl.trim() || validationState === "validating"}
                  >
                    {validationState === "validating" && (
                      <Loader2 size={14} className="validate-spinner" />
                    )}

                    {validationState === "success" && (
                      <Check size={14} />
                    )}
                    {validationState === "rejected" && (
                      <X size={14} />
                    )}

                    <span>
                      {validationState === "success"
                        ? "Validated"
                        : validationState === "rejected"
                          ? "Rejected"
                          : validationState === "validating"
                            ? "Validating"
                            : "Validate"}
                    </span>
                  </button>

                </div>

                {validationState === "success" && (
                  <>
                    <div className="repository-validation-success">
                      <CircleCheck size={14} />
                      <span>
                        {validationMessage}
                      </span>
                    </div>

                    <div className="repository-default-behaviors">
                      <div className="default-behaviors-title">
                        <Settings size={14} />
                        <span>Default Behaviors</span>
                      </div>

                      <div className="default-behavior-item">
                        <Check size={14} />
                        <span>Discover branches (All branches)</span>
                      </div>

                      <div className="default-behavior-item">
                        <Check size={14} />
                        <span>Discover pull requests from origin</span>
                      </div>
                    </div>
                  </>
                )}

                {validationState === "rejected" && (
                  <div className="repository-validation-rejected" role="alert">
                    <CircleX size={14} />
                    <span>{validationMessage}</span>
                  </div>
                )}

              </div>

            </div>

          </section>
        )}

        {/* =================================================
            STEP 3 — TRIGGERS
        ================================================= */}
        {currentStep === 3 && (
          <section className="trigger-config-card">

            <div className="config-card-heading">

              <div className="config-step-number">
                3
              </div>

              <div>
                <h2>
                  Triggers
                </h2>

                <p>
                  Define event-based triggers to automate workflows,
                  deployments, and notifications.
                </p>
              </div>

            </div>

            <div className="trigger-branch-field repository-field">
              <label htmlFor="trigger-branch">Branch</label>
              <div className="select-field">
                <select
                  id="trigger-branch"
                  value={selectedBranch}
                  disabled={isLoadingBranches || !repository?.id}
                  onChange={(event) => setSelectedBranch(event.target.value)}
                  style={{
                    width: "100%",
                    height: "100%",
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: selectedBranch ? "#172033" : "#8292a7",
                    font: "inherit",
                    appearance: "none",
                    cursor: "pointer",
                    paddingRight: 28,
                  }}
                >
                  <option value="" disabled>
                    {isLoadingBranches ? "Loading branches..." : "Select branch"}
                  </option>
                  {branchOptions.map((branch) => <option key={branch} value={branch}>{branch}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
            </div>

            <div className="trigger-inner-card">

              <div className="trigger-type-label">
                Trigger Type <span>*</span>
              </div>

              <div className="trigger-type-list">
                {(triggerOptions?.trigger_types ?? []).map((triggerType) => {
                  const presentation = triggerPresentation[triggerType];
                  const TriggerIcon = presentation.icon;
                  return (
                    <button
                      key={triggerType}
                      type="button"
                      className={`trigger-type-option ${selectedTrigger === triggerType ? "selected" : ""}`}
                      onClick={() => setSelectedTrigger(triggerType)}
                    >
                      <TriggerIcon size={18} />
                      <div>
                        <strong>{presentation.label}</strong>
                        <span>{presentation.description}</span>
                      </div>
                      {selectedTrigger === triggerType && <Check size={16} className="trigger-selected-check" />}
                    </button>
                  );
                })}
              </div>

              {(selectedTrigger === "push" || selectedTrigger === "pull_request") && (
                <div className="webhook-config-card">

                  <div className="webhook-heading">

                    <div className="webhook-heading-icon">
                      <Globe size={23} />
                    </div>

                    <div>
                      <h3>GitHub Webhook Delivery</h3>
                      <p>
                        GitHub delivers the selected push or pull-request event to the pipeline webhook endpoint.
                      </p>
                    </div>

                    <div className="webhook-toggle-row">
                      <button
                        type="button"
                        className={`webhook-toggle ${
                          webhookEnabled ? "enabled" : ""
                        }`}
                        onClick={() =>
                          setWebhookEnabled(!webhookEnabled)
                        }
                        aria-label="Toggle webhook"
                      >
                        <span />
                      </button>

                      <strong>
                        {webhookEnabled ? "Enabled" : "Disabled"}
                      </strong>
                    </div>

                  </div>

                  <div className="webhook-divider" />

                  <div className="webhook-field">
                    <label>GitHub Payload Endpoint</label>
                    <code>/api/v1/webhooks/github/{pipelineId}</code>
                    <small>Use the public backend origin plus this path in the GitHub repository webhook settings.</small>
                  </div>

                  <div className="webhook-field">
                    <label>
                      GitHub Webhook Secret <span>*</span>
                    </label>

                    <div className="webhook-input-action">
                      <div className="webhook-secret-input">
                        <input
                          type={showSecretToken ? "text" : "password"}
                          value={secretToken}
                          placeholder="••••••••••••••••••••••••"
                          onChange={(event) =>
                            setSecretToken(event.target.value)
                          }
                        />

                        <button
                          type="button"
                          className="webhook-eye-button"
                          onClick={() =>
                            setShowSecretToken(!showSecretToken)
                          }
                          aria-label="Show secret token"
                        >
                          {showSecretToken ? "●" : "○"}
                        </button>
                      </div>

                      <button
                        type="button"
                        className="webhook-secondary-button"
                        onClick={() => setSecretToken(generateWebhookSecret())}
                      >
                        Generate
                      </button>
                    </div>

                    <small>
                      Use a secret token to verify the webhook request.
                    </small>
                  </div>

                  <div className="webhook-field">
                    <label>
                      Content Type
                    </label>

                    <div className="webhook-select">
                      <select
                        value={selectedContentType}
                        onChange={(event) => setSelectedContentType(event.target.value)}
                        style={{ flex: 1, minWidth: 0, border: 0, outline: 0, appearance: "none", background: "transparent", color: "inherit", font: "inherit" }}
                      >
                        {(triggerOptions?.content_types ?? []).map((contentType) => <option key={contentType} value={contentType}>{contentType}</option>)}
                      </select>
                      <ChevronDown size={17} />
                    </div>

                    <small>
                      The content type expected in the webhook payload.
                    </small>
                  </div>

                  <div className="payload-title">
                    <span>&lt;/&gt;</span>
                    Payload Example
                  </div>

                  <div className="payload-example">
                    <button
                      type="button"
                      className="payload-copy-button"
                      onClick={() =>
                        navigator.clipboard?.writeText(
`{
  "event": "push",
  "repository": "zeebra/backend-service",
  "ref": "refs/heads/<branch-name>",
  "commit": "a1b2c3d4e5f6",
  "sender": "developer@example.com"
}`
                        )
                      }
                    >
                      <Check size={13} />
                      Copy
                    </button>

                    <pre>{`{
  "event": "push",
  "repository": "zeebra/backend-service",
  "ref": "refs/heads/<branch-name>",
  "commit": "a1b2c3d4e5f6",
  "sender": "developer@example.com"
}`}</pre>
                  </div>

                </div>
              )}

              {selectedTrigger === "manual" && (
                <div className="trigger-placeholder-card">
                  <strong>{triggerPresentation[selectedTrigger].label} Trigger</strong>
                  <p>
                    Configure the {triggerPresentation[selectedTrigger].label.toLowerCase()} trigger
                    settings here.
                  </p>
                </div>
              )}

            </div>

          </section>
        )}

        {/* =================================================
            ACTION BUTTONS
        ================================================= */}
        <div className="pipeline-config-actions">

          <button
            type="button"
            className="pipeline-cancel-button"
            onClick={handleCancel}
          >
            Cancel
          </button>

          <button
            type="button"
            className="pipeline-save-button"
            onClick={handleSaveAndNext}
            disabled={isSaving || (currentStep === 1 && (!componentOptions || !framework))}
          >
            <span>
              {isSaving
                ? "Saving..."
                : currentStep === 3
                ? "Save and create CI pipeline"
                : "Save and Next"}
            </span>

            <ArrowRight size={17} />
          </button>

        </div>

        {apiError && currentStep >= 2 && (
          <p role="alert" className="pipeline-api-error">{apiError}</p>
        )}

      </main>

      {/* =====================================================
          ADD CREDENTIALS MODAL
      ===================================================== */}
      {credentialsModalOpen && (
        <div
          className="credentials-modal-overlay"
          onClick={() =>
            setCredentialsModalOpen(false)
          }
        >

          <div
            className="credentials-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="credentials-modal-header">

              <h2>
                Add Credentials
              </h2>

              <button
                type="button"
                className="credentials-modal-close"
                onClick={() =>
                  setCredentialsModalOpen(false)
                }
              >
                <X size={18} />
              </button>

            </div>

            <p className="credentials-modal-subtitle">
              Select a type of credential
            </p>

            <div className="credential-type-list">

              {/* Username with password */}
              <button
                type="button"
                className={`credential-type-option ${
                  selectedCredentialType ===
                  "Username with password"
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  handleSelectCredentialType(
                    "Username with password"
                  )
                }
              >

                <div className="credential-type-icon">
                  <Settings size={20} />
                </div>

                <div className="credential-type-content">

                  <strong>
                    Username with password
                  </strong>

                  <p>
                    Commonly used for authentication
                    to services like Git, APIs,
                    or registries.
                  </p>

                </div>

              </button>

              {/* GitHub App */}
              <button
                type="button"
                className={`credential-type-option ${
                  selectedCredentialType ===
                  "GitHub App"
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  setSelectedCredentialType(
                    "GitHub App"
                  )
                }
              >

                <div className="credential-type-icon">
                  <GitBranch size={20} />
                </div>

                <div className="credential-type-content">

                  <strong>
                    GitHub App
                  </strong>

                </div>

              </button>

              {/* Secret text */}
              <button
                type="button"
                className={`credential-type-option ${
                  selectedCredentialType ===
                  "Secret text"
                    ? "selected"
                    : ""
                }`}
                onClick={() =>
                  handleSelectCredentialType(
                    "Secret text"
                  )
                }
              >

                <div className="credential-type-icon">
                  <Settings size={20} />
                </div>

                <div className="credential-type-content">

                  <strong>
                    Secret text
                  </strong>

                </div>

              </button>

            </div>

            <div className="credentials-modal-actions">

              <button
                type="button"
                className="modal-cancel-button"
                onClick={() =>
                  setCredentialsModalOpen(false)
                }
              >
                Cancel
              </button>

              <button
                type="button"
                className="modal-next-button"
                onClick={() => {
                  if (
                    selectedCredentialType === "Username with password" ||
                    selectedCredentialType === "Secret text"
                  ) {
                    setCredentialsModalOpen(false);
                    setCredentialFormOpen(true);
                  }
                }}
              >
                Next
              </button>

            </div>

          </div>

        </div>
      )}

      {/* =====================================================
          USERNAME WITH PASSWORD MODAL
      ===================================================== */}
      {credentialFormOpen &&
        selectedCredentialType === "Username with password" && (
          <div
            className="credentials-modal-overlay"
            onClick={() => setCredentialFormOpen(false)}
          >
            <div
              className="credential-detail-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="credential-detail-header">
                <button
                  type="button"
                  className="credential-detail-back"
                  onClick={() => {
                    setCredentialFormOpen(false);
                    setCredentialsModalOpen(true);
                  }}
                >
                  <ArrowRight size={18} className="back-arrow" />
                </button>

                <h2>Add Username with password</h2>

                <button
                  type="button"
                  className="credentials-modal-close"
                  onClick={() => setCredentialFormOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="credential-detail-form">
                <label>
                  Scope <span className="field-help">?</span>
                </label>

                <div className="credential-detail-select">
                  <span>
                    Global (Jenkins, nodes, items, all child items, etc)
                  </span>
                  <ChevronDown size={17} />
                </div>

                <label>
                  Username
                </label>

                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />

                <p className="credential-info-link">
                  Blank username; did you mean to use secret text credentials instead?
                </p>

                <label className="secret-checkbox-row">
                  <input
                    type="checkbox"
                    checked={usernameIsSecret}
                    onChange={(event) => setUsernameIsSecret(event.target.checked)}
                  />
                  <span>Treat username as secret</span>
                  <span className="field-help">?</span>
                </label>

                <label>
                  Password
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />

                <label>
                  ID <span className="field-help">?</span>
                </label>

                <input
                  type="text"
                  value={credentialId}
                  onChange={(event) => setCredentialId(event.target.value)}
                />

                <label>
                  Description <span className="field-help">?</span>
                </label>

                <input
                  type="text"
                  value={credentialDescription}
                  onChange={(event) =>
                    setCredentialDescription(event.target.value)
                  }
                />

                <button
                  type="button"
                  className="credential-create-button"
                  onClick={handleCreateCredential}
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}

      {/* =====================================================
          SECRET TEXT MODAL
      ===================================================== */}
      {credentialFormOpen &&
        selectedCredentialType === "Secret text" && (
          <div
            className="credentials-modal-overlay"
            onClick={() => setCredentialFormOpen(false)}
          >
            <div
              className="credential-detail-modal secret-text-modal"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="credential-detail-header">
                <button
                  type="button"
                  className="credential-detail-back"
                  onClick={() => {
                    setCredentialFormOpen(false);
                    setCredentialsModalOpen(true);
                  }}
                >
                  <ArrowRight size={18} className="back-arrow" />
                </button>

                <h2>Add Secret text</h2>

                <button
                  type="button"
                  className="credentials-modal-close"
                  onClick={() => setCredentialFormOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="credential-detail-form">
                <label>
                  Scope <span className="field-help">?</span>
                </label>

                <div className="credential-detail-select">
                  <span>
                    Global (Jenkins, nodes, items, all child items, etc)
                  </span>
                  <ChevronDown size={17} />
                </div>

                <label>
                  Secret
                </label>

                <input
                  type="password"
                  value={secretText}
                  onChange={(event) => setSecretText(event.target.value)}
                />

                <label>
                  ID <span className="field-help">?</span>
                </label>

                <input
                  type="text"
                  value={credentialId}
                  onChange={(event) => setCredentialId(event.target.value)}
                />

                <label>
                  Description <span className="field-help">?</span>
                </label>

                <input
                  type="text"
                  value={credentialDescription}
                  onChange={(event) =>
                    setCredentialDescription(event.target.value)
                  }
                />

                <div className="credential-detail-divider" />

                <button
                  type="button"
                  className="credential-create-button"
                  onClick={handleCreateCredential}
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}

    </div>
  );
};

export default PipelineConfiguration;
