import { tr } from "../../i18n";
import { useState } from "react";
import type { Revision } from "./ContentAdminView";
const statuses = {
  ACTIVE: "Active",
  SOURCE_REQUIRED: "Check display rights",
  DRAFT: "Finish draft",
  REVIEW_REQUIRED: "Check review",
  AWAITING_PUBLICATION: "Publish approved revision",
  OWNER_PRACTICE: "Owner practice",
  RETIRED: "Retired",
};
export type BankStatus = keyof typeof statuses;
const kinds = [
  "DIAGNOSTIC",
  "TRANSFER",
  "READING",
  "LISTENING",
  "WRITING_TASK_1",
  "WRITING_TASK_2",
];
export function BankReadiness({ items }: { items: Revision[] }) {
  const [track, setTrack] = useState("Academic");
  const rows = items.filter((r) => r.track === track);
  return (
    <details className="ui-surface p-lg">
      <summary className="font-semibold cursor-pointer">
        {tr("Content readiness ·")} {track}
      </summary>
      <p className="text-sm my-md">
        Assigned revisions only (up to 200 across tracks). Active counts include the current
        reviewed version with display rights. Owner practice is separate.
      </p>
      <label>
        {tr("Exam track")}{" "}
        <select className="ui-control" value={track} onChange={(e) => setTrack(e.target.value)}>
          <option>Academic</option>
          <option>General Training</option>
        </select>
      </label>
      <p role="status" className="my-md text-sm">
        {
          kinds.filter((kind) => !rows.some((r) => r.type === kind && r.bankStatus === "ACTIVE"))
            .length
        }{" "}
        of {kinds.length} categories have no visible active revision. Check missing categories
        before planning practice.
      </p>
      <div className="grid gap-md mt-md sm:grid-cols-2">
        {kinds.map((kind) => {
          const group = rows.filter((r) => r.type === kind);
          const active = group.filter((r) => r.bankStatus === "ACTIVE").length;
          return (
            <details className="p-md rounded-lg border border-border min-w-0" key={kind}>
              <summary className="cursor-pointer">
                <strong>
                  {kind === "TRANSFER"
                    ? "Grammar & transfer"
                    : kind[0] + kind.slice(1).replaceAll("_", " ").toLowerCase()}
                </strong>{" "}
                ·{" "}
                <span className={active ? "text-emerald-700" : "text-amber-800"}>
                  {group.length ? active + " active / " + group.length : "No visible revisions"}
                </span>
              </summary>
              {group.map((r) => (
                <p key={r.id} className="mt-sm text-sm break-words">
                  {r.title} · v{r.revision} ·{" "}
                  {r.bankStatus ? statuses[r.bankStatus] : "Refresh to check status"}
                </p>
              ))}
            </details>
          );
        })}
      </div>
      <p className="text-sm mt-md">
        Four-skill exams also require two distinct approved Task 2 prompts and a separate blueprint
        review.
      </p>
    </details>
  );
}
