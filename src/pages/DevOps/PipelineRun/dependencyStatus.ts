import type { ExecutionStatus } from "../../../api/types";

export type StepVisualStatus =
  | "passed"
  | "running"
  | "pending"
  | "failed"
  | "not-present"
  | "not-applicable";

export const dependencyStrategies = [
  "requirements_detected",
  "pyproject_detected",
  "setup_detected",
  "simple_python_repository",
] as const;

export const getStepVisualStatus = (
  status: ExecutionStatus,
  stepDefinitionId: string,
  selectedDependencyStrategy?: string,
): StepVisualStatus => {
  if (status === "PASSED") return "passed";
  if (status === "RUNNING") return "running";
  if (status === "FAILED" || status === "BLOCKED" || status === "CANCELLED") {
    return "failed";
  }
  if (status !== "SKIPPED") return "pending";

  const strategyIndex = dependencyStrategies.indexOf(
    stepDefinitionId as (typeof dependencyStrategies)[number],
  );
  if (strategyIndex < 0 || stepDefinitionId === "simple_python_repository") {
    return "not-applicable";
  }

  const selectedIndex = dependencyStrategies.indexOf(
    selectedDependencyStrategy as (typeof dependencyStrategies)[number],
  );
  return selectedIndex >= 0 && strategyIndex > selectedIndex
    ? "not-applicable"
    : "not-present";
};
