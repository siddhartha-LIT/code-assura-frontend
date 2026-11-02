export type SecuritySeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
export type SecurityScanner = "Bandit" | "Semgrep" | "Trivy" | "Gitleaks" | "pip-audit" | "npm-audit";
export type FindingStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED" | "EXCEPTION";

export interface SecurityFinding {
  id: string;
  title: string;
  rule: string;
  severity: SecuritySeverity;
  scanner: SecurityScanner;
  project: string;
  projectId: string;
  sourceLocation: string;
  vulnerabilityId?: string;
  description: string;
  recommendedAction: string;
  detectedAt: string;
  status: FindingStatus;
  assignedTo?: string;
  acknowledgedAt?: string;
  exceptionReason?: string;
  exceptionExpiresAt?: string;
}

export interface ScannerRun {
  id: string;
  scanner: SecurityScanner;
  project: string;
  projectId: string;
  status: "PASSED" | "FAILED";
  findings: number;
  executedAt: string;
  durationSeconds: number;
}

export interface GateResult {
  id: string;
  project: string;
  projectId: string;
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
  projectId: string;
  source: SecurityScanner | "Pipeline";
  runId: string;
  commitSha?: string;
  imageDigest?: string;
  frameworkControls: Record<string, string[]>;
  capturedAt: string;
  status: "AVAILABLE" | "REVIEW_REQUIRED";
}

export interface ComplianceCoverage {
  framework: string;
  evidencedControls: number;
  applicableControls: number;
  coveragePercent: number;
  controls: string[];
  statement: string;
}

export interface AuditEvent {
  id: string;
  action: string;
  actor: string;
  project: string;
  projectId: string;
  detail: string;
  occurredAt: string;
  tone: "success" | "warning" | "info";
}

export interface SecuritySnapshot {
  generatedAt: string;
  activeRuns: number;
  findingsTotal: number;
  scannerRunsTotal: number;
  gatesTotal: number;
  auditEventsTotal: number;
  findings: SecurityFinding[];
  scannerRuns: ScannerRun[];
  gates: GateResult[];
  evidence: EvidenceItem[];
  complianceCoverage: ComplianceCoverage[];
  auditEvents: AuditEvent[];
}

export interface SecurityDataProvider {
  readonly mode: "demo" | "authorized-api";
  readonly label: string;
  loadSnapshot(projectId?: string): Promise<SecuritySnapshot>;
}
