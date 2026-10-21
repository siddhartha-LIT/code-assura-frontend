import type {
  AuditEvent,
  EvidenceItem,
  GateResult,
  ScannerRun,
  SecurityFinding,
  SecurityScanner,
  SecuritySeverity,
  SecuritySnapshot,
} from "./securityTypes";

const atDaysAgo = (days: number, hour = 10) => {
  const date = new Date();
  date.setHours(hour, 24, 0, 0);
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const finding = (
  id: string,
  title: string,
  severity: SecuritySeverity,
  scanner: SecurityScanner,
  project: string,
  sourceLocation: string,
  rule: string,
  daysAgo: number,
  description: string,
  recommendedAction: string,
  vulnerabilityId?: string,
): SecurityFinding => ({
  id, title, severity, scanner, project, sourceLocation, rule,
  detectedAt: atDaysAgo(daysAgo), description, recommendedAction, vulnerabilityId,
  status: id.endsWith("4") || id.endsWith("9") ? "IN_REVIEW" : id.endsWith("2") ? "RESOLVED" : "OPEN",
});

const findings: SecurityFinding[] = [
  finding("F-1001", "Container package with known remote-code risk", "CRITICAL", "Trivy", "Payments API", "deploy/Dockerfile:18", "CVE package match", 0, "A demo container dependency matches a critical public advisory.", "Upgrade the affected package and rebuild the image from a pinned base digest.", "CVE-DEMO-2026-1001"),
  finding("F-1002", "Hard-coded credential pattern", "CRITICAL", "Gitleaks", "Order Service", "src/config/demo.ts:12", "generic-api-key", 3, "A synthetic credential-shaped value was detected. No secret value is stored in this fixture.", "Remove the value, rotate the demo credential and use a managed secret reference."),
  finding("F-1003", "Unsafe deserialization path", "HIGH", "Semgrep", "Payments API", "src/handlers/import.py:84", "python.lang.security.deserialization", 1, "Untrusted input reaches a deserialization operation in this synthetic example.", "Use a safe schema-based parser and reject unexpected object types."),
  finding("F-1004", "Weak cryptographic hash", "HIGH", "Bandit", "Identity Gateway", "app/security/tokens.py:47", "B303", 2, "A weak digest algorithm is used in a security-sensitive code path.", "Replace it with an approved modern algorithm and migrate existing digests."),
  finding("F-1005", "Runtime library vulnerability", "HIGH", "pip-audit", "Analytics Worker", "requirements.txt:27", "dependency-advisory", 4, "A synthetic dependency version maps to a high-severity advisory.", "Upgrade to the first fixed release and run regression tests.", "PYSEC-DEMO-55"),
  finding("F-1006", "Image runs with elevated privileges", "HIGH", "Trivy", "Order Service", "deploy/Dockerfile:31", "DS002", 5, "The demo image does not declare a non-root runtime user.", "Create a dedicated non-root user and set the final image USER directive."),
  finding("F-1007", "Shell command built from input", "HIGH", "Semgrep", "Developer Portal", "server/jobs/export.ts:109", "typescript.lang.security.command-injection", 7, "A value influenced by request data reaches a command construction path.", "Use a fixed executable and argument array with strict allow-list validation."),
  finding("F-1008", "Permissive file mode", "MEDIUM", "Bandit", "Analytics Worker", "worker/cache.py:68", "B103", 1, "A generated file uses permissions broader than required.", "Restrict owner and group permissions when creating the file."),
  finding("F-1009", "Transitive package requires review", "MEDIUM", "pip-audit", "Identity Gateway", "requirements.lock:142", "dependency-advisory", 6, "A transitive demo dependency has a medium advisory without an automatic fix.", "Assess exploitability, pin a replacement, and document the decision.", "GHSA-DEMO-204"),
  finding("F-1010", "Missing request timeout", "MEDIUM", "Semgrep", "Payments API", "src/clients/bank.py:33", "python.requests.best-practice.timeout", 8, "An outbound demo request has no explicit timeout.", "Set connect and read timeouts and handle timeout failures safely."),
  finding("F-1011", "Base image update available", "MEDIUM", "Trivy", "Developer Portal", "deploy/Dockerfile:1", "OS package advisory", 10, "The synthetic base image contains packages with available fixes.", "Move to the latest approved base-image digest and rebuild."),
  finding("F-1012", "Broad exception suppresses validation", "LOW", "Bandit", "Order Service", "app/validation.py:91", "B110", 9, "A broad exception handler can hide validation errors.", "Catch expected exceptions explicitly and log a safe diagnostic."),
  finding("F-1013", "Security header recommendation", "LOW", "Semgrep", "Developer Portal", "server/http.ts:40", "typescript.express.security.headers", 12, "A recommended response header is absent from the demo handler.", "Apply the platform security-header middleware."),
  finding("F-1014", "Non-minimal package footprint", "LOW", "Trivy", "Analytics Worker", "deploy/Dockerfile:22", "image-best-practice", 13, "Development-only packages remain in the runtime image.", "Use a multi-stage build and copy only runtime dependencies."),
  finding("F-1015", "Secret-like test fixture", "HIGH", "Gitleaks", "Developer Portal", "test/fixtures/example.env:4", "generic-secret", 14, "A synthetic test string resembles a credential. The value is intentionally omitted.", "Replace it with an obvious placeholder and add a scoped allow-list entry only if justified."),
];

const scanners: SecurityScanner[] = ["Semgrep", "Bandit", "Trivy", "Gitleaks", "pip-audit"];
const projects = ["Payments API", "Order Service", "Identity Gateway", "Analytics Worker", "Developer Portal"];

const scannerRuns: ScannerRun[] = Array.from({ length: 22 }, (_, index) => {
  const scanner = scanners[index % scanners.length];
  const project = projects[(index * 2) % projects.length];
  const matching = findings.filter((item) => item.scanner === scanner && item.project === project).length;
  return {
    id: `SR-${2100 + index}`,
    scanner,
    project,
    status: matching > 0 && index % 3 !== 0 ? "FAILED" : "PASSED",
    findings: matching,
    executedAt: atDaysAgo(index % 14, 8 + (index % 8)),
    durationSeconds: 22 + (index * 17) % 138,
  };
});

const gates: GateResult[] = [
  { id: "G-1", project: "Payments API", gate: "Container vulnerability gate", status: "FAILED", reason: "Critical Trivy finding", evaluatedAt: atDaysAgo(0) },
  { id: "G-2", project: "Order Service", gate: "Secret detection gate", status: "FAILED", reason: "Gitleaks detection", evaluatedAt: atDaysAgo(3) },
  { id: "G-3", project: "Identity Gateway", gate: "SAST gate", status: "FAILED", reason: "High Bandit finding", evaluatedAt: atDaysAgo(2) },
  { id: "G-4", project: "Developer Portal", gate: "SAST gate", status: "FAILED", reason: "Semgrep ERROR finding", evaluatedAt: atDaysAgo(7) },
  { id: "G-5", project: "Analytics Worker", gate: "Dependency review", status: "PASSED", reason: "pip-audit is report-only", evaluatedAt: atDaysAgo(4) },
];

const evidence: EvidenceItem[] = [
  { id: "E-401", title: "Container vulnerability scan", category: "Vulnerability evidence", project: "Payments API", source: "Trivy", capturedAt: atDaysAgo(0), status: "REVIEW_REQUIRED" },
  { id: "E-402", title: "Static analysis report", category: "Secure code evidence", project: "Identity Gateway", source: "Bandit", capturedAt: atDaysAgo(2), status: "AVAILABLE" },
  { id: "E-403", title: "Secret scan attestation", category: "Credential hygiene", project: "Order Service", source: "Gitleaks", capturedAt: atDaysAgo(3), status: "REVIEW_REQUIRED" },
  { id: "E-404", title: "Dependency inventory", category: "Software composition", project: "Analytics Worker", source: "pip-audit", capturedAt: atDaysAgo(4), status: "AVAILABLE" },
  { id: "E-405", title: "Pipeline gate result", category: "Change control evidence", project: "Developer Portal", source: "Pipeline", capturedAt: atDaysAgo(7), status: "AVAILABLE" },
];

const auditEvents: AuditEvent[] = [
  { id: "A-1", action: "Security gate evaluated", actor: "Demo pipeline", project: "Payments API", detail: "Container gate failed on a synthetic critical finding.", occurredAt: atDaysAgo(0), tone: "warning" },
  { id: "A-2", action: "Finding moved to review", actor: "Demo security user", project: "Identity Gateway", detail: "F-1004 was marked for review in this local demo session.", occurredAt: atDaysAgo(1), tone: "info" },
  { id: "A-3", action: "Evidence captured", actor: "Demo pipeline", project: "Order Service", detail: "Sanitized secret scan evidence was added to the inventory.", occurredAt: atDaysAgo(3), tone: "success" },
  { id: "A-4", action: "Dependency scan completed", actor: "Demo pipeline", project: "Analytics Worker", detail: "Report-only scan completed with review items.", occurredAt: atDaysAgo(4), tone: "info" },
  { id: "A-5", action: "SAST gate evaluated", actor: "Demo pipeline", project: "Developer Portal", detail: "The gate failed because an ERROR result maps to HIGH.", occurredAt: atDaysAgo(7), tone: "warning" },
];

export const createDemoSecuritySnapshot = (): SecuritySnapshot => ({
  generatedAt: new Date().toISOString(), findings, scannerRuns, gates, evidence, auditEvents,
});
