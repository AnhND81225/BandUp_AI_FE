import { useState } from "react";
import { ArrowUpRight, BookOpen, Headphones, PenLine, ClipboardList, Search } from "lucide-react";
import { tr } from "../../i18n";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import type { Revision } from "./ContentAdminView";
import "./content-library.css";

const fields = { type: "Content type", track: "Exam track", state: "Revision status" } as const;
const pageSize = 10;
export function ContentLibrary({
  items,
  manage,
  owner,
}: {
  items: Revision[];
  manage: (row: Revision) => void;
  owner: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ type: "", track: "", state: "" });
  const [limit, setLimit] = useState(pageSize);
  const keys = Object.keys(fields) as (keyof typeof fields)[];
  const match = query.trim().toLowerCase();
  const filtered = items.filter(
    (row) =>
      row.title.toLowerCase().includes(match) &&
      keys.every((key) => !filters[key] || row[key] === filters[key]),
  );
  const counts = [
    ["Assigned revisions", items.length],
    ["Drafts", items.filter((r) => r.state === "DRAFT").length],
    ["In review", items.filter((r) => ["PENDING_REVIEW", "IN_REVIEW"].includes(r.state)).length],
    ["Published", items.filter((r) => r.state === "PUBLISHED").length],
  ] as const;
  return (
    <section className="content-library" aria-label={tr("Revision library")}>
      <dl>
        {counts.map(([label, value]) => (
          <div key={label}>
            <dt>{tr(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="library-controls">
        <label>
          <Search size={17} aria-hidden />
          <input
            className="ui-control"
            type="search"
            aria-label={tr("Search by title")}
            placeholder={tr("Search by title")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(pageSize);
            }}
          />
        </label>
        {keys.map((key) => (
          <select
            key={key}
            className="ui-control"
            aria-label={tr(fields[key])}
            value={filters[key]}
            onChange={(e) => {
              setFilters({ ...filters, [key]: e.target.value });
              setLimit(pageSize);
            }}
          >
            <option value="">{tr(fields[key])}</option>
            {[...new Set([...items.map((r) => r[key]), filters[key]])].sort().map((value) =>
              value ? (
                <option key={value} value={value}>
                  {key === "track" ? value : tr(displayLabel(value))}
                </option>
              ) : null,
            )}
          </select>
        ))}
      </div>
      <div className="library-count">
        <p role="status">
          {tr("Matching revisions")} · {filtered.length} / {items.length}
        </p>
        {(query || Object.values(filters).some(Boolean)) && (
          <button
            type="button"
            className="ui-button"
            onClick={() => {
              setQuery("");
              setFilters({ type: "", track: "", state: "" });
              setLimit(pageSize);
            }}
          >
            {tr("Clear filters")}
          </button>
        )}
      </div>
      {!filtered.length && (
        <p className="py-5 text-center">
          {tr(items.length ? "No matching revisions" : "No revisions available.")}
        </p>
      )}
      <ul>
        {filtered.slice(0, limit).map((row) => {
          const Icon =
            row.type === "READING"
              ? BookOpen
              : row.type === "LISTENING"
                ? Headphones
                : row.type?.startsWith("WRITING")
                  ? PenLine
                  : ClipboardList;
          const accessible =
            row.approval_policy !== "OWNER_APPROVAL" || owner || row.state === "PUBLISHED";
          return (
            <li key={row.id}>
              <span className="library-icon">
                <Icon size={19} aria-hidden />
              </span>
              <div className="library-title">
                <strong>{row.title}</strong>
                <p>
                  {tr(displayLabel(row.type))} · {row.track && row.track + " · "}
                  {tr("Revision")} {row.revision}
                </p>
              </div>
              <StatusBadge state={row.state} />
              {accessible && (
                <button
                  type="button"
                  className="ui-button"
                  aria-label={
                    tr("Manage") + " " + row.title + " · " + tr("Revision") + " " + row.revision
                  }
                  onClick={() => manage(row)}
                >
                  {tr("Manage")} <ArrowUpRight size={15} aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {filtered.length > limit && (
        <button className="ui-button" onClick={() => setLimit((n) => n + pageSize)}>
          {tr("Show more")}
        </button>
      )}
      <p className="mt-3">
        {tr("Only assigned revisions returned by the server are included (up to 200).")}
      </p>
    </section>
  );
}
