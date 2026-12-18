import { useEffect, useRef } from "react";
import { BarChart3, Code2, Compass, FileEdit } from "lucide-react";
import { useSelector } from "react-redux";
import MessageBubble from "./MessageBubble";
import LoadingAnimation from "./LoadingAnimation";

const STARTERS = [
  {
    icon: Code2,
    accent: "text-deep-teal",
    title: "Refactor streaming parser",
    description:
      "Write a resilient SSE chunk decoder in TypeScript with backpressure.",
  },
  {
    icon: BarChart3,
    accent: "text-warm-bronze",
    title: "Synthesize Q4 cohort metrics",
    description:
      "Compare net dollar retention across enterprise and self-serve tiers.",
  },
  {
    icon: FileEdit,
    accent: "text-deep-teal",
    title: "Draft release notes",
    description:
      "Turn engineering changelog commits into a calm customer update.",
  },
  {
    icon: Compass,
    accent: "text-warm-bronze",
    title: "Audit RAG retrieval latency",
    description:
      "Diagnose p95 vector query slowdowns and suggest index parameters.",
  },
];

export default function MessageList({ onPickStarter }) {
  const { selectedConversation } = useSelector((state) => state.conversation);
  const { messages, isLoading } = useSelector((state) => state.message);
  const bottomRef = useRef(null);

  useEffect(() => {
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
  }, [messages?.length, isLoading]);

  const isEmpty = !selectedConversation || messages.length === 0;

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-8 scrollbar-calm">
      <div className="w-full max-w-[768px] mx-auto min-h-full flex flex-col">
        {isEmpty ? (
          <div className="flex-1 flex flex-col justify-center gap-8 py-6">
            <div className="flex flex-col gap-2.5 text-center">
              <h1 className="font-display text-[30px] sm:text-[40px] leading-[1.18] tracking-[-0.5px] font-normal text-ink-primary">
                What are we building today?
              </h1>
              <p className="text-[15px] leading-6 text-ink-secondary max-w-lg mx-auto">
                Start with a prompt below, attach a document, or ask a question
                across your workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {STARTERS.map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() =>
                      onPickStarter?.(`${card.title}: ${card.description}`)
                    }
                    className="text-left bg-surface-card border border-border-hairline rounded-xl p-4 hover:border-deep-teal transition-colors flex flex-col gap-1.5 cursor-pointer"
                  >
                    <Icon size={19} className={card.accent} />
                    <span className="text-[15px] font-semibold tracking-[-0.1px] text-ink-primary mt-0.5">
                      {card.title}
                    </span>
                    <span className="text-[13.5px] leading-[20px] text-ink-secondary">
                      {card.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-8 pb-4">
            {messages.map((msg, idx) => (
              <MessageBubble
                key={msg._id || idx}
                role={msg?.role}
                content={msg?.content}
                images={msg?.images || []}
                createdAt={msg?.createdAt}
              />
            ))}
            {isLoading && <LoadingAnimation />}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
