import { AlertCircle, ArrowRight, Building2, CheckCircle2, Clock3, CloudCog, KeyRound, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "./AuthContext";
import OrvionBrand from "../components/Brand/OrvionBrand";
import "../pages/AuthPreview/AuthPreview.css";

function Brand() {
  return <OrvionBrand className="auth-brand" />;
}

interface StateProps {
  icon: typeof Clock3;
  eyebrow: string;
  title: string;
  body: string;
  tone?: string;
  action?: string;
  onAction?: () => void;
  busy?: boolean;
}

export function AuthStatePage({ icon: Icon, eyebrow, title, body, tone = "neutral", action, onAction, busy }: StateProps) {
  return <main className="auth-page-shell auth-states-shell"><header className="auth-page-header"><Brand /><span className="auth-demo-pill">Secure access</span></header><section className="state-stage"><article className={`auth-state-card ${tone}`}><span className="state-icon"><Icon className={busy ? "spin" : ""} /></span><span className="state-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{body}</p>{action && <button type="button" disabled={busy} onClick={onAction}>{action}{!busy && <ArrowRight />}</button>}<small><LockKeyhole /> Server-verified access</small></article></section></main>;
}

export function ProtectedRoute() {
  const auth = useAuth();
  const location = useLocation();
  if (auth.state === "loading") return <AuthStatePage icon={RefreshCw} eyebrow="Secure session" title="Verifying your access" body="CodeAssura AI is validating your server-side session and organization membership." busy />;
  if (auth.state === "disabled" && import.meta.env.DEV) return <Outlet />;
  if (auth.state === "disabled") return <AuthStatePage icon={CloudCog} eyebrow="Authentication not active" title="This workspace is not available yet" body="Authentication is intentionally disabled until an identity provider and legacy project ownership are approved for staging." tone="warning" action="Check configuration" onAction={() => void auth.retry()} />;
  if (auth.state === "error") return <AuthStatePage icon={AlertCircle} eyebrow="Authentication service" title="We could not verify your session" body="The authentication service could not be reached. No workspace data has been exposed." tone="danger" action="Try again" onAction={() => void auth.retry()} />;
  if (auth.state !== "authenticated") return <Navigate to="/sign-in" replace state={{ returnTo: location.pathname, reason: auth.failure === 401 ? "expired" : "required" }} />;
  if (auth.failure === 403) return <Navigate to="/access-denied" replace state={{ returnTo: location.pathname }} />;
  if (!auth.session?.organization) return <Navigate to="/workspace" replace />;
  return <Outlet />;
}

export function AccessDeniedPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  if (auth.state !== "authenticated") return <Navigate to="/sign-in" replace />;
  return <AuthStatePage icon={ShieldCheck} eyebrow="Permission required" title="Your role cannot access this area" body="Your identity is valid, but the backend did not grant the permission required for this operation." tone="warning" action="Return to workspace" onAction={() => { auth.clearFailure(); navigate("/devops/dashboard", { replace: true }); }} />;
}

export function WorkspacePage() {
  const auth = useAuth();
  const navigate = useNavigate();
  if (auth.state !== "authenticated") return <Navigate to="/sign-in" replace />;
  const organization = auth.session?.organization;
  if (!organization) return <AuthStatePage icon={Building2} eyebrow="Workspace required" title="No active organization membership" body="Ask an organization owner to provision your verified identity before continuing." />;
  const role = auth.session?.roles[0]?.replaceAll("_", " ") ?? "member";
  const initials = organization.display_name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return <main className="auth-page-shell"><header className="auth-page-header"><Brand /><span className="auth-demo-pill">Verified organization</span></header><section className="workspace-content"><div className="workspace-heading"><span className="auth-secure-icon"><Building2 /></span><h1>Your CodeAssura AI workspace</h1><p>This organization was selected by the backend from your active membership.</p></div><div className="workspace-grid verified-workspace-grid"><article className="workspace-card selected"><span className="workspace-avatar">{initials || "OR"}</span><span className="workspace-info"><strong>{organization.display_name}</strong><span>Organization ID · {organization.id}</span><small><ShieldCheck /> {role}</small></span><span className="workspace-select"><CheckCircle2 /></span></article></div><div className="workspace-actions"><button className="workspace-continue verified" type="button" onClick={() => navigate("/devops/dashboard", { replace: true })}>Continue to workspace <ArrowRight /></button><p>Organization context cannot be changed in the browser.</p></div></section></main>;
}

export function SignInPage() {
  const auth = useAuth();
  const location = useLocation();
  const reason = (location.state as { reason?: string } | null)?.reason;
  if (auth.state === "loading") return <AuthStatePage icon={RefreshCw} eyebrow="Secure session" title="Checking your session" body="CodeAssura AI is verifying whether you already have an active server-side session." busy />;
  if (auth.state === "authenticated") return <Navigate to="/workspace" replace />;
  const enabled = Boolean(auth.status?.enabled && auth.status.login_path);
  const provider = auth.status?.provider && auth.status.provider !== "oidc" ? auth.status.provider : "enterprise SSO";
  return <main className="auth-signin-shell"><section className="auth-story-panel"><div className="auth-story-top"><Brand /><span><ShieldCheck size={14} /> Enterprise security</span></div><div className="auth-story-copy"><span className="auth-kicker"><ShieldCheck size={14} /> Secure delivery intelligence</span><h1>Engineering clarity,<br /><em>from commit to cloud.</em></h1><p>Connect delivery signals, security evidence, and release decisions in one trusted workspace.</p></div><small className="auth-story-foot">Built for modern engineering organizations</small></section><section className="auth-entry-panel"><div className="auth-entry-card"><span className="auth-secure-icon"><KeyRound /></span><span className="auth-entry-eyebrow">Welcome to CodeAssura AI</span><h2>{reason === "expired" ? "Your session has expired" : "Sign in to your workspace"}</h2><p>Continue with your organization&apos;s identity provider. Provider tokens remain server-side.</p><button className="auth-sso-button" disabled={!enabled} onClick={() => auth.status?.login_path && window.location.assign(auth.status.login_path)}><span className="provider-mark">ID</span>Continue with {provider}<ArrowRight /></button>{!enabled && <div className="auth-setup-notice"><AlertCircle /><span><strong>{auth.state === "error" ? "Authentication service unavailable" : "Identity provider not configured"}</strong>SSO remains disabled until staging configuration and tenant ownership are approved.</span></div>}<div className="auth-security-note"><LockKeyhole /><span><strong>Secure browser session</strong>No identity tokens are stored in browser storage.</span></div></div></section></main>;
}
