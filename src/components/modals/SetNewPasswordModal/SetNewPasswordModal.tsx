import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import "./SetNewPasswordModal.css";

interface SetNewPasswordModalProps {
  email: string;
  onResetPassword: () => void;
}

const SetNewPasswordModal = ({
  email,
  onResetPassword,
}: SetNewPasswordModalProps) => {

  const [newPassword, setNewPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [showNewPassword, setShowNewPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);


  return (
    <div className="set-password-modal">

      {/* =================================================
          TITLE
      ================================================= */}

      <h1>
        Set a new password
      </h1>


      {/* =================================================
          EMAIL
      ================================================= */}

      <p className="set-password-email">
        For {email || "name@company.com"}
      </p>


      {/* =================================================
          NEW PASSWORD
      ================================================= */}

      <label htmlFor="new-password">
        New password<span>*</span>
      </label>

      <div className="set-password-input-wrapper">

        <input
          id="new-password"
          type={showNewPassword ? "text" : "password"}
          placeholder="At least 8 characters"
          value={newPassword}
          onChange={(event) =>
            setNewPassword(event.target.value)
          }
        />

        <button
          type="button"
          className="set-password-eye"
          onClick={() =>
            setShowNewPassword(!showNewPassword)
          }
        >
          {showNewPassword ? (
            <Eye size={19} />
          ) : (
            <EyeOff size={19} />
          )}
        </button>

      </div>


      {/* =================================================
          CONFIRM PASSWORD
      ================================================= */}

      <label htmlFor="confirm-password">
        Confirm new password<span>*</span>
      </label>

      <div className="set-password-input-wrapper">

        <input
          id="confirm-password"
          type={
            showConfirmPassword
              ? "text"
              : "password"
          }
          placeholder="Re-enter password"
          value={confirmPassword}
          onChange={(event) =>
            setConfirmPassword(event.target.value)
          }
        />

        <button
          type="button"
          className="set-password-eye"
          onClick={() =>
            setShowConfirmPassword(
              !showConfirmPassword
            )
          }
        >
          {showConfirmPassword ? (
            <Eye size={19} />
          ) : (
            <EyeOff size={19} />
          )}
        </button>

      </div>


      {/* =================================================
          RESET PASSWORD
      ================================================= */}

      <button
        type="button"
        className="reset-password-button"
        onClick={onResetPassword}
      >
        Reset password
      </button>

    </div>
  );
};

export default SetNewPasswordModal;