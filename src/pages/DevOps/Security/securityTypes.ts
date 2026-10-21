export type SecuritySeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
export type SecurityScanner = "Bandit" | "Semgrep" | "Trivy" | "Gitleaks" | "pip-audit";
export type FindingStatus = "OPEN" | "IN_REVIEW" | "RESOLVED";

export interface SecurityFinding {
  id: string;
  title: string;
  rule: string;
  severity: SecuritySeverity;
  scanner: SecurityScanner;
  project: string;
  sourceLocation: string;
  vulnerabilityId?: string;
  description: string;
  recommendedAction: string;
  detectedAt: string;
  status: FindingStatus;
}

export interface ScannerRun {
  id: string;
  scanner: SecurityScanner;
  project: string;
  status: "PASSED" | "FAILED";
  findings: number;
  executedAt: string;
  durationSeconds: number;
}

export interface GateResult {
  id: string;
  project: string;
  gate: string;
  status: "PASSED" | "FAILED";
  reason: string;
  evaluatedAt: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  category: string;
  project: string;
  source: SecurityScanner | "Pipeline";
  capturedAt: string;
  status: "AVAILABLE" | "REVIEW_REQUIRED";
}

export interface AuditEvent {
  id: string;
  action: string;
  actor: string;
  project: string;
  detail: string;
  occurredAt: string;
  tone: "success" | "warning" | "info";
}

export interface SecuritySnapshot {
  generatedAt: string;
  findings: SecurityFinding[];
  scannerRuns: ScannerRun[];
  gates: GateResult[];
  evidence: EvidenceItem[];
  auditEvents: AuditEvent[];
}

export interface SecurityDataProvider {
  readonly mode: "demo" | "authorized-api";
  readonly label: string;
  loadSnapshot(): Promise<SecuritySnapshot>;
}
