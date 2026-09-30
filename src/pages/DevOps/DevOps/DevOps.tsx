import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import createFirstProject from "../../../assets/illustrations/create-first-project.svg";

import "./DevOps.css";

const DevOps = () => {
  const navigate = useNavigate();

  const handleNewProject = () => {
    navigate("/devops/new-project");
  };

  return (
    <section className="empty-project-state">
      <img
        src={createFirstProject}
        alt="Create your first project"
        className="create-project-illustration"
      />

      <h1>
        Create your first project
      </h1>

      <p>
        Projects are where you connect tools and track their health.
        Once you
        <br />
        create one, it’ll show up here.
      </p>

      <button
        type="button"
        className="create-project-button"
        onClick={handleNewProject}
      >
        <Plus
          size={17}
          strokeWidth={2.2}
        />

        <span>
          New project
        </span>
      </button>
    </section>
  );
};

export default DevOps;
