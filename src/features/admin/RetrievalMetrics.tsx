import { tr } from "../../i18n";
import type { RagStatus } from "../../services/knowledge";

export function RetrievalMetrics({ retrieval }: { retrieval: RagStatus["retrieval"] }) {
  return (
    <div>
      <p className="ui-muted mb-sm">Last 24 hours · Retrieval time excludes embedding</p>
      <div className="rag-stats brand-grid">
        <article>
          <span>{tr("Retrievals")}</span>
          <strong>{retrieval.requests}</strong>
        </article>
        <article>
          <span>{tr("Without context")}</span>
          <strong>{retrieval.noContext}</strong>
        </article>
        <article>
          <span>{tr("95th percentile")}</span>
          <strong>{retrieval.p95Ms === null ? tr("Unavailable") : retrieval.p95Ms + " ms"}</strong>
        </article>
      </div>
    </div>
  );
}
