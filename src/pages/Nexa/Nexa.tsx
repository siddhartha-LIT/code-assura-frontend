import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Nexa.css";

import NexaBackground from "../../components/NexaBackground/NexaBackground";
import LoginModal from "../../components/modals/LoginModal/LoginModal";
import RoleSelectionModal from "../../components/modals/RoleSelectionModal/RoleSelectionModal";
import RolePasswordModal from "../../components/modals/RolePasswordModal/RolePasswordModal";
import ResetPasswordModal from "../../components/modals/ResetPasswordModal/ResetPasswordModal";
import CheckEmailModal from "../../components/modals/CheckEmailModal/CheckEmailModal";
import SetNewPasswordModal from "../../components/modals/SetNewPasswordModal/SetNewPasswordModal";
import PasswordUpdatedModal from "../../components/modals/PasswordUpdateModal/PasswordUpdateModal";
import SignUpModal from "../../components/modals/SignUpModal/SignUpModal";
import EmailVerifiedModal from "../../components/modals/EmailVerifiedModal/EmailVerifiedModal";
import WorkspaceSetupModal from "../../components/modals/WorkspaceSetupModal/WorkspaceSetupModal";

type NexaStep =
  | "login"
  | "workspace"
  | "password"
  | "reset-password"
  | "check-email"
  | "set-new-password"
  | "password-updated"
  | "sign-up"
  | "email-verified"
  | "workspace-setup";

interface Workspace {
  name: string;
  role: "Owner" | "Member";
}

const Nexa = () => {
  const navigate = useNavigate();

  /* =====================================================
     CURRENT SCREEN
  ===================================================== */

  const [step, setStep] = useState<NexaStep>("login");

  /* =====================================================
     EMAIL
  ===================================================== */

  const [email, setEmail] = useState("");

  /* =====================================================
     SELECTED WORKSPACE
  ===================================================== */

  const [selectedWorkspace, setSelectedWorkspace] =
    useState<Workspace | null>(null);

  /* =====================================================
     LOGIN → WORKSPACE
  ===================================================== */

  const handleContinue = () => {
    setStep("workspace");
  };

  /* =====================================================
     LOGIN → SIGN UP
  ===================================================== */

  const handleSignUp = () => {
    setStep("sign-up");
  };

  /* =====================================================
     SIGN UP → LOGIN
  ===================================================== */

  const handleSignInFromSignUp = () => {
    setStep("login");
  };

  /* =====================================================
     SIGN UP → EMAIL VERIFIED
  ===================================================== */

  const handleVerifyEmail = () => {
    setStep("email-verified");
  };

  /* =====================================================
     EMAIL VERIFIED → WORKSPACE SETUP
  ===================================================== */

  const handleContinueToWorkspaceSetup = () => {
    setStep("workspace-setup");
  };

  /* =====================================================
     WORKSPACE → PASSWORD
  ===================================================== */

  const handleWorkspaceSelect = (
    workspace: Workspace
  ) => {
    setSelectedWorkspace(workspace);

    setStep("password");
  };

  /* =====================================================
     DIFFERENT EMAIL
  ===================================================== */

  const handleDifferentEmail = () => {
    setEmail("");

    setSelectedWorkspace(null);

    setStep("login");
  };

  /* =====================================================
     PASSWORD → RESET PASSWORD
  ===================================================== */

  const handleForgotPassword = () => {
    setStep("reset-password");
  };

  /* =====================================================
     RESET PASSWORD → CHECK EMAIL
  ===================================================== */

  const handleSendResetLink = () => {
    setStep("check-email");
  };

  /* =====================================================
     CHECK EMAIL → SET NEW PASSWORD
  ===================================================== */

  const handleOpenResetLink = () => {
    setStep("set-new-password");
  };

  /* =====================================================
     SET NEW PASSWORD → PASSWORD UPDATED
  ===================================================== */

  const handleResetPassword = () => {
    setStep("password-updated");
  };

  /* =====================================================
     PASSWORD → DIFFERENT WORKSPACE
  ===================================================== */

  const handleDifferentWorkspace = () => {
    setSelectedWorkspace(null);

    setStep("workspace");
  };

  /* =====================================================
     SIGN IN
  ===================================================== */

  const handleSignIn = (password: string) => {
    console.log("Sign in:", {
      email,
      workspace: selectedWorkspace,
      password,
    });

    /*
     * Projects is the first screen after login.
     *
     * Projects.tsx will determine whether to show:
     * - New Project screen, when there are no projects
     * - Projects screen, when projects exist
     */
    navigate("/devops/projects");
  };

  /* =====================================================
     BACK TO SIGN IN
  ===================================================== */

  const handleBackToSignIn = () => {
    setStep("login");
  };

  /* =====================================================
     PASSWORD UPDATED → LOGIN
  ===================================================== */

  const handleContinueToSignIn = () => {
    setStep("login");
  };

  return (
    <div className="nexa-page">

      {/* =================================================
          COMMON BACKGROUND
      ================================================= */}

      <NexaBackground />

      {/* =================================================
          CENTER MODAL
      ================================================= */}

      <main className="nexa-content">

        {/* =================================================
            LOGIN
        ================================================= */}

        {step === "login" && (
          <LoginModal
            email={email}
            onEmailChange={setEmail}
            onContinue={handleContinue}
            onSignUp={handleSignUp}
          />
        )}

        {/* =================================================
            SIGN UP
        ================================================= */}

        {step === "sign-up" && (
          <SignUpModal
            email={email}
            onEmailChange={setEmail}
            onVerifyEmail={handleVerifyEmail}
            onSignIn={handleSignInFromSignUp}
          />
        )}

        {/* =================================================
            EMAIL VERIFIED
        ================================================= */}

        {step === "email-verified" && (
          <EmailVerifiedModal
            onContinue={handleContinueToWorkspaceSetup}
          />
        )}

        {/* =================================================
            WORKSPACE SETUP
        ================================================= */}

        {step === "workspace-setup" && (
          <WorkspaceSetupModal
            onComplete={() => {
              /*
               * First-time users also land on Projects.
               * Projects.tsx will show the New Project screen
               * when no projects exist yet.
               */
              navigate("/devops/projects");
            }}
          />
        )}

        {/* =================================================
            CHOOSE WORKSPACE
        ================================================= */}

        {step === "workspace" && (
          <RoleSelectionModal
            email={email}
            selectedWorkspace={selectedWorkspace}
            onWorkspaceSelect={handleWorkspaceSelect}
            onDifferentEmail={handleDifferentEmail}
          />
        )}

        {/* =================================================
            PASSWORD
        ================================================= */}

        {step === "password" && selectedWorkspace && (
          <RolePasswordModal
            email={email}
            selectedWorkspace={selectedWorkspace}
            onDifferentWorkspace={handleDifferentWorkspace}
            onSignIn={handleSignIn}
            onForgotPassword={handleForgotPassword}
          />
        )}

        {/* =================================================
            RESET PASSWORD
        ================================================= */}

        {step === "reset-password" && (
          <ResetPasswordModal
            email={email}
            onEmailChange={setEmail}
            onSendResetLink={handleSendResetLink}
            onBackToSignIn={handleBackToSignIn}
          />
        )}

        {/* =================================================
            CHECK YOUR EMAIL
        ================================================= */}

        {step === "check-email" && (
          <CheckEmailModal
            email={email}
            onBackToSignIn={handleBackToSignIn}
            onOpenResetLink={handleOpenResetLink}
          />
        )}

        {/* =================================================
            SET A NEW PASSWORD
        ================================================= */}

        {step === "set-new-password" && (
          <SetNewPasswordModal
            email={email}
            onResetPassword={handleResetPassword}
          />
        )}

        {/* =================================================
            PASSWORD UPDATED
        ================================================= */}

        {step === "password-updated" && (
          <PasswordUpdatedModal
            onContinueToSignIn={handleContinueToSignIn}
          />
        )}

      </main>
    </div>
  );
};

export default Nexa;