import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Clock3,
  Database,
  Globe,
  GitBranch,
  Loader2,
  Package,
  Settings,
  Zap,
  X,
} from "lucide-react";

import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import "./PipelineConfiguration.css";

type PipelineStep = 1 | 2 | 3;

const PipelineConfiguration = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [currentStep, setCurrentStep] =
    useState<PipelineStep>(1);

  const [credentialsOpen, setCredentialsOpen] =
    useState(false);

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

  const [username, setUsername] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [credentialId, setCredentialId] =
    useState("");

  const [credentialDescription, setCredentialDescription] =
    useState("");

  const [secretText, setSecretText] =
    useState("");

  const [selectedTrigger, setSelectedTrigger] =
    useState<"Push" | "Pull Request" | "Webhook" | "Manual" | "Schedule">(
      "Webhook"
    );

  const [webhookEnabled, setWebhookEnabled] =
    useState(true);

  const [webhookName, setWebhookName] =
    useState("github-webhook");

  const [secretToken, setSecretToken] =
    useState("••••••••••••••••••••••••");

  const [showSecretToken, setShowSecretToken] =
    useState(false);

  const handleSaveAndNext = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      setCurrentStep(3);
      return;
    }
  };

  const handleCancel = () => {
    navigate("/devops/projects");
  };

  const handleCredentialAdd = () => {
    setCredentialsOpen(false);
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
    if (selectedCredentialType === "Username with password") {
      setRepositoryCredential(
        credentialId.trim()
          ? `${credentialId} (Personal Access Token)`
          : username.trim()
            ? `${username} (Personal Access Token)`
            : "github-bot-token (Personal Access Token)"
      );
    } else {
      setRepositoryCredential(
        credentialId.trim()
          ? credentialId
          : "repository-secret"
      );
    }

    setCredentialFormOpen(false);
  };

  const handleValidateRepository = () => {
    if (!repositoryUrl.trim()) {
      return;
    }

    setValidationState("validating");

    window.setTimeout(() => {
      setValidationState("success");
    }, 1200);
  };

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
          <span>Configure</span>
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
                Created 18 Dec, 2026 • 03:20 PM
              </span>
            </div>

            <span className="pipeline-more">
              •••
            </span>

          </div>

          <h2>Backend</h2>

          <p>
            Optimizing synthetic data generation queries
            for model training acceleration.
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
                  <span>Backend</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Language <span>*</span>
                </label>

                <div className="select-field">
                  <Globe size={17} />
                  <span>Python</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Framework <span>*</span>
                </label>

                <div className="select-field">
                  <Zap size={17} />
                  <span>FastAPI</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Artifact Type <span>*</span>
                </label>

                <div className="select-field">
                  <Package size={17} />
                  <span>OCI Container</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Database <span>*</span>
                </label>

                <div className="select-field">
                  <Database size={17} />
                  <span>PostgreSQL</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field">
                <label>
                  Migration Tool <span>*</span>
                </label>

                <div className="select-field">
                  <Settings size={17} />
                  <span>Alembic</span>
                  <ChevronDown size={17} />
                </div>
              </div>

              <div className="component-field full-width">
                <label>
                  Delivery Target <span>*</span>
                </label>

                <div className="select-field">
                  <CircleCheck size={17} />
                  <span>Kubernetes</span>
                  <ChevronDown size={17} />
                </div>
              </div>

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
                    onClick={() =>
                      setCredentialsOpen(!credentialsOpen)
                    }
                  >
                    + Add
                  </button>

                  {/* Credentials dropdown */}
                  {credentialsOpen && (
                    <div className="credentials-dropdown">

                      <div className="credentials-breadcrumb">
                        wms » Folder
                      </div>

                      <button
                        type="button"
                        className="credential-option"
                        onClick={handleCredentialAdd}
                      >
                        <div className="credential-option-icon">
                          <Globe size={18} />
                        </div>

                        <div>
                          <strong>
                            Global
                          </strong>

                          <p>
                            Credentials that should be
                            available everywhere.
                          </p>
                        </div>
                      </button>

                      <div className="credential-section-title">
                        System
                      </div>

                      <button
                        type="button"
                        className="credential-option"
                        onClick={handleCredentialAdd}
                      >
                        <div className="credential-option-icon">
                          <Globe size={18} />
                        </div>

                        <div>
                          <strong>
                            Global
                          </strong>

                          <p>
                            Credentials that should be
                            available everywhere.
                          </p>
                        </div>
                      </button>

                    </div>
                  )}

                </div>

                <button
                  type="button"
                  className={`repository-select credentials-select ${
                    credentialsOpen
                      ? "credentials-select-open"
                      : ""
                  }`}
                  onClick={() =>
                    setCredentialsOpen(!credentialsOpen)
                  }
                >
                  <span className={repositoryCredential ? "credential-selected-value" : ""}>
                    {repositoryCredential || "none"}
                  </span>

                  <ChevronDown size={17} />
                </button>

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

            <div className="trigger-inner-card">

              <div className="trigger-type-label">
                Trigger Type <span>*</span>
              </div>

              <div className="trigger-type-list">

                <button
                  type="button"
                  className={`trigger-type-option ${
                    selectedTrigger === "Push"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => setSelectedTrigger("Push")}
                >
                  <GitBranch size={18} />
                  <div>
                    <strong>Push</strong>
                    <span>Trigger on code push</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`trigger-type-option ${
                    selectedTrigger === "Pull Request"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() =>
                    setSelectedTrigger("Pull Request")
                  }
                >
                  <GitBranch size={18} />
                  <div>
                    <strong>Pull Request</strong>
                    <span>Trigger on PR events</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`trigger-type-option ${
                    selectedTrigger === "Webhook"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => setSelectedTrigger("Webhook")}
                >
                  <Globe size={18} />
                  <div>
                    <strong>Webhook</strong>
                    <span>Trigger via HTTP</span>
                  </div>

                  {selectedTrigger === "Webhook" && (
                    <Check size={16} className="trigger-selected-check" />
                  )}
                </button>

                <button
                  type="button"
                  className={`trigger-type-option ${
                    selectedTrigger === "Manual"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => setSelectedTrigger("Manual")}
                >
                  <ArrowRight size={18} />
                  <div>
                    <strong>Manual</strong>
                    <span>Trigger manually</span>
                  </div>
                </button>

                <button
                  type="button"
                  className={`trigger-type-option ${
                    selectedTrigger === "Schedule"
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => setSelectedTrigger("Schedule")}
                >
                  <Clock3 size={18} />
                  <div>
                    <strong>Schedule</strong>
                    <span>Trigger on a schedule</span>
                  </div>
                </button>

              </div>

              {selectedTrigger === "Webhook" && (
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
                        readOnly
                        value="https://cicd.zeebra.company/api/webhooks/pipeline/abc123def456"
                      />

                      <button
                        type="button"
                        className="webhook-secondary-button"
                        onClick={() =>
                          navigator.clipboard?.writeText(
                            "https://cicd.zeebra.company/api/webhooks/pipeline/abc123def456"
                          )
                        }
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
                          type="text"
                          value={
                            showSecretToken
                              ? "github-webhook-secret-token"
                              : secretToken
                          }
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
                      <span>application/json</span>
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
  "ref": "refs/heads/main",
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
  "ref": "refs/heads/main",
  "commit": "a1b2c3d4e5f6",
  "sender": "developer@example.com"
}`}</pre>
                  </div>

                </div>
              )}

              {selectedTrigger !== "Webhook" && (
                <div className="trigger-placeholder-card">
                  <strong>{selectedTrigger} Trigger</strong>
                  <p>
                    Configure the {selectedTrigger.toLowerCase()} trigger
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
          >
            <span>
              {currentStep === 3
                ? "Save and Continue"
                : "Save and Next"}
            </span>

            <ArrowRight size={17} />
          </button>

        </div>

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
                  <input type="checkbox" />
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