import { useEffect, useState } from "react";
import { catalogItem, type CatalogItem } from "../../services/content";
import { useSessionSubject } from "../auth/AuthGate";
import { useAppStore } from "../../store/useAppStore";
import { useSavedDraft } from "../../hooks/useSavedDraft";

export function CatalogWritingView() {
  const subject = useSessionSubject();const {navigate,route} = useAppStore();
  const [item,setItem] = useState<CatalogItem | null>(null);const [error,setError] = useState("");
  const [attempt,setAttempt] = useState(0);
  useEffect(() => {
    const controller=new AbortController();setItem(null);setError("");
    try {
      const selection=JSON.parse(sessionStorage.getItem(`bandup_content_selection:${encodeURIComponent(subject)}`) || "null");
      if (!selection || typeof selection.id !== "string" || typeof selection.versionId !== "string") {setError("Choose a published task in Learning Hub before opening the studio.");return;}
      catalogItem(selection.id,selection.versionId,controller.signal).then(value => {
        if (controller.signal.aborted) return;
        if ((route === "writing-task1") !== (value.type === "WRITING_TASK_1")) {setError("Choose the matching task type in Learning Hub.");return;}
        setItem(value);
      }).catch(reason => {if (!controller.signal.aborted) setError(reason.message || "This task is unavailable. Return to the catalog.");});
    } catch {setError("The selected task reference could not be read. Choose it again in Learning Hub.");}
    return () => controller.abort();
  },[subject,route,attempt]);
  if (!item) return <main className="p-xl flex flex-col gap-lg"><h1 className="font-headline text-headline-lg">Writing Studio</h1>
    <p role="status">{error || "Loading published task…"}</p><button type="button" onClick={() => navigate("learning-hub")}>Choose a task</button>
    {error ? <button type="button" onClick={() => setAttempt(n=>n+1)}>Retry task</button> : null}</main>;
  return <PublishedEditor key={item.versionId} item={item} />;
}
function PublishedEditor({item}: {item:CatalogItem}) {
  const {navigate}=useAppStore();const draft=useSavedDraft(`bandup_content_draft_v1:${item.versionId}`,"");
  const [seconds,setSeconds]=useState(item.minutes*60);
  useEffect(()=>{const id=window.setInterval(()=>setSeconds(n=>Math.max(0,n-1)),1000);return()=>window.clearInterval(id);},[]);
  return <div className="min-h-screen flex flex-col bg-background text-on-surface">
    <header className="sticky top-0 bg-surface border-b border-border px-lg md:px-xl py-md flex flex-wrap items-center justify-between gap-md">
      <button type="button" onClick={()=>navigate("learning-hub")}>Back to Learning Hub</button>
      <h1 className="font-headline text-title-md">Writing Studio · {item.title}</h1>
      <span aria-label="Practice timer" className="tabular-nums">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</span>
    </header>
    <main className="grid grid-cols-1 lg:grid-cols-12 min-w-0 flex-1">
      <aside className="lg:col-span-3 bg-surface border-border border-r p-lg flex flex-col gap-lg">
        <h2 className="font-title text-title-lg">Task prompt</h2><p className="whitespace-pre-wrap">{item.prompt}</p>
        <p>Revision {item.revision} · {item.track} · {item.minWords} words</p>
        <p className="text-body-sm">{item.source.attribution}</p><p className="text-body-sm break-all">Version: {item.versionId}</p>
      </aside>
      <section className="lg:col-span-6 p-lg md:p-xl flex flex-col gap-lg min-w-0">
        <label htmlFor="essay-editor" className="font-title text-title-md">Your draft</label>
        <textarea id="essay-editor" value={draft.text} onChange={event=>draft.setText(event.target.value)}
          className="min-h-96 w-full rounded-lg border border-border bg-surface p-lg" />
        <p role="status">{draft.saveStatus} · {draft.text.trim().split(/\s+/).filter(Boolean).length} words</p>
      </section>
      <aside className="lg:col-span-3 p-lg bg-surface border-l border-border"><h2 className="font-title text-title-lg">Feedback</h2>
        <p>Drafts are stored on this device. Submission, assessment and AI hints are not connected yet.</p>
        <button type="button" disabled className="mt-lg rounded border border-border px-lg py-sm opacity-60">Check Draft unavailable</button></aside>
    </main>
  </div>;
}
