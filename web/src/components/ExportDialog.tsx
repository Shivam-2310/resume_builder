import { useState } from "react";
import { useResumeStore } from "../store";

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const resume = useResumeStore((s) => s.resume);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const jsonStr = JSON.stringify(resume);
  const placeholders = jsonStr.match(/\[ADD METRIC\]/g)?.length ?? 0;
  const flagged =
    jsonStr.match(/"verification_status":"flagged"/g)?.length ?? 0;

  const download = async (format: "pdf" | "docx") => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/render/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resume),
      });
      if (!res.ok) {
        const errText = await res.text();
        setErrorMsg(`Export failed: ${errText}`);
        setBusy(false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Resume.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBusy(false);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(`Network or render error: ${String(err)}`);
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h3>Export Resume</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>

        <div className="modal-body">
          <div className="checklist">
            {placeholders > 0 && (
              <div className="check-item warn">
                ⚠ {placeholders} unresolved [ADD METRIC] placeholder(s)
              </div>
            )}
            {flagged > 0 && (
              <div className="check-item warn">
                ⚠ {flagged} unverified claim(s) flagged for review
              </div>
            )}
            {placeholders === 0 && flagged === 0 && (
              <div className="check-item ok">
                ✓ All metrics and claims verified — ready to export
              </div>
            )}
          </div>

          {errorMsg && <div className="error-banner">{errorMsg}</div>}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => download("docx")}
          >
            {busy ? "Rendering…" : "Word (.docx)"}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy}
            onClick={() => download("pdf")}
          >
            {busy ? "Rendering…" : "Download PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
