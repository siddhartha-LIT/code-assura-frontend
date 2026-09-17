import { useState } from "react";
import { Check, ChevronDown, Plus, UserRound } from "lucide-react";

import "./WorkspaceSetupModal.css";

interface WorkspaceSetupModalProps {
  onComplete: () => void;
}

type SetupStep = 1 | 2 | 3;

const WorkspaceSetupModal = ({
  onComplete,
}: WorkspaceSetupModalProps) => {
  const [currentStep, setCurrentStep] =
    useState<SetupStep>(1);

  const [workspaceName, setWorkspaceName] =
    useState("LIT");

  const [teamSize, setTeamSize] =
    useState("11-50");

  const [selectedTools, setSelectedTools] =
    useState<string[]>(["Git / GitHub"]);

  const [teamMembers, setTeamMembers] = useState([
    {
      email: "ravi@lit.com",
      role: "Owner",
    },
    {
      email: "sandeep@lit.com",
      role: "Member",
    },
    {
      email: "alex.jones@example.com",
      role: "Member",
    },
    {
      email: "jessica.smith@company.com",
      role: "Member",
    },
  ]);

  const toggleTool = (tool: string) => {
    setSelectedTools((current) =>
      current.includes(tool)
        ? current.filter((item) => item !== tool)
        : [...current, tool]
    );
  };

  const handleNext = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      setCurrentStep(3);
      return;
    }

    onComplete();
  };

  const handleBack = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
      return;
    }

    if (currentStep === 3) {
      setCurrentStep(2);
    }
  };

  const handleAddMember = () => {
    setTeamMembers((current) => [
      ...current,
      {
        email: "",
        role: "Member",
      },
    ]);
  };

  const handleMemberEmailChange = (
    index: number,
    value: string
  ) => {
    setTeamMembers((current) =>
      current.map((member, memberIndex) =>
        memberIndex === index
          ? {
              ...member,
              email: value,
            }
          : member
      )
    );
  };

  const handleRoleChange = (
    index: number,
    value: string
  ) => {
    setTeamMembers((current) =>
      current.map((member, memberIndex) =>
        memberIndex === index
          ? {
              ...member,
              role: value,
            }
          : member
      )
    );
  };

  return (
    <div
      className={`workspace-setup-modal workspace-setup-step-${currentStep}`}
    >

      {/* =================================================
          STEPPER
      ================================================= */}

      <div className="workspace-stepper">

        {/* STEP 1 */}

        <div className="workspace-step-item">

          <div
            className={`workspace-step-circle ${
              currentStep === 1
                ? "active"
                : currentStep > 1
                ? "completed"
                : ""
            }`}
          >
            {currentStep > 1 ? (
              <Check size={18} strokeWidth={2} />
            ) : (
              "01"
            )}
          </div>

          <div
            className={`workspace-step-label ${
              currentStep === 1 ? "active" : ""
            }`}
          >
            Workspace setup
          </div>

        </div>


        <div
          className={`workspace-step-line ${
            currentStep > 1 ? "completed" : ""
          }`}
        />


        {/* STEP 2 */}

        <div className="workspace-step-item">

          <div
            className={`workspace-step-circle ${
              currentStep === 2
                ? "active"
                : currentStep > 2
                ? "completed"
                : ""
            }`}
          >
            {currentStep > 2 ? (
              <Check size={18} strokeWidth={2} />
            ) : (
              "02"
            )}
          </div>

          <div
            className={`workspace-step-label ${
              currentStep === 2 ? "active" : ""
            }`}
          >
            Connect tools
          </div>

        </div>


        <div
          className={`workspace-step-line ${
            currentStep > 2 ? "completed" : ""
          }`}
        />


        {/* STEP 3 */}

        <div className="workspace-step-item">

          <div
            className={`workspace-step-circle ${
              currentStep === 3 ? "active" : ""
            }`}
          >
            03
          </div>

          <div
            className={`workspace-step-label ${
              currentStep === 3 ? "active" : ""
            }`}
          >
            Invite team
          </div>

        </div>

      </div>


      {/* =================================================
          STEP 1 — WORKSPACE SETUP
      ================================================= */}

      {currentStep === 1 && (

        <div className="workspace-step-content">

          <label htmlFor="workspace-name">
            Workspace name
          </label>

          <input
            id="workspace-name"
            type="text"
            value={workspaceName}
            onChange={(event) =>
              setWorkspaceName(event.target.value)
            }
          />


          <label>
            Team size
          </label>

          <div className="team-size-options">

            {["1-10", "11-50", "51-200", "200+"].map(
              (size) => (
                <button
                  key={size}
                  type="button"
                  className={
                    teamSize === size
                      ? "team-size-option selected"
                      : "team-size-option"
                  }
                  onClick={() => setTeamSize(size)}
                >
                  {size}
                </button>
              )
            )}

          </div>


          <button
            type="button"
            className="workspace-next-button"
            onClick={handleNext}
          >
            Next
          </button>

        </div>

      )}


      {/* =================================================
          STEP 2 — CONNECT TOOLS
      ================================================= */}

      {currentStep === 2 && (

        <div className="workspace-step-content tools-step">

          {/* DevOps */}

          <div className="tool-category">

            <div className="tool-category-label devops">
              DevOps
            </div>

            <div className="tool-options">

              {[
                "Git / GitHub",
                "Jenkins",
                "Kubernetes",
              ].map((tool) => {

                const isSelected =
                  selectedTools.includes(tool);

                return (
                  <button
                    key={tool}
                    type="button"
                    className={
                      isSelected
                        ? "tool-card selected"
                        : "tool-card"
                    }
                    onClick={() => toggleTool(tool)}
                  >
                    <span>
                      {tool}
                    </span>

                    <span
                      className={
                        isSelected
                          ? "tool-checkbox checked"
                          : "tool-checkbox"
                      }
                    >
                      {isSelected && (
                        <Check
                          size={13}
                          strokeWidth={3}
                        />
                      )}
                    </span>

                  </button>
                );
              })}

            </div>

          </div>


          {/* MLOps */}

          <div className="tool-category">

            <div className="tool-category-label mlops">
              MLOps
            </div>

            <div className="tool-options">

              {[
                "MLflow",
                "Kubeflow",
                "Vertex AI",
              ].map((tool) => {

                const isSelected =
                  selectedTools.includes(tool);

                return (
                  <button
                    key={tool}
                    type="button"
                    className={
                      isSelected
                        ? "tool-card selected"
                        : "tool-card"
                    }
                    onClick={() => toggleTool(tool)}
                  >
                    <span>
                      {tool}
                    </span>

                    <span
                      className={
                        isSelected
                          ? "tool-checkbox checked"
                          : "tool-checkbox"
                      }
                    >
                      {isSelected && (
                        <Check
                          size={13}
                          strokeWidth={3}
                        />
                      )}
                    </span>

                  </button>
                );
              })}

            </div>

          </div>


          {/* AIOps */}

          <div className="tool-category">

            <div className="tool-category-label aiops">
              AIOps
            </div>

            <div className="tool-options">

              {[
                "Splunk",
                "Grafana",
                "Datadog",
              ].map((tool) => {

                const isSelected =
                  selectedTools.includes(tool);

                return (
                  <button
                    key={tool}
                    type="button"
                    className={
                      isSelected
                        ? "tool-card selected"
                        : "tool-card"
                    }
                    onClick={() => toggleTool(tool)}
                  >
                    <span>
                      {tool}
                    </span>

                    <span
                      className={
                        isSelected
                          ? "tool-checkbox checked"
                          : "tool-checkbox"
                      }
                    >
                      {isSelected && (
                        <Check
                          size={13}
                          strokeWidth={3}
                        />
                      )}
                    </span>

                  </button>
                );
              })}

            </div>

          </div>


          {/* Buttons */}

          <div className="workspace-navigation">

            <button
              type="button"
              className="workspace-back-button"
              onClick={handleBack}
            >
              Back
            </button>

            <button
              type="button"
              className="workspace-next-button"
              onClick={handleNext}
            >
              Next
            </button>

          </div>

        </div>

      )}


      {/* =================================================
          STEP 3 — INVITE TEAM
      ================================================= */}

      {currentStep === 3 && (

        <div className="workspace-step-content invite-step">

          <div className="team-members">

            {teamMembers.map((member, index) => (

              <div
                className="team-member-row"
                key={index}
              >

                <input
                  type="email"
                  value={member.email}
                  placeholder="name@company.com"
                  onChange={(event) =>
                    handleMemberEmailChange(
                      index,
                      event.target.value
                    )
                  }
                />


                <button
                  type="button"
                  className="role-selector"
                >
                  <UserRound size={15} />

                  <select
                    value={member.role}
                    onChange={(event) =>
                      handleRoleChange(
                        index,
                        event.target.value
                      )
                    }
                  >
                    <option value="Owner">
                      Owner
                    </option>

                    <option value="Member">
                      Member
                    </option>
                  </select>

                  <ChevronDown size={16} />
                </button>

              </div>

            ))}

          </div>


          {/* Add another */}

          <button
            type="button"
            className="add-member-button"
            onClick={handleAddMember}
          >
            <Plus size={16} />
            Add another
          </button>


          {/* Navigation */}

          <div className="workspace-navigation">

            <button
              type="button"
              className="workspace-back-button"
              onClick={handleBack}
            >
              Back
            </button>

            <button
              type="button"
              className="workspace-next-button"
              onClick={handleNext}
            >
              Send invites & continue
            </button>

          </div>

        </div>

      )}

    </div>
  );
};

export default WorkspaceSetupModal;