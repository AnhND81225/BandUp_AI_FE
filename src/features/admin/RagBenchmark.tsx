import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { knowledgeCommand } from "../../services/knowledge";
import { deviceLanguage } from "../../i18n";
import { displayLabel } from "../../components/common/StatusBadge";
import "./rag-benchmark.css";

const copy = (en: string, vi: string) => (deviceLanguage() === "vi" ? vi : en);
const root = "/admin/content/rag";
type Row = Record<string, number | string | boolean | null>;
const metrics = ["Recall5", "Precision5", "MRR", "Ndcg10", "Faithfulness", "CitationAccuracy"];
const labels = ["Recall@5", "Precision@5", "MRR", "nDCG@10", "Faithfulness", "Citation Accuracy"];
function number(v: unknown, places = 2) {
  return typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: places }) : "—";
}
function percent(v: unknown) {
  return typeof v === "number" ? number(v * 100, 1) + "%" : "—";
}
const message = (e: unknown) =>
  e instanceof Error ? e.message : copy("Unavailable", "Không có dữ liệu");

export function Benchmark({
  id,
  detail = false,
  review = false,
}: {
  id: string;
  detail?: boolean;
  review?: boolean;
}) {
  const [selected, setSelected] = useState<string>();
  const [skill, setSkill] = useState("");
  const [purpose, setPurpose] = useState("");
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const path = "/reports/" + encodeURIComponent(id);
  useEffect(() => {
    if (selected === undefined) return;
    const c = new AbortController();
    setRows([]);
    setError("");
    api<Row[]>(root + path + "?" + selected, { signal: c.signal })
      .then((r) => {
        if (!c.signal.aborted) setRows(r);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(message(e));
      });
    return () => c.abort();
  }, [selected, path, revision]);
  const load = () => {
    setSelected(new URLSearchParams({ skill: skill.trim(), purpose }).toString());
    setRevision((n) => n + 1);
  };
  if (selected === undefined)
    return (
      <button className="ui-button" onClick={load}>
        {copy("Compare retrieval", "So sánh truy xuất")}
      </button>
    );
  return (
    <section aria-label="RAG benchmark" className="rag-bench">
      <header>
        <div>
          <small>{copy("Retrieval quality", "Chất lượng truy xuất")}</small>
          <h3>Exact &amp; Hybrid</h3>
        </div>
        <span>
          {number(rows[0]?.cases, 0)} {copy("cases", "trường hợp")}
        </span>
      </header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <select
          className="ui-control"
          aria-label={copy("Flow", "Luồng")}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        >
          <option value="">{copy("All flows", "Tất cả luồng")}</option>
          {["COACH", "ASSESSMENT", "REVISION", "SPEAKING_AUDIO", "SPEAKING_TEXT"].map((f) => (
            <option value={f} key={f}>
              {displayLabel(f)}
            </option>
          ))}
        </select>
        <input
          className="ui-control"
          aria-label={copy("Skill ID", "Mã kỹ năng")}
          placeholder={copy("Skill ID", "Mã kỹ năng")}
          maxLength={80}
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
        />
        <button className="ui-button">{copy("Apply filters", "Áp dụng bộ lọc")}</button>
      </form>
      {error ? (
        <p role="alert">{error}</p>
      ) : !rows.length ? (
        <p role="status">{copy("Loading…", "Đang tải…")}</p>
      ) : (
        <>
          <p>
            {displayLabel(String(rows[0].embeddingProvider || "Unknown"))} ·{" "}
            {String(rows[0].embeddingModel || "—")} ·{" "}
            {rows[0].comparable !== true
              ? copy("Check comparability", "Kiểm tra tính tương đồng")
              : copy("Same embedding model", "Cùng mô hình embedding")}
          </p>
          <div className="rag-values">
            {metrics.map((k, i) => (
              <article key={k}>
                <h4>{labels[i]}</h4>
                {rows.map((r) => (
                  <div key={String(r.variant)}>
                    <span>
                      {r.variant === "baseline" ? "Exact" : "Hybrid"} · n={number(r[k + "Samples"])}
                    </span>
                    <strong>{percent(r[k])}</strong>
                    <progress
                      aria-label={labels[i] + " " + r.variant}
                      max={1}
                      hidden={typeof r[k] !== "number"}
                      value={Number(r[k]) || 0}
                    />
                  </div>
                ))}
              </article>
            ))}
          </div>
          <h4>{copy("Stage latency", "Thời gian từng bước")} · ms</h4>
          <div className="rag-scroll">
            <table>
              <thead>
                <tr>
                  <th>{copy("Stage", "Bước")}</th>
                  <th>n</th>
                  <th>P50</th>
                  <th>P95</th>
                  <th>P99</th>
                </tr>
              </thead>
              <tbody>
                {rows.flatMap((r, i) =>
                  ["embedding", "search", "ranking", "answer", "judge"]
                    .filter((s) => !i || !["embedding", "ranking"].includes(s))
                    .map((s) => (
                      <tr key={i + s}>
                        <th>
                          {["embedding", "ranking"].includes(s) ? "" : i ? "Hybrid · " : "Exact · "}
                          {displayLabel(s)}
                        </th>
                        <td>{number(r[s + "MsSamples"])}</td>
                        {[50, 95, 99].map((q) => (
                          <td key={q}>{number(r[s + "MsP" + q])}</td>
                        ))}
                      </tr>
                    )),
                )}
              </tbody>
            </table>
          </div>
          <h4>{copy("Estimated costs", "Chi phí ước tính")} · USD</h4>
          <p>
            Embedding · {number(rows[0].linkedEmbeddingEstimatedCostUsd, 8)} ·{" "}
            {copy("Unknown calls", "Lượt chưa rõ giá")} {number(rows[0].unknownCostCalls)}
          </p>
          {rows.map((r, i) => (
            <p key={i}>
              {i ? "Hybrid" : "Exact"} · {copy("Answer", "Trả lời")}{" "}
              {number(r.answerUsdKnownTotal, 8)} · AI Judge {number(r.judgeUsdKnownTotal, 8)} ·{" "}
              {copy("Pending review", "Chờ duyệt")} {number(r.pending)}
            </p>
          ))}
          <small>
            {copy(
              "— means unavailable. Linked estimates can include reused calls. Simulated scores cannot approve release.",
              "— là chưa có dữ liệu. Ước tính có thể gồm lượt đã tái sử dụng. Điểm mô phỏng không dùng để duyệt phát hành.",
            )}
          </small>
          <footer>
            {(detail ? ["summary", "cases"] : ["summary"]).flatMap((scope) =>
              ["csv", "json"].map((format) => (
                <a
                  className="ui-button"
                  key={scope + format}
                  download
                  href={
                    "/api/v1" +
                    root +
                    path +
                    "/export?" +
                    selected +
                    "&scope=" +
                    scope +
                    "&format=" +
                    format
                  }
                >
                  {scope === "summary" ? copy("Summary", "Tổng hợp") : copy("Case IDs", "Theo mã")}{" "}
                  · {format.toUpperCase()}
                </a>
              )),
            )}
          </footer>
          {detail && <CaseIds key={selected} path={path + "/results?" + selected} />}
          {review && <ReviewQueue path={path} refresh={() => setRevision((n) => n + 1)} />}
        </>
      )}
    </section>
  );
}

type Review = {
  id: string;
  caseId: string;
  query: string;
  reference: string;
  version: number;
  variant: string;
  disputed: boolean;
  result: {
    claims: number;
    pairs: number;
    supported: number;
    correct: number;
    sources: { text: string }[];
    details: {
      claim: { statement: string; quote: string; source: number };
      verified: boolean;
      judge: { grounded: boolean; citedSourceSupports: boolean };
    }[];
  };
};
function ReviewQueue({ path, refresh }: { path: string; refresh: () => void }) {
  const [items, setItems] = useState<Review[]>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(body?: unknown) {
    setBusy(true);
    setError("");
    try {
      if (body && items?.length) {
        await knowledgeCommand("/rag" + path + "/results/" + items[0].id + "/review", body);
        refresh();
        return;
      }
      setItems(await api<Review[]>(root + path + "/reviews"));
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const item = items?.[0];
  return (
    <div>
      <button className="ui-button" disabled={busy} onClick={() => run()}>
        {copy("Review queue", "Hàng đợi duyệt")}
      </button>
      {error && <p role="alert">{error}</p>}
      {items && !item && <p>{copy("No reviews due", "Không còn mục cần duyệt")}</p>}
      {item && (
        <article>
          <h4>
            {item.disputed ? copy("Disagreement", "Bất đồng") : copy("Sample", "Mẫu")} ·{" "}
            {item.variant === "hybrid" ? "Hybrid" : "Exact"}
          </h4>
          <p>{item.query}</p>
          <p>{item.reference}</p>
          {item.result.sources.map((s, i) => (
            <blockquote key={i}>
              {i + 1}. {s.text}
            </blockquote>
          ))}
          {item.result.details.map((d, i) => (
            <p key={i}>
              {d.claim.statement} · [{d.claim.source}] “{d.claim.quote}” ·{" "}
              {d.verified && d.judge.citedSourceSupports && d.judge.grounded
                ? copy("Supported", "Có căn cứ")
                : copy("Check evidence", "Kiểm tra nguồn")}
            </p>
          ))}
          <form
            key={item.id}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (window.confirm(copy("Submit this review?", "Gửi kết quả duyệt?")))
                void run({
                  expectedVersion: item.version,
                  evidence: f.get("evidence"),
                  supported: Number(f.get("supported")),
                  correct: Number(f.get("correct")),
                });
            }}
          >
            <label>
              {copy("Supported claims", "Nhận định có căn cứ")} / {item.result.claims}
              <input
                required
                className="ui-control"
                type="number"
                min="0"
                max={item.result.claims}
                name="supported"
                defaultValue={item.result.supported}
              />
            </label>
            <label>
              {copy("Correct citations", "Trích dẫn đúng")} / {item.result.pairs}
              <input
                required
                className="ui-control"
                type="number"
                min="0"
                max={item.result.pairs}
                name="correct"
                defaultValue={item.result.correct}
              />
            </label>
            <label>
              {copy("Review evidence", "Căn cứ duyệt")}
              <textarea className="ui-control" required maxLength={2000} name="evidence" />
            </label>
            <button className="ui-button" disabled={busy}>
              {copy("Submit decision", "Gửi quyết định")}
            </button>
          </form>
        </article>
      )}
    </div>
  );
}

type Batch = { id: string; name: string; size: number; approved: number };
type Item = {
  id: string;
  query_text: string;
  source_ref: string;
  reference_answer: string;
  state: string;
  version: number;
  gold_chunks: string[];
};
export function DatasetManager({
  author,
  publish,
  review,
  select,
  refresh,
}: {
  author: boolean;
  publish: boolean;
  review: boolean;
  select: (ids: string[]) => void;
  refresh: () => void;
}) {
  const [batches, setBatches] = useState<Batch[]>(),
    [items, setItems] = useState<Item[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function perform(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const load = () => perform(async () => setBatches(await api<Batch[]>(root + "/datasets")));
  return (
    <section className="rag-bench">
      <header>
        <h4>{copy("Golden dataset", "Dữ liệu chuẩn")}</h4>
        <button className="ui-button" disabled={busy} onClick={load}>
          {copy("Browse datasets", "Xem bộ dữ liệu")}
        </button>
      </header>
      {author && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const file = new FormData(e.currentTarget).get("batch");
            void perform(async () => {
              if (!(file instanceof File) || file.size > 4000000)
                throw Error(copy("Select a JSON file up to 4 MB.", "Chọn tệp JSON tối đa 4 MB."));
              const input = JSON.parse(await file.text());
              if (!Array.isArray(input?.cases) || !input.cases.length || input.cases.length > 200)
                throw Error(copy("Expected 1–200 cases.", "Cần 1–200 trường hợp."));
              if (!confirm(copy("Submit for independent review?", "Gửi để duyệt độc lập?"))) return;
              await knowledgeCommand("/rag/datasets/prepare", input);
              refresh();
            });
          }}
        >
          <label>
            {copy("Non-private cases only", "Chỉ dùng dữ liệu không riêng tư")}
            <input name="batch" type="file" required accept=".json" />
          </label>
          <button disabled={busy} className="ui-button">
            {copy("Import drafts", "Nhập bản nháp")}
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {batches?.length === 0 && <p>{copy("No datasets yet", "Chưa có bộ dữ liệu")}</p>}
      {batches?.map((d) => (
        <button
          className="ui-button"
          disabled={busy}
          key={d.id}
          onClick={() =>
            perform(async () => {
              setItems([]);
              select([]);
              const pages = await Promise.all(
                Array.from({ length: Math.ceil(d.size / 50) }, (_, i) =>
                  api<Item[]>(root + "/datasets/" + d.id + "/cases?cursor=" + i * 50),
                ),
              );
              const cases = pages.flat();
              if (cases.length !== d.size || new Set(cases.map((i) => i.id)).size !== d.size)
                throw new Error(copy("Incomplete dataset", "Bộ dữ liệu chưa đầy đủ"));
              setItems(cases);
            })
          }
        >
          {d.name} · {d.approved}/{d.size}
        </button>
      ))}
      {publish && items.length > 0 && (
        <button
          className="ui-button"
          disabled={!items.every((i) => i.state === "APPROVED")}
          onClick={() => select(items.map((i) => i.id))}
        >
          {copy("Select reviewed dataset", "Chọn bộ đã duyệt")}
        </button>
      )}
      {items.map((i) => (
        <details key={i.id}>
          <summary>
            {i.query_text} · {displayLabel(i.state)}
          </summary>
          <p>{i.source_ref}</p>
          <p>{i.reference_answer}</p>
          <p>{i.gold_chunks.join(", ")}</p>
          {review && i.state === "PENDING_REVIEW" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void perform(async () => {
                  if (!confirm(copy("Confirm decision?", "Xác nhận quyết định?"))) return;
                  await knowledgeCommand("/rag/cases/" + i.id + "/review", {
                    expectedVersion: i.version,
                    evidence: f.get("evidence"),
                    approved: f.get("decision") === "yes",
                  });
                  select([]);
                  setItems((list) =>
                    list.map((x) =>
                      x.id === i.id
                        ? { ...x, state: f.get("decision") === "yes" ? "APPROVED" : "REJECTED" }
                        : x,
                    ),
                  );
                  setBatches(await api<Batch[]>(root + "/datasets"));
                });
              }}
            >
              <label>
                {copy("Evidence", "Căn cứ")}
                <input required maxLength={2000} name="evidence" className="ui-control" />
              </label>
              <select
                aria-label={copy("Decision", "Quyết định")}
                required
                name="decision"
                className="ui-control"
              >
                <option value="">—</option>
                <option value="yes">{copy("Approve", "Duyệt")}</option>
                <option value="no">{copy("Reject", "Từ chối")}</option>
              </select>
              <button disabled={busy} className="ui-button">
                {copy("Submit decision", "Gửi quyết định")}
              </button>
            </form>
          )}
        </details>
      ))}
    </section>
  );
}
type Job = {
  feature: string;
  state: string;
  requests: number;
  known: number;
  meanUsd: number | null;
  retries: number;
  samples: number[];
  endToEnd: number[];
  search: number[];
  embedding: number[];
  generation: number[];
  verify: number[];
};
export function JobLatency() {
  const [jobs, setJobs] = useState<Job[]>(),
    [error, setError] = useState("");
  return (
    <section className="rag-bench">
      <header>
        <h4>{copy("AI requests · 30 days", "Yêu cầu AI · 30 ngày")}</h4>
        <button
          className="ui-button"
          onClick={() => {
            setError("");
            api<Job[]>("/admin/ai/usage/rag")
              .then(setJobs)
              .catch((e) => setError(message(e)));
          }}
        >
          {copy("Load timings", "Xem thời gian")}
        </button>
      </header>
      {error && <p role="alert">{error}</p>}
      {jobs?.length === 0 && <p>{copy("No requests", "Chưa có yêu cầu")}</p>}
      {jobs?.map((j) => (
        <article key={j.feature + j.state}>
          <h4>
            {displayLabel(j.feature)} · {displayLabel(j.state)}
          </h4>
          <p>
            {copy("Mean USD per request", "USD trung bình mỗi yêu cầu")} · {number(j.meanUsd, 8)} (
            {j.known}/{j.requests}) · {copy("Retries", "Thử lại")} {j.retries}
          </p>
          <div className="rag-scroll">
            <table>
              <thead>
                <tr>
                  <th>ms</th>
                  <th>n</th>
                  <th>P50</th>
                  <th>P95</th>
                  <th>P99</th>
                </tr>
              </thead>
              <tbody>
                {(["endToEnd", "embedding", "search", "generation", "verify"] as const).map(
                  (key, i) => (
                    <tr key={key}>
                      <th>
                        {["End-to-end", "Embedding", "Retrieval", "Generation", "Verification"][i]}
                      </th>
                      <td>{j.samples[i]}</td>
                      {[0, 1, 2].map((q) => (
                        <td key={q}>{number(j[key]?.[q])}</td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </article>
      ))}
    </section>
  );
}

function CaseIds({ path }: { path: string }) {
  const [items, setItems] = useState<{ caseId: string; variant: string; top10?: string[] }[]>();
  const [error, setError] = useState("");
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open && !items) {
          setError("");
          void api<NonNullable<typeof items>>(root + path)
            .then(setItems)
            .catch((e) => setError(message(e)));
        }
      }}
    >
      <summary>{copy("Per-case result IDs", "Mã kết quả từng ca")}</summary>
      {error && <p role="alert">{error}</p>}
      <div className="max-h-80 overflow-auto break-all">
        {items?.map((i) => (
          <p key={i.caseId + i.variant}>
            {i.caseId} · {i.variant === "baseline" ? "Exact" : "Hybrid"} ·{" "}
            {i.top10?.join(", ") || "—"}
          </p>
        ))}
      </div>
    </details>
  );
}
