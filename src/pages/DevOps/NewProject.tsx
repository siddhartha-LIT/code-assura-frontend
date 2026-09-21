import { useState } from "react";
import { useNavigate } from "react-router-dom";

import "./NewProject.css";

interface Project {
  id: number;
  name: string;
  description: string;
}

const NewProject = () => {
  const navigate = useNavigate();

  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");

  const handleCreate = () => {
    if (!projectName.trim()) {
      return;
    }

    const newProject: Project = {
      id: Date.now(),
      name: projectName.trim(),
      description: description.trim(),
    };

    /*
     * Store the project temporarily in localStorage.
     * This is frontend-only for now.
     * We can replace this with your API later.
     */
    const existingProjects = localStorage.getItem("devops-projects");

    const projects: Project[] = existingProjects
      ? JSON.parse(existingProjects)
      : [];

    localStorage.setItem(
      "devops-projects",
      JSON.stringify([...projects, newProject])
    );

    navigate(`/devops/projects/${newProject.id}/configure`);
  };

  return (
    <div className="new-project-page">
      <div className="new-project-card">
        <h1>New Project</h1>

        <div className="new-project-field">
          <label htmlFor="project-name">
            Enter an project name
          </label>

          <input
            id="project-name"
            type="text"
            placeholder="Enter you project name"
            value={projectName}
            onChange={(event) =>
              setProjectName(event.target.value)
            }
          />
        </div>

        <div className="new-project-field">
          <label htmlFor="project-description">
            Description
          </label>

          <textarea
            id="project-description"
            placeholder="Hi this project deals with ..."
            value={description}
            onChange={(event) =>
              setDescription(event.target.value)
            }
          />
        </div>

        <button
          type="button"
          className="new-project-create-button"
          onClick={handleCreate}
          disabled={!projectName.trim()}
        >
          Create
        </button>
      </div>
    </div>
  );
};

export default NewProject;