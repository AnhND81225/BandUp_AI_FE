import { PracticeHubView } from "./PracticeHubView";
import { tr } from "../../i18n";
import "./hubs.css";
import { PracticeLibrary } from "./PracticeLibrary";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { type CatalogItem } from "../../services/content";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";

export function LearningHubView() {
  const { locationKey, vietnamese: vi } = useAppStore();
  const writing = new URLSearchParams(locationKey.split("?")[1]).get("skill") === "writing";
  return (
    <AppShell
      coachContext="Learning Hub"
      coachInsightTitle={vi ? "Chọn kỹ năng" : "Choose a skill"}
      coachInsightBody={
        vi ? "Chọn kỹ năng để xem các đề luyện tập." : "Choose a skill to see its practice tasks."
      }
    >
      <section className="hub-page">
        <PracticeHubView writing={writing} lang={vi ? "vi" : "en"} />
        {writing && <WritingLibrary />}
      </section>
    </AppShell>
  );
}

function WritingLibrary() {
  const { profile, navigate, vietnamese: vi, setSelectedAIStudio } = useAppStore();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const subject = useSessionSubject();
  const [type, setType] = useState("");
  function start(item: CatalogItem) {
    setSelectedAIStudio("Writing Coach");
    // Keep the selected reference per verified account. The server revalidates publication/rights.
    sessionRecovery.setItem(
      `bandup_content_selection:${encodeURIComponent(subject)}`,
      JSON.stringify({ id: item.id, versionId: item.versionId }),
    );
    navigate(item.type === "WRITING_TASK_1" ? "writing-task1" : "writing-studio", {
      content: item.id,
      version: item.versionId,
    });
  }
  return (
    <>
      <div className="ui-section-head">
        <h2 ref={heading} tabIndex={-1} id="writing-library">
          {vi ? "Đề viết" : "Writing tasks"}
        </h2>
        <div className="ui-filters" role="group" aria-label={tr("Task type filters")}>
          {[
            ["", vi ? "Tất cả đề viết" : "All writing"],
            ["WRITING_TASK_1", "Task 1"],
            ["WRITING_TASK_2", "Task 2"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}

              onClick={() => setType(value)}
              className="ui-button"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <PracticeLibrary
        key={type + profile.examTrack}
        type={type}
        track={profile.examTrack}
        parse={writingItem}
        start={start}
        empty={
          <p role="status">{vi ? "Chưa có đề viết phù hợp." : "No writing tasks here yet."}</p>
        }
      />
    </>
  );
}
function writingItem(value: unknown) {
  const item = value as CatalogItem;
  if (!["WRITING_TASK_1", "WRITING_TASK_2"].includes(item?.type) || !item.versionId || !item.id)
    throw Error("Invalid writing task");
  return item;
}
