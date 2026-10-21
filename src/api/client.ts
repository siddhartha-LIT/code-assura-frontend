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

async function request<R>(method: string, path: string, body?: unknown): Promise<R> {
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
    notifyAuthorization(response.status);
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
    request<T.AzureResource[]>("GET", `${V1}/azure/connections/${encodeURIComponent(id)}/subscriptions`),
  listAzureResources: (
    id: T.UUID,
    resource: "resource-groups" | "registries" | "container-apps" | "container-app-environments",
    subscriptionId: string,
  ) => request<T.AzureResource[]>(
    "GET",
    `${V1}/azure/connections/${encodeURIComponent(id)}/${resource}?subscription_id=${encodeURIComponent(subscriptionId)}`,
  ),
  getAzureRunnerBinding: () =>
    request<T.AzureRunnerBinding>("GET", `${V1}/azure/runner-binding`),
  getAzureRunnerReadiness: () =>
    request<T.AzureRunnerReadiness>("GET", `${V1}/azure/runner-binding/readiness`),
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
  startLocalRun: (pipelineId: T.UUID, repositoryId: T.UUID, branch: string) =>
    request<T.Run>("POST", `${V1}/pipelines/${encodeURIComponent(pipelineId)}/local-runs`, {
      repository_id: repositoryId,
      branch,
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
