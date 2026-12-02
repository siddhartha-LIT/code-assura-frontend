import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "../../../api/client";
import type { AccessGrant, AccessRole, AccessTeam, IdentityMember, Project, UUID } from "../../../api/types";

const display = (value: string) => value.replaceAll("_", " ").replaceAll(":", " · ");

export default function AccessWorkspace({ organizationId }: { organizationId: UUID }) {
  const [roles, setRoles] = useState<AccessRole[]>([]);
  const [teams, setTeams] = useState<AccessTeam[]>([]);
  const [grants, setGrants] = useState<AccessGrant[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [members, setMembers] = useState<IdentityMember[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [roleKey, setRoleKey] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [teamName, setTeamName] = useState("");
  const [teamId, setTeamId] = useState("");
  const [teamMemberId, setTeamMemberId] = useState("");
  const [teamMembers, setTeamMembers] = useState<{ user_id: UUID; status: string }[]>([]);
  const [effective, setEffective] = useState<string[]>([]);
  const [grantRole, setGrantRole] = useState("");
  const [grantSubject, setGrantSubject] = useState("");
  const [grantProject, setGrantProject] = useState("");
  const [grantEnvironment, setGrantEnvironment] = useState("");
  const [grantExpiry, setGrantExpiry] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [roleRows, teamRows, grantRows, allowed, memberPage, projectPage] = await Promise.all([
        api.listAccessRoles(organizationId), api.listAccessTeams(organizationId),
        api.listAccessGrants(organizationId, offset), api.listAccessPermissions(organizationId),
        api.listIdentityMembers(organizationId, 0, 100, "", "active"), api.listProjects(0, 100),
      ]);
      setRoles(roleRows); setTeams(teamRows); setGrants(grantRows); setPermissions(allowed);
      setMembers(memberPage.items); setProjects(projectPage.items);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Access records are unavailable."); }
    finally { setLoading(false); }
  }, [organizationId, offset]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRoles([]); setTeams([]); setGrants([]); setMembers([]); setProjects([]); setOffset(0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [organizationId]);
  useEffect(() => { const timer = window.setTimeout(() => void refresh(), 0); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => {
    if (!teamId) return;
    let current = true;
    void api.listAccessTeamMembers(organizationId, teamId).then((rows) => { if (current) setTeamMembers(rows); }).catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : "Team members unavailable."); });
    return () => { current = false; };
  }, [organizationId, teamId, teams]);
  useEffect(() => {
    let current = true;
    void api.effectiveAccess(organizationId, grantProject || undefined, grantEnvironment || undefined).then((result) => { if (current) setEffective(result.permissions); }).catch((cause) => { if (current) setError(cause instanceof Error ? cause.message : "Effective access unavailable."); });
    return () => { current = false; };
  }, [organizationId, grantProject, grantEnvironment, grants]);

  async function submit(action: () => Promise<unknown>, after?: () => void) {
    setBusy(true); setError("");
    try { await action(); after?.(); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Access change failed."); }
    finally { setBusy(false); }
  }

  const memberName = (id: UUID | null) => members.find((member) => member.user_id === id)?.display_name
    || members.find((member) => member.user_id === id)?.email || id || "—";
  const roleName = (id: UUID) => roles.find((role) => role.id === id)?.key || id;
  const teamLabel = (id: UUID | null) => teams.find((team) => team.id === id)?.name || id || "—";

  return <section className="iam-access-workspace" aria-label="Teams roles and scoped access">
    <header className="iam-card-heading"><div><h2>Teams, roles &amp; scoped access</h2><p>Custom roles add scoped permissions. Production deployments require an explicit project and PROD grant.</p></div><button type="button" onClick={() => void refresh()} disabled={loading}>Refresh access</button></header>
    {error && <div className="iam-error" role="alert">{error}</div>}
    {loading && <p role="status" className="iam-empty">Loading access records…</p>}
    <div className="iam-access-grid">
      <section className="iam-card"><header className="iam-card-heading"><div><h2>Teams</h2><p>{teams.length} visible teams</p></div></header>
        <div className="iam-access-body"><form onSubmit={(event: FormEvent) => { event.preventDefault(); void submit(() => api.createAccessTeam(organizationId, teamName.trim()), () => setTeamName("")); }}><label>Team name<input required minLength={2} maxLength={120} value={teamName} onChange={(event) => setTeamName(event.target.value)}/></label><button type="submit" disabled={busy}>Create team</button></form>
          <ul>{teams.map((team) => <li key={team.id}><strong>{team.name}</strong><span>{display(team.status)}</span></li>)}</ul>
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); void submit(() => api.setAccessTeamMember(organizationId, teamId, teamMemberId, true), () => setTeamMemberId("")); }}><label>Team<select required value={teamId} onChange={(event) => { setTeamId(event.target.value); setTeamMembers([]); }}><option value="">Select team</option>{teams.filter((team) => team.status === "active").map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}</select></label><label>Active member<select required value={teamMemberId} onChange={(event) => setTeamMemberId(event.target.value)}><option value="">Select member</option>{members.map((member) => <option key={member.id} value={member.user_id}>{member.display_name || member.email || member.user_id}</option>)}</select></label><button type="submit" disabled={busy}>Add member</button></form>
          {teamId && <ul aria-label="Team members">{teamMembers.map((member) => <li key={member.user_id}><span>{memberName(member.user_id)}</span><button type="button" disabled={busy} onClick={() => { if (window.confirm("Remove this member from the team?")) void submit(() => api.setAccessTeamMember(organizationId, teamId, member.user_id, false)); }}>Remove</button></li>)}</ul>}
        </div></section>
      <section className="iam-card"><header className="iam-card-heading"><div><h2>Custom roles</h2><p>Role permissions are immutable after creation.</p></div></header>
        <div className="iam-access-body"><form onSubmit={(event: FormEvent) => { event.preventDefault(); void submit(() => api.createAccessRole(organizationId, { key: roleKey.trim(), description: "", permissions: selectedPermissions }), () => { setRoleKey(""); setSelectedPermissions([]); }); }}><label>Role key<input required minLength={2} maxLength={80} pattern="[a-z][a-z0-9_.-]+" value={roleKey} onChange={(event) => setRoleKey(event.target.value)}/></label><fieldset><legend>Permissions</legend><div className="iam-permission-list">{permissions.map((permission) => <label key={permission}><input type="checkbox" checked={selectedPermissions.includes(permission)} onChange={(event) => setSelectedPermissions(event.target.checked ? [...selectedPermissions, permission] : selectedPermissions.filter((item) => item !== permission))}/>{display(permission)}</label>)}</div></fieldset><button type="submit" disabled={busy || !selectedPermissions.length}>Create role</button></form>
          <ul>{roles.map((role) => <li key={role.id}><strong>{role.key}</strong><span>{role.permissions.map(display).join(", ")}</span></li>)}</ul>
        </div></section>
    </div>
    <section className="iam-card"><header className="iam-card-heading"><div><h2>Scoped grants</h2><p>Assignments expire or can be revoked. The server checks tenant, project, component and environment.</p></div><span>{grants.length} on this page</span></header>
      <div className="iam-access-body"><form className="iam-grant-form" onSubmit={(event: FormEvent) => { event.preventDefault(); const isTeam = grantSubject.startsWith("team:"); const target = grantSubject.slice(grantSubject.indexOf(":") + 1); void submit(() => api.createAccessGrant(organizationId, { role_id: grantRole, ...(isTeam ? { team_id: target } : { user_id: target }), project_id: grantProject || null, environment: grantEnvironment.trim().toLowerCase() || null, expires_at: grantExpiry ? new Date(grantExpiry).toISOString() : null }), () => { setGrantSubject(""); setGrantExpiry(""); }); }}>
        <label>Role<select required value={grantRole} onChange={(event) => setGrantRole(event.target.value)}><option value="">Select role</option>{roles.filter((role) => role.status === "active").map((role) => <option key={role.id} value={role.id}>{role.key}</option>)}</select></label>
        <label>Member or team<select required value={grantSubject} onChange={(event) => setGrantSubject(event.target.value)}><option value="">Select recipient</option><optgroup label="Members">{members.map((member) => <option key={member.id} value={`user:${member.user_id}`}>{member.display_name || member.email || member.user_id}</option>)}</optgroup><optgroup label="Teams">{teams.filter((team) => team.status === "active").map((team) => <option key={team.id} value={`team:${team.id}`}>{team.name}</option>)}</optgroup></select></label>
        <label>Project<select value={grantProject} onChange={(event) => setGrantProject(event.target.value)}><option value="">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
        <label>Environment<input placeholder="Optional, e.g. prod" value={grantEnvironment} onChange={(event) => setGrantEnvironment(event.target.value)}/></label>
        <label>Expires<input type="datetime-local" value={grantExpiry} onChange={(event) => setGrantExpiry(event.target.value)}/></label>
        <button type="submit" disabled={busy || !grantRole || !grantSubject}>Grant access</button>
      </form></div>
      <div className="iam-table-wrap"><table><thead><tr><th>Recipient</th><th>Role</th><th>Project</th><th>Environment</th><th>Expires</th><th>Status</th><th>Action</th></tr></thead><tbody>{grants.map((grant) => <tr key={grant.id}><td>{grant.user_id ? memberName(grant.user_id) : teamLabel(grant.team_id)}</td><td>{roleName(grant.role_id)}</td><td>{projects.find((project) => project.id === grant.project_id)?.name || grant.project_id || "All"}</td><td>{grant.environment || "All"}</td><td>{grant.expires_at ? new Date(grant.expires_at).toLocaleString() : "No expiry"}</td><td>{grant.revoked_at ? "Revoked" : grant.expires_at && new Date(grant.expires_at) <= new Date() ? "Expired" : "Active"}</td><td>{!grant.revoked_at && <button type="button" disabled={busy} onClick={() => { if (window.confirm("Revoke this access grant?")) void submit(() => api.revokeAccessGrant(organizationId, grant.id)); }}>Revoke</button>}</td></tr>)}</tbody></table>{!grants.length && !loading && <p className="iam-empty">No scoped grants in this page.</p>}</div>
      <footer className="iam-pagination"><span>Showing {offset + 1}–{offset + grants.length}</span><div><button type="button" disabled={!offset || loading} onClick={() => setOffset(Math.max(0, offset - 50))}>Previous</button><button type="button" disabled={grants.length < 50 || loading} onClick={() => setOffset(offset + 50)}>Next</button></div></footer>
    </section>
    <section className="iam-card"><header className="iam-card-heading"><div><h2>Your effective access</h2><p>Current permissions for the selected project and environment. Server evaluated.</p></div></header><div className="iam-access-body"><p>{effective.length ? effective.map(display).join(" · ") : "No permissions in this scope."}</p></div></section>
  </section>;
}
