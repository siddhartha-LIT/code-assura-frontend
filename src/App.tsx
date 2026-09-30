import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DevOpsLayout from "./pages/DevOps/DevOpsLayout/DevOpsLayout";
import DevOps from "./pages/DevOps/DevOps/DevOps";
import NewProject from "./pages/DevOps/NewProject/NewProject";
import Projects from "./pages/DevOps/Projects/Projects";
import CreatePipeline from "./pages/DevOps/CreatePipeline/CreatePipeline";
import AddPipeline from "./pages/DevOps/AddPipeline/AddPipeline";

import ProjectDetails from "./pages/DevOps/ProjectDetails/ProjectDetails";

import PipelineConfiguration from "./pages/DevOps/PipelineConfiguration/PipelineConfiguration";

import PipelineRunLayout from "./pages/DevOps/PipelineRunLayout/PipelineRunLayout";
import PipelineRun from "./pages/DevOps/PipelineRun/PipelineRun";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<Navigate to="/devops" replace />}
        />

        {/* =================================================
            DEVOPS APPLICATION
            Existing website layout
        ================================================= */}
        <Route
          path="/devops"
          element={<DevOpsLayout />}
        >

          {/* Home */}
          <Route
            index
            element={<DevOps />}
          />

          {/* New Project */}
          <Route
            path="new-project"
            element={<NewProject />}
          />

          {/* Projects */}
          <Route
            path="projects"
            element={<Projects />}
          />

          {/* Project Details */}
          <Route
            path="projects/:projectId"
            element={<ProjectDetails />}
          />

          {/* Create Pipeline Empty State */}
          <Route
            path="projects/:projectId/create-pipeline"
            element={<CreatePipeline />}
          />

          {/* Add Pipeline Form */}
          <Route
            path="projects/:projectId/add-pipeline"
            element={<AddPipeline />}
          />

          {/* Pipeline Configuration */}
          <Route
            path="projects/:projectId/configure"
            element={<PipelineConfiguration />}
          />

        </Route>


        {/* =================================================
            PIPELINE RUN
            Separate layout + separate sidebar
        ================================================= */}
        <Route
          path="/devops/projects/:projectId/run/:runId"
          element={<PipelineRunLayout />}
        >
          <Route
            index
            element={<PipelineRun />}
          />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
