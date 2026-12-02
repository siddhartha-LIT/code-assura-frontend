import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DevOpsLayout from "./pages/DevOps/DevOpsLayout/DevOpsLayout";
import NewProject from "./pages/DevOps/NewProject/NewProject";
import Projects from "./pages/DevOps/Projects/Projects";
import CreatePipeline from "./pages/DevOps/CreatePipeline/CreatePipeline";
import AddPipeline from "./pages/DevOps/AddPipeline/AddPipeline";

import ProjectDetails from "./pages/DevOps/ProjectDetails/ProjectDetails";

import PipelineConfiguration from "./pages/DevOps/PipelineConfiguration/PipelineConfiguration";

import PipelineRunLayout from "./pages/DevOps/PipelineRunLayout/PipelineRunLayout";
import PipelineRun from "./pages/DevOps/PipelineRun/PipelineRun";
import Dashboard from "./pages/DevOps/Dashboard/Dashboard";
import ComingSoon from "./pages/DevOps/ComingSoon/ComingSoon";
import PipelineOverview from "./pages/DevOps/PipelineOverview/PipelineOverview";
import RunHistory from "./pages/DevOps/RunHistory/RunHistory";
import SecurityCommandCenter from "./pages/DevOps/Security/SecurityCommandCenter";
import AzureCloudConnections from "./pages/DevOps/Integrations/AzureCloudConnections";
import ContinuousDelivery from "./pages/DevOps/ContinuousDelivery/ContinuousDelivery";
import CDWizard from "./pages/DevOps/ContinuousDelivery/ProjectCDWizard";
import Deployments from "./pages/DevOps/Deployments/ProjectDeployments";
import CloudProviders from "./pages/DevOps/Integrations/CloudProviders";
import ExecutionRunners from "./pages/DevOps/ExecutionRunners/ExecutionRunners";
import ApprovalsPromotions from "./pages/DevOps/Approvals/ApprovalsPromotions";
import AuthPreview from "./pages/AuthPreview/AuthPreview";
import PerformanceTesting from "./pages/DevOps/PerformanceTesting/PerformanceTesting";
import DoraMetrics from "./pages/DevOps/DoraMetrics/DoraMetrics";
import Monitoring from "./pages/DevOps/Monitoring/Monitoring";
import DevGovOps from "./pages/DevOps/Governance/DevGovOps";
import OrganizationsAccess from "./pages/DevOps/Administration/OrganizationsAccess";
import { AccessDeniedPage, ProtectedRoute, SignInPage, WorkspacePage } from "./auth/AuthBoundary";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Development-only authentication experience previews. */}
        {import.meta.env.DEV && (
          <Route path="/preview/auth/:view?" element={<AuthPreview />} />
        )}
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="/workspace" element={<WorkspacePage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Navigate to="/devops/dashboard" replace />} />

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
            element={<Navigate to="dashboard" replace />}
          />

          <Route path="dashboard" element={<Dashboard />} />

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

          <Route path="projects/new" element={<NewProject />} />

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

          <Route path="projects/:projectId/pipelines/:pipelineId" element={<PipelineOverview />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/configure/ci" element={<PipelineConfiguration />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/configure/cd" element={<CDWizard />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/cd" element={<ContinuousDelivery view="configurations" />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/environments" element={<ContinuousDelivery view="environments" />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/strategies" element={<ContinuousDelivery view="strategies" />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/runs" element={<RunHistory />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/deployments" element={<Deployments />} />
          <Route path="projects/:projectId/pipelines/:pipelineId/promotions" element={<ApprovalsPromotions />} />

          <Route path="deployments" element={<Deployments />} />
          <Route path="cd/configurations" element={<ContinuousDelivery view="configurations" />} />
          <Route path="cd/environments" element={<ContinuousDelivery view="environments" />} />
          <Route path="cd/strategies" element={<ContinuousDelivery view="strategies" />} />
          <Route path="security" element={<SecurityCommandCenter />} />
          <Route path="security/findings" element={<SecurityCommandCenter />} />
          <Route path="security/analytics" element={<SecurityCommandCenter />} />
          <Route path="security/policies" element={<SecurityCommandCenter />} />
          <Route path="security/remediation" element={<SecurityCommandCenter />} />
          <Route path="security/compliance" element={<SecurityCommandCenter />} />
          <Route path="security/audit" element={<SecurityCommandCenter />} />
          <Route path="performance-testing" element={<PerformanceTesting />} />
          <Route path="qa-environment" element={<Navigate to="/devops/performance-testing" replace />} />
          <Route path="qa-environment/performance" element={<Navigate to="/devops/performance-testing" replace />} />
          <Route path="quality" element={<Navigate to="/devops/security/policies" replace />} />
          <Route path="releases" element={<ApprovalsPromotions />} />
          <Route path="assessment" element={<DoraMetrics />} />
          <Route path="risks" element={<ComingSoon title="Operational Risk Register" />} />
          <Route path="infrastructure" element={<ComingSoon title="Infrastructure as Code" />} />
          <Route path="execution-runners" element={<ExecutionRunners />} />
          <Route path="operations" element={<Monitoring />} />
          <Route path="governance/policies" element={<DevGovOps view="policies" />} />
          <Route path="governance/risk-change" element={<DevGovOps view="risk-change" />} />
          <Route path="governance/release-readiness" element={<DevGovOps view="release-readiness" />} />
          <Route path="governance/finops" element={<DevGovOps view="finops" />} />
          <Route path="governance/operations" element={<DevGovOps view="operations" />} />
          <Route path="governance/evidence" element={<DevGovOps view="evidence" />} />
          <Route path="integrations" element={<Navigate to="cloud-providers" replace />} />
          <Route path="integrations/cloud-providers" element={<CloudProviders />} />
          <Route path="integrations/cloud-providers/azure" element={<AzureCloudConnections />} />
          <Route path="integrations/azure" element={<Navigate to="/devops/integrations/cloud-providers/azure" replace />} />
          <Route path="settings" element={<ComingSoon title="Settings & Administration" />} />
          <Route path="administration/organizations" element={<OrganizationsAccess />} />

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

        <Route
          path="/devops/projects/:projectId/pipelines/:pipelineId/runs/:runId"
          element={<PipelineRunLayout />}
        >
          <Route index element={<PipelineRun />} />
        </Route>
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
