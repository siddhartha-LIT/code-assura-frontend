import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  Clock3,
  CloudCog,
  KeyRound,
  LockKeyhole,
  LogOut,
  Network,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import "./AuthPreview.css";
import { api } from "../../api/client";
import type { AuthStatus } from "../../api/types";
import OrvionBrand from "../../components/Brand/OrvionBrand";

type AuthState =
  | "authenticating"
  | "session-expired"
  | "access-denied"
  | "no-memberships"
  | "provider-unavailable"
  | "signed-out"
  | "insufficient-permissions";

const states: Record<
  AuthState,
  { icon: typeof Clock3; eyebrow: string; title: string; body: string; tone: string; action: string }
> = {
  authenticating: {
    icon: RefreshCw,
    eyebrow: "Secure sign-in",
    title: "Verifying your identity",
    body: "CodeAssura AI is completing the authorization exchange. Keep this window open.",
    tone: "progress",
    action: "Authentication in progress",
  },
  "session-expired": {
    icon: Clock3,
    eyebrow: "Session ended",
    title: "Your session has expired",
    body: "Sign in again to create a new secure session. Your work has not been changed.",
    tone: "warning",
    action: "Return to sign in",
  },
  "access-denied": {
    icon: LockKeyhole,
    eyebrow: "Access denied",
    title: "This workspace is restricted",
    body: "Your verified identity does not have access to the requested organization.",
    tone: "danger",
    action: "Choose another workspace",
  },
  "no-memberships": {
    icon: UsersRound,
    eyebrow: "Workspace required",
    title: "No organization membership found",
    body: "Ask an organization owner to invite your verified identity to a workspace.",
    tone: "neutral",
    action: "View access guidance",
  },
  "provider-unavailable": {
    icon: CloudCog,
    eyebrow: "Identity provider",
    title: "Sign-in service is unavailable",
    body: "The configured identity provider cannot be reached. Try again after a short wait.",
    tone: "danger",
    action: "Try again",
  },
  "signed-out": {
    icon: CheckCircle2,
    eyebrow: "Signed out",
    title: "You are securely signed out",
    body: "The CodeAssura AI browser session has ended and this device no longer has workspace access.",
    tone: "success",
    action: "Return to sign in",
  },
  "insufficient-permissions": {
    icon: ShieldCheck,
    eyebrow: "Permission required",
    title: "Your role cannot perform this action",
    body: "Contact an organization owner if you need additional project or security permissions.",
    tone: "warning",
    action: "Return to workspace",
  },
};

const workspaces = [
  { name: "Northstar Engineering", initials: "NE", role: "DevOps Engineer", meta: "12 projects · 4 active pipelines", color: "blue" },
  { name: "Orion Security Labs", initials: "OS", role: "Security Engineer", meta: "7 projects · 18 open findings", color: "violet" },
  { name: "Atlas Product Group", initials: "AP", role: "Auditor", meta: "5 projects · Read-only access", color: "green" },
];

function Brand() {
  return <OrvionBrand className="auth-brand" to="/sign-in" />;
}

function PreviewNav({ active }: { active: string }) {
  return (
    <nav className="auth-preview-nav" aria-label="Authentication preview screens">
      <span>Development preview</span>
      <Link className={active === "sign-in" ? "active" : ""} to="/preview/auth/sign-in">Sign in</Link>
      <Link className={active === "workspaces" ? "active" : ""} to="/preview/auth/workspaces">Workspaces</Link>
      <Link className={active === "states" ? "active" : ""} to="/preview/auth/states">Auth states</Link>
    </nav>
  );
}

function SignInPreview() {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [statusError, setStatusError] = useState(false);

  useEffect(() => {
    let active = true;
    api.authStatus()
      .then((result) => {
        if (active) setStatus(result);
      })
      .catch(() => {
        if (active) setStatusError(true);
      });
    return () => { active = false; };
  }, []);

  const enabled = Boolean(status?.enabled && status.login_path);
  const provider = status?.provider && status.provider !== "oidc"
    ? status.provider
    : "enterprise SSO";
  const beginLogin = () => {
    if (status?.login_path) window.location.assign(status.login_path);
  };

  return (
    <main className="auth-signin-shell">
      <section className="auth-story-panel">
        <div className="auth-story-top"><Brand /><span><ShieldCheck size={14} /> Enterprise security</span></div>
        <div className="auth-story-copy">
          <span className="auth-kicker"><Sparkles size={14} /> Secure delivery intelligence</span>
          <h1>Engineering clarity,<br /><em>from commit to cloud.</em></h1>
          <p>Connect delivery signals, security evidence, and release decisions in one trusted workspace.</p>
          <div className="auth-trust-grid">
            <article><ShieldCheck /><div><strong>Identity-first access</strong><span>OIDC and role-aware authorization</span></div></article>
            <article><Network /><div><strong>End-to-end context</strong><span>Traceable projects, pipelines, and runs</span></div></article>
          </div>
        </div>
        <div className="auth-signal-map" aria-hidden="true">
          <span className="signal-line one" /><span className="signal-line two" /><span className="signal-line three" />
          <div className="signal-core"><span><ShieldCheck /></span><strong>Trusted delivery</strong><small>Policy-aware orchestration</small></div>
          <div className="signal-node node-one"><Check /> Source</div>
          <div className="signal-node node-two"><Check /> Build</div>
          <div className="signal-node node-three"><Check /> Security</div>
        </div>
        <small className="auth-story-foot">Built for modern engineering organizations</small>
      </section>

      <section className="auth-entry-panel">
        <div className="auth-mobile-brand"><Brand /></div>
        <div className="auth-entry-card">
          <span className="auth-secure-icon"><KeyRound /></span>
          <span className="auth-entry-eyebrow">Welcome to CodeAssura AI</span>
          <h2>Sign in to your workspace</h2>
          <p>Continue with your organization’s identity provider. CodeAssura AI never asks for or stores your password.</p>
          <button className="auth-sso-button" disabled={!enabled} onClick={beginLogin}>
            <span className="provider-mark">ID</span>
            Continue with {provider}
            <ArrowRight />
          </button>
          {!enabled && <div className="auth-setup-notice"><AlertCircle /><span><strong>{statusError ? "Authentication service unavailable" : "Identity provider not configured"}</strong>SSO remains disabled until a verified provider is configured by an administrator.</span></div>}
          <div className="auth-security-note"><LockKeyhole /><span><strong>Secure browser session</strong>Provider tokens remain server-side after authentication.</span></div>
          <div className="auth-legal">By continuing, you agree to your organization’s access policies.</div>
        </div>
        <PreviewNav active="sign-in" />
      </section>
    </main>
  );
}

function WorkspacePreview() {
  const [selected, setSelected] = useState(0);
  return (
    <main className="auth-page-shell">
      <header className="auth-page-header"><Brand /><div><span className="auth-demo-pill">Synthetic preview data</span><CircleUserRound /><button aria-label="Sign out"><LogOut /></button></div></header>
      <section className="workspace-content">
        <div className="workspace-heading"><span className="auth-secure-icon"><Building2 /></span><h1>Choose a workspace</h1><p>Select the organization context you want to use for this session.</p></div>
        <div className="workspace-grid">
          {workspaces.map((workspace, index) => (
            <button key={workspace.name} className={`workspace-card ${selected === index ? "selected" : ""}`} onClick={() => setSelected(index)} aria-pressed={selected === index}>
              <span className={`workspace-avatar ${workspace.color}`}>{workspace.initials}</span>
              <span className="workspace-info"><strong>{workspace.name}</strong><span>{workspace.meta}</span><small><ShieldCheck /> {workspace.role}</small></span>
              <span className="workspace-select">{selected === index ? <Check /> : <ChevronRight />}</span>
            </button>
          ))}
        </div>
        <div className="workspace-actions"><button className="workspace-continue" disabled>Continue to {workspaces[selected].name}<ArrowRight /></button><p>Workspace continuation is disabled until the backend session flow is connected.</p></div>
      </section>
      <PreviewNav active="workspaces" />
    </main>
  );
}

function StatesPreview() {
  const [selected, setSelected] = useState<AuthState>("authenticating");
  const detail = useMemo(() => states[selected], [selected]);
  const Icon = detail.icon;
  return (
    <main className="auth-page-shell auth-states-shell">
      <header className="auth-page-header"><Brand /><span className="auth-demo-pill">Component preview</span></header>
      <section className="states-layout">
        <aside><span>Authentication states</span>{(Object.keys(states) as AuthState[]).map((state) => <button key={state} className={selected === state ? "active" : ""} onClick={() => setSelected(state)}>{states[state].title}<ChevronRight /></button>)}</aside>
        <div className="state-stage">
          <article className={`auth-state-card ${detail.tone}`}>
            <span className="state-icon"><Icon className={selected === "authenticating" ? "spin" : ""} /></span>
            <span className="state-eyebrow">{detail.eyebrow}</span>
            <h1>{detail.title}</h1>
            <p>{detail.body}</p>
            <button disabled={selected === "authenticating"}>{detail.action}{selected !== "authenticating" && <ArrowRight />}</button>
            <small><LockKeyhole /> Reference: ORV-AUTH-{String((Object.keys(states) as AuthState[]).indexOf(selected) + 1).padStart(3, "0")}</small>
          </article>
        </div>
      </section>
      <PreviewNav active="states" />
    </main>
  );
}

export default function AuthPreview() {
  const { view = "sign-in" } = useParams();
  if (view === "workspaces") return <WorkspacePreview />;
  if (view === "states") return <StatesPreview />;
  return <SignInPreview />;
}
