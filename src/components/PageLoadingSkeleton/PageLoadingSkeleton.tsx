import "./PageLoadingSkeleton.css";

type Props = { label: string; compact?: boolean };

const PageLoadingSkeleton = ({ label, compact = false }: Props) => (
  <div className={`page-loading-skeleton${compact ? " page-loading-skeleton--compact" : ""}`} role="status" aria-live="polite" aria-busy="true">
    <span className="page-loading-skeleton__sr">{label}</span>
    <div className="page-loading-skeleton__hero" aria-hidden="true">
      <div><span className="page-loading-skeleton__shimmer page-loading-skeleton__eyebrow" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__title" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__subtitle" /></div>
      <span className="page-loading-skeleton__shimmer page-loading-skeleton__action" />
    </div>
    <div className="page-loading-skeleton__metrics" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => <div className="page-loading-skeleton__metric" key={index}><span className="page-loading-skeleton__shimmer page-loading-skeleton__metric-icon" /><div><span className="page-loading-skeleton__shimmer page-loading-skeleton__metric-label" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__metric-value" /></div></div>)}
    </div>
    <div className="page-loading-skeleton__workspace" aria-hidden="true">
      <div className="page-loading-skeleton__workspace-head"><span className="page-loading-skeleton__shimmer page-loading-skeleton__workspace-title" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__workspace-filter" /></div>
      <div className="page-loading-skeleton__columns">{Array.from({ length: 5 }).map((_, index) => <div className="page-loading-skeleton__column" key={index}><span className="page-loading-skeleton__shimmer page-loading-skeleton__column-title" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__column-line" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__column-line" /><span className="page-loading-skeleton__shimmer page-loading-skeleton__column-line page-loading-skeleton__column-line--short" /></div>)}</div>
    </div>
  </div>
);

export default PageLoadingSkeleton;
