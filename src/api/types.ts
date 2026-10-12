export type UUID = string;
export type ISODate = string;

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
export interface PipelineSummary {
  id: UUID;
  project_id: UUID;
  name: string;
  description: string;
  current_config_version_id: UUID | null;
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
