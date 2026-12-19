import { tr } from "../../i18n";

export function StudyLoading({ children, inline = false }: { children: string; inline?: boolean }) {
  return (
    <div className={inline ? "study-wait" : "study-wait study-wait-page"} role="status">
      <img src="/study/bandup_mascot_cutout.png" alt="" width="104" height="104" />
      <span>{tr(children)}</span>
      <div aria-hidden="true" className="study-wait-track" />
    </div>
  );
}
