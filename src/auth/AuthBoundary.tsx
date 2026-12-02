import { AlertCircle, ArrowRight, Building2, CheckCircle2, Clock3, CloudCog, KeyRound, LockKeyhole, RefreshCw, ShieldCheck } from "lucide-react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState, type FormEvent } from "react";

import { api } from "../api/client";
import type { IdentityWorkspace } from "../api/types";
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
  const [workspaces, setWorkspaces] = useState<IdentityWorkspace[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestedOrg, setRequestedOrg] = useState("");
  const [claimId, setClaimId] = useState("");
  useEffect(() => {
    if (auth.state === "loading") return;
    let active = true;
    api.authWorkspaces().then((result) => { if (active) setWorkspaces(result.items); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Workspace unavailable"); });
    return () => { active = false; };
  }, [auth.state]);
  async function selectWorkspace(id: string) {
    setBusy(true); setError("");
    try { await api.selectAuthWorkspace(id); window.location.replace("/devops/dashboard"); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Workspace selection failed"); setBusy(false); }
  }
  async function requestAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await api.requestIdentityClaim(requestedOrg.trim()); setClaimId(result.claim_id); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Access request failed"); }
    finally { setBusy(false); }
  }
  if (auth.state === "loading" || (workspaces === null && !error)) return <AuthStatePage icon={RefreshCw} eyebrow="Verified identity" title="Loading your organizations" body="Checking active memberships without exposing customer data." busy />;
  if (error && workspaces === null && auth.state !== "authenticated") return <Navigate to="/sign-in" replace />;
  return <main className="auth-page-shell"><header className="auth-page-header"><Brand /><span className="auth-demo-pill">Verified identity</span></header><section className="workspace-content"><div className="workspace-heading"><span className="auth-secure-icon"><Building2 /></span><h1>Choose your organization</h1><p>Only active memberships grant customer workspace access.</p></div>{error && <p role="alert" className="auth-setup-notice">{error}</p>}<div className="workspace-grid verified-workspace-grid">{workspaces?.map((item) => <button className="workspace-card selected workspace-choice" key={item.id} disabled={busy} type="button" onClick={() => void selectWorkspace(item.id)}><span className="workspace-avatar">{item.display_name.slice(0, 2).toUpperCase()}</span><span className="workspace-info"><strong>{item.display_name}</strong><span>{item.slug}</span><small><ShieldCheck /> {item.role.replaceAll("_", " ")}</small></span><span className="workspace-select">{auth.session?.organization?.id === item.id ? <CheckCircle2 /> : <ArrowRight />}</span></button>)}</div>{workspaces?.length === 0 && <section className="auth-entry-card"><h2>Access pending</h2><p>Your Microsoft identity is verified. An organization administrator must approve your access.</p>{claimId ? <p>Request {claimId} submitted. Ask an administrator to review it and securely deliver an invitation.</p> : <form className="auth-invite-form" onSubmit={(event) => void requestAccess(event)}><label htmlFor="requested-org">Organization ID from your administrator</label><input id="requested-org" required value={requestedOrg} onChange={(event) => setRequestedOrg(event.target.value)} /><button disabled={busy} type="submit">Request review</button></form>}</section>}{auth.state === "authenticated" && <div className="workspace-actions"><button className="workspace-continue verified" type="button" onClick={() => navigate("/devops/dashboard", { replace: true })}>Continue current workspace <ArrowRight /></button></div>}</section></main>;
}
export function SignInPage() {
  const auth = useAuth();
  const [invitationToken, setInvitationToken] = useState("");
  const [invitationError, setInvitationError] = useState("");
  const [invitationBusy, setInvitationBusy] = useState(false);
  const [demoIdentifier, setDemoIdentifier] = useState("");
  const [demoPassword, setDemoPassword] = useState("");
  const [demoError, setDemoError] = useState("");
  const [demoBusy, setDemoBusy] = useState(false);
  async function beginInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth.status?.login_path || !invitationToken.trim()) return;
    setInvitationBusy(true);
    setInvitationError("");
    try {
      await api.startIdentityInvitation(invitationToken.trim());
      window.location.assign(auth.status.login_path);
    } catch (error) {
      setInvitationError(error instanceof Error ? error.message : "Invitation could not be started.");
      setInvitationBusy(false);
    }
  }
  async function signInWithDemoAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDemoBusy(true);
    setDemoError("");
    try {
      const result = await api.demoLogin(demoIdentifier.trim(), demoPassword);
      window.location.replace(result.redirect || "/workspace");
    } catch {
      setDemoError("Invalid username or password.");
      setDemoPassword("");
      setDemoBusy(false);
    }
  }
  const location = useLocation();
  const reason = (location.state as { reason?: string } | null)?.reason;
  if (auth.state === "loading") return <AuthStatePage icon={RefreshCw} eyebrow="Secure session" title="Checking your session" body="CodeAssura AI is verifying whether you already have an active server-side session." busy />;
  if (auth.state === "authenticated") return <Navigate to="/workspace" replace />;
  const enabled = Boolean(auth.status?.enabled && auth.status.login_path);
  const provider = auth.status?.provider === "entra-id" ? "Microsoft" : "enterprise SSO";
  return <main className="auth-signin-shell"><section className="auth-story-panel"><div className="auth-story-top"><Brand /><span><ShieldCheck size={14} /> Enterprise security</span></div><div className="auth-story-copy"><span className="auth-kicker"><ShieldCheck size={14} /> Secure delivery intelligence</span><h1>Engineering clarity,<br /><em>from commit to cloud.</em></h1><p>Connect delivery signals, security evidence, and release decisions in one trusted workspace.</p></div><small className="auth-story-foot">Built for modern engineering organizations</small></section><section className="auth-entry-panel"><div className="auth-entry-card"><span className="auth-secure-icon"><KeyRound /></span><span className="auth-entry-eyebrow">Welcome to CodeAssura AI</span><h2>{reason === "expired" ? "Your session has expired" : "Sign in to your workspace"}</h2><p>{reason === "expired" ? "Sign in again to continue securely. Your work has not changed." : "Use your organization’s Microsoft account. Your password stays with Microsoft."}</p><button type="button" className="auth-sso-button" disabled={!enabled} onClick={() => auth.status?.login_path && window.location.assign(auth.status.login_path)}><span className="provider-mark">ID</span>Continue with {provider}<ArrowRight /></button>{!enabled && <div className="auth-setup-notice"><AlertCircle /><span><strong>{auth.state === "error" ? "Authentication service unavailable" : "Identity provider not configured"}</strong>Contact your administrator or try again later.</span></div>}{auth.status?.demo_auth_enabled && <form className="auth-demo-login-form" onSubmit={(event) => void signInWithDemoAccount(event)}><div className="auth-alternative"><span>Temporary demo access</span></div><label htmlFor="demo-identifier">Username or email</label><input id="demo-identifier" required autoComplete="username" value={demoIdentifier} onChange={(event) => setDemoIdentifier(event.target.value)} /><label htmlFor="demo-password">Password</label><input id="demo-password" type="password" required autoComplete="current-password" value={demoPassword} onChange={(event) => setDemoPassword(event.target.value)} /><button type="submit" disabled={demoBusy || !demoIdentifier.trim() || !demoPassword}>{demoBusy ? "Signing in…" : "Sign in with demo account"}</button>{demoError && <p role="alert">{demoError}</p>}</form>}<form className="auth-invite-form" onSubmit={(event) => void beginInvitation(event)}><label htmlFor="invitation-token">Have an invitation?</label><input id="invitation-token" type="text" autoComplete="off" value={invitationToken} onChange={(event) => setInvitationToken(event.target.value)} placeholder="Enter your one-time invitation token" /><button type="submit" disabled={!enabled || invitationBusy || !invitationToken.trim()}>{invitationBusy ? "Checking invitation…" : "Continue with invitation"}</button>{invitationError && <p role="alert">{invitationError}</p>}</form><div className="auth-security-note"><LockKeyhole /><span><strong>New to CodeAssura?</strong>Ask your organization administrator for an invitation. No public signup is available.</span></div><div className="auth-security-note"><ShieldCheck /><span><strong>Secure browser session</strong>No identity tokens are stored in browser storage.</span></div></div></section></main>;
}
