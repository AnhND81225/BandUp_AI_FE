import { tr } from "../../i18n";
import { useId } from "react";
import type { UsageDay, UsageSummary } from "../../services/admin";

const number = new Intl.NumberFormat("en-US");
const money = (value: number | null) =>
  value === null
    ? "Unknown"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 4,
      }).format(value);

export function UsageCharts({ summary, days }: { summary: UsageSummary; days: UsageDay[] }) {
  const chartId = useId();
  const max = Math.max(1, ...days.map((day) => day.requests));
  const width = Math.max(560, days.length * 28 + 72);
  const plot = width - 72;
  const totalTokens = summary.inputTokens + summary.outputTokens;
  const inputShare = totalTokens ? summary.inputTokens / totalTokens : 0;
  const circumference = 2 * Math.PI * 68;
  return (
    <div className="admin-analytics">
      <dl className="admin-kpis">
        <div>
          <dt>{tr("Provider calls")}</dt>
          <dd>{number.format(summary.requests)}</dd>
          <p>{tr("Recorded in this range")}</p>
        </div>
        <div>
          <dt>{tr("Estimated USD")}</dt>
          <dd>{money(summary.estimatedCostUsd)}</dd>
          <p>{summary.unknownCostRequests} calls without a cost estimate</p>
        </div>
        <div>
          <dt>{tr("Recorded call latency p95")}</dt>
          <dd>
            {summary.p95LatencyMs === null
              ? "No measurement"
              : `${number.format(summary.p95LatencyMs)} ms`}
          </dd>
          <p>{tr("Recorded provider latency")}</p>
        </div>
      </dl>
      <figure className="admin-chart admin-activity-chart">
        <figcaption>
          <div>
            <h3>{tr("Daily provider calls")}</h3>
            <p>Recorded activity · UTC dates</p>
          </div>
          <span className="admin-chart-key">
            <i />
            {tr("Provider calls")}
          </span>
        </figcaption>
        {days.length ? (
          <div
            className="admin-chart-scroll"
            role="region"
            aria-label={tr("Daily provider calls chart")}
            tabIndex={0}
          >
            <svg
              viewBox={`0 0 ${width} 250`}
              role="img"
              aria-labelledby={`${chartId}-activity-title ${chartId}-activity-desc`}
            >
              <title id={`${chartId}-activity-title`}>{tr("Daily provider calls")}</title>
              <desc id={`${chartId}-activity-desc`}>
                {days.map((day) => `${day.day}: ${day.requests} calls`).join("; ")}. Only dates with
                recorded calls are shown.
              </desc>
              {[0, 0.5, 1].map((fraction) => (
                <g key={fraction}>
                  <line
                    x1={48}
                    x2={width - 24}
                    y1={200 - fraction * 160}
                    y2={200 - fraction * 160}
                    className="admin-chart-grid"
                  />
                  <text
                    x={38}
                    y={204 - fraction * 160}
                    textAnchor="end"
                    className="admin-chart-axis"
                  >
                    {number.format(max * fraction)}
                  </text>
                </g>
              ))}
              {days.map((day, index) => {
                const slot = plot / days.length;
                const barWidth = Math.min(32, slot * 0.56);
                const x = 48 + index * slot + (slot - barWidth) / 2;
                const height = (day.requests / max) * 160;
                return (
                  <g key={day.day}>
                    <rect
                      x={x}
                      y={200 - height}
                      width={barWidth}
                      height={height}
                      rx={Math.min(5, height / 2)}
                      className="admin-chart-bar"
                    >
                      <title>
                        {day.day}: {number.format(day.requests)} {tr("calls")}
                      </title>
                    </rect>
                    {index === 0 ||
                    index === days.length - 1 ||
                    index % Math.ceil(days.length / 6) === 0 ? (
                      <text
                        x={x + barWidth / 2}
                        y={226}
                        textAnchor="middle"
                        className="admin-chart-axis"
                      >
                        {day.day.slice(5)}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="admin-chart-empty">
            <span aria-hidden="true">—</span>
            <p>No recorded calls in this range.</p>
          </div>
        )}
        <p className="admin-chart-note">
          Only dates with recorded calls are shown. Usage may include simulated calls.
        </p>
      </figure>
      <div className="admin-chart-columns">
        <figure className="admin-chart">
          <figcaption>
            <div>
              <h3>{tr("Input / output tokens")}</h3>
              <p>{tr("Reported token distribution")}</p>
            </div>
          </figcaption>
          <div className="admin-token-chart">
            <svg viewBox="0 0 180 180" role="img" aria-labelledby={`${chartId}-tokens-title`}>
              <title id={`${chartId}-tokens-title`}>
                {totalTokens
                  ? `${number.format(summary.inputTokens)} input tokens; ${number.format(summary.outputTokens)} output tokens`
                  : "No reported tokens in this range"}
              </title>
              <circle
                cx="90"
                cy="90"
                r="68"
                fill="none"
                stroke="var(--color-border)"
                strokeWidth="16"
              />
              {totalTokens > 0 ? (
                <>
                  <circle cx="90" cy="90" r="68" fill="none" stroke="#c8d6f5" strokeWidth="16" />
                  <circle
                    cx="90"
                    cy="90"
                    r="68"
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeWidth="16"
                    strokeDasharray={`${inputShare * circumference} ${circumference}`}
                    transform="rotate(-90 90 90)"
                  />
                </>
              ) : null}
              <text x="90" y="87" textAnchor="middle" className="admin-ring-value">
                {totalTokens ? `${Math.round(inputShare * 100)}%` : "—"}
              </text>
              <text x="90" y="110" textAnchor="middle" className="admin-chart-axis">
                {totalTokens ? "input share" : "No reported tokens"}
              </text>
            </svg>
            <dl className="admin-chart-legend">
              <div>
                <dt>
                  <i className="admin-input-dot" />
                  Input
                </dt>
                <dd>{number.format(summary.inputTokens)}</dd>
              </div>
              <div>
                <dt>
                  <i className="admin-output-dot" />
                  Output
                </dt>
                <dd>{number.format(summary.outputTokens)}</dd>
              </div>
            </dl>
          </div>
          <p className="admin-chart-note">
            {summary.unknownUsageRequests} {tr("calls with unknown usage ·")}{" "}
            {summary.simulatedRequests} {tr("simulated calls")}
          </p>
        </figure>
        <section className="admin-chart" aria-label={tr("Audio usage")}>
          <h3>{tr("Audio usage")}</h3>
          <p className="admin-chart-note">Reported duration in this range</p>
          <p className="admin-audio-value">
            {summary.audioSeconds === null
              ? "No reported seconds"
              : number.format(summary.audioSeconds)}
            {summary.audioSeconds === null ? null : <span> {tr("seconds")}</span>}
          </p>
          <dl className="admin-audio-meta">
            <div>
              <dt>{tr("Audio calls")}</dt>
              <dd>{number.format(summary.audioRequests)}</dd>
            </div>
            <div>
              <dt>{tr("Unknown duration")}</dt>
              <dd>{number.format(summary.unknownAudioRequests)}</dd>
            </div>
          </dl>
          <p className="admin-chart-note">
            Audio duration and text tokens use different billing units.
          </p>
        </section>
      </div>
      <details className="admin-chart-data">
        <summary>{tr("View chart data")}</summary>
        {days.length ? (
          <div className="admin-chart-scroll">
            <table className="ui-table">
              <caption>{tr("Recorded usage by UTC date")}</caption>
              <thead>
                <tr>
                  <th scope="col">{tr("Date (UTC)")}</th>
                  <th scope="col">{tr("Calls")}</th>
                  <th scope="col">{tr("Input tokens")}</th>
                  <th scope="col">{tr("Output tokens")}</th>
                  <th scope="col">{tr("Unknown usage calls")}</th>
                  <th scope="col">{tr("Estimated USD")}</th>
                </tr>
              </thead>
              <tbody>
                {days.map((day) => (
                  <tr key={day.day}>
                    <th scope="row">{day.day}</th>
                    <td>{number.format(day.requests)}</td>
                    <td>{number.format(day.inputTokens)}</td>
                    <td>{number.format(day.outputTokens)}</td>
                    <td>{number.format(day.unknownUsageRequests)}</td>
                    <td>{money(day.estimatedCostUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{tr("No recorded daily usage.")}</p>
        )}
      </details>
      <p className="admin-chart-note">
        {tr("Updated")} {new Date(summary.asOf).toLocaleString()} · Costs are estimates; missing
        costs are not zero.
      </p>
    </div>
  );
}
