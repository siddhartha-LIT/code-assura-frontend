import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, Plus, RefreshCw, ShieldCheck, Users, X } from "lucide-react";
import { api } from "../../../api/client";
import type { IdentityAuditEvent, IdentityClaim, IdentityInvitation, IdentityInvitationDelivery, IdentityMember, IdentityOverview, Page, PlatformOrganization, PlatformOrganizationCreated } from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";
import AccessWorkspace from "./AccessWorkspace";
import "./OrganizationsAccess.css";

type Tab = "members" | "invitations" | "claims" | "audit";
const roles = ["organization_owner", "devops_engineer", "developer", "security_engineer", "auditor", "approver"];
const label = (value: string) => value.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const date = (value: string | null) => value ? new Date(value).toLocaleString() : "Not recorded";

export default function OrganizationsAccess() {
  const auth = useAuth();
  const organizationId = auth.session?.organization?.id;
  const canAdmin = auth.can("organization:admin");
  const canManage = auth.can("membership:manage");
  const [tab, setTab] = useState<Tab>("members");
  const [summary, setSummary] = useState<IdentityOverview | null>(null);
  const [members, setMembers] = useState<Page<IdentityMember> | null>(null);
  const [invitations, setInvitations] = useState<Page<IdentityInvitation> | null>(null);
  const [events, setEvents] = useState<Page<IdentityAuditEvent> | null>(null);
  const [claims, setClaims] = useState<Page<IdentityClaim> | null>(null);
  const [claimError, setClaimError] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [memberStatus, setMemberStatus] = useState("");
  const [selectedMember, setSelectedMember] = useState<IdentityMember | null>(null);
  const [organizationName, setOrganizationName] = useState("");
  const [page, setPage] = useState(0);
  const [invitationSearch, setInvitationSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [invitationStatus, setInvitationStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [delivery, setDelivery] = useState<IdentityInvitationDelivery | null>(null);
  const [draft, setDraft] = useState({ email: "", issuer: "", subject: "", role: "developer" });
  const limit = 25;

  const refresh = useCallback(async () => {
    if (!organizationId || !canAdmin) return;
    setLoading(true); setError("");
    try {
      const offset = page * limit;
      const [overview, memberPage, invitePage, auditPage] = await Promise.all([
        api.identityOverview(organizationId), api.listIdentityMembers(organizationId, offset, limit, memberQuery, memberStatus),
        api.listIdentityInvitations(organizationId, offset, limit, invitationSearch, invitationStatus), api.listIdentityAudit(organizationId, offset, limit),
      ]);
      setSummary(overview); setMembers(memberPage); setInvitations(invitePage); setEvents(auditPage);
      setOrganizationName(overview.display_name);
      try { setClaims(await api.listIdentityClaims(organizationId, offset, limit)); setClaimError(""); }
      catch (cause) { setClaims(null); setClaimError(cause instanceof Error ? cause.message : "Access requests unavailable."); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load organization data."); }
    finally { setLoading(false); }
  }, [organizationId, canAdmin, page, invitationSearch, invitationStatus, memberQuery, memberStatus]);
  useEffect(() => { const timer = window.setTimeout(() => void refresh(), 0); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => { const timer = window.setTimeout(() => { setSummary(null); setMembers(null); setInvitations(null); setEvents(null); setClaims(null); setSelectedMember(null); setDelivery(null); setPage(0); }, 0); return () => window.clearTimeout(timer); }, [organizationId]);

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!organizationId || !canManage) return;
    setBusy(true); setError("");
    try {
      setDelivery(await api.createIdentityInvitation(organizationId, draft));
      setEditing(false); setDraft({ email: "", issuer: "", subject: "", role: "developer" });
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Invitation could not be created."); }
    finally { setBusy(false); }
  }
  async function changeInvite(item: IdentityInvitation, action: "revoke" | "resend") {
    if (!organizationId || !canManage || !window.confirm(`${label(action)} invitation for ${item.normalized_email}?`)) return;
    setBusy(true); setError("");
    try {
      if (action === "revoke") await api.revokeIdentityInvitation(organizationId, item.id);
      else setDelivery(await api.resendIdentityInvitation(organizationId, item.id));
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Invitation action failed."); }
    finally { setBusy(false); }
  }
  async function changeMember(item: IdentityMember, action: "activate" | "suspend" | "reactivate" | "remove" | "transfer") {
    if (!organizationId || !canManage || !window.confirm(`${label(action)} ${item.display_name || item.email || item.id}?`)) return;
    setBusy(true); setError("");
    try {
      if (action === "transfer") {
        await api.transferIdentityOwnership(organizationId, item.id);
        window.location.assign("/sign-in");
        return;
      }
      await api.identityMemberAction(organizationId, item.id, action);
      setSelectedMember(null); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Membership action failed."); }
    finally { setBusy(false); }
  }
  async function changeClaim(item: IdentityClaim, approve: boolean) {
    if (!organizationId || !canManage || !window.confirm(`${approve ? "Approve" : "Reject"} verified identity request?`)) return;
    setBusy(true); setError("");
    try {
      const result = await api.decideIdentityClaim(organizationId, item.id, approve, "developer", item.email || undefined);
      if (result.delivery_token) setDelivery({ delivery_token: result.delivery_token } as IdentityInvitationDelivery);
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Identity decision failed."); }
    finally { setBusy(false); }
  }
  async function saveSettings(event: FormEvent) {
    event.preventDefault(); if (!organizationId || !canManage) return;
    setBusy(true); setError("");
    try { await api.updateIdentityOrganization(organizationId, organizationName.trim()); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Organization settings could not be saved."); }
    finally { setBusy(false); }
  }

  const records = tab === "members" ? members : tab === "invitations" ? invitations : tab === "claims" ? claims : events;
  if (auth.session?.roles.includes("platform_admin")) return <PlatformProvisioning />;
  return <main className="iam-page">
    <header className="iam-heading"><div><span className="iam-eyebrow"><Building2 size={15}/> ADMINISTRATION / IDENTITY</span><h1>Organizations &amp; Access</h1><p>Verified members, identity-bound invitations and audit history for this organization.</p></div><button type="button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={16}/> Refresh</button></header>
    {!organizationId || !auth.can("organization:admin") ? <section className="iam-card iam-empty"><ShieldCheck/><h2>Organization administration is unavailable</h2><p>Sign in with an authorized organization role.</p></section> : <>
      {summary && <section className="iam-kpis" aria-label="Organization overview"><article><Building2/><small>Organization</small><strong>{summary.display_name}</strong><span>{summary.slug}</span></article><article><Users/><small>Active members</small><strong>{summary.active_members}</strong><span>Verified memberships</span></article><article><ShieldCheck/><small>Pending invitations</small><strong>{summary.pending_invitations}</strong><span>Manual delivery required</span></article></section>}
      <section className="iam-card iam-settings"><div><strong>Organization settings</strong><small>Active organization: {summary?.slug}</small></div><form onSubmit={(event) => void saveSettings(event)}><label htmlFor="iam-org-name">Display name</label><input id="iam-org-name" value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} required maxLength={255} disabled={!canManage || auth.session?.roles.includes("organization_owner") !== true}/><button type="submit" disabled={busy || !auth.session?.roles.includes("organization_owner")}>Save</button></form></section>
      <div className="iam-toolbar"><div className="iam-tabs" role="tablist" aria-label="Access records">{(["members", "invitations", "claims", "audit"] as const).map((item) => <button type="button" role="tab" aria-selected={tab === item} className={tab === item ? "active" : ""} key={item} onClick={() => { setTab(item); setPage(0); }}>{item === "claims" ? "Access requests" : label(item)}</button>)}</div>{tab === "invitations" && canManage && <button type="button" className="iam-primary" onClick={() => setEditing(true)}><Plus size={16}/> Invite member</button>}</div>
      {error && <div className="iam-error" role="alert">{error}</div>}
      {tab === "claims" && claimError && <div className="iam-error" role="alert">Access requests unavailable: {claimError}</div>}
      {delivery && <section className="iam-card iam-delivery"><div><strong>Manual delivery required</strong><p>Copy this one-time invitation token through your approved secure channel. It is never stored in plain text.</p><code>{delivery.delivery_token}</code><small>Recipient enters the token before Microsoft sign-in. Their verified issuer and subject must match.</small></div><button type="button" onClick={() => setDelivery(null)}>Close</button></section>}
      {tab === "invitations" && <form className="iam-filters" onSubmit={(event) => { event.preventDefault(); setPage(0); setInvitationSearch(searchInput.trim()); }}><input aria-label="Search invitation email" placeholder="Search delivery email" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /><select aria-label="Invitation status" value={invitationStatus} onChange={(event) => { setPage(0); setInvitationStatus(event.target.value); }}><option value="">All statuses</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="revoked">Revoked</option><option value="expired">Expired</option></select><button type="submit">Search</button></form>}
      {tab === "members" && <form className="iam-filters" onSubmit={(event) => { event.preventDefault(); setPage(0); setMemberQuery(memberSearch.trim()); }}><input aria-label="Search members" placeholder="Search members" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)}/><select aria-label="Membership status" value={memberStatus} onChange={(event) => { setPage(0); setMemberStatus(event.target.value); }}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="invited">Invited</option><option value="revoked">Removed</option></select><button type="submit">Search</button></form>}
      <section className="iam-card"><header className="iam-card-heading"><div><h2>{label(tab)}</h2><p>Only records from your authenticated organization are shown.</p></div><span>{records?.total ?? 0} records</span></header>{loading && !records ? <p className="iam-empty" role="status">Loading organization records…</p> : <div className="iam-table-wrap"><table><thead><tr>{(tab === "members" ? ["Member", "Role", "Status", "Last login", "Actions"] : tab === "invitations" ? ["Delivery address", "Bound subject", "Role", "Status", "Expires", "Actions"] : tab === "claims" ? ["Verified identity", "Status", "Requested", "Actions"] : ["Time", "Action", "Resource", "Decision", "Correlation"]).map((heading) => <th key={heading}>{heading}</th>)}</tr></thead><tbody>{tab === "members" && members?.items.map((item) => <tr key={item.id}><td><strong>{item.display_name || item.email || "Verified identity"}</strong><small>{item.email || "No email claim"}</small></td><td>{label(item.role)}</td><td>{label(item.status)}</td><td>{date(item.last_login_at)}</td><td><button type="button" onClick={() => setSelectedMember(item)}>Details</button></td></tr>)}{tab === "invitations" && invitations?.items.map((item) => <tr key={item.id}><td>{item.normalized_email}</td><td><code title={item.bound_issuer}>{item.bound_subject}</code></td><td>{label(item.role)}</td><td>{label(item.status)}</td><td>{date(item.expires_at)}</td><td>{item.status === "pending" && canManage && <div className="iam-actions"><button type="button" disabled={busy} onClick={() => void changeInvite(item, "resend")}>Resend</button><button type="button" disabled={busy} onClick={() => void changeInvite(item, "revoke")}>Revoke</button></div>}</td></tr>)}{tab === "claims" && claims?.items.map((item) => <tr key={item.id}><td><strong>{item.display_name || item.email || "Verified identity"}</strong><small>{item.email || "No email claim"}</small></td><td>{label(item.status)}</td><td>{date(item.created_at)}</td><td>{item.status === "pending" && canManage && <div className="iam-actions"><button type="button" disabled={busy} onClick={() => void changeClaim(item, true)}>Approve</button><button type="button" disabled={busy} onClick={() => void changeClaim(item, false)}>Reject</button></div>}</td></tr>)}{tab === "audit" && events?.items.map((item) => <tr key={item.id}><td>{date(item.occurred_at)}</td><td>{item.action}</td><td>{item.resource_id || "—"}</td><td>{item.decision}</td><td><code>{item.correlation_id || "—"}</code></td></tr>)}</tbody></table>{!records?.items.length && <p className="iam-empty">No {tab} records in this page.</p>}</div>}{records && records.total > limit && <footer className="iam-pagination"><span>{page * limit + 1}–{Math.min((page + 1) * limit, records.total)} of {records.total}</span><div><button type="button" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" disabled={(page + 1) * limit >= records.total} onClick={() => setPage((value) => value + 1)}>Next</button></div></footer>}</section>
      <AccessWorkspace organizationId={organizationId} />
      <p className="iam-footnote">All membership changes are authorized and audited by the server. Platform authority remains separate.</p>
    </>}
    {selectedMember && <div className="iam-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedMember(null); }}><section className="iam-drawer" role="dialog" aria-modal="true" aria-labelledby="iam-member-title"><header><h2 id="iam-member-title">Member details</h2><button type="button" aria-label="Close" onClick={() => setSelectedMember(null)}><X size={18}/></button></header><p>{selectedMember.display_name || selectedMember.email || "Verified identity"}</p><dl className="iam-member-facts"><dt>Role</dt><dd>{label(selectedMember.role)}</dd><dt>Status</dt><dd>{label(selectedMember.status)}</dd><dt>Last sign-in</dt><dd>{date(selectedMember.last_login_at)}</dd><dt>Membership ID</dt><dd><code>{selectedMember.id}</code></dd></dl><div className="iam-member-actions">{canManage && selectedMember.status === "active" && <><button type="button" disabled={busy} onClick={() => void changeMember(selectedMember, "suspend")}>Suspend</button><button type="button" disabled={busy} onClick={() => void changeMember(selectedMember, "remove")}>Remove</button></>}{canManage && selectedMember.status === "suspended" && <button type="button" disabled={busy} onClick={() => void changeMember(selectedMember, "reactivate")}>Reactivate</button>}{canManage && selectedMember.status === "invited" && <button type="button" disabled={busy} onClick={() => void changeMember(selectedMember, "activate")}>Activate</button>}{auth.session?.roles.includes("organization_owner") && selectedMember.status === "active" && selectedMember.role !== "organization_owner" && <button type="button" disabled={busy} onClick={() => void changeMember(selectedMember, "transfer")}>Transfer ownership</button>}</div></section></div>}
    {editing && <div className="iam-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(false); }}><section className="iam-drawer" role="dialog" aria-modal="true" aria-labelledby="iam-drawer-title"><header><h2 id="iam-drawer-title">Invite member</h2><button type="button" aria-label="Close" onClick={() => setEditing(false)}><X size={18}/></button></header><p>Bind to an administrator-verified OIDC issuer and subject. Email is a delivery address only.</p><form onSubmit={(event) => void create(event)}><label>Delivery email<input type="email" required value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })}/></label><label>OIDC issuer<input type="url" required value={draft.issuer} onChange={(event) => setDraft({ ...draft, issuer: event.target.value })}/></label><label>Verified subject<input required value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })}/></label><label>Initial organization role<select value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })}>{roles.map((item) => <option key={item} value={item}>{label(item)}</option>)}</select></label><p>Invitation expiry follows the configured policy. No project access is granted here.</p><footer><button type="button" onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="iam-primary" disabled={busy}>{busy ? "Creating…" : "Create invitation"}</button></footer></form></section></div>}
  </main>;
}

function PlatformProvisioning() {
  const [page, setPage] = useState(0);
  const [organizations, setOrganizations] = useState<Page<PlatformOrganization> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [created, setCreated] = useState<PlatformOrganizationCreated | null>(null);
  const [draft, setDraft] = useState({ slug: "", display_name: "", owner_email: "", owner_issuer: "", owner_subject: "" });
  const refresh = useCallback(async () => {
    try { setOrganizations(await api.listPlatformOrganizations(page * 25, 25)); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to load organizations."); }
  }, [page]);
  useEffect(() => { const timer = window.setTimeout(() => void refresh(), 0); return () => window.clearTimeout(timer); }, [refresh]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.confirm(`Create ${draft.display_name} and issue its first-owner invitation?`)) return;
    setBusy(true); setError("");
    try {
      setCreated(await api.createPlatformOrganization(draft));
      setEditing(false);
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Organization provisioning failed."); }
    finally { setBusy(false); }
  }
  return <main className="iam-page">
    <header className="iam-heading"><div><span className="iam-eyebrow"><Building2 size={15}/> PLATFORM ADMINISTRATION</span><h1>Organizations &amp; Access</h1><p>Provision a customer organization and bind its first owner to a verified Microsoft identity.</p></div><button type="button" onClick={() => void refresh()}><RefreshCw size={16}/> Refresh</button></header>
    <div className="iam-toolbar"><p className="iam-footnote">Platform authority provides no access to customer projects or data.</p><button type="button" className="iam-primary" onClick={() => setEditing(true)}><Plus size={16}/> Create organization</button></div>
    {error && <div className="iam-error" role="alert">{error}</div>}
    {created && <section className="iam-card iam-delivery"><div><strong>{created.organization.display_name} created · first-owner invitation awaiting manual delivery</strong><p>Copy this one-time token through an approved secure channel. It is bound to the exact OIDC issuer and subject below.</p><code>{created.delivery_token}</code><small>Expires {date(created.first_owner_invitation.expires_at)}. Recipient: {created.first_owner_invitation.normalized_email}</small></div><button type="button" onClick={() => setCreated(null)}>Close</button></section>}
    <section className="iam-card"><header className="iam-card-heading"><div><h2>Organizations</h2><p>Identifiers and lifecycle only; customer data is not exposed.</p></div><span>{organizations?.total ?? 0} records</span></header><div className="iam-table-wrap"><table><thead><tr><th>Organization</th><th>Identifier</th><th>Status</th><th>Created</th></tr></thead><tbody>{organizations?.items.map((item) => <tr key={item.id}><td><strong>{item.display_name}</strong></td><td><code>{item.slug}</code></td><td>{label(item.status)}</td><td>{date(item.created_at)}</td></tr>)}</tbody></table>{!organizations?.items.length && <p className="iam-empty">No organizations available.</p>}</div>{organizations && organizations.total > 25 && <footer className="iam-pagination"><span>Page {page + 1}</span><div><button type="button" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button><button type="button" disabled={(page + 1) * 25 >= organizations.total} onClick={() => setPage((value) => value + 1)}>Next</button></div></footer>}</section>
    {editing && <div className="iam-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(false); }}><section className="iam-drawer" role="dialog" aria-modal="true" aria-labelledby="platform-create-title"><header><h2 id="platform-create-title">Create organization</h2><button type="button" aria-label="Close" onClick={() => setEditing(false)}><X size={18}/></button></header><p>Verify the first owner's Entra issuer and stable subject before submitting. Email is only for manual delivery.</p><form onSubmit={(event) => void submit(event)}><label>Organization identifier<input required pattern="[a-z][a-z0-9-]{2,62}" value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })}/></label><label>Display name<input required value={draft.display_name} onChange={(event) => setDraft({ ...draft, display_name: event.target.value })}/></label><label>First-owner delivery email<input required type="email" value={draft.owner_email} onChange={(event) => setDraft({ ...draft, owner_email: event.target.value })}/></label><label>Verified OIDC issuer<input required type="url" value={draft.owner_issuer} onChange={(event) => setDraft({ ...draft, owner_issuer: event.target.value })}/></label><label>Verified OIDC subject<input required value={draft.owner_subject} onChange={(event) => setDraft({ ...draft, owner_subject: event.target.value })}/></label><footer><button type="button" onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="iam-primary" disabled={busy}>{busy ? "Creating…" : "Create and invite owner"}</button></footer></form></section></div>}
  </main>;
}
