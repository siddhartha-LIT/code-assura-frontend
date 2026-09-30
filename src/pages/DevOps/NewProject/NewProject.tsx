import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { createProject } from "../../../services/projects";

import "./NewProject.css";

interface Project {
  id: number | string;
  name: string;
  description: string;
}

const NewProject = () => {
  const navigate = useNavigate();

  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleCreate = async () => {
    if (!projectName.trim()) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const newProject = await createProject({
        name: projectName.trim(),
        description: description.trim(),
      });

      try {
        const existingProjects = localStorage.getItem("devops-projects");
        const projects: Project[] = existingProjects
          ? JSON.parse(existingProjects)
          : [];

        localStorage.setItem(
          "devops-projects",
          JSON.stringify([...projects, newProject])
        );
      } catch {
        // Project creation succeeded on the server; local persistence is best-effort.
      }

      navigate("/devops/projects");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create project. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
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
          disabled={!projectName.trim() || isSubmitting}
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
  );
};

export default NewProject;
