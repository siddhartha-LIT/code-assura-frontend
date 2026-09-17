import "./RoleSelectionModal.css";

import { Check } from "lucide-react";

interface Workspace {
  name: string;
  role: "Owner" | "Member";
}

interface RoleSelectionModalProps {
  email: string;
  selectedWorkspace: Workspace | null;
  onWorkspaceSelect: (workspace: Workspace) => void;
  onDifferentEmail: () => void;
}

const workspaces: Workspace[] = [
  {
    name: "Acme Engineering",
    role: "Owner",
  },
  {
    name: "Northwind Labs",
    role: "Member",
  },
  {
    name: "Globex Platform Team",
    role: "Member",
  },
];

const RoleSelectionModal = ({
  email,
  selectedWorkspace,
  onWorkspaceSelect,
  onDifferentEmail,
}: RoleSelectionModalProps) => {
  return (
    <div className="workspace-modal">

      {/* Title */}
      <h1>Choose a workspace</h1>

      {/* Description */}
      <p className="workspace-description">
        {email || "name@company.com"} is a member of 3 workspaces.
      </p>

      {/* Workspace Options */}
      <div className="workspace-list">

        {workspaces.map((workspace) => {
          const isSelected =
            selectedWorkspace?.name === workspace.name;

          return (
            <button
              key={workspace.name}
              type="button"
              className={`workspace-option ${
                isSelected ? "selected" : ""
              }`}
              onClick={() => onWorkspaceSelect(workspace)}
            >

              {/* Check / Radio */}
              <span
                className={`workspace-radio ${
                  isSelected ? "checked" : ""
                }`}
              >
                {isSelected && (
                  <Check
                    size={15}
                    strokeWidth={3}
                  />
                )}
              </span>

              {/* Workspace Details */}
              <span className="workspace-info">

                <span className="workspace-name">
                  {workspace.name}
                </span>

                <span className="workspace-role">
                  {workspace.role}
                </span>

              </span>

            </button>
          );
        })}

      </div>

      {/* Different Email */}
      <button
        type="button"
        className="different-email"
        onClick={onDifferentEmail}
      >
        Not you? Use a different email
      </button>

    </div>
  );
};

export default RoleSelectionModal;