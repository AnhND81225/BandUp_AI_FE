import { ArrowUpRight, BookOpen, SpellCheck, Target } from "lucide-react";
import type { Lang } from "../../data/studyCopy";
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
      Icon: BookOpen,
      title: vi ? "Từ vựng" : "Vocabulary",
      meta:
        due === undefined
          ? vi
            ? "Ôn thẻ"
            : "Review cards"
          : due + (vi ? " thẻ đến hạn" : due === 1 ? " card due" : " cards due"),
      href: "#knowledge-hub?study=due",
    },
    {
      Icon: SpellCheck,
      title: vi ? "Ngữ pháp" : "Grammar",
      meta: vi ? "Luyện tập" : "Practice",
      href: "#knowledge-hub?study=grammar",
    },
    {
      Icon: Target,
      title: vi ? "Lỗi hay gặp" : "Focus areas",
      meta:
        mistakes === undefined
          ? "—"
          : mistakes + (vi ? " mục" : mistakes === 1 ? " item" : " items"),
      href: "#mistake-dna",
    },
  ];
  return (
    <section className="today-review">
      <h2 className="today-title mb-4">{vi ? "Ôn tập" : "Review"}</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <a
            key={card.href}
            href={card.href}
            className="group flex cursor-pointer items-center justify-between rounded-[22px] bg-white px-6 py-5 text-left ring-1 ring-[#0b1d3a]/6 transition-colors hover:bg-[#eef3fb]"
          >
            <card.Icon aria-hidden size={23} className="mr-4 shrink-0 text-[#4262cd]" />{" "}
            <div className="flex-1">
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
