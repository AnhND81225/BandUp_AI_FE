import { tr } from "../../i18n";
import { RetrievalMetrics } from "./RetrievalMetrics";
import { StatusBadge } from "../../components/common/StatusBadge";
import { useState } from "react";
import { type RagStatus, knowledgeCommand } from "../../services/knowledge";

export function RagIndexPanel({ status, onSaved }: { status: RagStatus; onSaved: () => void }) {
  const [reason, setReason] = useState(""),
    [report, setReport] = useState(""),
    [gate, setGate] = useState("");
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [chunks, setChunks] = useState<unknown>(null);
  async function command(path: string, version: number) {
    if (!reason.trim()) {
      setMessage("Provide the reason for this change.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await knowledgeCommand(path, {
        expectedVersion: version,
        reason,
        reportId: report || null,
        gateId: gate || null,
      });
      onSaved();
      setMessage("Change confirmed. Reloaded the authoritative state.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to confirm change. Reload state before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-md">
      <h3 className="font-title text-title-lg">Retrieval and index revisions</h3>
      <p>
        {tr("Active:")} {status.control.active_policy} · {status.model} · {status.dimension}{" "}
        {tr("dimensions")}
      </p>
      <RetrievalMetrics retrieval={status.retrieval} />
      <p>
        {status.productionQualityGate}
        {tr(". Reviewed cases:")} {status.reviewedCases}.
        {status.reviewedCases < 100 && (
          <span>
            {" "}
            {tr("At least")} {100 - status.reviewedCases} more approved cases needed. Check corpus
            and category coverage before running an evaluation.
          </span>
        )}
      </p>
      <div className="grid sm:grid-cols-3 gap-md">
        {(
          [
            ["Reason", reason, setReason],
            ["Approved report ID", report, setReport],
            ["Approved threshold policy ID", gate, setGate],
          ] as const
        ).map(([label, value, setter]) => (
          <label key={label}>
            {label}
            <input
              maxLength={label === "Reason" ? 2000 : 36}
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
              value={value}
              onChange={(event) => setter(event.target.value)}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-md">
        <button
          disabled={busy}
          className="ui-button"
          onClick={() => command("/rag/policies/hybrid-rrf-v1/activate", status.control.version)}
        >
          Activate evaluated hybrid policy
        </button>
        <button
          disabled={busy}
          className="ui-button"
          onClick={() => command("/rag/policies/exact-v1/activate", status.control.version)}
        >
          Restore exact baseline
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      <div className="overflow-x-auto">
        <table className="ui-table w-full text-left">
          <caption className="text-left">
            Index history; inactive and revoked indexes are excluded from normal retrieval.
          </caption>
          <thead>
            <tr>
              <th>{tr("Document / revision")}</th>
              <th>{tr("State / vectors")}</th>
              <th>Operations</th>
            </tr>
          </thead>
          <tbody>
            {status.indexes.map((index) => (
              <tr key={index.id} className="border-t border-border">
                <td className="p-sm">
                  {index.title} · #{index.revision}
                  <span className="block text-body-sm break-all">{index.id}</span>
                </td>
                <td>
                  <StatusBadge state={index.state} />
                  <span className="block">
                    {index.embeddedCount}/{index.chunkCount} · {index.model}
                  </span>
                </td>
                <td>
                  <div className="flex flex-wrap gap-sm">
                    {index.state === "ACTIVE" ? (
                      <button
                        disabled={busy}
                        className="ui-button"
                        onClick={() =>
                          command(
                            `/knowledge/documents/${index.documentId}/versions/${index.version_id}/reindex`,
                            index.documentVersion,
                          )
                        }
                      >
                        {tr("Build shadow revision")}
                      </button>
                    ) : null}
                    {index.state === "READY" ? (
                      <button
                        disabled={busy}
                        className="ui-button"
                        onClick={() => command(`/rag/indexes/${index.id}/activate`, index.version)}
                      >
                        {tr("Activate with report")}
                      </button>
                    ) : null}
                    {index.state === "INACTIVE" ? (
                      <button
                        disabled={busy}
                        className="ui-button"
                        onClick={() => command(`/rag/indexes/${index.id}/rollback`, index.version)}
                      >
                        {tr("Restore allowed revision")}
                      </button>
                    ) : null}
                    <button
                      className="ui-button"
                      onClick={async () => {
                        try {
                          const { api } = await import("../../services/api");
                          setChunks(await api(`/admin/content/rag/indexes/${index.id}/chunks`));
                        } catch (error) {
                          setMessage(
                            error instanceof Error
                              ? error.message
                              : "Unable to load chunk metadata.",
                          );
                        }
                      }}
                    >
                      {tr("Chunk metadata")}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {chunks ? (
        <pre className="overflow-auto text-body-sm max-h-80" aria-label={tr("Chunk metadata")}>
          {JSON.stringify(chunks, null, 2)}
        </pre>
      ) : null}
      <details>
        <summary>Recent retrieval traces (IDs only)</summary>
        <pre className="overflow-auto max-h-80 text-body-sm">
          {JSON.stringify(status.recentTraces, null, 2)}
        </pre>
      </details>
    </section>
  );
}
