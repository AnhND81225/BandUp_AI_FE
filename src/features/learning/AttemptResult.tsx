import { useState, useEffect } from "react";
import { getAttempt, type AttemptSummary } from "../../services/practice";
import { byAttempt } from "../../services/assessment";
import { decodeAnswers } from "../../services/adaptive";
import { StatusBadge } from "../../components/common/StatusBadge";

export function AttemptResult({ attempt: a, vi }: { attempt: AttemptSummary; vi: boolean }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<{ text?: string; status?: string }>();
  const draft = a.state === "DRAFT";
  useEffect(() => {
    if (!open) return;
    const c = new AbortController();
    setValue(undefined);
    async function read() {
      if (draft) {
        const saved = await getAttempt(a.id, c.signal);
        if (
          saved.id !== a.id ||
          saved.contentVersionId !== a.contentVersionId ||
          saved.state !== "DRAFT"
        )
          throw Error();
        if (a.contentType.startsWith("WRITING"))
          return {
            text:
              (saved.text.trim() ? saved.text.trim().split(/\s+/).length : 0) +
              (vi ? " từ" : " words"),
          };
        return {
          text:
            Object.keys(decodeAnswers(saved.text).answers).length +
            (vi ? " câu đã trả lời" : " answered"),
        };
      }
      const result = await byAttempt(a.id, c.signal);
      if (result.attemptId !== a.id) throw Error();
      const feedback = result.feedback as {
        readingReview?: { correct: boolean }[];
        listeningReview?: { correct: boolean }[];
      } | null;
      const rows =
        a.contentType === "LISTENING" ? feedback?.listeningReview : feedback?.readingReview;
      if (
        result.status === "COMPLETED" &&
        Array.isArray(rows) &&
        rows.length &&
        rows.every((r) => typeof r.correct === "boolean")
      )
        return {
          text:
            rows.filter((r) => r.correct).length +
            "/" +
            rows.length +
            (vi ? " câu đúng" : " correct"),
        };
      return { status: result.status };
    }
    read()
      .then((v) => {
        if (!c.signal.aborted) setValue(v);
      })
      .catch(() => {
        if (!c.signal.aborted) setValue({ text: vi ? "Chưa có dữ liệu." : "Not available yet." });
      });
    return () => c.abort();
  }, [open, a, draft, vi]);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {draft
          ? vi
            ? "Tiến độ đã lưu"
            : "Saved progress"
          : vi
            ? "Kết quả gần nhất"
            : "Latest result"}
      </summary>
      {open && (
        <p role="status">
          {!value ? "…" : value.status ? <StatusBadge state={value.status} /> : value.text}
        </p>
      )}
    </details>
  );
}
