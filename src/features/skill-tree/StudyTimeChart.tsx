import { useState } from "react";
import { studyAnalytics, type StudyRange } from "../../services/studyAnalytics";
import "./analytics.css";
import type { Dashboard } from "../../services/adaptive";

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
  dailyMinutes,
  vi,
}: Pick<Dashboard, "activity" | "studyTime"> & { vi: boolean; dailyMinutes?: number }) {
  const [selected, select] = useState<string>();
  const title = vi ? "Thời gian học" : "Active study time";
  const [range, setRange] = useState<StudyRange>(7);
  const canExpand = studyTime?.length === 60 || studyTime?.length === 30;
  const period = canExpand ? range : 7;
  const stats = studyAnalytics(activity?.today, studyTime, period, dailyMinutes);
  const rows = stats?.rows;
  const max = Math.max(1, ...(rows ?? []).map((r) => r.seconds));
  const focus = rows?.find((r) => r.studyDate === selected) ?? rows?.at(-1);
  const change = stats && stats.previous !== null ? stats.total - stats.previous : null;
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
          {period === 7
            ? vi
              ? "Thời lượng học trong tuần"
              : "Weekly study time"
            : vi
              ? "Thời gian học 30 ngày"
              : "30-day study time"}
        </h2>
        {canExpand && stats && (
          <div
            className="analytics-range"
            role="group"
            aria-label={vi ? "Khoảng thời gian" : "Study period"}
          >
            {([7, 30] as const).map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={period === n}
                onClick={() => {
                  setRange(n);
                  select(undefined);
                }}
              >
                {n} {vi ? "ngày" : "days"}
              </button>
            ))}
          </div>
        )}
      </div>
      {!stats && (
        <p role="status">{vi ? "Chưa có dữ liệu thời gian học." : "Study time unavailable."}</p>
      )}
      {stats && rows && focus && (
        <div className="min-w-0">
          <div className="analytics-total">
            <strong>{duration(stats.total, vi)}</strong>
            <span>
              {date(rows[0].studyDate)} – {date(rows[period - 1].studyDate)}
            </span>
          </div>
          {change !== null && (
            <p className="analytics-comparison">
              {change === 0
                ? vi
                  ? "Không đổi"
                  : "No change"
                : (change > 0 ? "+" : "−") + duration(Math.abs(change), vi)}{" "}
              {vi ? "so với" : "vs"} {period} {vi ? "ngày trước đó" : "previous days"}
            </p>
          )}
          {period === 30 ? (
            <div className="study-calendar">
              {rows.slice(0, 7).map((day) => (
                <span key={day.studyDate}>
                  {new Date(day.studyDate + "T00:00:00Z").toLocaleDateString(
                    vi ? "vi-VN" : "en-GB",
                    { weekday: "short", timeZone: "UTC" },
                  )}
                </span>
              ))}
              {rows.map(({ studyDate, seconds }) => {
                const label = date(studyDate) + ", " + duration(seconds, vi);
                return (
                  <button
                    type="button"
                    key={studyDate}
                    aria-pressed={studyDate === focus.studyDate}
                    title={label}
                    aria-label={label}
                    data-level={Math.ceil((4 * seconds) / max)}
                    onClick={() => select(studyDate)}
                  >
                    <time dateTime={studyDate}>{Number(studyDate.slice(-2))}</time>
                  </button>
                );
              })}
              <small>{vi ? "Đậm hơn khi học lâu hơn" : "Darker days show more study time"}</small>
            </div>
          ) : (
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
                      {new Date(studyDate + "T00:00:00Z").toLocaleDateString(
                        vi ? "vi-VN" : "en-GB",
                        {
                          weekday: "short",
                          timeZone: "UTC",
                        },
                      )}
                    </time>
                  </button>
                </li>
              ))}
            </ol>
          )}
          {period === 7 && (
            <p className="text-center text-xs text-[#52627c]">
              {vi ? "Phút · 7 ngày qua" : "Minutes · Last 7 days"}
            </p>
          )}
          <p role="status" className="mt-2 text-center text-sm">
            {date(focus.studyDate)} · {duration(focus.seconds, vi)}
          </p>
          <dl className="analytics-stats">
            <div>
              <dt>{vi ? "Ngày có học" : "Active days"}</dt>
              <dd>
                {stats.active}/{period}
              </dd>
            </div>
            <div>
              <dt>{vi ? "Trung bình/ngày" : "Daily average"}</dt>
              <dd>{duration(stats.average, vi)}</dd>
            </div>
            {stats.goalDays !== null && (
              <div>
                <dt>
                  {vi ? "Ngày đạt" : "Days ≥"} {dailyMinutes} {vi ? "phút" : "min"}
                </dt>
                <dd>
                  {stats.goalDays}/{period}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
    </section>
  );
}
