import { useEffect, useRef, useState } from "react";
import { bus } from "@buffet/shared";
import type { SimSnapshot, SimConfig } from "@buffet/shared";

interface Message {
  role: "user" | "assistant";
  content: string;
  tick?: number;
}

const QUICK_QUESTIONS = [
  "Why is my margin thin?",
  "How can I reduce queue length?",
  "Which food lane needs attention?",
  "Am I above break-even?",
  "What's the biggest lever to increase profit?",
  "How does my satisfaction score affect revenue?",
];

const BACKEND = "http://localhost:3001";

interface Props {
  config: SimConfig;
}

export function AdvisorPanel({ config }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendDown, setBackendDown] = useState(false);
  const latestSnap = useRef<SimSnapshot | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Track latest snapshot from EventBus
  useEffect(() => {
    const handler = (s: SimSnapshot) => {
      latestSnap.current = s;
    };
    bus.on("snapshot:update", handler);
    return () => bus.off("snapshot:update", handler);
  }, []);

  // Auto-scroll on new message
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const ask = async (question: string) => {
    const snap = latestSnap.current;
    if (!snap || loading || !question.trim()) return;

    setBackendDown(false);
    setInput("");
    setMessages((prev) => [
      ...prev,
      { role: "user", content: question, tick: snap.tick },
    ]);
    // Placeholder assistant message for streaming
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);
    setLoading(true);

    try {
      const res = await fetch(`${BACKEND}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ simState: snap, question, config }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages((prev) => [
          ...prev.slice(0, -1),
          { role: "assistant", content: answer },
        ]);
      }
    } catch (err) {
      const isNetworkErr =
        err instanceof TypeError && err.message.includes("fetch");
      setBackendDown(isNetworkErr);
      // Replace empty placeholder with error
      setMessages((prev) => [
        ...prev.slice(0, -1),
        {
          role: "assistant",
          content: isNetworkErr
            ? "⚠ Backend not running. Open a new terminal and run:\n  pnpm backend"
            : `Error: ${err instanceof Error ? err.message : "unknown"}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(input.trim());
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white p-3">

      {/* Header */}
      <div className="flex-none mb-3 pb-2 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-amber-300">AI Advisor</h2>
          {loading && (
            <span className="text-xs text-indigo-400 animate-pulse">thinking…</span>
          )}
          {backendDown && (
            <span className="text-xs text-red-400">● offline</span>
          )}
        </div>
        <p className="text-xs text-gray-600 mt-0.5">
          Powered by Claude · Ask about your restaurant's performance
        </p>
      </div>

      {/* Message history */}
      <div className="flex-1 overflow-y-auto mb-3 space-y-2 min-h-0">
        {messages.length === 0 && (
          <div className="text-center text-gray-600 text-xs mt-10 px-4">
            Ask about margins, queues, food lanes, or anything else about your
            sim run. Try a quick question below.
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`text-xs rounded-lg p-2.5 leading-relaxed ${
              msg.role === "user"
                ? "bg-gray-700 text-gray-200 ml-4"
                : "bg-indigo-900/40 border border-indigo-800/50 text-gray-100 mr-4"
            }`}
          >
            {msg.role === "user" && msg.tick !== undefined && (
              <div className="text-gray-500 text-[10px] mb-1">
                Tick {msg.tick}
              </div>
            )}
            <span
              className={
                loading && i === messages.length - 1 && msg.role === "assistant"
                  ? "after:content-['▋'] after:ml-0.5 after:animate-pulse"
                  : ""
              }
              style={{ whiteSpace: "pre-wrap" }}
            >
              {msg.content}
            </span>
          </div>
        ))}
        <div ref={scrollRef} />
      </div>

      {/* Quick questions */}
      <div className="flex-none mb-2">
        <p className="text-[10px] text-gray-600 mb-1">Quick questions:</p>
        <div className="flex flex-wrap gap-1">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => ask(q)}
              disabled={loading || !latestSnap.current}
              className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 hover:bg-gray-700 border border-gray-700 hover:border-gray-500 text-gray-400 hover:text-gray-200 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex-none flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          placeholder={
            latestSnap.current
              ? "Ask the advisor anything…"
              : "Waiting for simulation to start…"
          }
          className="flex-1 bg-gray-800 text-sm text-white rounded-lg px-3 py-1.5 border border-gray-700 focus:outline-none focus:border-amber-500 placeholder-gray-600 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim() || !latestSnap.current}
          className="flex-none text-xs px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {loading ? "…" : "Ask"}
        </button>
      </form>

      <p className="flex-none text-[10px] text-gray-700 mt-1.5 text-center">
        Uses live sim data at the moment you ask
      </p>
    </div>
  );
}
