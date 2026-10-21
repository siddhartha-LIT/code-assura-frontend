import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { createPipeline } from "../../../services/pipelines";

import "./AddPipeline.css";

const AddPipeline = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();
  const [pipelineName, setPipelineName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleCreate = async () => {
    if (!projectId) {
      setErrorMessage("A project must be selected before creating a pipeline.");
      return;
    }

    if (!pipelineName.trim()) {
      setErrorMessage("Enter a pipeline name to continue.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const pipeline = await createPipeline(projectId, {
        name: pipelineName.trim(),
        description: description.trim(),
      });

      navigate(`/devops/projects/${projectId}/pipelines/${pipeline.id}/configure/ci`, {
        state: { pipelineId: pipeline.id, pipelineName: pipeline.name },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create pipeline. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-pipeline-page">
      <div className="add-pipeline-card">
        <h1>New Pipeline Name</h1>

        <div className="add-pipeline-form">

          <label htmlFor="pipeline-name">
            Enter an pipeline name
          </label>

          <input
            id="pipeline-name"
            type="text"
            placeholder="Enter you project name"
            value={pipelineName}
            onChange={(event) => setPipelineName(event.target.value)}
          />

          <label htmlFor="pipeline-description">
            Description
          </label>

          <textarea
            id="pipeline-description"
            placeholder="Hi this project deals with ..."
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />

          <button
            type="button"
            className="add-pipeline-create-button"
            onClick={handleCreate}
            disabled={isSubmitting}
          >
            Create
          </button>

          {errorMessage && (
            <p
              role="alert"
              style={{ color: "#b42318", fontSize: 13, margin: "8px 0 0" }}
            >
              {errorMessage}
            </p>
          )}

        </div>
      </div>
    </div>
  );
};

export default AddPipeline;
