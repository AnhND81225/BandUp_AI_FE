import { tr } from "../../i18n";
import { displayLabel } from "../../components/common/StatusBadge";

const interruptions = new Map([
  ["AI_EMBEDDING_TIMEOUT", "The embedding provider timed out."],
  ["AI_EMBEDDING_DNS", "The embedding provider address could not be resolved."],
  ["AI_EMBEDDING_TLS", "The secure connection to the embedding provider failed."],
  ["AI_EMBEDDING_CONNECT", "Could not connect to the embedding provider."],
  ["AI_EMBEDDING_IO_UNKNOWN", "The embedding connection was interrupted."],
  ["RAG_EMBEDDING_SERVICE_TIMEOUT", "The internal indexing request timed out."],
  ["AI_CALL_OUTCOME_UNKNOWN", "The previous indexing request has no confirmed result."],
]);

export function ingestionMessage(code: string) {
  const reason = interruptions.get(code);
  if (!reason) return displayLabel(code);
  return tr(reason) + " " + tr("Check provider usage before retrying. The charge is unknown.");
}
