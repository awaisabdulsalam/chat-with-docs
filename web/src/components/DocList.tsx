import { useState } from "react";
import type { DocMeta } from "../api.js";
import { Icon } from "./Icon.js";

interface Props {
  docs: DocMeta[];
  loading: boolean;
  selected: Set<string>;
  onToggle(id: string): void;
  onDelete(id: string): void;
}

const added = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

export function DocList({ docs, loading, selected, onToggle, onDelete }: Props) {
  const [confirming, setConfirming] = useState<string | null>(null);

  if (loading) return <p className="library-note">Loading your documents…</p>;
  if (docs.length === 0) {
    return <p className="library-note">No documents yet. PDFs you upload will appear here and become searchable.</p>;
  }

  return (
    <ul className="doc-list">
      {docs.map((doc) => (
        <li key={doc.id} className={selected.has(doc.id) ? "is-selected" : undefined}>
          <label className="doc">
            <input
              type="checkbox"
              className="visually-hidden"
              checked={selected.has(doc.id)}
              onChange={() => onToggle(doc.id)}
            />
            <span className="doc-sheet" aria-hidden="true">
              <Icon name="file" />
              <Icon name="check" className="doc-check" />
            </span>
            <span className="doc-text">
              <span className="doc-name" title={doc.name}>{doc.name}</span>
              <span className="doc-meta" title={`${doc.chunks} indexed passages`}>
                <span>{doc.pages} {doc.pages === 1 ? "page" : "pages"}</span>
                <span className="sep">·</span>
                <span>{doc.chunks} chunks</span>
                {added(doc.createdAt) && (
                  <>
                    <span className="sep">·</span>
                    <span>{added(doc.createdAt)}</span>
                  </>
                )}
              </span>
            </span>
          </label>
          {confirming === doc.id ? (
            <div className="confirm" role="group" aria-label={`Delete ${doc.name}?`}>
              <span>Delete this document?</span>
              <button type="button" className="button-quiet" autoFocus onClick={() => setConfirming(null)}>
                Keep
              </button>
              <button
                type="button"
                className="button-danger"
                onClick={() => {
                  setConfirming(null);
                  onDelete(doc.id);
                }}
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="icon-button doc-delete"
              onClick={() => setConfirming(doc.id)}
              aria-label={`Delete ${doc.name}`}
              title="Delete"
            >
              <Icon name="trash" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
