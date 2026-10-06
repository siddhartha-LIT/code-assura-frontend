import {
  ArrowRight,
  CalendarDays,
  Cloud,
  Cpu,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  Database,
  Globe,
  GitBranch,
  GitPullRequest,
  Layers,
  Loader2,
  Package,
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
} from "../../../api/types";

import "./PipelineConfiguration.css";

type PipelineStep = 1 | 2 | 3;

const triggerPresentation: Record<TriggerType, { label: string; description: string; icon: LucideIcon }> = {
  push: { label: "Push", description: "Trigger on code push", icon: GitBranch },
  pull_request: { label: "Pull Request", description: "Trigger on PR events", icon: GitPullRequest },
  webhook: { label: "Webhook", description: "Trigger via HTTP", icon: Globe },
  manual: { label: "Manual", description: "Trigger manually", icon: ArrowRight },
  schedule: { label: "Schedule", description: "Trigger on a schedule", icon: Clock3 },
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
}: {
  projectId?: string;
}) => {
  const navigate = useNavigate();

  type CdStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;
  type Strategy = "Zero-Downtime" | "Blue-Green" | "Canary" | "A/B Traffic Split";

  const [cdStep, setCdStep] = useState<CdStep>(1);
  const [deploymentTarget, setDeploymentTarget] = useState("Azure Container Apps");
  const [cloudProvider, setCloudProvider] = useState("Microsoft Azure");
  const [deploymentMethod, setDeploymentMethod] = useState("Native / Managed");
  const [revisionMode, setRevisionMode] = useState("Single Revision");
  const [trafficStrategy, setTrafficStrategy] = useState("Latest Revision");
  const [environmentFlow, setEnvironmentFlow] = useState("DEV → QA → UAT → PROD");

  const [azureConnection, setAzureConnection] = useState("lit-production");
  const [authenticationMethod, setAuthenticationMethod] = useState("");
  const [subscription, setSubscription] = useState("LIT-Production");
  const [resourceGroup, setResourceGroup] = useState("rg-platform");
  const [containerAppsEnvironment, setContainerAppsEnvironment] = useState("cae-platform");
  const [environmentRegion, setEnvironmentRegion] = useState("East US");
  const [containerAppBaseName, setContainerAppBaseName] = useState("backend-api");
  const [azureValidated, setAzureValidated] = useState(true);

  // Cloud authentication modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [showClientSecret, setShowClientSecret] = useState(false);

  const [servicePrincipalConfig, setServicePrincipalConfig] = useState({
    connectionName: "lit-production-sp",
    tenantId: "72f988bf-86f1-41af-91ab-2d7cd011db47",
    clientId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    clientSecret: "••••••••••••••••••••••",
    subscriptionId: "a12b3c4d-5678-90ab-cdef-1234567890ab",
    resourceGroup: "rg-platform",
    description:
      "Service principal connection for backend pipeline using LohiyaAI platform",
  });

  const [managedIdentityConfig, setManagedIdentityConfig] = useState({
    connectionName: "lit-production-mi",
    identityType: "User Assigned",
    subscriptionId: "a12b3c4d-5678-90ab-cdef-1234567890ab",
    resourceGroup: "rg-platform",
    managedIdentity: "lohiyai-deploy-mi",
    description:
      "Managed identity for backend pipeline using LohiyaAI platform",
  });

  const [oidcConfig, setOidcConfig] = useState({
    connectionName: "lit-production-oidc",
    tenantId: "72f988bf-86f1-41af-91ab-2d7cd011db47",
    clientId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    subscriptionId: "a12b3c4d-5678-90ab-cdef-1234567890ab",
    resourceGroup: "rg-platform",
    issuerUrl: "https://oidc.lohiyai.com",
    subjectIdentifier: "platform:project:backend-pipeline",
    audience: "api://AzureADTokenExchange",
    description:
      "OIDC connection for backend pipeline using LohiyaAI platform",
  });

  const [managedIdentityResolved, setManagedIdentityResolved] =
    useState(true);
  const [oidcFederationVerified, setOidcFederationVerified] =
    useState(true);

  const [managedIdentity, setManagedIdentity] = useState("backend-containerapp-mi");
  const [ingress, setIngress] = useState("Enabled");
  const [targetPort, setTargetPort] = useState("8080");
  const [minReplicas, setMinReplicas] = useState("1");
  const [maxReplicas, setMaxReplicas] = useState("5");
  const [runtimeTrafficStrategy, setRuntimeTrafficStrategy] = useState("Latest Revision");
  const [livenessProbePath, setLivenessProbePath] = useState("/healthz");
  const [readinessProbePath, setReadinessProbePath] = useState("/ready");
  const [probeTimeout, setProbeTimeout] = useState("3");

  const [registryIdentity, setRegistryIdentity] = useState("backend-containerapp-mi");
  const [registryIngress, setRegistryIngress] = useState("Enabled");
  const [registryTargetPort, setRegistryTargetPort] = useState("8080");
  const [registryMinReplicas, setRegistryMinReplicas] = useState("1");
  const [registryTrafficStrategy, setRegistryTrafficStrategy] = useState("Latest Revision");
  const [ciPushAccess, setCiPushAccess] = useState(true);
  const [containerPullAccess, setContainerPullAccess] = useState(true);
  const [registryValidated, setRegistryValidated] = useState(false);

  const [environmentMapping, setEnvironmentMapping] = useState({
    dev: "backend-api-dev",
    qa: "backend-api-qa",
    uat: "backend-api-uat",
    prod: "backend-api-prod",
  });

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

  const cdSteps = [
    { number: 1, title: "Deployment", subtitle: "Target", icon: Target },
    { number: 2, title: "Cloud", subtitle: "Configuration", icon: Cloud },
    { number: 3, title: "Runtime &", subtitle: "Networking", icon: Layers },
    { number: 4, title: "Container", subtitle: "Registry", icon: Cpu },
    { number: 5, title: "Environment", subtitle: "Mapping", icon: Database },
    { number: 6, title: "Promotion", subtitle: "Policy", icon: GitBranch },
    { number: 7, title: "Deployment", subtitle: "Strategy", icon: Cloud },
  ] as const;

  const handleCdSaveAndNext = () => {
    if (cdStep < 7) {
      setCdStep((previousStep) => (previousStep + 1) as CdStep);
      return;
    }

    // CD configuration is complete.
    // Return to the current project's Pipelines / Project Details page.
    navigate(`/devops/projects/${projectId}`);
  };

  const handleCdBack = () => {
    if (cdStep > 1) {
      setCdStep((previousStep) => (previousStep - 1) as CdStep);
      return;
    }

    navigate("/devops/projects");
  };

  const handleAuthenticationMethodChange = (value: string) => {
    setAuthenticationMethod(value);
    setShowClientSecret(false);
    setAuthModalOpen(true);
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

    if (strategy === "Zero-Downtime") {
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
              Zero-Downtime Deployment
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

    if (strategy === "Blue-Green") {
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
                <h3 style={{ margin: "0 0 12px", fontSize: 14 }}>Blue-Green Strategy Configuration</h3>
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
          onClick={() => navigate(`/devops/projects/${projectId ?? ""}/configure?mode=ci`)}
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

        <button type="button" className="pipeline-config-nav-item">
          <Clock3 size={18} />
          <span>Integrations</span>
        </button>

        <button type="button" className="pipeline-config-nav-item">
          <Clock3 size={18} />
          <span>Build History</span>
        </button>
      </aside>

      <main className="pipeline-config-main">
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
                    className={`pipeline-step-line ${isCompleted ? "active" : ""}`}
                    style={{ flex: 1, width: "auto", minWidth: 10 }}
                  />
                )}
              </div>
            );
          })}
        </div>

        <section className="pipeline-summary-card">
          <div className="pipeline-summary-top">
            <div className="pipeline-created">
              <CalendarDays size={14} />
              <span>Created 18 Dec, 2026 • 03:20 PM</span>
            </div>
            <span className="pipeline-more">•••</span>
          </div>
          <h2>Backend</h2>
          <p>Containerized backend application with FastAPI, ready for automated deployment.</p>
        </section>

        {cdStep === 1 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">1</div>
              <div>
                <h2>Deployment Target</h2>
                <p>Choose your deployment target, cloud provider and deployment strategy.</p>
              </div>
            </div>

            <div className="component-fields">
              {field("Delivery Target", renderSelect(deploymentTarget, setDeploymentTarget, ["Azure Container Apps", "Azure Kubernetes Service", "Kubernetes"]))}
              {field("Cloud Provider", renderSelect(cloudProvider, setCloudProvider, ["Microsoft Azure", "Amazon Web Services", "Google Cloud"]))}
              {field("Deployment Method", renderSelect(deploymentMethod, setDeploymentMethod, ["Native / Managed", "Container Deployment"]))}
              {field("Revision Mode", renderSelect(revisionMode, setRevisionMode, ["Single Revision", "Multiple Revision"]))}
              {field("Traffic Strategy", renderSelect(trafficStrategy, setTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"]))}
              {field("Environment Flow", renderSelect(environmentFlow, setEnvironmentFlow, ["DEV → QA → UAT → PROD", "DEV → QA → PROD", "DEV → UAT → PROD"]))}
            </div>
          </section>
        )}

        {cdStep === 2 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">2</div>
              <div>
                <h2>Azure Configuration</h2>
                <p>Connect and configure your Azure account, authentication, and Container Apps environment.</p>
              </div>
            </div>

            <div className="component-fields">
              {field("Azure Connection", renderSelect(azureConnection, setAzureConnection, ["lit-production", "lit-staging", "lit-development"]))}
              {field(
                "Authentication Method",
                renderSelect(
                  authenticationMethod,
                  handleAuthenticationMethodChange,
                  [
                    "Service Principal",
                    "Managed Identity",
                    "Workload Identity / OIDC",
                  ]
                )
              )}
              {field("Subscription", renderSelect(subscription, setSubscription, ["LIT-Production", "LIT-Staging"]))}
              {field("Resource Group", renderSelect(resourceGroup, setResourceGroup, ["rg-platform", "rg-production", "rg-staging"]))}
              {field("Container Apps Environment", renderSelect(containerAppsEnvironment, setContainerAppsEnvironment, ["cae-platform", "cae-production"]))}
              {field("Environment Region", renderSelect(environmentRegion, setEnvironmentRegion, ["East US", "West US", "Central US"]))}
              <div className="component-field full-width">
                <label>Container App Base Name <span>*</span></label>
                {renderInput(containerAppBaseName, setContainerAppBaseName)}
                <small style={{ color: "#71839b", marginTop: 5 }}>Used as base name for environment deployments.</small>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginTop: 14 }}>
              <div>
                <button type="button" className="validate-button" onClick={() => setAzureValidated(true)} style={{ opacity: 1 }}>
                  Validate Azure Connection
                </button>
                <div style={{ marginTop: 7, color: "#11a76a", fontSize: 12, fontWeight: 600 }}>
                  ✓ {azureValidated ? "Connected to Microsoft Azure" : "Connection not validated"}
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-end" }}>
                {infoBox("Container Apps target is ready for configuration.")}
              </div>
            </div>
          </section>
        )}

        {cdStep === 3 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">3</div>
              <div>
                <h2>Runtime &amp; Networking</h2>
                <p>Configure identity, networking and runtime settings for your container app.</p>
              </div>
            </div>
            <div className="component-fields">
              {field("Managed Identity", renderSelect(managedIdentity, setManagedIdentity, ["backend-containerapp-mi", "platform-managed-mi"]))}
              {field("Ingress", renderSelect(ingress, setIngress, ["Enabled", "Disabled"]))}
              {field("Target Port", renderInput(targetPort, setTargetPort))}
              {field("Min Replicas", renderInput(minReplicas, setMinReplicas))}
              {field("Max Replicas", renderInput(maxReplicas, setMaxReplicas))}
              {field("Traffic Strategy", renderSelect(runtimeTrafficStrategy, setRuntimeTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"]))}
              {field("Liveness Probe Path", renderInput(livenessProbePath, setLivenessProbePath))}
              {field("Readiness Probe Path", renderInput(readinessProbePath, setReadinessProbePath))}
              {field("Probe Timeout (seconds)", renderInput(probeTimeout, setProbeTimeout))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button type="button" className="validate-button" onClick={() => setAzureValidated(true)}>Validate Azure Connection</button>
            </div>
            <div style={{ marginTop: 7, color: "#11a76a", fontSize: 12, fontWeight: 600 }}>✓ Connected to Microsoft Azure</div>
          </section>
        )}

        {cdStep === 4 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">4</div>
              <div>
                <h2>Container Registry</h2>
                <p>Configure your container registry for image storage and access.</p>
              </div>
            </div>
            <div className="component-fields">
              {field("Managed Identity", renderSelect(registryIdentity, setRegistryIdentity, ["backend-containerapp-mi", "platform-managed-mi"]))}
              {field("Ingress", renderSelect(registryIngress, setRegistryIngress, ["Enabled", "Disabled"]))}
              {field("Target Port", renderInput(registryTargetPort, setRegistryTargetPort))}
              <div className="component-field" />
              {field("Min Replicas", renderInput(registryMinReplicas, setRegistryMinReplicas))}
              {field("Traffic Strategy", renderSelect(registryTrafficStrategy, setRegistryTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"]))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 15, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Toggle checked={ciPushAccess} onChange={setCiPushAccess} /><span style={{ fontSize: 12 }}>CI Push Access</span></div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Toggle checked={containerPullAccess} onChange={setContainerPullAccess} /><span style={{ fontSize: 12 }}>Container App Pull Access</span></div>
              <button type="button" className="validate-button" onClick={() => setRegistryValidated(true)} style={{ marginLeft: "auto" }}>Validate Registry</button>
            </div>
            {registryValidated && <div style={{ marginTop: 8, color: "#11a76a", fontSize: 12, fontWeight: 600 }}>✓ Registry connection validated successfully.</div>}
          </section>
        )}

        {cdStep === 5 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">5</div>
              <div>
                <h2>Environment Mapping</h2>
                <p>Map your container app names for each environment.</p>
              </div>
            </div>
            <div className="component-fields" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              {field("DEV", renderInput(environmentMapping.dev, (value) => setEnvironmentMapping((previous) => ({ ...previous, dev: value }))))}
              {field("QA", renderInput(environmentMapping.qa, (value) => setEnvironmentMapping((previous) => ({ ...previous, qa: value }))))}
              {field("UAT", renderInput(environmentMapping.uat, (value) => setEnvironmentMapping((previous) => ({ ...previous, uat: value }))))}
              {field("PROD", renderInput(environmentMapping.prod, (value) => setEnvironmentMapping((previous) => ({ ...previous, prod: value }))))}
            </div>
          </section>
        )}

        {cdStep === 6 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">6</div>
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
          </section>
        )}

        {cdStep === 7 && (
          <section className="component-config-card">
            <div className="config-card-heading">
              <div className="config-step-number">7</div>
              <div>
                <h2>Deployment Strategy</h2>
                <p>Select the deployment method and strategy. Strategy-specific options will appear after you make a selection.</p>
              </div>
            </div>

            <div className="component-fields">
              {field("Deployment Method", renderSelect(deploymentMethod, setDeploymentMethod, ["Native / Managed", "Container Deployment"]))}
              {field("Deployment Strategy", renderSelect(strategy, (value) => setStrategy(value as Strategy), ["", "Zero-Downtime", "Blue-Green", "Canary", "A/B Traffic Split"]))}
              {field("Revision Mode", renderSelect(strategyRevisionMode, setStrategyRevisionMode, ["Single Revision", "Multiple Revision"], !strategy))}
              {field("Traffic Strategy", renderSelect(strategyTrafficStrategy, setStrategyTrafficStrategy, ["Latest Revision", "Revision Cutover", "Weighted Traffic"], !strategy))}
            </div>

            {renderStrategyConfiguration()}
          </section>
        )}

        <div className="pipeline-config-actions">
          <button type="button" className="pipeline-cancel-button" onClick={handleCdBack}>
            {cdStep === 1 ? "Cancel" : "Back"}
          </button>
          <button type="button" className="pipeline-save-button" onClick={handleCdSaveAndNext}>
            <span>{cdStep === 7 ? "Save and Continue" : "Save and Next"}</span>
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
  const { projectId } = useParams();
  const [searchParams] = useSearchParams();
  const pipelineId = (location.state as { pipelineId?: string } | null)?.pipelineId;

  const configurationMode =
    searchParams.get("mode") || "ci";
  const isCdFlowEnabled = false;

  const [currentStep, setCurrentStep] =
    useState<PipelineStep>(1);

  const [componentOptions, setComponentOptions] = useState<ComponentOptions | null>(null);
  const [savedComponent, setSavedComponent] = useState<Component | null>(null);
  const [pipelineDetails, setPipelineDetails] = useState<Pipeline | null>(null);
  const [componentType, setComponentType] = useState<ComponentType>("backend");
  const [language, setLanguage] = useState<ComponentLanguage>("python");
  const [framework, setFramework] = useState<ComponentFramework | "">("");
  const [database, setDatabase] = useState<DatabaseType>("PostgreSQL");
  const [migrationTool, setMigrationTool] = useState<MigrationTool>("Alembic");
  const [languageVersion, setLanguageVersion] = useState("");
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
    useState<"idle" | "validating" | "success">("idle");

  const [selectedTrigger, setSelectedTrigger] = useState<TriggerType | "">("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [webhookEnabled, setWebhookEnabled] = useState(true);
  const [webhookName, setWebhookName] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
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
      })
      .catch((error: unknown) => {
        setApiError(error instanceof Error ? error.message : "Unable to load component options.");
      });
  }, []);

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
        setSavedComponent(components[0] ?? null);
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
      })
      .catch((error: unknown) => {
        if (active) setApiError(error instanceof Error ? error.message : "Unable to load repositories.");
      });

    return () => { active = false; };
  }, [pipelineId]);

  useEffect(() => {
    if (!repository) return;
    const credential = credentials.find((item) => item.id === repository.credential_id);
    if (credential) setRepositoryCredential(credential.credential_name);
  }, [credentials, repository]);

  useEffect(() => {
    if (configurationMode !== "ci" || currentStep !== 3 || !pipelineId || !repository?.id) return;
    let active = true;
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
  }, [configurationMode, currentStep, pipelineId, repository?.id]);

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
        const createdComponent = await api.createComponent({
          pipeline_id: pipelineId,
          component: componentType,
          language,
          framework,
          artifact_type: componentOptions.artifact_types[0],
          database,
          migration_tool: migrationTool,
          language_version: languageVersion,
        });
        setSavedComponent(createdComponent);
        setCurrentStep(2);
        return;
      }

      if (currentStep === 2) {
        if (!savedCredentialId && (!credentialId.trim() || !username.trim() || !password)) {
          throw new Error("Enter a credential name, GitHub username, and personal access token, or select an existing credential.");
        }
        if (!repositoryUrl.trim()) {
          throw new Error("Enter the GitHub repository HTTPS URL.");
        }

        let selectedCredentialId = savedCredentialId;
        if (!selectedCredentialId) {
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
          setRepositoryCredential(credential.id);
          setPassword("");
        }

        let connectedRepository = repository;
        if (!connectedRepository) {
          connectedRepository = await api.createRepository(pipelineId, {
            provider: "github",
            credential_id: selectedCredentialId,
            repository_url: repositoryUrl.trim(),
          });
          setRepository(connectedRepository);
          setRepositoryUrl(connectedRepository.repository_url);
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
        if (selectedTrigger === "webhook" && !webhookName.trim()) {
          throw new Error("Enter a name for the webhook.");
        }
        if (selectedTrigger === "webhook" && !webhookUrl.trim()) {
          throw new Error("Enter the webhook URL supplied by your external system.");
        }
        const createdTrigger = await api.createTrigger({
          pipeline_id: pipelineId,
          repository_id: repository.id,
          trigger_type: selectedTrigger,
          branch: selectedBranch,
          ...(selectedTrigger === "webhook" ? {
            webhook_name: webhookName.trim(),
            webhook_url: webhookUrl.trim(),
            secret_token: secretToken || null,
            content_type: selectedContentType || undefined,
            enabled: webhookEnabled,
          } : {}),
        });
        setPipelineTriggers((items) => [...items, createdTrigger]);
      }

      await api.publishConfig(pipelineId, {
        definition_mode: "STANDARD_TEMPLATE",
        schema_version: "1",
        configuration: {
          stages: [{
            id: "build",
            name: "Build",
            order: 1,
            depends_on: [],
            steps: [{
              id: "build",
              name: "Build",
              order: 1,
              operation: { type: "command", argv: ["echo", "Configure build steps"] },
            }],
          }],
        },
      });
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
    if (!repositoryUrl.trim()) {
      setApiError("Enter the GitHub repository HTTPS URL before validating.");
      return;
    }
    setApiError("");
    setValidationState("validating");
    try {
      const parsedUrl = new URL(repositoryUrl.trim());
      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "github.com" || parsedUrl.port || parsedUrl.search || parsedUrl.hash || !/^\/[^/]+\/[^/]+\/?$/.test(parsedUrl.pathname.replace(/\.git$/, ""))) {
        throw new Error("Use an https://github.com/owner/repository URL without query strings or fragments.");
      }
      setValidationState("success");
    } catch (error) {
      setValidationState("idle");
      setApiError(error instanceof Error ? error.message : "Unable to validate the repository.");
    }
  };

  if (configurationMode === "cd" && isCdFlowEnabled) {
    return <CDConfiguration projectId={projectId} />;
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

        {isCdFlowEnabled && (
          <button
            type="button"
            className="pipeline-config-nav-item"
            onClick={() =>
              navigate(
                `/devops/projects/${projectId ?? ""}/configure?mode=cd`
              )
            }
          >
            <Settings size={18} />
            <span>CD Configure</span>
          </button>
        )}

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
                      {(componentOptions?.components ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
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
                  Framework <span>*</span>
                </label>

                <div className="select-field">
                  <Zap size={17} />
                  <select value={framework} disabled={!componentOptions || !framework} onChange={(event) => setFramework(event.target.value as ComponentFramework)}>
                    {(componentOptions?.frameworks_by_component[componentType][language] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Artifact Type <span>*</span>
                </label>

                <div className="select-field">
                  <Package size={17} />
                  <span>{componentOptions?.artifact_types[0] ?? ""}</span>
                </div>
              </div>

              <div className="component-field">
                <label>
                  Database <span>*</span>
                </label>

                <div className="select-field">
                  <Database size={17} />
                  <select value={database} disabled={!componentOptions} onChange={(event) => setDatabase(event.target.value as DatabaseType)}>
                    {(componentOptions?.databases ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Migration Tool <span>*</span>
                </label>

                <div className="select-field">
                  <Settings size={17} />
                  <select value={migrationTool} disabled={!componentOptions} onChange={(event) => setMigrationTool(event.target.value as MigrationTool)}>
                    {(componentOptions?.migration_tools_by_language[language] ?? []).map((item) => <option key={item} value={item}>{item}</option>)}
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

              {apiError && <p role="alert" className="pipeline-api-error">{apiError}</p>}

            </div>

          </section>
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
                        : ""
                    }`}
                    value={repositoryUrl}
                    onChange={(event) => {
                      setRepositoryUrl(event.target.value);
                      setValidationState("idle");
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

                    <span>
                      Validate
                    </span>
                  </button>

                </div>

                {validationState === "success" && (
                  <>
                    <div className="repository-validation-success">
                      <CircleCheck size={14} />
                      <span>
                        Connection validated successfully. Repository accessible.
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

              {selectedTrigger === "webhook" && (
                <div className="webhook-config-card">

                  <div className="webhook-heading">

                    <div className="webhook-heading-icon">
                      <Globe size={23} />
                    </div>

                    <div>
                      <h3>Webhook Trigger</h3>
                      <p>
                        Trigger the pipeline using an HTTP POST request
                        from external systems.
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
                    <label>
                      Webhook Name <span>*</span>
                    </label>

                    <input
                      type="text"
                      value={webhookName}
                      onChange={(event) =>
                        setWebhookName(event.target.value)
                      }
                    />

                    <small>
                      A friendly name to identify this webhook.
                    </small>
                  </div>

                  <div className="webhook-field">
                    <label>
                      Webhook URL
                    </label>

                    <div className="webhook-input-action">
                      <input
                        type="text"
                        value={webhookUrl}
                        onChange={(event) => setWebhookUrl(event.target.value)}
                      />

                      <button
                        type="button"
                        className="webhook-secondary-button"
                        onClick={() => webhookUrl && void navigator.clipboard?.writeText(webhookUrl)}
                        disabled={!webhookUrl}
                      >
                        <Check size={14} />
                        Copy
                      </button>
                    </div>

                    <small>
                      Use this URL in your external system (e.g., GitHub,
                      GitLab, Jenkins, etc.) to trigger the pipeline.
                    </small>
                  </div>

                  <div className="webhook-field">
                    <label>
                      Secret Token (Optional)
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
                        onClick={() =>
                          setSecretToken(
                            Math.random()
                              .toString(36)
                              .slice(2, 28)
                          )
                        }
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

              {selectedTrigger && selectedTrigger !== "webhook" && (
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
