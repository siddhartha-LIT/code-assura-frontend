import "./PasswordUpdateModal.css";

interface PasswordUpdatedModalProps {
  onContinueToSignIn: () => void;
}

const PasswordUpdatedModal = ({
  onContinueToSignIn,
}: PasswordUpdatedModalProps) => {
  return (
    <div className="password-updated-modal">

      {/* Green shield icon */}
      <div className="password-updated-icon">
        ✓
      </div>

      {/* Title */}
      <h1>
        Password updated
      </h1>

      {/* Description */}
      <p>
        Your password has been changed. Use it next time you
        sign in.
      </p>

      {/* Continue button */}
      <button
        type="button"
        onClick={onContinueToSignIn}
      >
        Continue to sign in
      </button>

    </div>
  );
};

export default PasswordUpdatedModal;