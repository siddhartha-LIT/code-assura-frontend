import { api } from "../../../api/client";
import type { SecurityDataProvider, SecurityFinding } from "./securityTypes";

export const mapSecurityFinding = (item: Awaited<ReturnType<typeof api.listSecurityFindings>>["items"][number]): SecurityFinding => ({
  id: item.id, title: item.title, rule: item.rule,
  severity: item.severity as SecurityFinding["severity"],
  scanner: item.scanner as SecurityFinding["scanner"],
  project: item.project, projectId: item.project_id,
  sourceLocation: item.source_location,
  vulnerabilityId: item.vulnerability_id ?? undefined,
  description: item.description, recommendedAction: item.recommended_action,
  detectedAt: item.detected_at, status: item.status as SecurityFinding["status"],
  assignedTo: item.assigned_to ?? undefined,
  acknowledgedAt: item.acknowledged_at ?? undefined,
  exceptionReason: item.exception_reason ?? undefined,
  exceptionExpiresAt: item.exception_expires_at ?? undefined,
});

export const authorizedSecurityProvider: SecurityDataProvider = {
  mode: "authorized-api",
  label: "Live pipeline security data",
  async loadSnapshot(projectId) {
    const data = await api.getSecuritySnapshot(projectId);
    return {
      generatedAt: data.generated_at,
      activeRuns: data.active_runs,
      findingsTotal: data.findings_total,
      scannerRunsTotal: data.scanner_runs_total,
      gatesTotal: data.gates_total,
      auditEventsTotal: data.audit_events_total,
      findings: data.findings.map(mapSecurityFinding),
      scannerRuns: data.scanner_runs.map((item) => ({
        id: item.id, scanner: item.scanner as "Bandit" | "Semgrep" | "Trivy" | "Gitleaks" | "pip-audit" | "npm-audit",
        project: item.project, projectId: item.project_id,
        status: item.status as "PASSED" | "FAILED",
        findings: item.findings, executedAt: item.executed_at,
        durationSeconds: item.duration_seconds,
      })),
      gates: data.gates.map((item) => ({ id: item.id, project: item.project, projectId: item.project_id, gate: item.gate, reason: item.reason, evaluatedAt: item.evaluated_at, status: item.status as "PASSED" | "FAILED" })),
      evidence: data.evidence.map((item) => ({ id: item.id, title: item.title, category: item.category, project: item.project, projectId: item.project_id, source: item.source as "Bandit" | "Semgrep" | "Trivy" | "Gitleaks" | "pip-audit" | "npm-audit" | "Pipeline", runId: item.run_id, commitSha: item.commit_sha ?? undefined, imageDigest: item.image_digest ?? undefined, frameworkControls: item.framework_controls, capturedAt: item.captured_at, status: item.status as "AVAILABLE" | "REVIEW_REQUIRED" })),
      complianceCoverage: data.compliance_coverage.map((item) => ({ framework: item.framework, evidencedControls: item.evidenced_controls, applicableControls: item.applicable_controls, coveragePercent: item.coverage_percent, controls: item.controls, statement: item.statement })),
      auditEvents: data.audit_events.map((item) => ({ id: item.id, action: item.action, actor: item.actor, project: item.project, projectId: item.project_id, detail: item.detail, occurredAt: item.occurred_at, tone: item.tone as "success" | "warning" | "info" })),
    };
  },
};

export const securityDataProvider: SecurityDataProvider = authorizedSecurityProvider;
