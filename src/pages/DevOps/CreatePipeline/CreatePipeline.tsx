import { Plus } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import createPipelineIllustration from "../../../assets/illustrations/create-pipeline.svg";

import "./CreatePipeline.css";

const CreatePipeline = () => {
  const navigate = useNavigate();
  const { projectId } = useParams();

  /* =========================================================
     ADD PIPELINE
  ========================================================= */

  const handleAddPipeline = () => {
    navigate(
      `/devops/projects/${projectId}/add-pipeline`
    );
  };

  return (
    <section className="create-pipeline-page">
      <div className="create-pipeline-empty-state">

        {/* =================================================
            ILLUSTRATION
        ================================================= */}

        <img
          src={createPipelineIllustration}
          alt="Create your pipeline"
          className="create-pipeline-illustration"
        />

        {/* =================================================
            TITLE
        ================================================= */}

        <h1>
          Create your Pipeline
        </h1>

        {/* =================================================
            DESCRIPTION
        ================================================= */}

        <p>
          Projects are where you connect tools and track their health.
          Once you
          <br />
          create one, it’ll show up here.
        </p>

        {/* =================================================
            ADD PIPELINE
        ================================================= */}

        <button
          type="button"
          className="add-pipeline-button"
          onClick={handleAddPipeline}
        >
          <Plus
            size={17}
            strokeWidth={2.2}
          />

          <span>
            Add pipeline
          </span>
        </button>

      </div>
    </section>
  );
};

export default CreatePipeline;
