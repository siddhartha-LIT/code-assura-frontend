import { Link } from "react-router-dom";

import brandMark from "../../assets/brand/orvion-mark.svg";

import "./OrvionBrand.css";

interface OrvionBrandProps {
  className?: string;
  showName?: boolean;
  to?: string;
}

const OrvionBrand = ({ className = "", showName = true, to }: OrvionBrandProps) => {
  const content = (
    <>
      <img className="orvion-brand-mark" src={brandMark} alt="" aria-hidden="true" />
      {showName && <span className="orvion-brand-name"><strong>Orvion</strong> AI</span>}
    </>
  );
  const classes = `orvion-brand ${className}`.trim();

  return to
    ? <Link className={classes} to={to} aria-label="Orvion AI">{content}</Link>
    : <span className={classes} aria-label="Orvion AI">{content}</span>;
};

export default OrvionBrand;
