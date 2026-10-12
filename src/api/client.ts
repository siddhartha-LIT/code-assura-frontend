import type * as T from "./types";

const V1 = "/api/v1";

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
    response = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Unable to reach the backend. Check that it is running and try again.");
  }

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data as T.ApiErrorBody | null);
  }
  return data as R;
}

async function requestText(path: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(path);
  } catch {
    throw new Error("Unable to reach the backend. Check that it is running and try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as T.ApiErrorBody | null;
    throw new ApiError(response.status, body);
  }
  return response.text();
}

const page = (offset = 0, limit = 25) => `?offset=${offset}&limit=${limit}`;

export const api = {
  health: () => request<{ status: string; service: string }>("GET", "/health"),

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
  getRunArtifactContent: (runId: T.UUID, artifactId: T.UUID) =>
    requestText(`${V1}/runs/${encodeURIComponent(runId)}/artifacts/${encodeURIComponent(artifactId)}/content`),
  getRunArtifactDownloadUrl: (runId: T.UUID, artifactId: T.UUID) =>
    `${V1}/runs/${encodeURIComponent(runId)}/artifacts/${encodeURIComponent(artifactId)}/download`,
};
