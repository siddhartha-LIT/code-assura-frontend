import "./LoginModal.css";

interface LoginModalProps {
  email: string;
  onEmailChange: (email: string) => void;
  onContinue: () => void;
  onSignUp: () => void;
}

const LoginModal = ({
  email,
  onEmailChange,
  onContinue,
  onSignUp,
}: LoginModalProps) => {
  return (
    <div className="nexa-card">

      <h1>
        nexa
      </h1>

      <p>
        Sign in to access your workspace using your email address.
      </p>

      {/* Email Address */}

      <label htmlFor="email">
        Email address<span>*</span>
      </label>

      <input
        id="email"
        type="email"
        placeholder="name@company.com"
        value={email}
        onChange={(event) =>
          onEmailChange(event.target.value)
        }
      />

      {/* Continue */}

      <button
        type="button"
        onClick={onContinue}
      >
        Continue
      </button>

      {/* Sign Up */}

      <div
        className="signup-text"
        onClick={onSignUp}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            onSignUp();
          }
        }}
      >
        New to Nexa? Sign up
      </div>

    </div>
  );
};

export default LoginModal;