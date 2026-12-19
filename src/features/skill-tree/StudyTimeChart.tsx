import { useState } from "react";
import { type Dashboard, studyWeek } from "../../services/adaptive";

function duration(seconds: number, vi: boolean) {
  const hours = Math.floor(seconds / 3600),
    minutes = Math.floor(seconds / 60) % 60,
    rest = seconds % 60;
  return (
    [
      hours && hours + (vi ? " giờ" : " h"),
      minutes && minutes + (vi ? " phút" : " min"),
      rest && rest + (vi ? " giây" : " s"),
    ]
      .filter(Boolean)
      .join(" ") || (vi ? "0 phút" : "0 min")
  );
}

export function StudyTimeChart({
  activity,
  studyTime,
  vi,
}: Pick<Dashboard, "activity" | "studyTime"> & { vi: boolean }) {
  const [selected, select] = useState<string>();
  const title = vi ? "Thời gian học" : "Active study time";
  const { days } = studyWeek(activity, []);
  const rows =
    Array.isArray(studyTime) &&
    studyTime.length === 7 &&
    days.length === 7 &&
    studyTime.every(
      (r, i) => r?.studyDate === days[i] && Number.isSafeInteger(r.seconds) && r.seconds >= 0,
    )
      ? studyTime
      : null;
  const total = rows?.reduce((sum, row) => sum + row.seconds, 0);
  const max = Math.max(1, ...(rows ?? []).map((r) => r.seconds));
  const focus = rows?.find((r) => r.studyDate === selected) ?? rows?.[6];
  const date = (day: string) =>
    new Date(day + "T00:00:00Z").toLocaleDateString(vi ? "vi-VN" : "en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  return (
    <section
      aria-label={title}
      className="ui-surface p-md @lg:p-xl grid gap-lg @2xl:grid-cols-[2fr_3fr] items-center min-w-0"
    >
      <div className="grid gap-2">
        <h2 className="font-title text-title-lg">{title}</h2>
        {total !== undefined && Number.isSafeInteger(total) ? (
          <>
            <strong className="text-3xl tabular-nums">{duration(total, vi)}</strong>
            <p>{vi ? "7 ngày qua" : "Last 7 days"}</p>
            <p className="text-sm text-on-surface-variant">
              {vi
                ? "Chỉ tính thời gian ghi nhận khi bạn tương tác trong tab học. Tạm dừng khi rời tab hoặc sau 1 phút không tương tác."
                : "Recorded in the focused study tab. Pauses when you leave or after a minute without interaction."}
            </p>
          </>
        ) : (
          <p>{vi ? "Chưa có dữ liệu thời gian học." : "Study time unavailable."}</p>
        )}
      </div>
      {rows && focus && (
        <div className="min-w-0">
          <ol className="progress-days study-time-days">
            {rows.map(({ studyDate, seconds }) => (
              <li key={studyDate}>
                <button
                  type="button"
                  aria-pressed={studyDate === focus.studyDate}
                  aria-label={date(studyDate) + ", " + duration(seconds, vi)}
                  onClick={() => select(studyDate)}
                >
                  <span
                    className="progress-bar"
                    style={{ height: seconds ? Math.max(4, (96 * seconds) / max) : 0 }}
                    aria-hidden
                  />
                  <time dateTime={studyDate}>{Number(studyDate.slice(-2))}</time>
                </button>
              </li>
            ))}
          </ol>
          <p role="status" className="mt-2 text-center text-sm">
            {date(focus.studyDate)} · {duration(focus.seconds, vi)}
          </p>
        </div>
      )}
    </section>
  );
}
