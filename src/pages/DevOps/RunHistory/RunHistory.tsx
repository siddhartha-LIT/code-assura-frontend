import { useCallback, useEffect, useState } from "react";
import { Eye, GitBranch, History } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import { api } from "../../../api/client";
import type { Pipeline, RunSummary } from "../../../api/types";
import "./RunHistory.css";

const formatDate = (value: string | null) => value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "--";
const formatDuration = (seconds: number | null) => seconds == null ? "--" : `${Math.floor(seconds / 60)}m ${Math.floor(seconds % 60)}s`;

const RunHistory = () => {
  const { projectId, pipelineId } = useParams();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!pipelineId) return;
    setLoading(true);
    setError("");
    try {
      const [loadedPipeline, page] = await Promise.all([api.getPipeline(pipelineId), api.listRuns(pipelineId, 0, 100)]);
      setPipeline(loadedPipeline);
      setRuns(page.items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load run history.");
    } finally {
      setLoading(false);
    }
  }, [pipelineId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const base = `/devops/projects/${projectId}/pipelines/${pipelineId}`;
  return <div className="run-history-page">
    <header><div><span>PIPELINE WORKSPACE</span><h1>Runs / Build History</h1><p>{pipeline?.name ?? "Selected pipeline"} / backend execution history</p></div><button type="button" onClick={() => navigate(base)}>Pipeline Overview</button></header>
    {error && <p className="run-history-error" role="alert">{error}</p>}
    <section>{loading ? <div className="run-history-empty">Loading runs...</div> : !runs.length ? <div className="run-history-empty"><History size={24} /><strong>No pipeline runs yet</strong><span>Configuration and navigation never start a run automatically.</span></div> : <div className="run-history-table-wrap"><table><thead><tr><th>Branch</th><th>Trigger</th><th>Status</th><th>Started</th><th>Duration</th><th /></tr></thead><tbody>{runs.map((run) => <tr key={run.id}><td><span><GitBranch size={12} />{run.source_branch ?? "--"}</span></td><td>{run.trigger_type ?? "--"}</td><td><b className={run.status.toLowerCase()}>{run.status}</b></td><td>{formatDate(run.started_at ?? run.created_at)}</td><td>{formatDuration(run.duration_seconds)}</td><td><button type="button" onClick={() => navigate(`${base}/runs/${run.id}`)}><Eye size={14} /> View Run</button></td></tr>)}</tbody></table></div>}</section>
  </div>;
};

export default RunHistory;
