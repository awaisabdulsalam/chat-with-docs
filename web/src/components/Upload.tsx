import { type DragEvent, useEffect, useRef, useState } from "react";
import { uploadDoc } from "../api.js";
import { Icon } from "./Icon.js";

interface Props {
  onUploaded: () => Promise<void>;
  trigger: number;
}

export function Upload({ onUploaded, trigger }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (trigger > 0) input.current?.click();
  }, [trigger]);

  const upload = async (file: File) => {
    setBusy(file.name);
    setError(null);
    try {
      await uploadDoc(file);
      await onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  };

  const onChange = () => {
    const file = input.current?.files?.[0];
    if (file) void upload(file);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const file = event.dataTransfer.files[0];
    if (!file || busy) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files can be added.");
      return;
    }
    void upload(file);
  };

  return (
    <div className="upload">
      <label
        className={`dropzone${over ? " is-over" : ""}${busy ? " is-busy" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={onDrop}
      >
        <span className="dropzone-row">
          <span className="dropzone-icon" aria-hidden="true">
            <Icon name={busy ? "sparkles" : "upload"} />
          </span>
          <span className="dropzone-text" aria-live="polite">
            <strong>{busy ? "Indexing document…" : "Upload a PDF"}</strong>
            <span>{busy ?? "Drop it here or browse files"}</span>
          </span>
        </span>
        <span className="dropzone-tag">
          <Icon name="file" />
          PDF · up to 10 MB
        </span>
        <input
          ref={input}
          className="visually-hidden"
          type="file"
          accept="application/pdf"
          disabled={busy !== null}
          onChange={onChange}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
