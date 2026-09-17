import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";

import "./RolePasswordModal.css";

interface Workspace {
  name: string;
  role: "Owner" | "Member";
}

interface RolePasswordModalProps {
  email: string;
  selectedWorkspace: Workspace;
  onDifferentWorkspace: () => void;
  onSignIn: (password: string) => void;
  onForgotPassword: () => void;
}

const RolePasswordModal = ({
  email,
  selectedWorkspace,
  onDifferentWorkspace,
  onSignIn,
  onForgotPassword,
}: RolePasswordModalProps) => {

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="password-modal">

      {/* =====================================================
          TITLE
      ===================================================== */}

      <h1>
        Password
      </h1>


      {/* =====================================================
          DESCRIPTION
      ===================================================== */}

      <p className="password-description">
        Enter password for selected workspace.
      </p>


      {/* =====================================================
          SELECTED WORKSPACE
      ===================================================== */}

      <div className="selected-workspace">

        {/* Check Circle */}

        <div className="selected-workspace-check">
          <Check
            size={15}
            strokeWidth={3}
          />
        </div>


        {/* Workspace Details */}

        <div className="selected-workspace-info">

          <div className="selected-workspace-top">

            <span className="selected-workspace-name">
              {selectedWorkspace.name}
            </span>

            <button
              type="button"
              className="not-you-button"
              onClick={onDifferentWorkspace}
            >
              Not you?
            </button>

          </div>


          <span
            className={`selected-workspace-role ${
              selectedWorkspace.role === "Owner"
                ? "owner"
                : ""
            }`}
          >
            {selectedWorkspace.role}
          </span>


          <span className="selected-workspace-email">
            {email || "name@company.com"}
          </span>

        </div>

      </div>


      {/* =====================================================
          PASSWORD LABEL
      ===================================================== */}

      <label
        htmlFor="password"
        className="password-label"
      >
        Password<span>*</span>
      </label>


      {/* =====================================================
          PASSWORD INPUT
      ===================================================== */}

      <div className="password-input-wrapper">

        <input
          id="password"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(event) =>
            setPassword(event.target.value)
          }
        />

        <button
          type="button"
          className="password-visibility"
          onClick={() =>
            setShowPassword(!showPassword)
          }
          aria-label={
            showPassword
              ? "Hide password"
              : "Show password"
          }
        >
          {showPassword ? (
            <Eye size={19} />
          ) : (
            <EyeOff size={19} />
          )}
        </button>

      </div>


      {/* =====================================================
          FORGOT PASSWORD
      ===================================================== */}

      <div className="forgot-password-container">

        <button
            type="button"
            className="forgot-password"
            onClick={onForgotPassword}
            >
            Forgot password?
        </button>

      </div>


      {/* =====================================================
          SIGN IN
      ===================================================== */}

      <button
        type="button"
        className="sign-in-button"
        onClick={() => onSignIn(password)}
      >
        Sign in
      </button>

    </div>
  );
};

export default RolePasswordModal;