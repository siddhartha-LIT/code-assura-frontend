import type * as T from "./types";

const V1 = "/api/v1";
export const AUTHORIZATION_EVENT = "orvion:authorization";

function cookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const item = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : null;
}

function notifyAuthorization(status: number) {
  if ((status === 401 || status === 403) && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTHORIZATION_EVENT, { detail: { status } }));
  }
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: T.ApiErrorBody | null;

  constructor(status: number, body: T.ApiErrorBody | null) {
    const validationMessage = Array.isArray(body?.detail)
      ? body.detail.map((item) => item.msg).filter(Boolean).join("; ")
      : undefined;
    super(body?.error?.message ?? (typeof body?.detail === "string" ? body.detail : validationMessage) ?? `HTTP ${status}`);
    this.status = status;
    this.body = body;
    this.name = "ApiError";
  }

  get code() {
    return this.body?.error?.code;
  }

  fieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const detail of this.body?.error?.details ?? []) {
      errors[detail.location.filter((part) => part !== "body").join(".")] = detail.message;
    }
    return errors;
  }
}

async function request<R>(method: string, path: string, body?: unknown, notifyAuth = true): Promise<R> {
  let response: Response;
  try {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (!["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) {
      const csrfToken = cookie("orvion_csrf");
      if (csrfToken) headers["X-CSRF-Token"] = csrfToken;
    }
    response = await fetch(path, {
      method,
      headers: Object.keys(headers).length ? headers : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "include",
    });
  } catch {
    throw new Error("Unable to reach the backend. Check that it is running and try again.");
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (notifyAuth) notifyAuthorization(response.status);
    throw new ApiError(response.status, data as T.ApiErrorBody | null);
  }
  return data as R;
}

async function requestText(path: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(path, { credentials: "include" });
  } catch {
    throw new Error("Unable to reach the backend. Check that it is running and try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as T.ApiErrorBody | null;
    notifyAuthorization(response.status);
    throw new ApiError(response.status, body);
  }
  return response.text();
}

const page = (offset = 0, limit = 25) => `?offset=${offset}&limit=${limit}`;

export const api = {
  health: () => request<{ status: string; service: string }>("GET", "/health"),
  authStatus: () => request<T.AuthStatus>("GET", "/auth/status"),
  authSession: () => request<T.AuthSession>("GET", "/auth/session/me"),
  logout: async (csrfToken: string) => {
    const response = await fetch("/auth/logout", {
      method: "POST",
      credentials: "include",
      redirect: "follow",
      headers: { "X-CSRF-Token": csrfToken },
    });
    if (!response.ok) {
      notifyAuthorization(response.status);
      throw new ApiError(response.status, await response.json().catch(() => null));
    }
  },

  listAzureConnections: (offset = 0, limit = 100) =>
    request<T.Page<T.AzureConnection>>("GET", `${V1}/azure/connections${page(offset, limit)}`),
  getAzureConnection: (id: T.UUID) =>
    request<T.AzureConnection>("GET", `${V1}/azure/connections/${encodeURIComponent(id)}`),
  createAzureConnection: (body: T.AzureConnectionWrite) =>
    request<T.AzureConnection>("POST", `${V1}/azure/connections`, body),
  updateAzureConnection: (id: T.UUID, body: T.AzureConnectionWrite) =>
    request<T.AzureConnection>("PUT", `${V1}/azure/connections/${encodeURIComponent(id)}`, body),
  deleteAzureConnection: (id: T.UUID) =>
    request<null>("DELETE", `${V1}/azure/connections/${encodeURIComponent(id)}`),
  validateAzureConnection: (id: T.UUID) =>
    request<T.AzureValidation>("POST", `${V1}/azure/connections/${encodeURIComponent(id)}/validate`),
  listAzureSubscriptions: (id: T.UUID) =>
    request<T.AzureResource[]>("GET", `${V1}/azure/connections/${encodeURIComponent(id)}/subscriptions`, undefined, false),
  listAzureResources: (
    id: T.UUID,
    resource: "resource-groups" | "registries" | "container-apps" | "container-app-environments" | "container-app-jobs" | "managed-identities",
    subscriptionId: string,
  ) => request<T.AzureResource[]>(
    "GET",
    `${V1}/azure/connections/${encodeURIComponent(id)}/${resource}?subscription_id=${encodeURIComponent(subscriptionId)}`,
    undefined,
    false,
  ),
  getAzureRunnerBinding: () =>
    request<T.AzureRunnerBinding>("GET", `${V1}/azure/runner-binding`),
  getAzureRunnerReadiness: () =>
    request<T.AzureRunnerReadiness>("GET", `${V1}/azure/runner-binding/readiness`),
  getRunnerReadiness: () =>
    request<T.RunnerReadiness>("GET", `${V1}/runners/readiness`),
  getDoraMetrics: (projectId: T.UUID, environment: T.DeploymentEnvironment = "dev", days = 30) =>
    request<T.DoraMetrics>("GET", `${V1}/dora/metrics?project_id=${encodeURIComponent(projectId)}&environment=${encodeURIComponent(environment)}&days=${days}`),
  getMonitoringOverview: (filters: { projectId: T.UUID; environment?: string; componentId?: T.UUID; start: string; end: string }) => {
    const query = new URLSearchParams({ project_id: filters.projectId, start: filters.start, end: filters.end });
    if (filters.environment) query.set("environment", filters.environment);
    if (filters.componentId) query.set("component_id", filters.componentId);
    return request<T.MonitoringOverview>("GET", `${V1}/monitoring/overview?${query}`);
  },
  listMonitoringServices: (filters: { projectId: T.UUID; environment?: string; componentId?: T.UUID; start: string; end: string; offset?: number; limit?: number }) => {
    const query = new URLSearchParams({
      project_id: filters.projectId, start: filters.start, end: filters.end,
      offset: String(filters.offset ?? 0), limit: String(filters.limit ?? 25),
    });
    if (filters.environment) query.set("environment", filters.environment);
    if (filters.componentId) query.set("component_id", filters.componentId);
    return request<T.MonitoringServicePage>("GET", `${V1}/monitoring/services?${query}`);
  },
  searchMonitoringLogs: (filters: { projectId: T.UUID; environment?: string; componentId?: T.UUID; text?: string; severity?: string; start: string; end: string; cursor?: number; limit?: number }) => {
    const query = new URLSearchParams({
      project_id: filters.projectId, start: filters.start, end: filters.end,
      limit: String(filters.limit ?? 50),
    });
    if (filters.environment) query.set("environment", filters.environment);
    if (filters.componentId) query.set("component_id", filters.componentId);
    if (filters.text) query.set("text", filters.text);
    if (filters.severity) query.set("severity", filters.severity);
    if (filters.cursor !== undefined) query.set("cursor", String(filters.cursor));
    return request<T.MonitoringLogPage>("GET", `${V1}/monitoring/logs?${query}`);
  },
  createPerformanceConfiguration: (projectId: T.UUID, body: T.PerformanceConfigurationWrite) =>
    request<T.PerformanceConfiguration>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/performance/configurations`, body),
  listPerformanceExecutions: (projectId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.PerformanceExecution>>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/performance/executions?offset=${offset}&limit=${limit}`),
  enqueuePerformanceExecution: (projectId: T.UUID, configurationId: T.UUID) =>
    request<T.PerformanceExecution>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/performance/configurations/${encodeURIComponent(configurationId)}/executions`),
  approvePerformanceExecution: (projectId: T.UUID, executionId: T.UUID) =>
    request<T.PerformanceExecution>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/performance/executions/${encodeURIComponent(executionId)}/approve`),
  getSecuritySnapshot: (projectId?: T.UUID) =>
    request<T.SecuritySnapshotApi>("GET", `${V1}/security/snapshot${projectId ? `?project_id=${encodeURIComponent(projectId)}` : ""}`),
  listSecurityFindings: (projectId?: T.UUID, offset = 0, limit = 25, filters: { severity?: string; scanner?: string; search?: string } = {}) => {
    const query = new URLSearchParams({ offset: String(offset), limit: String(limit) });
    if (projectId) query.set("project_id", projectId);
    if (filters.severity) query.set("severity", filters.severity);
    if (filters.scanner) query.set("scanner", filters.scanner);
    if (filters.search) query.set("search", filters.search);
    return request<T.Page<T.SecuritySnapshotApi["findings"][number]>>("GET", `${V1}/security/findings?${query}`);
  },
  listSecurityScans: (projectId?: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.SecuritySnapshotApi["scanner_runs"][number]>>("GET", `${V1}/security/scans?offset=${offset}&limit=${limit}${projectId ? `&project_id=${encodeURIComponent(projectId)}` : ""}`),
  listSecurityGates: (projectId?: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.SecuritySnapshotApi["gates"][number]>>("GET", `${V1}/security/gates?offset=${offset}&limit=${limit}${projectId ? `&project_id=${encodeURIComponent(projectId)}` : ""}`),
  listSecurityEvidence: (projectId?: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.SecuritySnapshotApi["evidence"][number]>>("GET", `${V1}/security/evidence?offset=${offset}&limit=${limit}${projectId ? `&project_id=${encodeURIComponent(projectId)}` : ""}`),
  listSecurityAuditEvents: (projectId?: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.SecuritySnapshotApi["audit_events"][number]>>("GET", `${V1}/security/audit-events?offset=${offset}&limit=${limit}${projectId ? `&project_id=${encodeURIComponent(projectId)}` : ""}`),
  updateSecurityFinding: (findingId: T.UUID, body: { action: "assign" | "acknowledge" | "resolve" | "reopen" | "exception"; assignee?: string; reason?: string; expires_at?: string }) =>
    request<T.SecuritySnapshotApi["findings"][number]>("POST", `${V1}/security/findings/${encodeURIComponent(findingId)}/workflow`, body),
  getPipelineRunEligibility: (pipelineId: T.UUID, mode: T.CIRunMode) =>
    request<T.PipelineRunEligibility>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/run-eligibility?mode=${encodeURIComponent(mode)}`),
  listDeploymentStrategies: () =>
    request<T.DeploymentStrategy[]>("GET", `${V1}/deployment-strategies`),
  listDeploymentTargets: (pipelineId: T.UUID) =>
    request<T.DeploymentTarget[]>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/deployment-targets`),
  createDeploymentTarget: (pipelineId: T.UUID, body: T.DeploymentTargetWrite) =>
    request<T.DeploymentTarget>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/deployment-targets`, body),
  updateDeploymentTarget: (pipelineId: T.UUID, targetId: T.UUID, body: T.DeploymentTargetWrite) =>
    request<T.DeploymentTarget>("PUT", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/deployment-targets/${encodeURIComponent(targetId)}`, body),
  listCDConfigurations: (pipelineId: T.UUID) =>
    request<T.CDConfiguration[]>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/cd-configurations`),
  publishCDConfiguration: (pipelineId: T.UUID, body: T.CDConfigurationWrite) =>
    request<T.CDConfiguration>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/cd-configurations`, body),
  listComponentRegistryBindings: (projectId: T.UUID) =>
    request<T.ComponentRegistryBinding[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/component-registry-bindings`),
  saveComponentRegistryBinding: (projectId: T.UUID, componentId: T.UUID, body: T.ComponentRegistryBindingWrite) =>
    request<T.ComponentRegistryBinding>("PUT", `${V1}/projects/${encodeURIComponent(projectId)}/component-registry-bindings/${encodeURIComponent(componentId)}`, body),
  listProjectReleaseBundles: (projectId: T.UUID) =>
    request<T.ProjectReleaseBundle[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/release-bundles`),
  createProjectReleaseBundle: (projectId: T.UUID, items: Array<{ component_id: T.UUID; release_id: T.UUID }>) =>
    request<T.ProjectReleaseBundle>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/release-bundles`, { items }),
  listProjectCDConfigurations: (projectId: T.UUID) =>
    request<T.ProjectCDConfiguration[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/cd-configurations`),
  publishProjectCDConfiguration: (projectId: T.UUID, body: T.ProjectCDConfigurationWrite) =>
    request<T.ProjectCDConfiguration>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/cd-configurations`, body),
  listProjectDeployments: (projectId: T.UUID) =>
    request<T.ProjectDeployment[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/deployments`),
  getProjectDeploymentPlan: (projectId: T.UUID, deploymentId: T.UUID) =>
    request<T.ProjectDeploymentPlan>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/plan`),
  getProjectDeploymentCapabilities: (projectId: T.UUID) =>
    request<T.ProjectDeploymentCapabilities>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/deployment-capabilities`),
  createProjectDeployment: (projectId: T.UUID, body: { bundle_id: T.UUID; configuration_id: T.UUID; environment: T.DeploymentEnvironment; component_ids: T.UUID[] | null; idempotency_key: string }) =>
    request<T.ProjectDeployment>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments`, body),
  executeProjectDeployment: (projectId: T.UUID, deploymentId: T.UUID) =>
    request<T.ProjectDeployment>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/execute`),
  cancelProjectDeployment: (projectId: T.UUID, deploymentId: T.UUID) =>
    request<T.ProjectDeployment>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/cancel`),
  rollbackProjectDeploymentComponent: (projectId: T.UUID, deploymentId: T.UUID, componentId: T.UUID) =>
    request<T.ProjectDeployment>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/rollback`, { component_id: componentId }),
  decideProjectDeploymentStrategy: (projectId: T.UUID, deploymentId: T.UUID, componentId: T.UUID, action: "cutover_new" | "select_new" | "select_previous") =>
    request<T.ProjectDeployment>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/strategy-decision`, { component_id: componentId, action }),
  listDeploymentApprovals: (projectId: T.UUID, deploymentId: T.UUID) =>
    request<T.DeploymentApproval[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/approvals`),
  recordDeploymentApproval: (projectId: T.UUID, deploymentId: T.UUID, body: { gate: T.DeploymentApproval["gate"]; decision: T.DeploymentApproval["decision"]; reason: string }) =>
    request<T.DeploymentApproval>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/approvals`, body),
  listDeploymentQAEvidence: (projectId: T.UUID, deploymentId: T.UUID) =>
    request<T.QAEvidence[]>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/qa-evidence`),

  listProjects: (offset = 0, limit = 25) =>
    request<T.Page<T.Project>>("GET", `${V1}/projects${page(offset, limit)}`),
  getProject: (id: T.UUID) => request<T.Project>("GET", `${V1}/projects/${encodeURIComponent(id)}`),
  createProject: (body: T.ProjectCreate) => request<T.Project>("POST", `${V1}/projects`, body),

  listPipelines: (projectId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.PipelineSummary>>("GET", `${V1}/projects/${encodeURIComponent(projectId)}/pipelines${page(offset, limit)}`),
  createPipeline: (projectId: T.UUID, body: T.PipelineCreate) =>
    request<T.Pipeline>("POST", `${V1}/projects/${encodeURIComponent(projectId)}/pipelines`, body),
  getPipeline: (id: T.UUID) => request<T.Pipeline>("GET", `${V1}/pipelines/${encodeURIComponent(id)}`),

  componentOptions: () => request<T.ComponentOptions>("GET", `${V1}/ci-pipeline/component/options`),
  createComponent: (body: T.ComponentCreate) => request<T.Component>("POST", `${V1}/ci-pipeline/component/create`, body),
  listComponents: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.Component[]>("GET", `${V1}/ci-pipeline/component/${encodeURIComponent(pipelineId)}${page(offset, limit)}`),

  createCredential: (pipelineId: T.UUID, body: T.CredentialCreate) =>
    request<T.Credential>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/repository-credentials`, body),
  listCredentials: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.Credential>>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/repository-credentials${page(offset, limit)}`),
  createRepository: (pipelineId: T.UUID, body: T.RepositoryCreate) =>
    request<T.Repository>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/repositories`, body),
  listRepositories: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.Repository>>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/repositories${page(offset, limit)}`),
  getRepository: (id: T.UUID) => request<T.Repository>("GET", `${V1}/repositories/${encodeURIComponent(id)}`),
  listBranches: (repositoryId: T.UUID) =>
    request<string[]>("GET", `${V1}/repositories/${encodeURIComponent(repositoryId)}/branches`),

  triggerOptions: () => request<T.TriggerOptions>("GET", `${V1}/ci-pipeline/triggers/options`),
  createTrigger: (body: T.TriggerCreate) =>
    request<T.PipelineTrigger>("POST", `${V1}/ci-pipeline/triggers/create`, body),
  listTriggers: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.PipelineTrigger[]>("GET", `${V1}/ci-pipeline/triggers/${encodeURIComponent(pipelineId)}${page(offset, limit)}`),

  publishConfig: (pipelineId: T.UUID, body: T.ConfigVersionCreate) =>
    request<T.ConfigVersion>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/config-versions`, body),
  listConfigVersions: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.ConfigVersion>>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/config-versions${page(offset, limit)}`),
  getConfigVersion: (id: T.UUID) => request<T.ConfigVersion>("GET", `${V1}/pipeline-config-versions/${encodeURIComponent(id)}`),
  getResolvedDefinition: (id: T.UUID) =>
    request<T.ResolvedDefinition>("GET", `${V1}/pipeline-config-versions/${encodeURIComponent(id)}/resolved-definition`),

  createRun: (pipelineId: T.UUID, body: T.RunCreate = {}) =>
    request<T.Run>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/runs`, body),
  startLocalRun: (pipelineId: T.UUID, repositoryId: T.UUID, branch: string, mode: T.CIRunMode = "validation_only") =>
    request<T.Run>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/local-runs`, {
      repository_id: repositoryId,
      branch,
      mode,
    }),
  listRuns: (pipelineId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.RunSummary>>("GET", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/runs${page(offset, limit)}`),
  getRun: (id: T.UUID) => request<T.Run>("GET", `${V1}/runs/${encodeURIComponent(id)}`),
  getRunLogs: (
    id: T.UUID,
    afterSequence = 0,
    limit = 250,
    stepRunId?: T.UUID,
    stageRunId?: T.UUID,
  ) => {
    const params = new URLSearchParams({
      after_sequence: String(afterSequence),
      limit: String(limit),
    });
    if (stepRunId) params.set("step_run_id", stepRunId);
    if (stageRunId) params.set("stage_run_id", stageRunId);
    return request<T.RunLogPage>(
      "GET",
      `${V1}/runs/${encodeURIComponent(id)}/logs?${params.toString()}`,
    );
  },
  executeRun: (id: T.UUID) => request<T.Run>("POST", `${V1}/runs/${encodeURIComponent(id)}/execute`),
  retryStage: (runId: T.UUID, stageId: string) =>
    request<T.Run>("POST", `${V1}/runs/${encodeURIComponent(runId)}/stages/${encodeURIComponent(stageId)}/retry`),
  getRunExecutionJob: (id: T.UUID) =>
    request<T.ExecutionJob>("GET", `${V1}/runs/${encodeURIComponent(id)}/execution-job`),
  cancelExecutionJob: (id: T.UUID) =>
    request<T.ExecutionJob>("POST", `${V1}/execution-jobs/${encodeURIComponent(id)}/cancel`),
  listStages: (runId: T.UUID, offset = 0, limit = 25) =>
    request<T.Page<T.StageRunSummary>>("GET", `${V1}/runs/${encodeURIComponent(runId)}/stages${page(offset, limit)}`),
  getStage: (runId: T.UUID, stageId: string) =>
    request<T.StageRun>("GET", `${V1}/runs/${encodeURIComponent(runId)}/stages/${encodeURIComponent(stageId)}`),
  getStep: (runId: T.UUID, stageId: string, stepId: string) =>
    request<T.StepRun>("GET", `${V1}/runs/${encodeURIComponent(runId)}/stages/${encodeURIComponent(stageId)}/steps/${encodeURIComponent(stepId)}`),
  listRunArtifacts: (runId: T.UUID, offset = 0, limit = 100) =>
    request<T.Page<T.RunArtifact>>("GET", `${V1}/runs/${encodeURIComponent(runId)}/artifacts${page(offset, limit)}`),
  listRunReleases: (runId: T.UUID) =>
    request<T.Release[]>("GET", `${V1}/runs/${encodeURIComponent(runId)}/releases`),
  getRunArtifactContent: (runId: T.UUID, artifactId: T.UUID) =>
    requestText(`${V1}/runs/${encodeURIComponent(runId)}/artifacts/${encodeURIComponent(artifactId)}/content`),
  getRunArtifactDownloadUrl: (runId: T.UUID, artifactId: T.UUID) =>
    `${V1}/runs/${encodeURIComponent(runId)}/artifacts/${encodeURIComponent(artifactId)}/download`,
};
