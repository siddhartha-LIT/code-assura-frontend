import { AlertTriangle, CheckCircle2, RefreshCw, ServerCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../../api/client";
import type { RunnerReadiness } from "../../../api/types";
import "./ExecutionRunners.css";

export default function ExecutionRunners() {
  const [runner, setRunner] = useState<RunnerReadiness | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    setLoading(true); setError("");
    api.getRunnerReadiness().then(setRunner).catch((value: unknown) => setError(value instanceof Error ? value.message : "Unable to load runner readiness.")).finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    let current = true;
    api.getRunnerReadiness()
      .then((value) => { if (current) setRunner(value); })
      .catch((value: unknown) => { if (current) setError(value instanceof Error ? value.message : "Unable to load runner readiness."); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, []);

  return <main className="runner-page">
    <header><span>EXECUTION RUNNERS</span><h1>Runner readiness</h1><p>Organization-scoped execution provider, live heartbeat and fail-closed capabilities.</p><button type="button" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button></header>
    {loading && !runner ? <section className="runner-state">Loading runner readiness…</section> : error ? <section className="runner-state error"><AlertTriangle/> <strong>Readiness unavailable</strong><span>{error}</span></section> : runner && <>
      <section className={`runner-summary ${runner.ready ? "ready" : "blocked"}`}>{runner.ready ? <CheckCircle2/> : <AlertTriangle/>}<div><small>{runner.provider}</small><h2>{runner.ready ? "Ready for trusted DEV runs" : "Execution blocked"}</h2><p>{runner.worker_id ? `Worker ${runner.worker_id}` : "No active worker"}</p></div></section>
      <div className="runner-grid"><section><h3><ServerCog size={18}/> Capabilities</h3>{runner.capabilities.length ? <ul>{runner.capabilities.map(item => <li key={item}>{item}</li>)}</ul> : <p>No capabilities registered.</p>}</section><section><h3><AlertTriangle size={18}/> Blockers</h3>{runner.blockers.length ? <ul>{runner.blockers.map(item => <li key={item}>{item}</li>)}</ul> : <p>No readiness blockers.</p>}</section></div>
      <section className="runner-meta"><span>Last heartbeat <strong>{runner.heartbeat_at ? new Date(runner.heartbeat_at).toLocaleString() : "—"}</strong></span><span>Heartbeat expiry <strong>{runner.expires_at ? new Date(runner.expires_at).toLocaleString() : "—"}</strong></span></section>
    </>}
  </main>;
}
