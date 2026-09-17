import "./ResetPasswordModal.css";

interface ResetPasswordModalProps {
  email: string;
  onEmailChange: (email: string) => void;
  onSendResetLink: () => void;
  onBackToSignIn: () => void;
}

const ResetPasswordModal = ({
  email,
  onEmailChange,
  onSendResetLink,
  onBackToSignIn,
}: ResetPasswordModalProps) => {
  return (
    <div className="reset-password-modal">

      {/* Title */}
      <h1>
        Reset your password
      </h1>


      {/* Description */}
      <p className="reset-password-description">
        Enter the email on your account and we’ll send a link to
        reset your password.
      </p>


      {/* Email Label */}
      <label
        htmlFor="reset-email"
        className="reset-email-label"
      >
        Email address<span>*</span>
      </label>


      {/* Email Input */}
      <input
        id="reset-email"
        type="email"
        value={email}
        placeholder="name@company.com"
        onChange={(event) =>
          onEmailChange(event.target.value)
        }
      />


      {/* Send Reset Link */}
      <button
        type="button"
        className="send-reset-button"
        onClick={onSendResetLink}
      >
        Send reset link
      </button>


      {/* Back to Sign In */}
      <button
        type="button"
        className="back-to-signin"
        onClick={onBackToSignIn}
      >
        ←&nbsp; Back to sign in
      </button>

    </div>
  );
};

export default ResetPasswordModal;