import { Download } from "lucide-react";

export function RevisionTools({
  vi,
  original,
  onSelect,
  text,
}: {
  vi: boolean;
  original: boolean;
  onSelect: (original: boolean) => void;
  text: string;
}) {
  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "bandup-revised-essay.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="revision-tools">
      <div
        className="writing-modes"
        role="group"
        aria-label={vi ? "So sánh bài viết" : "Compare essays"}
      >
        <button type="button" aria-pressed={original} onClick={() => onSelect(true)}>
          {vi ? "Bản gốc" : "Original"}
        </button>
        <button type="button" aria-pressed={!original} onClick={() => onSelect(false)}>
          {vi ? "Bản sửa" : "Revised"}
        </button>
      </div>
      <button type="button" className="ui-button" onClick={download}>
        <Download size={15} aria-hidden />
        {vi ? "Tải bản sửa" : "Download revision"}
      </button>
    </div>
  );
}
