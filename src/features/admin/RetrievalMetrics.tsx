import type { RagStatus } from "../../services/knowledge";

export function RetrievalMetrics({ retrieval }: { retrieval: RagStatus["retrieval"] }) {
  return (
    <div>
      <p className="ui-muted mb-sm">Last 24 hours · Retrieval time excludes embedding</p>
      <div className="rag-stats brand-grid">
        <article>
          <span>Retrievals</span>
          <strong>{retrieval.requests}</strong>
        </article>
        <article>
          <span>Without context</span>
          <strong>{retrieval.noContext}</strong>
        </article>
        <article>
          <span>95th percentile</span>
          <strong>{retrieval.p95Ms === null ? "Unavailable" : retrieval.p95Ms + " ms"}</strong>
        </article>
      </div>
    </div>
  );
}
