import { ArrowUpRight } from "lucide-react";
import { useOpenSkill } from "../learning/useOpenSkill";
import { SKILL_META, t, type Lang, type SkillId } from "../../data/studyCopy";
export function HomeSkills({ lang }: { lang: Lang }) {
  const open = useOpenSkill();
  const skillOrder: SkillId[] = ["listening", "reading", "writing", "speaking"];
  return (
    <section className="mt-6">
      <h2 className="mb-5 text-[21px] font-normal tracking-[-0.025em] text-[#0b1d3a]">
        {lang === "vi" ? "Kỹ năng" : "Skills"}
      </h2>
      <div className="grid gap-4 study-skill-row">
        {skillOrder.map((skill) => {
          const meta = SKILL_META[skill];
          return (
            <button
              key={skill}
              type="button"
              onClick={() => open(skill)}
              className="group flex cursor-pointer items-center gap-4 rounded-[22px] bg-white p-3 text-left ring-1 ring-[#0b1d3a]/6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-24px_rgba(11,29,58,0.25)]"
            >
              <div className="flex h-16 w-20 shrink-0 items-center justify-center p-1">
                <img
                  src={`/study/skill_${skill}_cutout.png`}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain drop-shadow-[0_8px_12px_rgba(11,29,58,0.12)] transition-transform duration-300 group-hover:scale-108"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-medium tracking-[-0.015em] text-[#0b1d3a]">
                    {t(meta.name, lang)}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[#52627c] transition-colors group-hover:text-[#0b1d3a]" />
                </div>
                <p className="mt-0.5 text-[12.5px] text-[#52627c] tabular-nums">
                  {t(meta.duration, lang)}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function HomeReview({
  lang,
  due,
  mistakes,
}: {
  lang: Lang;
  due?: number;
  mistakes?: number;
}) {
  const vi = lang === "vi";
  const cards = [
    {
      title: vi ? "Từ vựng" : "Vocabulary",
      meta: due === undefined ? (vi ? "Ôn thẻ" : "Review cards") : due + (vi ? " thẻ" : " cards"),
      href: "#knowledge-hub?study=due",
    },
    {
      title: vi ? "Ngữ pháp" : "Grammar",
      meta: vi ? "Luyện tập" : "Practice",
      href: "#knowledge-hub?study=grammar",
    },
    {
      title: vi ? "Lỗi hay gặp" : "Focus areas",
      meta:
        mistakes === undefined
          ? "—"
          : mistakes + (vi ? " mục" : mistakes === 1 ? " item" : " items"),
      href: "#mistake-dna",
    },
  ];
  return (
    <section className="mt-6 border-t border-[#0b1d3a]/8 pt-9">
      <h2 className="mb-5 text-[21px] font-normal tracking-[-0.025em] text-[#0b1d3a]">
        {vi ? "Ôn tập" : "Review"}
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <a
            key={card.href}
            href={card.href}
            className="group flex cursor-pointer items-center justify-between rounded-[22px] bg-white px-6 py-5 text-left ring-1 ring-[#0b1d3a]/6 transition-colors hover:bg-[#eef3fb]"
          >
            <div>
              <h3 className="text-[17px] font-medium tracking-[-0.015em] text-[#0b1d3a]">
                {card.title}
              </h3>
              <p className="mt-0.5 text-[13px] text-[#52627c] tabular-nums">{card.meta}</p>
            </div>
            <ArrowUpRight
              aria-hidden
              className="h-4 w-4 text-[#52627c] transition-colors group-hover:text-[#0b1d3a]"
            />
          </a>
        ))}
      </div>
    </section>
  );
}
