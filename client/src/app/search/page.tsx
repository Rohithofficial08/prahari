"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Sparkles, User, FileText, Mic, MicOff } from "lucide-react";
import { api, Dict, caseUrl } from "@/lib/api";
import { useLang } from "@/components/lang";

type Msg = { role: "user" | "assistant"; content: string; cases?: Dict[] };

const SUGGESTIONS = [
  "Show chain snatching cases in Mysuru during the last six months",
  "Find robberies near Rajajinagar",
  "Show all FIRs under IPC section 379",
  "Which murder cases are still under investigation?",
];

export default function SearchPage() {
  const { lang } = useLang();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recogRef = useRef<any>(null);

  function toggleVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setMsgs((m) => [...m, { role: "assistant", content: "Voice input needs Chrome/Edge (Web Speech API not available in this browser)." }]);
      return;
    }
    if (listening) {
      recogRef.current?.stop();
      setListening(false);
      return;
    }
    const r = new SR();
    recogRef.current = r;
    r.lang = lang === "kn" ? "kn-IN" : "en-IN";
    r.interimResults = true;
    r.continuous = false;
    let finalText = "";
    r.onresult = (ev: any) => {
      let text = "";
      for (const res of ev.results) {
        text += res[0].transcript;
        if (res.isFinal) finalText = text;
      }
      setInput(text);
    };
    r.onend = () => {
      setListening(false);
      if (finalText.trim()) ask(finalText.trim());
    };
    r.onerror = () => setListening(false);
    setListening(true);
    r.start();
  }

  async function ask(q: string) {
    if (!q.trim() || busy) return;
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setBusy(true);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    try {
      const r = await api.chat(q, history, lang);
      setMsgs((m) => [...m, { role: "assistant", content: String(r.answer), cases: r.cases?.slice(0, 8) }]);
    } catch (e: any) {
      setMsgs((m) => [...m, { role: "assistant", content: "Error: " + String(e.message || e) }]);
    } finally {
      setBusy(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
    }
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-4rem)] max-w-3xl flex-col">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-[22px] font-bold tracking-tight">Ask PRAHARI</h1>
        <p className="mb-5 text-xs text-[var(--ink-muted)]">
          Conversational crime intelligence — follow-ups keep context. Try: &ldquo;…now only repeat offenders&rdquo;.
        </p>
      </motion.div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {msgs.length === 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s, i) => (
              <motion.button
                key={s}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                onClick={() => ask(s)}
                className="card card-hover p-4 text-left text-[12.5px] leading-relaxed text-[var(--ink-2)]"
              >
                <Sparkles size={13} className="mb-2 text-[var(--s1)]" />
                {s}
              </motion.button>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {msgs.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}
            >
              {m.role === "assistant" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--s1-soft)]">
                  <Sparkles size={13} className="text-[var(--s1)]" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl p-3.5 text-[13px] leading-relaxed ${
                  m.role === "user" ? "bg-[var(--s1)] text-white" : "card text-[var(--ink-2)]"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.cases && m.cases.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-[var(--grid)] pt-2.5">
                    {m.cases.map((c) => (
                      <Link
                        key={String(c.CaseMasterID)}
                        href={caseUrl(String(c.CaseMasterID))}
                        className="group flex items-start gap-2 rounded-lg p-1.5 text-[11.5px] transition-colors hover:bg-[var(--surface-2)]"
                      >
                        <FileText size={12} className="mt-0.5 shrink-0 text-[var(--s1)]" />
                        <span>
                          <span className="font-semibold text-[var(--s1)] group-hover:underline">{String(c.CrimeNo)}</span>
                          <span className="text-[var(--ink-muted)]"> · {String(c.CrimeRegisteredDate)} — {String(c.BriefFacts).slice(0, 100)}…</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              {m.role === "user" && (
                <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-3)]">
                  <User size={13} className="text-[var(--ink-2)]" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {busy && (
          <div className="flex items-center gap-2 pl-10 text-xs text-[var(--ink-muted)]">
            <span className="dot" /><span className="dot" /><span className="dot" />
            <span className="ml-1">PRAHARI is searching the FIR database…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? "Listening… speak now" : "Ask about cases, sections, stations, offenders…"}
            className="w-full rounded-xl border border-[var(--grid)] bg-[var(--surface)] px-4 py-3 pr-11 text-[13px] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--s1)]"
            style={listening ? { borderColor: "var(--bad)" } : {}}
          />
          <button
            type="button"
            onClick={toggleVoice}
            title="Voice search (en-IN)"
            className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg transition-colors hover:bg-[var(--surface-2)]"
          >
            {listening ? (
              <span className="relative flex items-center justify-center">
                <span className="absolute h-6 w-6 animate-ping rounded-full bg-[var(--bad-soft)]" />
                <MicOff size={15} className="relative text-[var(--bad)]" />
              </span>
            ) : (
              <Mic size={15} className="text-[var(--ink-muted)]" />
            )}
          </button>
        </div>
        <button
          disabled={busy || !input.trim()}
          className="inline-flex items-center gap-2 rounded-2xl bg-[var(--s1)] px-5 text-[13px] font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
