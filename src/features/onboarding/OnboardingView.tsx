import { BowlGlowCanvas } from "../../components/common/BowlGlowCanvas";
import { LanguagePicker } from "../../components/common/LanguagePicker";
import { Brand } from "../../components/common/Brand";
import { useState, useRef } from "react";
import { ArrowRight, ArrowLeft, Check, Clock3, Flag, CalendarDays } from "lucide-react";
import { useAppStore } from "../../store/useAppStore";
import { makePlan } from "../../services/adaptive";
import "./setup.css";

const INTEREST_TOPICS = [
  "Technology & AI",
  "Urban Design",
  "Business & Economics",
  "Environment & Climate",
  "Psychology & Health",
  "Arts & Media",
  "Education & Society",
];

export function OnboardingView() {
  const {
    needsLanguage,
    profile,
    completeOnboarding,
    skipOnboarding,
    navigate,
    vietnamese: vi,
  } = useAppStore();
  const [draft, set] = useState(profile);
  const [step, go] = useState(0);
  const [busy, working] = useState(false);
  const [error, report] = useState("");
  const [saved, remember] = useState<{ revision: number; dailyMinutes: number }>();
  const key = useRef(crypto.randomUUID());
  const heading = useRef<HTMLHeadingElement>(null);
  const labels = vi
    ? ["Mục tiêu", "Ngày thi", "Thời gian học"]
    : ["Your goal", "Exam date", "Daily practice"];
  const titles = vi
    ? ["Bạn muốn đạt band bao nhiêu?", "Bạn dự định thi khi nào?", "Mỗi ngày bạn học được bao lâu?"]
    : ["What band are you aiming for?", "When is your exam?", "How much time can you set aside?"];
  function move(next: number) {
    report("");
    go(next);
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function save(skip = false) {
    if (busy) return;
    working(true);
    report("");
    let receipt = saved;
    try {
      if (skip) {
        await skipOnboarding();
        navigate("today");
        return;
      }
      if (!receipt) {
        receipt = await completeOnboarding(draft);
        remember(receipt);
      }
      await makePlan(receipt.dailyMinutes, key.current, receipt.revision);
      navigate("today");
    } catch (e) {
      report(
        receipt
          ? vi
            ? "Đã lưu mục tiêu. Chưa xác nhận được kế hoạch. Hãy thử lại hoặc mở hành trình để kiểm tra."
            : "Goals saved. We couldn’t confirm your plan. Retry or open your journey to check."
          : e instanceof Error
            ? e.message
            : "Could not save setup.",
      );
    } finally {
      working(false);
    }
  }
  if (needsLanguage)
    return (
      <div className="guide-setup">
        <header>
          <Brand />
        </header>
        <main className="first-language">
          <h1 lang="vi">Chọn ngôn ngữ</h1>
          <p lang="en">Choose your language</p>
          <LanguagePicker first />
        </main>
      </div>
    );
  const mins = parseInt(draft.dailyCommitment, 10);
  return (
    <div className="guide-setup" lang={vi ? "vi" : "en"}>
      <BowlGlowCanvas mode="static" />
      <header>
        <Brand />
        <LanguagePicker compact />
        {!saved && (
          <button className="ui-button" disabled={busy} onClick={() => save(true)}>
            {vi ? "Bỏ qua" : "Skip setup"}
          </button>
        )}
      </header>
      <main
        aria-busy={busy}
        className="relative z-10 w-full rounded-[32px] bg-white p-7 shadow-[0_30px_80px_-34px_rgba(11,29,58,0.22)] ring-1 ring-[#0b1d3a]/8 sm:p-10"
      >
        <ol>
          {labels.map((label, i) => (
            <li
              key={i}
              aria-current={step === i ? "step" : undefined}
              className={step >= i ? "on" : ""}
            >
              <span>{step > i ? <Check size={16} /> : i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) step === 2 ? save() : move(step + 1);
          }}
        >
          <fieldset disabled={busy || !!saved}>
            <h1 ref={heading} tabIndex={-1}>
              {titles[step]}
            </h1>
            {step === 0 ? (
              <>
                <p>
                  {vi
                    ? "Chọn mục tiêu IELTS. Bạn có thể thay đổi sau."
                    : "Choose your IELTS goal. You can change it later."}
                </p>
                <label>
                  {vi ? "Tên của bạn" : "Your name"}
                  <input
                    className="ui-control"
                    required
                    maxLength={80}
                    pattern=".*\S.*"
                    value={draft.name}
                    onChange={(e) => set({ ...draft, name: e.target.value })}
                  />
                </label>
                <div className="setup-fields">
                  <label>
                    {vi ? "Hệ thi" : "Test type"}
                    <select
                      className="ui-control"
                      value={draft.examTrack}
                      onChange={(e) =>
                        set({ ...draft, examTrack: e.target.value as typeof draft.examTrack })
                      }
                    >
                      <option>Academic</option>
                      <option>General Training</option>
                    </select>
                  </label>
                  <label>
                    {vi ? "Mục tiêu" : "Target band"}
                    <select
                      className="ui-control"
                      value={draft.targetBand}
                      onChange={(e) => set({ ...draft, targetBand: e.target.value })}
                    >
                      {Array.from({ length: 19 }, (_, i) => "Band " + (9 - i / 2).toFixed(1)).map(
                        (b) => (
                          <option key={b}>{b}</option>
                        ),
                      )}
                    </select>
                  </label>
                </div>
                <details>
                  <summary>
                    {vi
                      ? "Trình độ và chủ đề yêu thích (tuỳ chọn)"
                      : "Level and interests (optional)"}
                  </summary>
                  <label>
                    {vi ? "Trình độ tự đánh giá" : "Your current level"}
                    <select
                      className="ui-control"
                      value={draft.currentLevel}
                      onChange={(e) => set({ ...draft, currentLevel: e.target.value })}
                    >
                      {[
                        ...new Set([
                          "Not sure yet",
                          "Intermediate (B1)",
                          "Upper-Intermediate (B2)",
                          "Advanced (C1)",
                          draft.currentLevel,
                        ]),
                      ].map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  <div className="topics">
                    {[...new Set([...INTEREST_TOPICS, ...draft.interests])].map((topic) => (
                      <button
                        type="button"
                        aria-pressed={draft.interests.includes(topic)}
                        key={topic}
                        onClick={() =>
                          set({
                            ...draft,
                            interests: draft.interests.includes(topic)
                              ? draft.interests.filter((t) => t !== topic)
                              : [...draft.interests, topic],
                          })
                        }
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </details>
              </>
            ) : step === 1 ? (
              <>
                <p>
                  {vi
                    ? "Chưa đặt lịch? Bạn có thể học theo tuần và cập nhật ngày thi sau."
                    : "No date yet? Start with a weekly plan and add your exam date later."}
                </p>
                <label>
                  {vi ? "Ngày thi (tuỳ chọn)" : "Exam date (optional)"}
                  <input
                    className="ui-control"
                    type="date"
                    value={draft.examDate}
                    onChange={(e) => set({ ...draft, examDate: e.target.value })}
                  />
                </label>
                <button
                  type="button"
                  aria-pressed={!draft.examDate}
                  onClick={() => set({ ...draft, examDate: "" })}
                >
                  {vi ? "Chưa đặt lịch" : "Not booked yet"}
                </button>
              </>
            ) : (
              <>
                <p>
                  {vi
                    ? "Chọn khoảng thời gian phù hợp ngay cả vào ngày bận rộn."
                    : "Pick a length you can manage even on a busy day."}
                </p>
                <div className="time-grid">
                  {[5, 15, 30, 60].map((n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={mins === n}
                      onClick={() => set({ ...draft, dailyCommitment: n + " min / day" })}
                    >
                      {n} {vi ? "phút" : "min"}
                    </button>
                  ))}
                </div>
                <div className="setup-review">
                  <span>
                    <Flag />
                    {draft.examTrack} · {draft.targetBand}
                  </span>
                  <span>
                    <CalendarDays />
                    {draft.examDate || (vi ? "Theo tuần" : "Weekly plan")}
                  </span>
                  <span>
                    <Clock3 />
                    {mins} {vi ? "phút mỗi ngày" : "minutes a day"}
                  </span>
                </div>
                <p>
                  {vi
                    ? "Nếu có bài kiểm tra phù hợp, hãy tự làm để tìm kỹ năng cần luyện. Bài này không tính điểm band IELTS."
                    : "If a short check is available, try it on your own to find skills to practise. It won’t estimate your IELTS band."}
                </p>
              </>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <footer>
            {saved ? (
              <button type="button" disabled={busy} onClick={() => navigate("today")}>
                {vi ? "Mở hành trình" : "Open journey"}
              </button>
            ) : (
              step > 0 && (
                <button type="button" disabled={busy} onClick={() => move(step - 1)}>
                  <ArrowLeft size={18} />
                  {vi ? "Quay lại" : "Back"}
                </button>
              )
            )}
            <button type="submit" disabled={busy}>
              {busy
                ? vi
                  ? "Đang lưu…"
                  : "Saving…"
                : saved
                  ? vi
                    ? "Thử lại"
                    : "Retry"
                  : step === 2
                    ? vi
                      ? "Tạo buổi học"
                      : "Prepare my lesson"
                    : vi
                      ? "Tiếp tục"
                      : "Next Step"}
              <ArrowRight size={18} />
            </button>
          </footer>
        </form>
      </main>
    </div>
  );
}
