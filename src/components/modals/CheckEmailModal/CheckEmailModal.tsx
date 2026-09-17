import checkEmailIcon from "../../../assets/icons/check-email.png";

import "./CheckEmailModal.css";

interface CheckEmailModalProps {
  email: string;
  onBackToSignIn: () => void;
  onOpenResetLink: () => void;
}

const CheckEmailModal = ({
  email,
  onBackToSignIn,
  onOpenResetLink,
}: CheckEmailModalProps) => {
  return (
    <div className="check-email-modal">

      {/* =================================================
          EMAIL ICON
      ================================================= */}

      <div className="check-email-icon">
        <img
          src={checkEmailIcon}
          alt=""
        />
      </div>


      {/* =================================================
          TITLE
      ================================================= */}

      <h1>
        Check your email
      </h1>


      {/* =================================================
          DESCRIPTION
      ================================================= */}

      <p className="check-email-description">
        We sent a password reset link to
      </p>


      {/* =================================================
          EMAIL
      ================================================= */}

      <div className="check-email-address">
        {email || "name@company.com"}
      </div>


      {/* =================================================
          DIDN'T GET IT
      ================================================= */}

      <p className="resend-text">
        Didn’t get it? Check spam, or{" "}
        <button
          type="button"
          onClick={onOpenResetLink}
        >
          resend the email.
        </button>
      </p>


      {/* =================================================
          BACK TO SIGN IN
      ================================================= */}

      <button
        type="button"
        className="check-email-back"
        onClick={onBackToSignIn}
      >
        ←&nbsp; Back to sign in
      </button>

    </div>
  );
};

export default CheckEmailModal;