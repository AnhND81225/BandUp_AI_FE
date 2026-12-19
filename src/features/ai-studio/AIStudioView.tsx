import { ArrowUpRight, AudioLines, Lightbulb, MessagesSquare, Mic, PenLine } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import "../learning/hubs.css";

const tools = [
  [
    "Writing Coach",
    "writing-studio",
    PenLine,
    "Write an essay",
    "Luyện viết",
    "Draft and get feedback",
    "Viết bài và nhận góp ý",
  ],
  [
    "Speaking Examiner",
    "speaking-studio",
    Mic,
    "Practise speaking",
    "Luyện nói",
    "Record and review a response",
    "Ghi âm và xem lại câu trả lời",
  ],
  ["Brainstorm Assistant", "writing-studio", Lightbulb, "Outline an essay", "Lập dàn ý"],
  ["AI Roleplay", "speaking-studio", MessagesSquare, "Choose a scenario", "Hội thoại tình huống"],
  ["Shadowing Studio", "listening-studio", AudioLines, "Listen and repeat", "Nghe và nhắc lại"],
] as const;

export function AIStudioView() {
  const { navigate, setSelectedAIStudio, setListeningStartMode, vietnamese: vi } = useAppStore();
  function tool([name, route, Icon, en, vn, detail, detailVi]: (typeof tools)[number]) {
    return (
      <button
        key={name}
        className="hub-tool"
        onClick={() => {
          setSelectedAIStudio(name);
          if (route === "listening-studio") setListeningStartMode("shadowing");
          navigate(route);
        }}
      >
        <Icon aria-hidden />
        <span>
          {vi ? vn : en}
          {detail && <small>{vi ? detailVi : detail}</small>}
        </span>
        <ArrowUpRight aria-hidden />
      </button>
    );
  }
  return (
    <AppShell
      coachContext="AI Studio"
      coachInsightTitle={vi ? "Chọn bài luyện" : "Choose a skill"}
      coachInsightBody={
        vi ? "Mở bài viết để hỏi về bản nháp." : "Open a writing task to ask about your draft."
      }
    >
      <section className="hub-page">
        <h1>AI Studio</h1>
        <div className="hub-pair">{tools.slice(0, 2).map(tool)}</div>
        <h2>{vi ? "Luyện từng phần" : "Quick practice"}</h2>
        <div className="hub-list">{tools.slice(2).map(tool)}</div>
      </section>
    </AppShell>
  );
}
