import "./SignUpModal.css";

interface SignUpModalProps {
  email: string;
  onEmailChange: (email: string) => void;
  onVerifyEmail: () => void;
  onSignIn: () => void;
}

const SignUpModal = ({
  email,
  onEmailChange,
  onVerifyEmail,
  onSignIn,
}: SignUpModalProps) => {
  return (
    <div className="signup-modal">

      {/* Logo */}

      <h1 className="signup-logo">
        nexa
      </h1>


      {/* Title */}

      <h2>
        Sign up for Nexa
      </h2>


      {/* Work Email */}

      <label htmlFor="signup-email">
        Work email address
      </label>

      <p className="signup-helper-text">
        Used for account recovery and described in the Nexa Privacy
        Notice.
      </p>

      <input
        id="signup-email"
        type="email"
        placeholder="name@company.com"
        value={email}
        onChange={(event) =>
          onEmailChange(event.target.value)
        }
      />


      {/* Workspace Name */}

      <label htmlFor="workspace-name">
        Workspace name
      </label>

      <p className="signup-helper-text">
        Choose a name for your workspace. You can change this
        later in settings.
      </p>

      <input
        id="workspace-name"
        type="text"
        placeholder="Your workspace name"
      />


      {/* Verify Email */}

      <button
        type="button"
        className="signup-primary-button"
        onClick={onVerifyEmail}
      >
        Verify email address
      </button>


      {/* OR */}

      <div className="signup-divider">

        <span></span>

        <p>or</p>

        <span></span>

      </div>


      {/* Sign In */}

      <button
        type="button"
        className="signup-signin-button"
        onClick={onSignIn}
      >
        Sign in to an existing workspace
      </button>

    </div>
  );
};

export default SignUpModal;