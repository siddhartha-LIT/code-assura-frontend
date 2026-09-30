export interface CreatePipelineRequest {
  name: string;
  description: string;
}

export interface CreatedPipeline {
  id: string;
  project_id: string;
  name: string;
  description: string;
  current_config_version_id: string | null;
  created_at: string;
}

interface ApiErrorResponse {
  detail?: string | Array<{ msg?: string }>;
}

export const createPipeline = async (
  projectId: string,
  pipeline: CreatePipelineRequest
): Promise<CreatedPipeline> => {
  let response: Response;

  try {
    response = await fetch(
      `/api/v1/projects/${encodeURIComponent(projectId)}/pipelines`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(pipeline),
      }
    );
  } catch {
    throw new Error("Unable to reach the server. Please try again.");
  }

  const responseBody = (await response.json().catch(() => null)) as
    | CreatedPipeline
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const detail = (responseBody as ApiErrorResponse | null)?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).filter(Boolean).join(" ")
      : detail;

    throw new Error(
      message || `Unable to create pipeline (HTTP ${response.status}).`
    );
  }

  return responseBody as CreatedPipeline;
};
