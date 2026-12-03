"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bot,
  MessageCircle,
  Minimize2,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useGameSent } from "@/components/providers/GameSentProvider";
import {
  buildChatContext,
  getQuickQuestions,
} from "@/lib/chat/context-builder";
import {
  clearChatConversation,
  loadChatConversation,
  saveChatConversation,
} from "@/lib/chat/storage";
import type { ChatMessage } from "@/lib/chat/types";

function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="mt-2 mb-1 font-display text-[16px] font-extrabold">{children}</h1>,
        h2: ({ children }) => <h2 className="mt-2 mb-1 font-display text-[15px] font-extrabold">{children}</h2>,
        h3: ({ children }) => <h3 className="mt-2 mb-1 font-display text-[14px] font-bold">{children}</h3>,
        h4: ({ children }) => <h4 className="mt-1 mb-1 font-display text-[13px] font-bold">{children}</h4>,
        p: ({ children }) => <p className="mb-1.5 leading-[1.55] last:mb-0">{children}</p>,
        strong: ({ children }) => <strong className="font-extrabold">{children}</strong>,
        em: ({ children }) => <em className="italic">{children}</em>,
        ul: ({ children }) => <ul className="mb-1.5 ml-4 list-disc space-y-0.5">{children}</ul>,
        ol: ({ children }) => <ol className="mb-1.5 ml-4 list-decimal space-y-0.5">{children}</ol>,
        li: ({ children }) => <li className="pl-0.5">{children}</li>,
        blockquote: ({ children }) => <blockquote className="my-2 border-l-4 border-[#A78BFA] bg-[#DDD6FE]/35 px-3 py-1.5">{children}</blockquote>,
        hr: () => <hr className="my-3 border-t-2 border-[#202020]/30" />,
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="break-words underline decoration-[#8060D8] underline-offset-2">
            {children}
          </a>
        ),
        code: ({ className, children }) => {
          const isBlock = Boolean(className);
          return isBlock ? (
            <code className="block overflow-x-auto font-mono text-[11px]">{children}</code>
          ) : (
            <code className="rounded bg-[#DDD6FE]/70 px-1 py-0.5 font-mono text-[11px]">{children}</code>
          );
        },
        pre: ({ children }) => <pre className="my-2 max-w-full overflow-x-auto rounded-lg border-2 border-[#202020] bg-[#F7F4EC] p-2">{children}</pre>,
        table: ({ children }) => (
          <div className="my-2 max-w-full overflow-x-auto">
            <table className="w-full border-collapse text-[11px]">{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead className="bg-[#F7F4EC]">{children}</thead>,
        th: ({ children }) => <th className="border border-[#202020] px-2 py-1 text-left">{children}</th>,
        td: ({ children }) => <td className="border border-[#202020] px-2 py-1 align-top">{children}</td>,
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

export function GameSentAssistant() {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const { metadata, activeSession, preferences } = useGameSent();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryText, setRetryText] = useState<string | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState(0);
  const [sessionId, setSessionId] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    void loadChatConversation()
      .then((conversation) => {
        if (conversation) setMessages(conversation.messages);
      })
      .catch(() => undefined);

    const key = "gamesent-chat-session-id";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id =
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, id);
    }
    setSessionId(id);
  }, []);

  useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = window.setTimeout(() => {
      setRetryAfterSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [retryAfterSeconds]);

  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const update = () => {
      if (!viewport) return;
      const height = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardHeight(height);
    };
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    update();
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
    };
  }, [open]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 112)}px`;
  }, [input]);

  const quickQuestions = useMemo(() => getQuickQuestions(pathname), [pathname]);
  const context = useMemo(
    () =>
      buildChatContext({
        pathname,
        metadata,
        activeSession,
        preferencesAlgorithm: preferences.preferredAlgorithm,
      }),
    [pathname, metadata, activeSession, preferences.preferredAlgorithm]
  );

  const persist = (next: ChatMessage[]) => {
    setMessages(next);
    void saveChatConversation(next).catch(() => undefined);
  };

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading || retryAfterSeconds > 0) return;
    setError(null);
    setRetryText(text);
    setRetryAfterSeconds(1);
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    const isRetryOfLastUser =
      Boolean(rawText) &&
      messages[messages.length - 1]?.role === "user" &&
      messages[messages.length - 1]?.content === text;
    const next = isRetryOfLastUser ? messages : [...messages, userMessage];
    persist(next);
    if (!rawText) setInput("");
    setLoading(true);

    const oldForApi = next
      .filter((item) => !item.error)
      .slice(-12)
      .map((item) => ({ role: item.role, content: item.content }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gamesent-session": sessionId || "local-session",
        },
        body: JSON.stringify({
          message: text,
          context,
          history: oldForApi.slice(0, -1),
        }),
      });
      const data = (await response.json()) as {
        text?: string;
        error?: string;
        truncated?: boolean;
        finishReason?: string | null;
      };
      if (!response.ok) {
        const retryHeader = response.headers.get("Retry-After");
        const retrySeconds = Number.parseInt(retryHeader ?? "", 10);
        if (Number.isFinite(retrySeconds) && retrySeconds > 0) {
          setRetryAfterSeconds(retrySeconds);
        }
        throw new Error(data.error || "Gagal mendapatkan jawaban.");
      }
      const answer = data.truncated
        ? `${data.text ?? ""}\n\n_(Jawaban terpotong karena batas token model tercapai.)_`
        : data.text || "";
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        role: "assistant",
        content: answer,
        createdAt: new Date().toISOString(),
      };
      persist([...next, assistantMessage]);
      setRetryText(null);
      setInput("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan saat menghubungi Gemini.";
      setError(message);
      if (!rawText) setInput(text);
      persist(next);
    } finally {
      setLoading(false);
    }
  };

  const startNewConversation = () => {
    persist([]);
    setError(null);
    setRetryText(null);
  };

  const clearConversation = () => {
    if (!window.confirm("Hapus seluruh percakapan GameSent Assistant?")) return;
    persist([]);
    setError(null);
    setRetryText(null);
    void clearChatConversation().catch(() => undefined);
  };

  const showQuickQuestions = messages.length === 0;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setMinimized(false);
        }}
        aria-label="Buka GameSent Assistant"
        title="GameSent Assistant"
        className={`group fixed z-[70] flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#202020] bg-[#A78BFA] text-[#171717] shadow-[3px_3px_0px_#202020] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#202020] right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:right-5 md:bottom-5 ${
          open ? "hidden" : ""
        }`}
      >
        <MessageCircle className="h-[21px] w-[21px]" strokeWidth={2.2} />
        <span className="pointer-events-none absolute right-full mr-2 hidden whitespace-nowrap rounded-lg border-2 border-[#202020] bg-[#FFFDFC] px-2 py-1 text-[11px] font-bold text-[#171717] shadow-[2px_2px_0px_#202020] group-hover:block md:block md:opacity-0 md:group-hover:opacity-100">
          GameSent Assistant
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="GameSent Assistant"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: minimized ? 0 : 1, y: minimized ? 10 : 0, scale: minimized ? 0.98 : 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            onAnimationComplete={() => {
              if (minimized) setOpen(false);
            }}
            className="fixed z-[80] overflow-hidden border-2 border-[#202020] bg-[#FFFDFC] shadow-[5px_5px_0px_#202020] max-md:inset-0 max-md:h-[100dvh] max-md:w-screen max-md:border-x-0 max-md:border-t-2 max-md:border-b-0 max-md:shadow-none md:right-5 md:bottom-5 md:h-[560px] md:max-h-[calc(100dvh-6rem)] md:w-[390px] md:rounded-[16px]"
            style={keyboardHeight > 0 ? { height: `calc(100dvh - ${keyboardHeight}px)` } : undefined}
          >
            <header className="flex h-[62px] shrink-0 items-center gap-2 border-b-2 border-[#202020] bg-[#FFFDFC] px-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#202020] bg-[#DDD6FE]">
                <Bot className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-display text-[14px] font-extrabold leading-tight">GameSent Assistant</h2>
                  <span className="h-2 w-2 rounded-full border border-[#202020] bg-[#65C98A]" title="Status online" />
                </div>
                <p className="text-[10px] font-semibold text-[#666666]">AI Research Assistant</p>
              </div>
              <button type="button" onClick={startNewConversation} title="Percakapan baru" aria-label="Percakapan baru" className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[#202020] bg-[#FFFDFC] transition-transform active:scale-95"><Plus className="h-4 w-4" /></button>
              <button type="button" onClick={() => setMinimized(true)} title="Minimize" aria-label="Minimize" className="hidden h-8 w-8 items-center justify-center rounded-lg border-2 border-[#202020] bg-[#FFFDFC] transition-transform active:scale-95 md:flex"><Minimize2 className="h-4 w-4" /></button>
              <button type="button" onClick={() => setOpen(false)} title="Close" aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#202020] bg-[#FA7777]/30 transition-transform active:scale-95"><X className="h-[18px] w-[18px]" /></button>
            </header>

            <div ref={bodyRef} className="h-[calc(100%-62px-82px)] overflow-y-auto overscroll-contain px-3 py-3 max-md:h-[calc(100dvh-62px-82px-env(safe-area-inset-bottom))]">
              {showQuickQuestions && (
                <div className="mb-3 rounded-xl border-2 border-[#202020] bg-[#F7F4EC] p-3">
                  <p className="mb-2 font-display text-[12px] font-bold">Pertanyaan yang relevan</p>
                  <div className="flex flex-wrap gap-2">
                    {quickQuestions.map((question) => (
                      <button
                        key={question}
                        type="button"
                        disabled={loading || retryAfterSeconds > 0}
                        onClick={() => void sendMessage(question)}
                        className="rounded-lg border-2 border-[#202020] bg-[#FFFDFC] px-2.5 py-2 text-left text-[11px] font-bold leading-snug shadow-[1.5px_1.5px_0px_#202020] transition-transform active:translate-y-0.5 active:shadow-none disabled:opacity-50"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.14 }}
                  className={`mb-2 flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div className={`max-w-[88%] rounded-xl border-2 border-[#202020] px-3 py-2 text-[12px] leading-relaxed shadow-[2px_2px_0px_#202020] ${
                    message.role === "user" ? "bg-[#DDD6FE]" : message.error ? "bg-[#FA7777]/20" : "bg-[#FFFDFC]"
                  }`}>
                    {message.role === "assistant" ? <MarkdownMessage content={message.content} /> : <span className="whitespace-pre-wrap">{message.content}</span>}
                  </div>
                </motion.div>
              ))}

              {loading && (
                <div className="mb-2 flex justify-start">
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#202020] bg-[#FFFDFC] px-3 py-3 shadow-[2px_2px_0px_#202020]" aria-label="Sedang mengetik">
                    {[0, 1, 2].map((dot) => (
                      <motion.span key={dot} animate={shouldReduceMotion ? undefined : { y: [0, -3, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.12 }} className="h-1.5 w-1.5 rounded-full bg-[#8060D8]" />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="absolute inset-x-0 bottom-0 min-h-[82px] border-t-2 border-[#202020] bg-[#FFFDFC] px-3 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
              {error && (
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-[#BA2A2A]">
                  <span className="truncate">
                    {error}
                    {retryAfterSeconds > 0 ? ` • Coba lagi dalam ${retryAfterSeconds}d` : ""}
                  </span>
                  <button type="button" disabled={loading || retryAfterSeconds > 0} onClick={() => retryText && void sendMessage(retryText)} className="ml-2 shrink-0 underline disabled:opacity-50">Retry</button>
                  <button type="button" onClick={clearConversation} aria-label="Hapus percakapan" className="ml-2 shrink-0"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              )}
              {!error && messages.length > 0 && (
                <button type="button" onClick={clearConversation} className="absolute right-14 -top-7 rounded-md border border-[#202020] bg-[#FFFDFC] px-1.5 py-1 text-[9px] font-bold opacity-0 transition-opacity hover:opacity-100 focus:opacity-100" aria-label="Hapus percakapan"><Trash2 className="h-3 w-3" /></button>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  value={input}
                  maxLength={4000}
                  rows={1}
                  disabled={loading || retryAfterSeconds > 0}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void sendMessage();
                    }
                  }}
                  placeholder="Tanyakan tentang hasil riset..."
                  className="min-h-11 max-h-28 flex-1 resize-none rounded-lg border-2 border-[#202020] bg-[#F7F4EC] px-3 py-2.5 text-[12px] outline-none focus:ring-2 focus:ring-[#A78BFA] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={loading || retryAfterSeconds > 0 || !input.trim()}
                  aria-label="Kirim pesan"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#202020] bg-[#A78BFA] shadow-[2px_2px_0px_#202020] transition-transform active:translate-y-0.5 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-[17px] w-[17px]" />
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
