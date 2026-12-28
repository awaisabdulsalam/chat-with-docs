import { type FormEvent, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type CitationData, type DocMeta, streamChat } from "../api.js";
import { Answer } from "./Answer.js";
import { Citation } from "./Citation.js";
import { Icon, type IconName } from "./Icon.js";

interface Message {
  role: "user" | "assistant";
  text: string;
  citations: CitationData[];
  error?: string;
  stopped?: boolean;
}

interface Props {
  docs: DocMeta[];
  selectedIds: string[];
  onToggle(id: string): void;
  onUpload(): void;
}

const STARTERS: { title: string; hint: string; prompt: string; icon: IconName }[] = [
  { title: "The big picture", hint: "Summarize the main points", prompt: "Summarize the main points", icon: "sparkles" },
  { title: "Key definitions", hint: "Find important terms", prompt: "What are the key definitions?", icon: "book" },
  { title: "Dates & figures", hint: "Pin down exact details", prompt: "List any dates, deadlines or figures", icon: "calendar" },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* Clipboard is unavailable (for example over plain HTTP); leave the label unchanged. */
    }
  };
  return (
    <button type="button" className="button-quiet copy" onClick={copy}>
      <Icon name={copied ? "check" : "copy"} />
      {copied ? "Copied" : "Copy answer"}
    </button>
  );
}

export function Chat({ docs, selectedIds, onToggle, onUpload }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [streaming, setStreaming] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const following = useRef(true);

  useEffect(() => () => controller.current?.abort(), []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && following.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [question]);

  const updateLast = (update: (m: Message) => Message) =>
    setMessages((prev) => prev.map((m, i) => (i === prev.length - 1 ? update(m) : m)));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const text = question.trim();
    if (!text || streaming) return;
    setQuestion("");
    setStreaming(true);
    following.current = true;
    setMessages((prev) => [
      ...prev,
      { role: "user", text, citations: [] },
      { role: "assistant", text: "", citations: [] },
    ]);
    const abort = new AbortController();
    controller.current = abort;
    try {
      await streamChat(
        text,
        selectedIds,
        {
          onText: (chunk) => updateLast((m) => ({ ...m, text: m.text + chunk })),
          onCitation: (c) => updateLast((m) => ({ ...m, citations: [...m.citations, c] })),
          onError: (e) => updateLast((m) => ({ ...m, error: e.message })),
        },
        abort.signal,
      );
    } catch (err) {
      if (!abort.signal.aborted) {
        updateLast((m) => ({ ...m, error: err instanceof Error ? err.message : "Request failed" }));
      }
    } finally {
      setStreaming(false);
    }
  };

  const stop = () => {
    controller.current?.abort();
    updateLast((m) => ({ ...m, stopped: true }));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const names = new Map(docs.map((d) => [d.id, d.name]));
  const scoped = docs.filter((d) => selectedIds.includes(d.id));

  return (
    <section className="chat" aria-label="Conversation">
      <div
        className="messages"
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {messages.length === 0 ? (
          <div className="welcome">
            <span className="hero-badge">
              <Icon name="sparkles" />
              Grounded in your PDFs
            </span>
            <h2>
              Ask your documents.
              <br />
              <span className="gradient-text">Verify every answer.</span>
            </h2>
            <p>
              {docs.length === 0
                ? "Upload a PDF to start a conversation. Answers come with exact passages and page numbers so you can check every claim."
                : "Answers stream in real time with cited passages and page numbers, so you can always check the source yourself."}
            </p>
            {docs.length > 0 ? (
              <ul className="starter-grid" aria-label="Suggested questions">
                {STARTERS.map((s) => (
                  <li key={s.title}>
                    <button
                      type="button"
                      className="starter-card"
                      onClick={() => {
                        setQuestion(s.prompt);
                        field.current?.focus();
                      }}
                    >
                      <span className="starter-icon" aria-hidden="true">
                        <Icon name={s.icon} />
                      </span>
                      <strong>{s.title}</strong>
                      <small>{s.hint}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="welcome-cta">
                <button type="button" className="empty-cta" onClick={onUpload}>
                  <Icon name="upload" />
                  Upload your first PDF
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="thread">
            {messages.map((m, i) => {
              if (m.role !== "user") return null;
              const a = messages[i + 1];
              const live = streaming && i + 1 === messages.length - 1;
              return (
                <div className="turn" key={i}>
                  <div className="user-row">
                    <div className="user-bubble">{m.text}</div>
                    <span className="user-avatar" aria-hidden="true">You</span>
                  </div>
                  {a && (
                    <article className="answer-card">
                      <div className="answer-head">
                        <span className="avatar-ai" aria-hidden="true">
                          <Icon name="sparkles" />
                        </span>
                        <span className="answer-head-text">
                          <strong>Answer</strong>
                          <small>{live ? "Reading your documents" : a.error ? "Could not complete" : "Grounded in your library"}</small>
                        </span>
                        <span className="answer-badge">
                          {live ? "Writing…" : a.citations.length > 0 ? `${a.citations.length} ${a.citations.length === 1 ? "source" : "sources"}` : "Done"}
                        </span>
                      </div>
                      <div className={`answer-main${a.citations.length > 0 ? " has-sources" : ""}`}>
                        <div className="answer-body" aria-busy={live}>
                          {live && !a.text && !a.error && (
                            <p className="searching" role="status">
                              <span className="typing-dots" aria-hidden="true">
                                <span /><span /><span />
                              </span>
                              Reading your documents
                            </p>
                          )}
                          <div className={`prose${live && a.text ? " is-live" : ""}`}>
                            <Answer text={a.text} />
                          </div>
                          {a.stopped && <p className="note">You stopped this answer.</p>}
                          {a.error && (
                            <p className="error" role="alert">
                              <Icon name="alert" />
                              <span>{a.error}</span>
                            </p>
                          )}
                          {!live && a.text && <CopyButton text={a.text} />}
                        </div>
                        {a.citations.length > 0 && (
                          <aside className="sources" aria-label="Sources">
                            <p className="sources-heading">
                              <Icon name="quote" />
                              Sources
                            </p>
                            {a.citations.map((c, j) => (
                              <Citation key={j} name={names.get(c.docId) ?? "Document"} page={c.page} quote={c.quote} />
                            ))}
                          </aside>
                        )}
                      </div>
                    </article>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form className="composer" onSubmit={submit}>
        <div className="composer-box">
          {scoped.length > 0 && (
            <ul className="scope" aria-label="Asking about">
              {scoped.map((d) => (
                <li key={d.id}>
                  <span title={d.name}>{d.name}</span>
                  <button type="button" onClick={() => onToggle(d.id)} aria-label={`Stop asking about ${d.name}`}>
                    <Icon name="close" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="composer-row">
            <textarea
              ref={field}
              rows={1}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={onKeyDown}
              aria-label="Your question"
              placeholder={selectedIds.length > 0 ? "Ask about the selected documents…" : "Ask anything about your documents…"}
              maxLength={2000}
            />
            {streaming ? (
              <button type="button" className="send is-stop" onClick={stop} aria-label="Stop answering" title="Stop">
                <Icon name="stop" />
              </button>
            ) : (
              <button
                type="submit"
                className="send"
                disabled={question.trim() === ""}
                aria-label="Ask"
                title="Ask"
              >
                <Icon name="send" />
              </button>
            )}
          </div>
        </div>
        <p className="composer-hint">
          <span>
            <span className="kbd">Enter</span> to ask · <span className="kbd">Shift + Enter</span> for a new line
          </span>
          {question.length > 1600 && <span>{2000 - question.length} characters left</span>}
        </p>
      </form>
    </section>
  );
}
