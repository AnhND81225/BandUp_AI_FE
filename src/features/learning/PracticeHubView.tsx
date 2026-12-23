import { ArrowUpRight } from "lucide-react";
import { SKILL_META, t, type SkillId } from "../../data/studyCopy";
import { useOpenSkill } from "./useOpenSkill";
const skills: SkillId[] = ["reading", "listening", "writing", "speaking"];
type FilterKey = "all" | SkillId;
export function PracticeHubView({ lang, writing }: { lang: "vi" | "en"; writing: boolean }) {
  const onNavigate = useOpenSkill();
  const filter = writing ? "writing" : "all";

  const filters: { key: FilterKey; label: string }[] = [
    { key: "all", label: lang === "vi" ? "Tất cả" : "All" },
    { key: "listening", label: lang === "vi" ? "Nghe" : "Listening" },
    { key: "reading", label: lang === "vi" ? "Đọc" : "Reading" },
    { key: "writing", label: lang === "vi" ? "Viết" : "Writing" },
    { key: "speaking", label: lang === "vi" ? "Nói" : "Speaking" },
  ];

  return (
    <div>
      <div className="mb-5 md:mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <h1 className="text-[clamp(30px,3.2vw,44px)] font-normal leading-[1.06] tracking-[-0.03em] text-[#0b1d3a]">
          {lang === "vi" ? "Luyện tập" : "Practice"}
        </h1>

        <div
          className="inline-flex flex-wrap items-center justify-center gap-0 sm:gap-1 rounded-full bg-[#f1f5fb] p-1"
          role="group"
          aria-label={lang === "vi" ? "Chọn kỹ năng" : "Filter by skill"}
        >
          {filters.map((f) => {
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => onNavigate(f.key)}
                className={`cursor-pointer whitespace-nowrap rounded-full px-1.5 py-2 text-xs sm:px-4 sm:py-1.5 sm:text-[13.5px] font-medium transition-colors duration-200 ${
                  active ? "bg-[#0b1d3a] text-white" : "text-[#1d2f4f] hover:bg-white/70"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {!writing && (
        <div className="grid gap-6 lg:grid-cols-2">
          {skills.map((skill) => (
            <button
              key={skill}
              aria-label={
                lang === "vi"
                  ? "Luyện " + filters.find((f) => f.key === skill)!.label.toLowerCase()
                  : "Open " + SKILL_META[skill].name.en
              }
              type="button"
              onClick={() => onNavigate(skill)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-[28px] bg-white p-3.5 text-left shadow-[0_18px_46px_-30px_rgba(11,29,58,0.2)] ring-1 ring-[#0b1d3a]/6 transition-transform duration-300 ease-out hover:-translate-y-1 sm:flex-row sm:items-center sm:gap-6"
            >
              <div className="flex aspect-[4/3] w-full shrink-0 items-center justify-center p-3 sm:w-[41%]">
                <img
                  src={`/study/skill_${skill}_cutout.png`}
                  alt={t(SKILL_META[skill].subtitle, lang)}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain drop-shadow-[0_14px_20px_rgba(11,29,58,0.12)] transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-4 sm:py-2 sm:pr-3">
                <div>
                  <p className="text-[12.5px] font-medium text-[#5b7cf0]">
                    {t(SKILL_META[skill].name, lang)}
                  </p>
                  <h2 className="mt-1.5 text-[21px] font-medium leading-[1.2] tracking-[-0.02em] text-[#0b1d3a]">
                    {t(SKILL_META[skill].subtitle, lang)}
                  </h2>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#0b1d3a]/6 pt-4">
                  <span className="text-[13px] text-[#52627c] tabular-nums">
                    {t(SKILL_META[skill].duration, lang)}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f1f5fb] text-[#0b1d3a] transition-colors group-hover:bg-[#0b1d3a] group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
