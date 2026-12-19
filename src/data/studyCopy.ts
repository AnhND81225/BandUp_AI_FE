export type Lang = "vi" | "en";
type LocalizedText = Record<Lang, string>;
export type SkillId = "listening" | "reading" | "writing" | "speaking";
export function t(text: LocalizedText, lang: Lang): string {
  return text[lang];
}

export const SKILL_META: Record<
  SkillId,
  { name: LocalizedText; subtitle: LocalizedText; duration: LocalizedText; focus: LocalizedText }
> = {
  listening: {
    name: { vi: "Listening", en: "Listening" },
    subtitle: { vi: "Nghe hiểu & ghi chú thông tin", en: "Comprehension & key details" },
    duration: { vi: "20 phút", en: "20 min" },
    focus: { vi: "Section 1–4 · Academic", en: "Section 1–4 · Academic" },
  },
  reading: {
    name: { vi: "Reading", en: "Reading" },
    subtitle: { vi: "Đọc hiểu & phân tích luận điểm", en: "Passages & argument tracking" },
    duration: { vi: "15 phút", en: "15 min" },
    focus: { vi: "Academic · Passage 2", en: "Academic · Passage 2" },
  },
  writing: {
    name: { vi: "Writing", en: "Writing" },
    subtitle: { vi: "Lập dàn ý & viết luận Task 2", en: "Structure & Task 2 essays" },
    duration: { vi: "40 phút", en: "40 min" },
    focus: { vi: "Task 2 · Opinion & Discuss", en: "Task 2 · Opinion & Discuss" },
  },
  speaking: {
    name: { vi: "Speaking", en: "Speaking" },
    subtitle: { vi: "Hội thoại & phản xạ Cue Card", en: "Fluency & Cue Card prompts" },
    duration: { vi: "12 phút", en: "12 min" },
    focus: { vi: "Part 1–3 · Roleplay", en: "Part 1–3 · Roleplay" },
  },
};

export const UI = {
  nav: {
    discover: { vi: "Khám phá", en: "Explore" },
    howItWorks: { vi: "Cách học", en: "How it works" },
    library: { vi: "Thư viện", en: "Library" },
    login: { vi: "Đăng nhập", en: "Log in" },
    start: { vi: "Bắt đầu học", en: "Start learning" },
    today: { vi: "Hôm nay", en: "Today" },
    practice: { vi: "Luyện tập", en: "Practice" },
    review: { vi: "Ôn tập", en: "Review" },
    exams: { vi: "Thi thử", en: "Mock Tests" },
    progress: { vi: "Tiến độ", en: "Progress" },
    settings: { vi: "Cài đặt", en: "Settings" },
    logout: { vi: "Về trang chủ", en: "Landing page" },
    coach: { vi: "AI Coach", en: "AI Coach" },
  },
  landing: {
    heroLine1: { vi: "Học IELTS dễ dàng hơn.", en: "Learn IELTS with clarity." },
    heroLine2: { vi: "Tiến bộ mỗi ngày.", en: "Progress every day." },
    heroSub: {
      vi: "",
      en: "",
    },
    ctaPrimary: { vi: "Bắt đầu học", en: "Start learning" },
    ctaSecondary: { vi: "Cách học", en: "How it works" },
    trustLabel: {
      vi: "",
      en: "",
    },
    mascotCaption: {
      vi: "Reading · 15 phút",
      en: "Reading · 15 min",
    },
    mascotMeta: {
      vi: "5 câu hỏi",
      en: "5 questions",
    },
    stmtLine1: { vi: "Bốn kỹ năng trong một không gian.", en: "Four skills, one calm workspace." },
    stmtLine2: { vi: "Chỉ rõ lỗi cần sửa.", en: "Every mistake, clearly marked." },
    stmtLine3: { vi: "Biết ngay bước tiếp theo.", en: "Always know what comes next." },
    stmtLine4: { vi: "", en: "" },
    skillsHeading: { vi: "Chọn kỹ năng", en: "Choose a skill" },
  },
};
