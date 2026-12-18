import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import CairnLogo from "./CairnLogo";

export default function MessageBubble({ role, content, images = [], createdAt }) {
  const isUser = role === "user";
  const [lightBox, setLightBox] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [vote, setVote] = useState(null);

  const copyCode = async (code) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 1800);
  };

  const copyResponse = async () => {
    await navigator.clipboard.writeText(content || "");
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 1600);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="bg-surface-subtle border border-border-hairline rounded-2xl px-5 py-3.5 max-w-xl text-[15px] leading-6 text-ink-primary break-words">
          {images.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {images.map((img, i) => (
                <img
                  key={i}
                  src={img}
                  alt="attachment"
                  onClick={() => setLightBox(img)}
                  loading="lazy"
                  className="w-36 h-24 rounded-xl object-cover border border-border-hairline cursor-zoom-in"
                />
              ))}
            </div>
          )}
          <p className="whitespace-pre-wrap">{content}</p>
        </div>
      </div>
    );
  }

  const timeLabel = createdAt
    ? new Date(createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Now";

  return (
    <article className="flex flex-col gap-3">
      <header className="flex items-center gap-2.5">
        <div className="w-6 h-6 rounded-full bg-deep-teal-container text-on-deep-teal-container flex items-center justify-center shrink-0">
          <CairnLogo className="w-3.5 h-3.5" />
        </div>
        <span className="text-[14px] font-semibold tracking-[-0.1px] text-ink-primary">
          Cairn
        </span>
        <span className="text-[12px] text-ink-secondary tabular-nums">
          {timeLabel}
        </span>
      </header>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-3 my-1">
          {images.map((img, i) => (
            <img
              key={i}
              src={img}
              alt="generated"
              onClick={() => setLightBox(img)}
              loading="lazy"
              onError={(e) => e.currentTarget.remove()}
              className="w-44 h-32 rounded-xl object-cover border border-border-hairline cursor-zoom-in hover:opacity-90 transition"
            />
          ))}
        </div>
      )}

      <div className="text-[15px] leading-[1.65] text-ink-primary max-w-prose break-words">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => (
              <h1 className="font-headline text-[24px] leading-8 font-medium text-ink-primary mt-4 mb-2">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="font-headline text-[21px] leading-7 font-medium text-ink-primary mt-4 mb-2">
                {children}
              </h2>
            ),
            h3: ({ children }) => (
              <h3 className="text-[16px] font-semibold text-ink-primary mt-3 mb-1.5">
                {children}
              </h3>
            ),
            p: ({ children }) => (
              <p className="mb-3 whitespace-pre-wrap break-words">{children}</p>
            ),
            ul: ({ children }) => (
              <ul className="list-disc pl-5 space-y-1 my-2">{children}</ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal pl-5 space-y-1 my-2">{children}</ol>
            ),
            table: ({ children }) => (
              <div className="overflow-x-auto my-4 rounded-lg border border-border-hairline">
                <table className="min-w-full border-collapse text-[13.5px]">
                  {children}
                </table>
              </div>
            ),
            th: ({ children }) => (
              <th className="border-b border-border-hairline bg-surface-subtle px-3 py-2 text-left font-medium text-ink-secondary">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="border-b border-border-hairline px-3 py-2">
                {children}
              </td>
            ),
            a: ({ href, children }) => (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="text-deep-teal underline inline-flex items-center gap-1"
              >
                {children}
                <ExternalLink size={13} />
              </a>
            ),
            code: ({ className, children }) => {
              const value = String(children).trim();
              if (!className) {
                return (
                  <code className="font-mono text-[12.5px] bg-surface-subtle text-ink-primary px-1.5 py-0.5 rounded">
                    {value}
                  </code>
                );
              }
              const language = className.replace("language-", "");
              return (
                <div className="my-4 overflow-hidden rounded-xl border border-border-hairline bg-surface-card">
                  <div className="px-4 py-1.5 bg-surface-subtle border-b border-border-hairline flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-ink-secondary">
                      {language}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(value)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[12px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-card transition-colors cursor-pointer"
                    >
                      {copiedCode === value ? (
                        <>
                          <Check size={13} className="text-deep-teal" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={13} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <SyntaxHighlighter
                    language={language}
                    style={oneLight}
                    wrapLongLines
                    customStyle={{
                      margin: 0,
                      padding: "16px",
                      background: "transparent",
                      fontSize: "12.5px",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {value}
                  </SyntaxHighlighter>
                </div>
              );
            },
            img: ({ src }) => {
              if (!src) return null;
              return (
                <img
                  src={src}
                  alt="media"
                  onClick={() => setLightBox(src)}
                  loading="lazy"
                  onError={(e) => e.currentTarget.remove()}
                  className="w-44 h-32 rounded-xl object-cover border border-border-hairline cursor-zoom-in hover:opacity-90 transition"
                />
              );
            },
          }}
        >
          {content}
        </Markdown>
      </div>

      {/* Subtle Response Action Bar */}
      <footer className="flex items-center gap-1 pt-0.5">
        <button
          type="button"
          aria-label="Copy response"
          onClick={copyResponse}
          className="w-7 h-7 inline-flex items-center justify-center rounded text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
        >
          {copiedMsg ? <Check size={14} className="text-deep-teal" /> : <Copy size={14} />}
        </button>
        <button
          type="button"
          aria-label="Helpful response"
          onClick={() => setVote(vote === "up" ? null : "up")}
          className={`w-7 h-7 inline-flex items-center justify-center rounded transition-colors cursor-pointer ${
            vote === "up"
              ? "text-deep-teal bg-deep-teal-container"
              : "text-ink-secondary hover:text-deep-teal hover:bg-surface-subtle"
          }`}
        >
          <ThumbsUp size={14} />
        </button>
        <button
          type="button"
          aria-label="Unhelpful response"
          onClick={() => setVote(vote === "down" ? null : "down")}
          className={`w-7 h-7 inline-flex items-center justify-center rounded transition-colors cursor-pointer ${
            vote === "down"
              ? "text-warm-bronze bg-warm-bronze-container"
              : "text-ink-secondary hover:text-warm-bronze hover:bg-surface-subtle"
          }`}
        >
          <ThumbsDown size={14} />
        </button>
      </footer>

      {lightBox && (
        <div
          onClick={() => setLightBox(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <button
            type="button"
            className="absolute top-5 right-5 text-white bg-black/40 rounded-full p-2 cursor-pointer"
            onClick={() => setLightBox(null)}
          >
            <X size={18} />
          </button>
          <img
            src={lightBox}
            alt="preview"
            className="max-w-[90vw] max-h-[85vh] rounded-2xl border border-white/15 shadow-2xl object-contain"
          />
        </div>
      )}
    </article>
  );
}
