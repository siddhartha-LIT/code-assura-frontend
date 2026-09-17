import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Nexa from "./pages/Nexa/Nexa";

import DevOpsLayout from "./pages/DevOps/DevOpsLayout";
import DevOps from "./pages/DevOps/DevOps";
import NewProject from "./pages/DevOps/NewProject";
import Projects from "./pages/DevOps/Projects";
import CreatePipeline from "./pages/DevOps/CreatePipeline";
import AddPipeline from "./pages/DevOps/AddPipeline";

import ProjectDetails from "./pages/DevOps/ProjectDetails/ProjectDetails";

import PipelineConfiguration from "./pages/DevOps/PipelineConfiguration/PipelineConfiguration";

import PipelineRunLayout from "./pages/DevOps/PipelineRunLayout/PipelineRunLayout";
import PipelineRun from "./pages/DevOps/PipelineRun/PipelineRun";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* =================================================
            NEXA AUTHENTICATION
        ================================================= */}
        <Route
          path="/"
          element={<Nexa />}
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