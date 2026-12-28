import { useCallback, useEffect, useState } from "react";
import { type DocMeta, deleteDoc, listDocs } from "./api.js";
import { Chat } from "./components/Chat.js";
import { DocList } from "./components/DocList.js";
import { Icon } from "./components/Icon.js";
import { Upload } from "./components/Upload.js";

type Theme = "light" | "dark";

function initialTheme(): Theme {
  const saved = localStorage.getItem("docs-chat-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function App() {
  const [docs, setDocs] = useState<DocMeta[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [uploadTick, setUploadTick] = useState(0);

  const refresh = useCallback(async () => {
    try {
      setDocs(await listDocs());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("docs-chat-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const remove = async (id: string) => {
    try {
      await deleteDoc(id);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete document");
    }
  };

  const requestUpload = () => {
    if (window.matchMedia("(max-width: 860px)").matches) {
      setOpen(true);
    } else {
      setUploadTick((n) => n + 1);
    }
  };

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true">
        <span className="orb" />
      </div>

      <aside id="library" className={`sidebar${open ? " is-open" : ""}`} aria-label="Documents">
        <div className="sidebar-head">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Icon name="sparkles" />
            </span>
            <span className="brand-copy">
              <strong>Docs Chat</strong>
              <small>Research desk</small>
            </span>
          </div>
          <button type="button" className="icon-button sidebar-close" onClick={() => setOpen(false)} aria-label="Hide documents">
            <Icon name="close" />
          </button>
        </div>

        <Upload onUploaded={refresh} trigger={uploadTick} />

        {error && (
          <p className="error" role="alert">
            <Icon name="alert" />
            <span>{error}</span>
          </p>
        )}

        <div className="library-section">
          <div className="section-head">
            <h2>
              Library
              <span className="count-pill">{docs.length}</span>
            </h2>
            {selected.size > 0 && (
              <button type="button" className="text-button" onClick={() => setSelected(new Set())}>
                Clear selection
              </button>
            )}
          </div>
          <DocList docs={docs} loading={loading} selected={selected} onToggle={toggle} onDelete={remove} />
        </div>

        <div className="library-foot">
          <div className="scope-status">
            <span className="status-dot" aria-hidden="true" />
            {selected.size > 0
              ? `Focused on ${selected.size} of ${docs.length}`
              : docs.length > 0
                ? `Searching all ${docs.length} ${docs.length === 1 ? "document" : "documents"}`
                : "Ready for your PDFs"}
          </div>
          <p>
            {selected.size > 0
              ? "Only these documents will be used to answer."
              : "Select documents to narrow the scope of an answer."}
          </p>
        </div>
      </aside>

      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="workspace">
        <header className="topbar">
          <button
            type="button"
            className="icon-button menu-button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="library"
            aria-label="Show documents"
          >
            <Icon name="menu" />
          </button>
          <div className="topbar-title">
            <span className="eyebrow">Workspace</span>
            <strong>Ask your library</strong>
          </div>
          <div className="topbar-actions">
            <span className="topbar-count">
              <Icon name="layers" />
              {selected.size > 0 ? `${selected.size} selected` : `${docs.length} ${docs.length === 1 ? "document" : "documents"}`}
            </span>
            <button
              type="button"
              className="icon-button theme-toggle"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
          </div>
        </header>

        <Chat docs={docs} selectedIds={[...selected]} onToggle={toggle} onUpload={requestUpload} />
      </div>
    </div>
  );
}
