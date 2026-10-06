import { api } from "../api/client";
import type { Project, ProjectCreate } from "../api/types";

export type CreateProjectRequest = ProjectCreate;
export type CreatedProject = Project;

export const createProject = async (
  project: CreateProjectRequest
): Promise<CreatedProject> => {
  return api.createProject(project);
};
