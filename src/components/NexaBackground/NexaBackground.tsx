import "./NexaBackground.css";

import { ChevronDown } from "lucide-react";
import nexaLogo from "../../assets/logo/nexalogo.png";
import nexaVector from "../../assets/background/NexaVector.png";

import settingsLarge from "../../assets/icons/settings-small.png";
import settingsSmall from "../../assets/icons/settings-large.png";
import blueLines from "../../assets/icons/blue-lines.png";
import flowDiagram from "../../assets/icons/flow-diagram.png";
import purpleChart from "../../assets/icons/purple-chart.png";
import serverImage from "../../assets/icons/server.png";

const NexaBackground = () => {
  return (
    <div className="nexa-background">

      {/* =====================================================
          NEXA LOGO
      ===================================================== */}

      <img
        src={nexaLogo}
        alt="Nexa"
        className="nexa-logo"
      />


      {/* =====================================================
          LANGUAGE SELECTOR
      ===================================================== */}

      <div
        className="language-selector"
        role="button"
        tabIndex={0}
      >
        <span className="language-icon">
            🌐
        </span>

        <span className="language-text">
          English
        </span>

        <ChevronDown className="language-arrow" />
      </div>


      {/* =====================================================
          LARGE NEXA INFINITY VECTOR
      ===================================================== */}

      <img
        src={nexaVector}
        alt=""
        aria-hidden="true"
        className="nexa-vector"
      />


      {/* =====================================================
          TOP RIGHT FLOW DIAGRAM
      ===================================================== */}

      <img
        src={flowDiagram}
        alt=""
        aria-hidden="true"
        className="flow-diagram"
      />


      {/* =====================================================
          LEFT BLUE LINES
      ===================================================== */}

      <img
        src={blueLines}
        alt=""
        aria-hidden="true"
        className="blue-lines"
      />


      {/* =====================================================
          BOTTOM LEFT SERVER
      ===================================================== */}

      <img
        src={serverImage}
        alt=""
        aria-hidden="true"
        className="server-image"
      />


      {/* =====================================================
          RIGHT PURPLE CHART
      ===================================================== */}

      <img
        src={purpleChart}
        alt=""
        aria-hidden="true"
        className="purple-chart"
      />


      {/* =====================================================
          BOTTOM RIGHT GEARS
      ===================================================== */}

      {/* Large gear */}
      <img
        src={settingsLarge}
        alt=""
        aria-hidden="true"
        className="settings-large"
      />

      {/* Two smaller gears */}
      <img
        src={settingsSmall}
        alt=""
        aria-hidden="true"
        className="settings-small"
      />

    </div>
  );
};

export default NexaBackground;