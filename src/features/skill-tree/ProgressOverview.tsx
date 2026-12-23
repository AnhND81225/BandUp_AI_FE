import { CheckCircle2, Circle, Disc } from "lucide-react";
import { Coverage } from "../dashboard/StudyFocus";
import { usePracticeHistory } from "../../hooks/usePracticeHistory";
import { useAppStore } from "../../store/useAppStore";
import type { Dashboard } from "../../services/adaptive";
import { StudyTimeChart } from "./StudyTimeChart";

export function ProgressOverview({ data, refresh }: { data: Dashboard; refresh: number }) {
  const { vietnamese: vi, goalCompleted, profile } = useAppStore();
  const exams = usePracticeHistory("/practice/exams", refresh);
  const steps = [
    [vi ? "Thiết lập mục tiêu" : "Set target band", goalCompleted],
    [
      vi ? "Kiểm tra đầu vào" : "Diagnostic check",
      data.baseline?.length ? true : data.baseline ? false : undefined,
    ],
    [vi ? "Luyện tập kỹ năng" : "Skill practice", data.completedTaskCount > 0],
    [
      vi ? "Kiểm tra độc lập" : "Independent check",
      data.skills.items.some((s) =>
        s.measurements.some(
          (m) => m.evidenceCount > 0 && m.comparisonKey.startsWith(profile.examTrack + "|"),
        ),
      ),
    ],
    [vi ? "Thi thử" : "Mock exam", exams?.some((e) => e.state === "SUBMITTED")],
  ] as const;
  const current = steps.findIndex(([, done]) => done === false);
  return (
    <>
      <section className="rounded-[28px] bg-gradient-to-r from-white via-[#f5faff] to-[#edf4ff] p-6 ring-1 ring-[#0b1d3a]/6 sm:p-8">
        <h2 className="text-[17px] font-medium tracking-[-0.015em]">
          {vi ? "Cột mốc hành trình" : "Learning milestones"}
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-5">
          {steps.map(([label, done], i) => {
            const Icon = done ? CheckCircle2 : i === current ? Disc : Circle;
            return (
              <li
                key={label}
                className="flex items-start gap-2.5 border-t border-[#0b1d3a]/8 pt-4 text-sm"
                aria-current={i === current ? "step" : undefined}
              >
                <Icon
                  aria-hidden
                  size={17}
                  className="mt-0.5 shrink-0"
                  color={done ? "#0d9488" : i === current ? "#5b7cf0" : "#b7c1d0"}
                />
                <span>
                  {label}
                  {done === undefined ? (
                    " · —"
                  ) : done ? (
                    <span className="sr-only">{vi ? " Đã hoàn thành" : " Completed"}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="grid gap-6 lg:grid-cols-12">
        <StudyTimeChart
          dailyMinutes={data.roadmap?.dailyMinutes}
          activity={data.activity}
          studyTime={data.studyTime}
          vi={vi}
        />
        <div className="min-w-0 lg:col-span-5">
          <Coverage data={data} />
        </div>
      </div>
    </>
  );
}
