export interface CreateProjectRequest {
  name: string;
  description: string;
}

export interface CreatedProject {
  id: string;
  name: string;
  description: string;
  created_at: string;
  pipelines: unknown[];
}

interface ApiErrorResponse {
  detail?: string | Array<{ msg?: string }>;
}

export const createProject = async (
  project: CreateProjectRequest
): Promise<CreatedProject> => {
  let response: Response;

  try {
    response = await fetch("/api/v1/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(project),
    });
  } catch {
    throw new Error("Unable to reach the server. Please try again.");
  }

  const responseBody = (await response.json().catch(() => null)) as
    | CreatedProject
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const detail = (responseBody as ApiErrorResponse | null)?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).filter(Boolean).join(" ")
      : detail;

    throw new Error(
      message || `Unable to create project (HTTP ${response.status}).`
    );
  }

  return responseBody as CreatedProject;
};
