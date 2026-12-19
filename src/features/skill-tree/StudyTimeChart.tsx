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
      className="rounded-[26px] bg-white p-6 ring-1 ring-[#0b1d3a]/6 sm:p-7 lg:col-span-7 min-w-0 flex flex-col justify-between"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[18px] font-medium">
          {vi ? "Thời lượng học trong tuần" : "Weekly study time"}
        </h2>
        {total !== undefined && Number.isSafeInteger(total) ? (
          <>
            <strong className="text-[22px] tabular-nums font-normal">{duration(total, vi)}</strong>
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
                  <span className="text-xs tabular-nums">
                    {seconds > 0 && seconds < 60 ? "<1" : Math.floor(seconds / 60)}
                  </span>
                  <span
                    data-peak={seconds > 0 && seconds === max}
                    className="progress-bar"
                    style={{ height: seconds ? Math.max(4, (155 * seconds) / max) : 0 }}
                    aria-hidden
                  />
                  <time dateTime={studyDate}>
                    {new Date(studyDate + "T00:00:00Z").toLocaleDateString(vi ? "vi-VN" : "en-GB", {
                      weekday: "short",
                      timeZone: "UTC",
                    })}
                  </time>
                </button>
              </li>
            ))}
          </ol>
          <p className="text-center text-xs text-[#52627c]">
            {vi ? "Phút · 7 ngày qua" : "Minutes · Last 7 days"}
          </p>
          <p role="status" className="mt-2 text-center text-sm">
            {date(focus.studyDate)} · {duration(focus.seconds, vi)}
          </p>
        </div>
      )}
    </section>
  );
}
