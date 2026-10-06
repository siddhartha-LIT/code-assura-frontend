import { api } from "../api/client";
import type { Pipeline, PipelineCreate } from "../api/types";

export type CreatePipelineRequest = PipelineCreate;
export type CreatedPipeline = Pipeline;

export const createPipeline = async (
  projectId: string,
  pipeline: CreatePipelineRequest
): Promise<CreatedPipeline> => {
  return api.createPipeline(projectId, pipeline);
};
