import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { useAppStore } from "../../store/useAppStore";
import { RefreshCw } from "lucide-react";
import { StatusBadge } from "../../components/common/StatusBadge";
import { useState } from "react";
import { type AttemptSummary } from "../../services/practice";
import { routeHash } from "../../services/routes";
export function RecentWriting({ rows, refresh }: { rows: AttemptSummary[]; refresh: () => void }) {
  const { vietnamese: vi } = useAppStore();
  const [expanded, setExpanded] = useState(false);
  if (!rows.length) return null;
  return (
    <section aria-label={tr("Saved writing work")} className="ui-surface px-lg pb-lg pt-md">
      <div className="ui-section-head">
        <h2>{vi ? "Bài đã lưu" : "Saved writing"}</h2>
        <button
          type="button"
          className="ui-button ui-ghost"
          aria-label={vi ? "Tải lại bài viết" : "Refresh saved writing"}
          onClick={refresh}
        >
          <RefreshCw size={16} aria-hidden />
        </button>
      </div>
      {(expanded ? rows : rows.slice(0, 2)).map((row) => (
        <article key={row.id} className="ui-list-row">
          <div className="flex items-center gap-md min-w-0">
            <div className="min-w-0 break-words">
              <h3>{row.title}</h3>
              <p className="ui-meta">
                <StatusBadge
                  state={row.state}
                  label={
                    vi
                      ? row.state === "DRAFT"
                        ? "Bản nháp"
                        : row.state === "SUBMITTED"
                          ? "Đã nộp"
                          : undefined
                      : undefined
                  }
                />
                <time dateTime={row.startedAt}>
                  {new Date(row.startedAt).toLocaleString(vi ? "vi-VN" : undefined, {
                    dateStyle: "medium",
                  })}
                </time>
              </p>
            </div>
          </div>
          <div className="ui-actions">
            <ActionPillButton
              tone={row.state === "DRAFT" ? "dark" : "secondary"}
              href={routeHash(
                row.contentType === "WRITING_TASK_1" ? "writing-task1" : "writing-studio",
                { attempt: row.id },
              )}
            >
              {row.state === "DRAFT"
                ? vi
                  ? "Viết tiếp"
                  : "Resume draft"
                : vi
                  ? "Xem bài"
                  : "Open saved response"}
            </ActionPillButton>
            {row.state === "SUBMITTED" ? (
              <a className="ui-button" href={routeHash("assessment", { attempt: row.id })}>
                {vi ? "Xem nhận xét" : "View saved feedback"}
              </a>
            ) : null}
          </div>
        </article>
      ))}
      {rows.length > 2 && (
        <button
          className="ui-button ui-ghost"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? vi
              ? "Thu gọn"
              : "Show less"
            : vi
              ? `Xem thêm ${rows.length - 2} bài`
              : `Show ${rows.length - 2} more`}
        </button>
      )}
    </section>
  );
}
