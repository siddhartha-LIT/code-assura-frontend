export type UUID = string;
export type ISODate = string;

export interface AccessRole {
  id: UUID; key: string; description: string; permissions: string[]; status: string;
}
export interface AccessTeam { id: UUID; name: string; status: string }
export interface AccessGrant {
  id: UUID; role_id: UUID; user_id: UUID | null; team_id: UUID | null;
  project_id: UUID | null; component_id: UUID | null; environment: string | null;
  expires_at: ISODate | null; revoked_at: ISODate | null;
}
export interface AccessGrantWrite {
  role_id: UUID; user_id?: UUID | null; team_id?: UUID | null;
  project_id?: UUID | null; component_id?: UUID | null;
  environment?: string | null; expires_at?: ISODate | null;
}

export interface IdentityOverview {
  id: UUID; slug: string; display_name: string; status: string;
  active_members: number; pending_invitations: number;
}
export interface IdentityMember {
  id: UUID; user_id: UUID; email: string | null; display_name: string | null;
  role: string; status: string; last_login_at: ISODate | null;
}
export interface IdentityWorkspace {
  id: UUID; display_name: string; slug: string; role: string;
}
export interface IdentityWorkspaceList {
  items: IdentityWorkspace[]; pending: boolean;
}
export interface IdentityClaim {
  id: UUID; issuer: string; subject: string; email: string | null;
  display_name: string | null; status: string; created_at: ISODate;
}
export interface IdentityClaimDecision {
  status: string; invitation_id: UUID | null; delivery_token: string | null;
  delivery: "MANUAL_REQUIRED" | null;
}
export interface IdentityInvitation {
  id: UUID; organization_id: UUID; normalized_email: string;
  bound_issuer: string; bound_subject: string; role: string; status: string;
  created_at: ISODate; expires_at: ISODate;
  accepted_at: ISODate | null; revoked_at: ISODate | null;
}
export interface IdentityAuditEvent {
  id: UUID; action: string; resource_type: string; resource_id: string | null;
  decision: string; occurred_at: ISODate; correlation_id: string | null;
}
export interface IdentityInvitationWrite {
  email: string; issuer: string; subject: string; role: string;
}
export interface IdentityInvitationDelivery {
  invitation: IdentityInvitation; delivery_token: string; delivery: "MANUAL_REQUIRED";
}
export interface PlatformOrganization {
  id: UUID; slug: string; display_name: string; status: string; created_at: ISODate;
}
export interface PlatformOrganizationWrite {
  slug: string; display_name: string; owner_email: string;
  owner_issuer: string; owner_subject: string;
}
export interface PlatformOrganizationCreated {
  organization: PlatformOrganization; first_owner_invitation: IdentityInvitation;
  delivery_token: string; delivery: "MANUAL_REQUIRED";
}

export type MonitoringAvailabilityState = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE";
export interface MonitoringAvailability {
  state: MonitoringAvailabilityState;
  reason: string | null;
  source: string | null;
  observed_at: ISODate | null;
  fresh_until: ISODate | null;
}
export interface MonitoringWindow { start: ISODate; end: ISODate; }
export interface MonitoringMetricSample { value: number; unit: string; observed_at: ISODate; source: string; }
export interface MonitoringResourceObservation {
  resource_id: string;
  resource_type: "container_app" | "container_app_job";
  state: string;
  availability: MonitoringAvailability;
}
export interface MonitoringHealthEvidence {
  outcome: "HEALTHY" | "UNHEALTHY" | "NOT_VERIFIED";
  source: string;
  observed_at: ISODate;
  deployment_id: UUID;
  revision: string | null;
}
export interface MonitoringServiceHealth {
  organization_id: UUID;
  project_id: UUID;
  environment: string;
  component_id: UUID;
  container_app_resource_id: string;
  managed_environment_resource_id: string;
  current_health: "HEALTHY" | "UNHEALTHY" | "DEGRADED" | "UNKNOWN";
  current_health_reason: string;
  telemetry: MonitoringAvailability;
  last_deployment_id: UUID | null;
  last_deployment_status: string | null;
  last_deployment_observed_at: ISODate | null;
  last_health_observation: MonitoringHealthEvidence | null;
  active_revision: string | null;
  metrics: Record<string, MonitoringMetricSample>;
  related_jobs: MonitoringResourceObservation[];
}
export interface MonitoringServicePage {
  items: MonitoringServiceHealth[];
  offset: number;
  limit: number;
  total: number;
  window: MonitoringWindow;
  availability: MonitoringAvailability;
}
export interface MonitoringOverview {
  organization_id: UUID;
  project_id: UUID;
  project_name: string;
  window: MonitoringWindow;
  availability: MonitoringAvailability;
  environments: string[];
  component_ids: UUID[];
  configured_services: number;
  deployments_observed: number;
  health_observations: number;
  current_healthy_services: number | null;
}
export interface MonitoringLogEntry {
  timestamp: ISODate;
  message: string;
  service: string | null;
  environment: string | null;
  component_id: UUID | null;
  pipeline_id: UUID | null;
  run_id: UUID | null;
  step_id: string | null;
  stream: string | null;
  severity: string | null;
  correlation_id: string | null;
  trace_id: string | null;
  span_id: string | null;
}
export interface MonitoringLogPage {
  items: MonitoringLogEntry[];
  limit: number;
  next_cursor: number | null;
  window: MonitoringWindow;
  availability: MonitoringAvailability;
}

export interface Page<T> {
  items: T[];
  offset: number;
  limit: number;
  total: number;
}

export interface ApiErrorBody {
  error?: {
    code: string;
    message: string;
    details?: { location: (string | number)[]; message: string; type: string }[];
  };
  detail?: string | { msg?: string }[];
}

export interface AuthStatus {
  enabled: boolean;
  provider: string | null;
  login_path: string | null;
  demo_auth_enabled?: boolean;
}

export interface AuthSession {
  actor_type: "user" | "service";
  display_name: string | null;
  email: string | null;
  organization_id: UUID | null;
  organization: { id: UUID; display_name: string } | null;
  roles: string[];
  permissions: string[];
}

export type AzureAuthenticationMethod = "managed_identity" | "workload_identity" | "azure_cli";
export type AzureConnectionStatus = "unvalidated" | "connected" | "error";
export interface AzureConnectionWrite {
  name: string;
  tenant_id: string;
  client_id: string | null;
  authentication_method: AzureAuthenticationMethod;
  default_subscription_id: string | null;
}
export interface AzureConnection extends AzureConnectionWrite {
  id: UUID;
  organization_id: UUID;
  status: AzureConnectionStatus;
  last_validated_at: ISODate | null;
  last_error_code: string | null;
  last_error_message: string | null;
  created_at: ISODate;
  updated_at: ISODate;
}
export interface AzureResource {
  id: string;
  name: string;
  resource_type: string;
  location: string | null;
  resource_group: string | null;
  subscription_id: string | null;
  properties: Record<string, string | boolean | number | null>;
}
export interface AzureValidation {
  connection: AzureConnection;
  valid: boolean;
  subscriptions: AzureResource[];
}

export type AzureReadinessStatus = "configured" | "read_only_verified" | "not_verified" | "blocked";
export interface AzureRunnerBinding {
  id: UUID;
  organization_id: UUID;
  connection_id: UUID;
  subscription_id: string;
  resource_group_name: string;
  container_apps_environment_resource_id: string;
  container_apps_job_resource_id: string;
  acr_registry_resource_id: string;
  acr_task_resource_id: string;
  blob_container_resource_id: string;
  control_plane_identity_resource_id: string;
  workload_identity_resource_id: string;
  runner_image: string;
  cpu_millis: number;
  memory_mib: number;
  timeout_seconds: number;
  allowed_resource_ids: string[];
  execution_enabled: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}
export interface AzureReadinessCheck {
  name: string;
  status: AzureReadinessStatus;
  detail: string;
}
export interface AzureRunnerReadiness {
  binding_id: UUID;
  organization_id: UUID;
  status: AzureReadinessStatus;
  execution_enabled: boolean;
  checked_at: ISODate;
  checks: AzureReadinessCheck[];
}

export interface RunnerReadiness {
  provider: "DISABLED" | "LOCAL_DOCKER" | "AZURE";
  ready: boolean;
  capabilities: string[];
  blockers: string[];
  worker_id: string | null;
  heartbeat_at: ISODate | null;
  expires_at: ISODate | null;
  checked_at: ISODate;
}

export interface DoraMetricValue {
  value: number | null;
  unit: string;
  sample_size: number;
  available: boolean;
  rating: "ELITE" | "HIGH" | "MEDIUM" | "LOW" | "NO_DATA";
}
export interface DoraMetrics {
  generated_at: ISODate;
  project: { id: UUID; name: string };
  environment: DeploymentEnvironment;
  window_days: number;
  metrics: {
    deployment_frequency: DoraMetricValue;
    lead_time_for_changes: DoraMetricValue;
    change_failure_rate: DoraMetricValue;
    mean_time_to_restore: DoraMetricValue;
  };
  trend: Array<{ date: string; successful: number; failed: number; lead_time_hours: number | null; average_build_duration_seconds: number | null }>;
  recent_deployments: Array<{
    id: UUID; status: string; environment: DeploymentEnvironment;
    started_at: ISODate; finished_at: ISODate; component_count: number;
    image_digests: string[];
  }>;
  evidence: {
    actual_deployments: number;
    simulated_deployments_excluded: number;
    lead_time_samples: number;
    recovery_samples: number;
    build_duration_samples: number;
    lead_time_method: string;
    recovery_method: string;
  };
}

export type DeploymentEnvironment = "dev" | "qa" | "uat" | "pre_prod" | "prod";
export type DeploymentStrategyKey = "single_revision" | "blue_green" | "canary" | "ab";
export interface DeploymentTargetWrite {
  azure_connection_id: UUID;
  subscription_id: string;
  resource_group: string;
  acr_resource_id: string;
  container_app_environment_resource_id: string;
  container_app_resource_id: string;
  environment: DeploymentEnvironment;
}
export interface DeploymentTarget extends DeploymentTargetWrite {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  pipeline_id: UUID;
  created_by_user_id: UUID | null;
  validated_at: ISODate;
  created_at: ISODate;
  updated_at: ISODate;
}
export interface DeploymentStrategy {
  key: DeploymentStrategyKey;
  version: number;
  display_name: string;
  provider: string;
  environments: DeploymentEnvironment[];
  execution_available: boolean;
  description: string;
}
export interface CDConfigurationWrite {
  deployment_target_id: UUID;
  environment: DeploymentEnvironment;
  strategy_key: DeploymentStrategyKey;
  strategy_version: number;
  release_digest: string | null;
  migration_policy: {
    enabled: boolean;
    tool: "alembic" | "flyway" | "liquibase";
    operation: "upgrade_head" | "migrate";
    secret_reference: string | null;
    timeout_seconds: number;
    verify_schema: boolean;
  } | null;
  health_policy: { required: boolean; path: string; timeout_seconds: number };
  approval_policy: { required_before_deploy: boolean; required_before_promotion: boolean };
}
export interface CDConfiguration extends CDConfigurationWrite {
  id: UUID;
  organization_id: UUID;
  pipeline_id: UUID;
  version: number;
  created_by_user_id: UUID | null;
  created_at: ISODate;
}
export type CIRunMode = "validation_only" | "full_ci" | "full_cicd";
export interface PipelineRunEligibility {
  mode: CIRunMode;
  eligible: boolean;
  required_capabilities: string[];
  available_capabilities: string[];
  blockers: string[];
  component_id: UUID | null;
}

export interface ComponentRegistryBindingWrite {
  component_id: UUID;
  pipeline_id: UUID;
  azure_connection_id: UUID;
  subscription_id: string;
  resource_group: string;
  registry_resource_id: string;
  login_server: string;
  image_repository: string;
  publish_mode: "acr_task" | "local_docker";
}
export interface ComponentRegistryBinding extends ComponentRegistryBindingWrite {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  created_by_user_id: UUID | null;
  created_at: ISODate;
  updated_at: ISODate;
}
export interface ProjectReleaseBundleItem {
  component_id: UUID;
  pipeline_id: UUID;
  release_id: UUID;
  source_commit: string;
  registry_resource_id: string;
  image_reference: string;
  image_digest: string;
  evidence: string[];
}
export interface ProjectReleaseBundle {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  version: number;
  items: ProjectReleaseBundleItem[];
  eligibility: string;
  created_by_user_id: UUID;
  created_at: ISODate;
}
export interface ComponentRuntimePolicy {
  cpu: number;
  memory: string;
  min_replicas: number;
  max_replicas: number;
  ingress: "external" | "internal" | "none";
  target_port: number | null;
  health_path: string | null;
}
export interface MigrationMapping {
  database_target_id: string;
  job_resource_id: string;
  owner_component_id: UUID;
  secret_reference: string;
  expected_revision: string | null;
}
export interface EnvironmentComponentBinding {
  environment: DeploymentEnvironment;
  component_id: UUID;
  azure_connection_id: UUID;
  subscription_id: string;
  resource_group: string;
  managed_environment_resource_id: string;
  container_app_resource_id: string;
  registry_resource_id: string;
  identity_resource_ids: string[];
  secret_references: string[];
  runtime: ComponentRuntimePolicy;
  strategy: DeploymentStrategyKey;
  traffic_percentage?: number | null;
  traffic_steps?: number[];
  interval_seconds?: number | null;
  experiment_duration_seconds?: number | null;
  manual_cutover?: boolean;
  migrations: MigrationMapping[];
  smoke_checks: string[];
}
export interface ComponentDependency {
  component_id: UUID;
  depends_on_component_id: UUID;
}
export interface ProjectCDConfigurationWrite {
  environments: DeploymentEnvironment[];
  component_ids: UUID[];
  bindings: EnvironmentComponentBinding[];
  dependencies: ComponentDependency[];
  approval_policy: Record<string, unknown>;
}
export interface ProjectCDConfiguration extends ProjectCDConfigurationWrite {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  version: number;
  created_by_user_id: UUID;
  created_at: ISODate;
}
export type ProjectDeploymentStatus = "PENDING" | "BLOCKED" | "RUNNING" | "PARTIALLY_DEPLOYED" | "SUCCEEDED" | "FAILED" | "CANCELLED" | "ROLLBACK_REQUIRED" | "SIMULATED";
export interface ProjectDeployment {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  bundle_id: UUID;
  configuration_id: UUID;
  environment: DeploymentEnvironment;
  status: ProjectDeploymentStatus;
  component_ids: UUID[];
  component_records: Array<Record<string, unknown>>;
  migration_records: Array<Record<string, unknown>>;
  blockers: string[];
  created_by_user_id: UUID;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface ProjectDeploymentCapabilities {
  execution_available: boolean;
  execution_mode: "SIMULATION" | "REAL" | "BLOCKED";
  supported_strategies: string[];
  migration_jobs_available: boolean;
  rollback_available: boolean;
  reason: string | null;
}
export interface ProjectDeploymentPlan {
  deployment_id: UUID;
  environment: DeploymentEnvironment;
  component_ids: UUID[];
  dependency_layers: UUID[][];
  blockers: string[];
  yaml: string;
}

export interface DeploymentApproval {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  deployment_id: UUID;
  environment: DeploymentEnvironment;
  gate: "pre_deploy" | "qa" | "uat" | "pre_production" | "production";
  decision: "APPROVED" | "REJECTED";
  digest_map: Record<UUID, string>;
  decided_by_user_id: UUID;
  reason: string;
  created_at: ISODate;
}

export interface QAEvidence {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  deployment_id: UUID;
  provider: string;
  external_run_id: string;
  outcome: "PASSED" | "FAILED";
  digest_map: Record<UUID, string>;
  signature_digest: string;
  received_by_user_id: UUID;
  created_at: ISODate;
}

export type ProjectStatus = "not_configured" | "success" | "failed";
export interface ProjectCreate { name: string; description?: string; }
export interface Project {
  id: UUID;
  name: string;
  description: string;
  status: ProjectStatus;
  created_at: ISODate;
  pipelines: PipelineSummary[];
}

export interface PipelineCreate { name: string; description?: string; }
export interface PipelineRetentionPolicy {
  enabled: boolean;
  keep_days: number;
  keep_last_runs: number;
  log_retention_days: number;
  artifact_retention_days: number;
  preserve_release_evidence: true;
}
export type PipelineRetentionPolicyUpdate = Omit<PipelineRetentionPolicy, "preserve_release_evidence">;
export interface PipelineSummary {
  id: UUID;
  project_id: UUID;
  name: string;
  description: string;
  current_config_version_id: UUID | null;
  retention_policy: PipelineRetentionPolicy;
  created_at: ISODate;
}
export type Pipeline = PipelineSummary;

export type ComponentType = "backend" | "frontend";
export type ComponentLanguage = "python" | "react" | "java";
export type ComponentFramework = "FastAPI" | "Django" | "Flask" | "Next.js" | "Vite" | "Spring Boot" | "Quarkus";
export type DatabaseType = "PostgreSQL" | "MySQL" | "MongoDB";
export type MigrationTool = "Alembic" | "Prisma" | "Drizzle" | "Flyway" | "Liquibase";
export type ArtifactType = "oci_container";
export interface ComponentOptions {
  components: ComponentType[];
  languages: ComponentLanguage[];
  languages_by_component: Record<ComponentType, ComponentLanguage[]>;
  frameworks_by_component: Record<ComponentType, Partial<Record<ComponentLanguage, ComponentFramework[]>>>;
  artifact_types: ArtifactType[];
  databases: DatabaseType[];
  migration_tools_by_language: Record<ComponentLanguage, MigrationTool[]>;
  language_versions_by_language: Record<ComponentLanguage, string[]>;
  default_language_versions: Record<ComponentLanguage, string>;
  default_dockerfile_directory?: string;
}
export interface ComponentCreate {
  pipeline_id: UUID;
  component: ComponentType;
  language: ComponentLanguage;
  framework: ComponentFramework;
  artifact_type: ArtifactType;
  database: DatabaseType;
  migration_tool: MigrationTool;
  language_version?: string | null;
  dockerfile_directory: string;
}
export interface Component extends Omit<ComponentCreate, "language_version"> {
  id: UUID;
  language_version: string;
  created_at: ISODate;
}

export type GitProvider = "github" | "bitbucket";
export interface CredentialCreate {
  credential_name: string;
  provider: GitProvider;
  username: string;
  pat_token: string;
  description?: string;
  username_is_secret?: boolean;
}
export interface Credential {
  id: UUID;
  pipeline_id: UUID;
  provider: GitProvider;
  credential_name: string;
  username_is_secret: boolean;
  description: string;
  created_at: ISODate;
}
export interface RepositoryCreate { provider: GitProvider; credential_id: UUID; repository_url: string; }
export interface Repository {
  id: UUID;
  pipeline_id: UUID;
  provider: GitProvider;
  external_id: string;
  full_name: string;
  default_branch: string;
  repository_url: string;
  credential_id: UUID;
  description: string;
  created_at: ISODate;
}

export type TriggerType = "push" | "pull_request" | "manual";
export interface TriggerOptions {
  trigger_types: TriggerType[];
  content_types: string[];
}
export interface TriggerCreate {
  pipeline_id: UUID;
  repository_id: UUID;
  trigger_type: TriggerType;
  branch: string;
  webhook_name?: string;
  webhook_url?: string;
  secret_token?: string | null;
  content_type?: string;
  enabled?: boolean;
}
export interface PipelineTrigger {
  id: UUID;
  pipeline_id: UUID;
  repository_id: UUID;
  trigger_type: TriggerType;
  branch: string;
  webhook_name: string;
  webhook_url: string;
  secret_configured: boolean;
  content_type: string;
  enabled: boolean;
  created_at: ISODate;
}

export type DefinitionMode = "STANDARD_TEMPLATE" | "ADVANCED_DEVOPS_YAML";
export interface CommandOperationInput {
  type: "command";
  argv: string[];
  working_directory?: string | null;
  timeout_seconds?: number | null;
}
export interface StepInput {
  id: string;
  name: string;
  order: number;
  depends_on?: string[];
  operation: CommandOperationInput;
}
export interface StageInput {
  id: string;
  name: string;
  order: number;
  depends_on?: string[];
  steps: StepInput[];
}
export interface PipelineConfiguration { stages: StageInput[]; }
export interface ConfigVersionCreate {
  definition_mode?: DefinitionMode;
  configuration: PipelineConfiguration;
  schema_version?: string;
}
export interface ConfigVersion {
  id: UUID;
  pipeline_id: UUID;
  version: number;
  definition_mode: DefinitionMode;
  configuration: PipelineConfiguration;
  content_hash: string;
  schema_version: string;
  created_at: ISODate;
}
export type StepOperation =
  | { kind: "BUILT_IN_ACTION"; action_name: string; action_version: string }
  | { kind: "CONTROLLED_COMMAND"; argv: string[]; working_directory: string | null; timeout_seconds: number | null }
  | { kind: "CONTAINER_COMMAND"; image: string; argv: string[]; working_directory: string | null; timeout_seconds: number | null; mount_docker_socket: boolean };
export interface ResolvedDefinition {
  id: UUID;
  config_version_id: UUID;
  content_hash: string;
  schema_version: string;
  stages: {
    stage_id: string;
    name: string;
    order: number;
    depends_on: string[];
    steps: { step_id: string; name: string; order: number; depends_on: string[]; operation: StepOperation }[];
  }[];
  groups?: {
    group_id: string;
    name: string;
    order: number;
    depends_on: string[];
    stages: {
      stage_id: string;
      name: string;
      order: number;
      depends_on: string[];
      steps: { step_id: string; name: string; order: number; depends_on: string[]; operation: StepOperation }[];
    }[];
  }[];
}

export type ExecutionStatus =
  | "PENDING" | "QUEUED" | "RUNNING" | "PASSED" | "FAILED"
  | "BLOCKED" | "WAITING_APPROVAL" | "CANCELLED" | "SKIPPED";
export const TERMINAL_STATUSES: ExecutionStatus[] = ["PASSED", "FAILED", "BLOCKED", "CANCELLED", "SKIPPED"];
export interface StepLogEntry {
  id?: UUID;
  stream: "stdout" | "stderr";
  level: "DEBUG" | "INFO" | "SUCCESS" | "WARNING" | "ERROR" | "FATAL";
  message: string;
  sequence?: number;
  run_sequence?: number;
  created_at?: ISODate;
}
export interface RunLogRecord extends StepLogEntry {
  id: UUID;
  pipeline_run_id: UUID;
  step_run_id: UUID;
  sequence: number;
  run_sequence: number;
  content: string;
  created_at: ISODate;
}
export interface RunLogPage {
  entries: RunLogRecord[];
  next_sequence: number;
  has_more: boolean;
}
export interface RunCreate {
  config_version_id?: UUID | null;
  source_commit?: string | null;
  source_branch?: string | null;
  trigger_type?: string | null;
  triggered_by?: string | null;
}
export interface StepRun {
  id: UUID;
  stage_run_id: UUID;
  step_definition_id: string;
  name: string;
  order: number;
  depends_on: string[];
  status: ExecutionStatus;
  command: string[] | null;
  working_directory: string | null;
  timeout_seconds: number | null;
  started_at: ISODate | null;
  finished_at: ISODate | null;
  duration_seconds: number | null;
  exit_code: number | null;
  stdout: string;
  stderr: string;
  log_entries?: StepLogEntry[];
  logs_truncated?: boolean;
}
export interface StageCounters {
  total_steps: number;
  completed_steps: number;
  failed_steps: number;
  blocked_steps: number;
  running_steps: number;
}
export interface StageRunSummary {
  id: UUID;
  pipeline_run_id: UUID;
  stage_definition_id: string;
  name: string;
  order: number;
  depends_on: string[];
  status: ExecutionStatus;
  started_at: ISODate | null;
  finished_at: ISODate | null;
  duration_seconds: number | null;
  counters: StageCounters;
}
export interface StageRun extends StageRunSummary { steps: StepRun[]; }
export interface RunCounters extends StageCounters {
  total_stages: number;
  completed_stages: number;
  failed_stages: number;
  blocked_stages: number;
  running_stages: number;
}
export interface RunSummary {
  id: UUID;
  pipeline_id: UUID;
  config_version_id: UUID;
  resolved_definition_id: UUID;
  source_commit: string | null;
  source_branch: string | null;
  repository_id: UUID | null;
  trigger_type: string | null;
  run_mode: CIRunMode | null;
  triggered_by: string | null;
  commit_author: string | null;
  commit_message: string | null;
  commit_timestamp: ISODate | null;
  pull_request_number: number | null;
  runtime_outputs: Record<string, string>;
  status: ExecutionStatus;
  started_at: ISODate | null;
  finished_at: ISODate | null;
  duration_seconds: number | null;
  created_at: ISODate;
  counters: RunCounters;
}
export interface Run extends RunSummary { stages: StageRun[]; }

export interface RunArtifact {
  id: UUID;
  run_id: UUID;
  stage_definition_id: string;
  step_definition_id: string;
  name: string;
  relative_path: string;
  content_type: string;
  size_bytes: number;
  created_at: ISODate;
}

export type ReleaseStatus = "ready" | "revoked";
export type ReleaseArtifactKind =
  | "image"
  | "build_result"
  | "test_result"
  | "security_result";

export interface ReleaseArtifact {
  id: UUID;
  kind: ReleaseArtifactKind;
  reference: string;
  digest_algorithm: string | null;
  digest: string | null;
  sanitized_metadata: Record<string, unknown>;
  created_at: ISODate;
}

export interface Release {
  id: UUID;
  organization_id: UUID;
  project_id: UUID;
  pipeline_id: UUID;
  run_id: UUID;
  pipeline_config_version_id: UUID;
  repository_id: UUID;
  source_commit: string;
  deployment_target_id: UUID;
  azure_connection_id: UUID;
  registry_resource_id: string;
  image_reference: string;
  image_digest: string;
  status: ReleaseStatus;
  created_by_user_id: UUID;
  created_at: ISODate;
  artifacts: ReleaseArtifact[];
}

export type ExecutionJobStatus = "queued" | "leased" | "retry_wait" | "cancel_requested" | "cancelled" | "succeeded" | "failed";
export interface ExecutionJob {
  id: UUID;
  organization_id: UUID;
  run_id: UUID;
  status: ExecutionJobStatus;
  attempt: number;
  max_attempts: number;
  available_at: ISODate;
  lease_expires_at: ISODate | null;
  cancellation_requested_at: ISODate | null;
  created_at: ISODate;
  updated_at: ISODate;
  last_error: string | null;
}

export interface SecuritySnapshotApi {
  generated_at: ISODate;
  active_runs: number;
  findings_total: number;
  scanner_runs_total: number;
  gates_total: number;
  audit_events_total: number;
  offset: number;
  limit: number;
  findings: Array<{ id: UUID; title: string; rule: string; severity: string; scanner: string; project: string; project_id: UUID; source_location: string; vulnerability_id: string | null; description: string; recommended_action: string; detected_at: ISODate; status: string; assigned_to: string | null; acknowledged_at: ISODate | null; exception_reason: string | null; exception_expires_at: ISODate | null }>;
  scanner_runs: Array<{ id: UUID; scanner: string; project: string; project_id: UUID; status: string; findings: number; executed_at: ISODate; duration_seconds: number }>;
  gates: Array<{ id: string; project: string; project_id: UUID; gate: string; status: string; reason: string; evaluated_at: ISODate }>;
  evidence: Array<{ id: string; title: string; category: string; project: string; project_id: UUID; source: string; run_id: UUID; commit_sha: string | null; image_digest: string | null; framework_controls: Record<string, string[]>; captured_at: ISODate; status: string }>;
  compliance_coverage: Array<{ framework: string; evidenced_controls: number; applicable_controls: number; coverage_percent: number; controls: string[]; statement: string }>;
  audit_events: Array<{ id: string; action: string; actor: string; project: string; project_id: UUID; detail: string; occurred_at: ISODate; tone: string }>;
}

export interface PerformanceConfigurationWrite {
  environment: "UAT" | "PRE-PROD";
  engine: "k6";
  test_type: "Load" | "Stress" | "Spike" | "Endurance" | "Scalability" | "API response time";
  target_url: string;
  script_path: string | null;
  virtual_users: number;
  request_rate: number;
  ramp_up_seconds: number;
  duration_seconds: number;
  p95_ms: number;
  p99_ms: number;
  max_error_rate: number;
  min_throughput: number;
  blocking: boolean;
  approval_required: boolean;
}
export interface PerformanceConfiguration {
  id: UUID; project_id: UUID; version: number; environment: string; engine: string;
  test_type: string; target_url: string; script_path: string | null;
  workload: Record<string, number>; thresholds: Record<string, number>;
  blocking: boolean; approval_required: boolean; created_at: ISODate;
}
export interface PerformanceExecution {
  id: UUID; project_id: UUID; configuration_id: UUID; status: string;
  release_bundle_id: UUID | null; component_id: UUID | null; environment: string | null; artifact_digest: string | null;
  metrics: Record<string, number>; threshold_results: Array<{ metric: string; actual: number; threshold: number; passed: boolean }>;
  stdout: string; stderr: string; failure_reason: string | null; promotion_blocked: boolean;
  created_at: ISODate; started_at: ISODate | null; finished_at: ISODate | null;
}

export interface PerformanceExecutionWrite {
  release_bundle_id: UUID; component_id: UUID; environment: string; artifact_digest: string;
}

export type GovernanceDecision = "PASS" | "FAIL" | "EXCEPTION_REQUIRED" | "UNAVAILABLE";
export type GovernanceLifecycle = "DRAFT" | "VALIDATED" | "PUBLISHED" | "RETIRED";
export type GovernanceRuleOperator = "EXISTS" | "EQUALS" | "NOT_EQUALS" | "IN" | "GTE" | "LTE";
export interface GovernanceRuleWrite {
  evidence_key: string;
  operator: GovernanceRuleOperator;
  expected: string | number | boolean | null | Array<string | number | boolean>;
  failure_result: "FAIL" | "EXCEPTION_REQUIRED";
  missing_result: GovernanceDecision;
  reason_code: string;
  waivable: boolean;
  readiness_control?: string | null;
  readiness_mandatory?: boolean | null;
}
export interface GovernancePolicyWrite { key: string; name: string; description: string; domain: string; }
export interface GovernancePolicyVersionWrite { rules: GovernanceRuleWrite[]; }
export interface GovernanceControlCatalog {
  version: string;
  policy_templates: Array<{
    key: string; name: string; description: string; domain: string;
    rules: GovernanceRuleWrite[];
  }>;
  quality_gates: Array<{
    key: string; name: string; recommended_rule: string; action: string;
    evidence_source: string; readiness_control: string;
    missing_evidence_result: "UNAVAILABLE"; enforcement_mode: "SHADOW";
  }>;
}
export interface GovernanceTraceability {
  project_id: UUID; environment: string; component_id: UUID | null;
  availability: "AVAILABLE" | "STALE" | "NOT_AVAILABLE";
  evidence_id: UUID | null; observed_at: ISODate | null;
  nodes: Array<{ key: string; label: string; status: "AVAILABLE" | "NOT_AVAILABLE"; references: string[] }>;
  feedback_links: Array<{
    key: string; label: string; status: "LINKED" | "NOT_AVAILABLE";
    source_references: string[]; action_references: string[];
  }>;
}
export interface GovernanceKpiDashboard {
  project_id: UUID; environment: string | null; generated_at: ISODate;
  metrics: Array<{
    key: string; label: string; value: unknown; unit: string | null;
    availability: "AVAILABLE" | "NOT_AVAILABLE"; source: string;
  }>;
}
export interface GovernanceAssignmentWrite {
  definition_id: UUID;
  version_id: UUID;
  scope: "ORGANIZATION" | "PROJECT" | "ENVIRONMENT" | "COMPONENT";
  project_id?: UUID | null;
  environment?: string | null;
  component_id?: UUID | null;
  mandatory: boolean;
}

export interface GovernancePolicy {
  id: UUID; organization_id: UUID; key: string; name: string; description: string;
  domain: string; created_by_user_id: UUID; created_at: ISODate;
}
export interface GovernancePolicyVersion {
  id: UUID; organization_id: UUID; definition_id: UUID; version: number;
  lifecycle: GovernanceLifecycle; rules: GovernanceRuleWrite[]; content_hash: string;
  effective_from: ISODate | null; effective_until: ISODate | null; created_by_user_id: UUID;
  created_at: ISODate; published_at: ISODate | null; retired_at: ISODate | null;
}
export interface GovernanceAssignment {
  id: UUID; organization_id: UUID; definition_id: UUID; version_id: UUID;
  scope: "ORGANIZATION" | "PROJECT" | "ENVIRONMENT" | "COMPONENT";
  project_id: UUID | null; environment: string | null; component_id: UUID | null;
  mandatory: boolean; enforcement_mode: "SHADOW" | "ENFORCING";
  created_by_user_id: UUID; created_at: ISODate; activated_by_user_id: UUID | null;
  activated_at: ISODate | null;
}
export interface GovernanceEvaluation {
  id: UUID; organization_id: UUID; subject_type: string; subject_id: string;
  project_id: UUID | null; environment: string | null; component_id: UUID | null;
  decision: GovernanceDecision; enforced_decision: GovernanceDecision | null;
  resolved_policy_hash: string; resolved_policies: Array<Record<string, unknown>>;
  reason_codes: string[]; evidence_references: string[]; evaluated_by_user_id: UUID;
  evaluated_at: ISODate;
}
export type ComplianceFrameworkKey = "HIPAA" | "SOC2" | "ISO27001" | "GDPR" | "PCIDSS" | "NISTCSF" | "DORA";
export interface ComplianceFrameworkCatalogItem {
  key: ComplianceFrameworkKey; name: string; version: string; catalog_version: string;
  authority: string; reference_url: string; policy_keys: string[]; references: string[]; disclaimer: string;
}
export interface ComplianceFrameworkSelectionWrite {
  framework_key: ComplianceFrameworkKey;
  scope: "ORGANIZATION" | "PROJECT" | "ENVIRONMENT" | "COMPONENT";
  project_id?: UUID | null; environment?: string | null; component_id?: UUID | null;
  policy_keys: string[];
}
export interface ComplianceFrameworkSelection extends ComplianceFrameworkSelectionWrite {
  id: UUID; organization_id: UUID; catalog_version: string; enforcement_mode: "SHADOW";
  created_by_user_id: UUID; created_at: ISODate;
}
export interface ComplianceFrameworkCoverage {
  selection: ComplianceFrameworkSelection; framework: ComplianceFrameworkCatalogItem;
  coverage_percent: number; covered_controls: number; total_controls: number; disclaimer: string;
  controls: Array<{ policy_key: string; references: string[]; definition_id: UUID | null;
    published_version_id: UUID | null; assignment_ids: UUID[]; status: "COVERED" | "PARTIAL" | "MISSING";
    evidence_status: "AVAILABLE" | "UNAVAILABLE"; evidence_references: string[] }>;
}
export interface GovernanceRiskProfile {
  id: UUID; organization_id: UUID; key: string; version: number;
  configuration: Record<string, unknown>; content_hash: string;
  created_by_user_id: UUID; created_at: ISODate;
}
export interface GovernanceRiskProfileWrite {
  key: string;
  thresholds: Record<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL", number>;
  weights: Record<string, number>;
  required_evidence: string[];
}
export interface GovernanceRiskAssessment {
  id: UUID; organization_id: UUID; project_id: UUID; subject_type: string;
  subject_id: string; profile_id: UUID; profile_version: number; profile_hash: string;
  level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "UNAVAILABLE";
  score: number | null; reason_codes: string[]; evidence_references: string[];
  evidence_snapshot_hash: string; evaluated_by_user_id: UUID; evaluated_at: ISODate;
}
export interface GovernanceRiskAssessmentWrite {
  project_id: UUID; subject_type: "release" | "change" | "deployment"; subject_id: string;
  profile_id: UUID; environment: string; change_impact: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  security_findings?: Record<string, number> | null; tests_passed?: boolean | null;
  rollback_ready?: boolean | null; evidence_references: string[];
}
export interface GovernanceChange {
  id: UUID; organization_id: UUID; project_id: UUID; change_key: string; change_type: string;
  requester_user_id: UUID; reason: string; component_ids: UUID[]; environments: string[];
  release_bundle_id: UUID | null; deployment_id: UUID | null; risk_assessment_id: UUID | null;
  deployment_window_start: ISODate | null; deployment_window_end: ISODate | null;
  rollback_plan: string; status: string; require_separation: boolean; required_quorum: number;
  eligible_approver_roles: string[]; allow_delegation: boolean; approval_expires_at: ISODate | null;
  created_at: ISODate; updated_at: ISODate;
}
export interface GovernanceChangeWrite {
  project_id: UUID; change_type: string; reason: string; component_ids: UUID[];
  environments: string[]; release_bundle_id?: UUID | null; deployment_id?: UUID | null;
  deployment_window_start?: ISODate | null; deployment_window_end?: ISODate | null;
  rollback_plan: string; require_separation: boolean; required_quorum: number;
  eligible_approver_roles: string[]; allow_delegation: boolean; approval_expires_at?: ISODate | null;
}
export interface GovernanceChangeTransitionWrite {
  status: string; risk_assessment_id?: UUID | null;
}
export interface GovernanceException {
  id: UUID; organization_id: UUID; project_id: UUID; change_id: UUID;
  policy_definition_id: UUID; policy_version_id: UUID; policy_content_hash: string;
  rule_reason_code: string; release_bundle_id: UUID | null; scope: Record<string, unknown>;
  justification: string; compensating_controls: string[]; requested_by_user_id: UUID;
  decided_by_user_id: UUID | null; status: string; expires_at: ISODate; created_at: ISODate;
  decided_at: ISODate | null; revoked_at: ISODate | null; decision_reason: string | null;
}
export interface GovernanceExceptionWrite {
  change_id: UUID; policy_version_id: UUID; rule_reason_code: string;
  scope: Record<string, string>; justification: string; compensating_controls: string[];
  expires_at: ISODate;
}
export interface GovernanceExceptionDecisionWrite {
  decision: "APPROVE" | "REJECT" | "REVOKE"; reason: string;
}
export interface GovernanceApproval {
  id: UUID; organization_id: UUID; project_id: UUID; change_id: UUID; subject_hash: string;
  decision: string; actor_user_id: UUID; delegated_by_user_id: UUID | null; reason: string;
  created_at: ISODate;
}
export interface GovernanceApprovalWrite {
  decision: "APPROVE" | "REJECT"; reason: string; delegated_by_user_id?: UUID | null;
}
export interface GovernanceLedgerEvent {
  id: UUID; organization_id: UUID; sequence: number; actor_user_id: UUID;
  subject_type: string; subject_id: string; event_type: string; decision: string | null;
  policy_version_id: UUID | null; policy_hash: string | null; risk_level: string | null;
  evidence_references: string[]; previous_hash: string | null; event_hash: string;
  created_at: ISODate;
}
export interface GovernanceControlResult {
  key: string; mandatory: boolean; decision: GovernanceDecision; reason_code: string;
  evidence_references: string[];
}
export interface ReleaseReadinessSnapshot {
  id: UUID; organization_id: UUID; project_id: UUID; release_bundle_id: UUID;
  target_environment: string; component_id: UUID | null; version: number;
  decision: GovernanceDecision; control_results: GovernanceControlResult[];
  evidence_references: string[]; policy_hashes: string[]; blockers: string[];
  reason_codes: string[]; shadow: boolean; evaluated_by_user_id: UUID; evaluated_at: ISODate;
}
export type OperationalEvidenceKind = "TRACEABILITY" | "SRE" | "INCIDENT" | "DR" | "FINOPS";
export interface OperationalEvidence {
  id: UUID; organization_id: UUID; project_id: UUID; environment: string;
  component_id: UUID | null; release_bundle_id: UUID | null; kind: OperationalEvidenceKind;
  provider: string; external_reference: string; payload: Record<string, unknown>;
  evidence_hash: string; observed_at: ISODate; expires_at: ISODate | null;
  created_by_user_id: UUID; created_at: ISODate;
}
export interface OperationalEvidenceWrite {
  project_id: UUID; environment: string; component_id?: UUID | null;
  release_bundle_id?: UUID | null; kind: OperationalEvidenceKind; provider: string;
  external_reference: string; payload: Record<string, unknown>; observed_at: ISODate;
  expires_at?: ISODate | null;
}
export interface OperationalReadinessSnapshot {
  id: UUID; organization_id: UUID; project_id: UUID; environment: string;
  component_id: UUID | null; release_bundle_id: UUID | null; version: number;
  decision: GovernanceDecision; control_results: GovernanceControlResult[];
  evidence_references: string[]; policy_hashes: string[]; blockers: string[];
  reason_codes: string[]; shadow: boolean; evaluated_by_user_id: UUID; evaluated_at: ISODate;
}
export interface OperationalReadinessWrite {
  project_id: UUID; environment: string; component_id?: UUID | null;
  release_bundle_id?: UUID | null;
}
