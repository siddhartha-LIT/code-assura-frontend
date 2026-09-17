import { useNavigate, useParams } from "react-router-dom";

import "./AddPipeline.css";

const AddPipeline = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const handleCreate = () => {
    navigate(`/devops/projects/${projectId}/configure`);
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
          />

          <label htmlFor="pipeline-description">
            Description
          </label>

          <textarea
            id="pipeline-description"
            placeholder="Hi this project deals with ..."
          />

          <button
            type="button"
            className="add-pipeline-create-button"
            onClick={handleCreate}
          >
            Create
          </button>

        </div>
      </div>
    </div>
  );
};

export default AddPipeline;