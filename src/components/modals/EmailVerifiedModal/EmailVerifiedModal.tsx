import checkEmailIcon from "../../../assets/icons/check-email.png";

import "./EmailVerifiedModal.css";

interface EmailVerifiedModalProps {
  onContinue: () => void;
}

const EmailVerifiedModal = ({
  onContinue,
}: EmailVerifiedModalProps) => {
  return (
    <div className="email-verified-modal">

      {/* Email Verified Icon */}

      <div className="email-verified-icon">
        <img
          src={checkEmailIcon}
          alt=""
        />
      </div>


      {/* Title */}

      <h1>
        Email Verified
      </h1>


      {/* Description */}

      <p>
        Your email has been verified. Please set up your
        workspace.
      </p>


      {/* Continue */}

      <button
        type="button"
        onClick={onContinue}
      >
        Continue to workspace setup
      </button>

    </div>
  );
};

export default EmailVerifiedModal;