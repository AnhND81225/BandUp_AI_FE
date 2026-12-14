import { displayLabel } from "../../components/common/StatusBadge";

export function patternLabel(key: string) {
  switch (key) {
    case "unclassified":
      return "Other feedback";
    case "agreement":
      return "Subject–verb agreement";
    case "coherence_cohesion":
      return "Coherence and cohesion";
    case "grammatical_range_accuracy":
      return "Grammatical range and accuracy";
    default:
      return displayLabel(key.replace(/[.-]/g, " "));
  }
}

export function skillLabel(id: string) {
  if (id === "writing.task1") return "Writing Task 1";
  if (id === "writing.task2") return "Writing Task 2";
  return displayLabel(id.replace(/[.-]/g, " "));
}

export function attempts(count: number) {
  return count === 1 ? "1 attempt" : `${count} attempts`;
}
