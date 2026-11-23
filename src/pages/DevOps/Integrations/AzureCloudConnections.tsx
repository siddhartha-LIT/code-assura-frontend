import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Cloud,
  Database,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import { api, ApiError } from "../../../api/client";
import type {
  AzureAuthenticationMethod,
  AzureConnection,
  AzureConnectionWrite,
  AzureResource,
} from "../../../api/types";
import { useAuth } from "../../../auth/AuthContext";

import "./AzureCloudConnections.css";

const EMPTY_FORM: AzureConnectionWrite = {
  name: "",
  tenant_id: "",
  client_id: "",
  authentication_method: "workload_identity",
  default_subscription_id: "",
};

const messageFor = (error: unknown) => {
  if (error instanceof ApiError) return error.message;
  return error instanceof Error ? error.message : "The request could not be completed.";
};

const authLabel = (method: AzureAuthenticationMethod) => ({
  managed_identity: "Managed identity",
  workload_identity: "Workload identity / service principal",
  azure_cli: "Local Azure CLI",
}[method]);

const displayDate = (value: string | null) => value
  ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "Never";

interface Inventory {
  resourceGroups: AzureResource[];
  registries: AzureResource[];
  apps: AzureResource[];
  environments: AzureResource[];
  jobs: AzureResource[];
}

const EMPTY_INVENTORY: Inventory = {
  resourceGroups: [],
  registries: [],
  apps: [],
  environments: [],
  jobs: [],
};

const AzureCloudConnections = () => {
  const auth = useAuth();
  const canManage = auth.can("cloud:manage");
  const [connections, setConnections] = useState<AzureConnection[]>([]);
  const [selected, setSelected] = useState<AzureConnection | null>(null);
  const [subscriptions, setSubscriptions] = useState<AzureResource[]>([]);
  const [subscriptionId, setSubscriptionId] = useState("");
  const [inventory, setInventory] = useState<Inventory>(EMPTY_INVENTORY);
  const [loading, setLoading] = useState(true);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AzureConnectionWrite>(EMPTY_FORM);

  const replaceConnection = useCallback((connection: AzureConnection) => {
    setConnections((current) => current.map((item) => item.id === connection.id ? connection : item));
    setSelected(connection);
  }, []);

  const loadInventory = useCallback(async (connectionId: string, selectedSubscription: string) => {
    if (!selectedSubscription) return;
    setInventoryLoading(true);
    setError("");
    try {
      const [resourceGroups, registries, apps, environments, jobs] = await Promise.all([
        api.listAzureResources(connectionId, "resource-groups", selectedSubscription),
        api.listAzureResources(connectionId, "registries", selectedSubscription),
        api.listAzureResources(connectionId, "container-apps", selectedSubscription),
        api.listAzureResources(connectionId, "container-app-environments", selectedSubscription),
        api.listAzureResources(connectionId, "container-app-jobs", selectedSubscription),
      ]);
      setInventory({ resourceGroups, registries, apps, environments, jobs });
    } catch (requestError) {
      setInventory(EMPTY_INVENTORY);
      setError(messageFor(requestError));
    } finally {
      setInventoryLoading(false);
    }
  }, []);

  const loadSubscriptions = useCallback(async (connection: AzureConnection) => {
    setInventoryLoading(true);
    setError("");
    try {
      const items = await api.listAzureSubscriptions(connection.id);
      setSubscriptions(items);
      const nextSubscription = connection.default_subscription_id
        ?? items[0]?.subscription_id
        ?? items[0]?.id
        ?? "";
      setSubscriptionId(nextSubscription);
      if (nextSubscription) await loadInventory(connection.id, nextSubscription);
    } catch (requestError) {
      setSubscriptions([]);
      setSubscriptionId("");
      setInventory(EMPTY_INVENTORY);
      setError(messageFor(requestError));
    } finally {
      setInventoryLoading(false);
    }
  }, [loadInventory]);

  const chooseConnection = useCallback(async (connection: AzureConnection) => {
    setSelected(connection);
    setSubscriptions([]);
    setSubscriptionId("");
    setInventory(EMPTY_INVENTORY);
    setError("");
    if (connection.status === "connected") await loadSubscriptions(connection);
  }, [loadSubscriptions]);

  const loadConnections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.listAzureConnections();
      setConnections(response.items);
      if (response.items[0]) await chooseConnection(response.items[0]);
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setLoading(false);
    }
  }, [chooseConnection]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadConnections(), 0);
    return () => window.clearTimeout(timer);
  }, [loadConnections]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (connection: AzureConnection) => {
    setEditingId(connection.id);
    setForm({
      name: connection.name,
      tenant_id: connection.tenant_id,
      client_id: connection.client_id ?? "",
      authentication_method: connection.authentication_method,
      default_subscription_id: connection.default_subscription_id ?? "",
    });
    setFormOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusyAction("save");
    setError("");
    const payload = {
      ...form,
      client_id: form.client_id?.trim() || null,
      default_subscription_id: form.default_subscription_id?.trim() || null,
    };
    try {
      const connection = editingId
        ? await api.updateAzureConnection(editingId, payload)
        : await api.createAzureConnection(payload);
      if (editingId) replaceConnection(connection);
      else {
        setConnections((current) => [...current, connection]);
        setSelected(connection);
      }
      setSubscriptions([]);
      setInventory(EMPTY_INVENTORY);
      setSubscriptionId("");
      setFormOpen(false);
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusyAction(null);
    }
  };

  const validate = async () => {
    if (!selected) return;
    setBusyAction("validate");
    setError("");
    try {
      const result = await api.validateAzureConnection(selected.id);
      replaceConnection(result.connection);
      setSubscriptions(result.subscriptions);
      if (result.valid) {
        const nextSubscription = result.connection.default_subscription_id
          ?? result.subscriptions[0]?.subscription_id
          ?? result.subscriptions[0]?.id
          ?? "";
        setSubscriptionId(nextSubscription);
        if (nextSubscription) await loadInventory(selected.id, nextSubscription);
      } else {
        setInventory(EMPTY_INVENTORY);
        setError(result.connection.last_error_message ?? "Azure validation failed.");
      }
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusyAction(null);
    }
  };

  const remove = async () => {
    if (!selected || !window.confirm(`Delete Azure connection “${selected.name}”?`)) return;
    setBusyAction("delete");
    setError("");
    try {
      await api.deleteAzureConnection(selected.id);
      const remaining = connections.filter((item) => item.id !== selected.id);
      setConnections(remaining);
      setSelected(null);
      setSubscriptions([]);
      setSubscriptionId("");
      setInventory(EMPTY_INVENTORY);
      if (remaining[0]) await chooseConnection(remaining[0]);
    } catch (requestError) {
      setError(messageFor(requestError));
    } finally {
      setBusyAction(null);
    }
  };

  const resourceSections = useMemo(() => [
    { title: "Resource groups", icon: Cloud, items: inventory.resourceGroups },
    { title: "Container registries", icon: Database, items: inventory.registries },
    { title: "Container Apps environments", icon: Boxes, items: inventory.environments },
    { title: "Container Apps", icon: Server, items: inventory.apps },
    { title: "Container Apps jobs", icon: Server, items: inventory.jobs },
  ], [inventory]);

  return (
    <div className="azure-connections-page">
      <header className="azure-page-header">
        <div>
          <span className="azure-eyebrow"><Cloud size={15} /> Integrations / Cloud Providers</span>
          <h1>Microsoft Azure</h1>
          <p>Organization-owned cloud connections for infrastructure discovery and future CI/CD delivery.</p>
        </div>
        <div className="azure-header-actions">
          <button className="azure-button secondary" type="button" onClick={() => void loadConnections()} disabled={loading}>
            <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
          </button>
          {canManage && <button className="azure-button" type="button" onClick={openCreate}><Plus size={17} /> Add Azure connection</button>}
        </div>
      </header>

      <div className="azure-security-note">
        <ShieldCheck size={18} />
        <span><strong>Workload identity first.</strong> CodeAssura stores connection metadata only. Access tokens and private credentials are never returned to this browser.</span>
      </div>

      {error && <div className="azure-error" role="alert"><AlertTriangle size={17} /><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}

      {loading ? (
        <div className="azure-state"><LoaderCircle className="spin" /><strong>Loading Azure connections</strong></div>
      ) : connections.length === 0 ? (
        <div className="azure-empty">
          <span><Cloud size={26} /></span>
          <h2>No Azure connection configured</h2>
          <p>Add an organization-scoped workload identity connection. Connected status appears only after Azure validates it.</p>
          {canManage && <button className="azure-button" type="button" onClick={openCreate}><Plus size={17} /> Add Azure connection</button>}
        </div>
      ) : (
        <div className="azure-workspace">
          <aside className="azure-connection-list" aria-label="Azure connections">
            <header><span>Connections</span><b>{connections.length}</b></header>
            {connections.map((connection) => (
              <button className={selected?.id === connection.id ? "selected" : ""} type="button" key={connection.id} onClick={() => void chooseConnection(connection)}>
                <span className={`azure-provider-mark ${connection.status}`}><Cloud size={17} /></span>
                <span><strong>{connection.name}</strong><small>{authLabel(connection.authentication_method)}</small></span>
                <i className={connection.status}>{connection.status}</i>
              </button>
            ))}
          </aside>

          {selected && <main className="azure-connection-detail">
            <section className="azure-detail-card azure-identity-card">
              <header>
                <div><span className={`azure-provider-mark ${selected.status}`}><Cloud size={20} /></span><div><small>AZURE CONNECTION</small><h2>{selected.name}</h2></div></div>
                <span className={`azure-status ${selected.status}`}>{selected.status === "connected" ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}{selected.status}</span>
              </header>
              <div className="azure-detail-grid">
                <label>Authentication<strong>{authLabel(selected.authentication_method)}</strong></label>
                <label>Tenant ID<strong>{selected.tenant_id}</strong></label>
                <label>Client ID<strong>{selected.client_id ?? "Server Azure CLI identity"}</strong></label>
                <label>Last validated<strong>{displayDate(selected.last_validated_at)}</strong></label>
              </div>
              {selected.last_error_message && <div className="azure-inline-error"><AlertTriangle size={15} /><span><strong>{selected.last_error_code}</strong>{selected.last_error_message}</span></div>}
              <footer>
                {canManage && <><button className="azure-button" type="button" onClick={() => void validate()} disabled={busyAction !== null}><ShieldCheck size={16} />{busyAction === "validate" ? "Validating…" : "Validate connection"}</button><button className="azure-icon-button" type="button" onClick={() => openEdit(selected)} aria-label="Edit connection"><Pencil size={16} /></button><button className="azure-icon-button danger" type="button" onClick={() => void remove()} aria-label="Delete connection"><Trash2 size={16} /></button></>}
              </footer>
            </section>

            {selected.status !== "connected" ? (
              <section className="azure-discovery-locked"><ShieldCheck size={25} /><h2>Resource discovery is locked</h2><p>Validate this identity against Azure before browsing subscriptions and resources.</p></section>
            ) : (
              <>
                <section className="azure-subscription-bar">
                  <label htmlFor="azure-subscription">Accessible subscription</label>
                  <select id="azure-subscription" value={subscriptionId} onChange={(event) => { const value = event.target.value; setSubscriptionId(value); void loadInventory(selected.id, value); }}>
                    {subscriptions.map((item) => <option key={item.id} value={item.subscription_id ?? item.id}>{item.name} · {item.subscription_id ?? item.id}</option>)}
                  </select>
                  <button className="azure-icon-button" type="button" onClick={() => void loadSubscriptions(selected)} aria-label="Refresh Azure inventory"><RefreshCw size={16} className={inventoryLoading ? "spin" : ""} /></button>
                </section>
                {inventoryLoading ? <div className="azure-state compact"><LoaderCircle className="spin" /><strong>Discovering Azure resources</strong></div> : <div className="azure-inventory-grid">{resourceSections.map(({ title, icon: Icon, items }) => <section className="azure-resource-card" key={title}><header><span><Icon size={17} /></span><div><h3>{title}</h3><small>{items.length} accessible</small></div></header><div>{items.length ? items.map((item) => <article key={item.id}><strong>{item.name}</strong><span>{item.resource_group ?? item.location ?? "Azure resource"}</span></article>) : <p>No accessible resources returned by Azure.</p>}</div></section>)}</div>}
              </>
            )}
          </main>}
        </div>
      )}

      {formOpen && <div className="azure-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}><form className="azure-dialog" onSubmit={(event) => void submit(event)}><header><div><span>{editingId ? "EDIT CONNECTION" : "NEW CONNECTION"}</span><h2>{editingId ? "Update Azure connection" : "Connect Microsoft Azure"}</h2></div><button type="button" onClick={() => setFormOpen(false)} aria-label="Close"><X size={18} /></button></header><p>Secrets stay in the server Docker secret store and are never accepted by this form.</p><div className="azure-form-grid"><label>Connection name<input required maxLength={255} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Production Azure" /></label><label>Authentication method<select value={form.authentication_method} onChange={(event) => setForm({ ...form, authentication_method: event.target.value as AzureAuthenticationMethod })}><option value="workload_identity">Workload identity / service principal</option><option value="managed_identity">Managed identity</option><option value="azure_cli">Local Azure CLI (development only)</option></select></label><label>Tenant ID<input required maxLength={64} value={form.tenant_id} onChange={(event) => setForm({ ...form, tenant_id: event.target.value })} placeholder="00000000-0000-0000-0000-000000000000" /></label><label>Client ID<input required={form.authentication_method !== "azure_cli"} disabled={form.authentication_method === "azure_cli"} maxLength={64} value={form.client_id ?? ""} onChange={(event) => setForm({ ...form, client_id: event.target.value })} placeholder="Application or managed identity client ID" /></label><label className="wide">Default subscription ID <small>Optional</small><input maxLength={64} value={form.default_subscription_id ?? ""} onChange={(event) => setForm({ ...form, default_subscription_id: event.target.value })} placeholder="Select after validation or enter a known subscription" /></label></div><footer><button className="azure-button secondary" type="button" onClick={() => setFormOpen(false)}>Cancel</button><button className="azure-button" type="submit" disabled={busyAction === "save"}>{busyAction === "save" ? "Saving…" : editingId ? "Save changes" : "Add connection"}</button></footer></form></div>}
    </div>
  );
};

export default AzureCloudConnections;
