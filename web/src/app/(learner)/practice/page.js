"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mic, MicOff, ArrowLeft, Volume2, Loader2, PhoneOff,
  Plus, Trash2, Pencil, Check, X, MessageSquare, Menu, ChevronLeft, Send,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";

const AVATAR_FRAMES = ["🧑‍🏫", "👨‍🏫"];

async function speakText(text, lang = "en-US") {
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
    });
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    return new Promise((resolve) => {
      const audio = new Audio(url);
      audio.onended = () => { URL.revokeObjectURL(url); resolve(); };
      audio.onerror = () => { URL.revokeObjectURL(url); resolve(); };
      audio.play();
    });
  } catch { return Promise.resolve(); }
}

// Buckets sessions into ChatGPT-style time groups. `sessions` must already be
// sorted by updated_at desc (the API returns them that way).
function groupSessionsByTime(sessions) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const buckets = [
    { label: "Hôm nay", items: [] },
    { label: "Hôm qua", items: [] },
    { label: "7 ngày qua", items: [] },
    { label: "30 ngày qua", items: [] },
  ];
  const monthGroups = new Map(); // key: "YYYY-MM" -> { label, items }

  for (const s of sessions) {
    const d = new Date(s.updated_at);
    const diffDays = Math.floor((startOfToday - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);

    if (diffDays === 0) buckets[0].items.push(s);
    else if (diffDays === 1) buckets[1].items.push(s);
    else if (diffDays < 7) buckets[2].items.push(s);
    else if (diffDays < 30) buckets[3].items.push(s);
    else {
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (!monthGroups.has(key)) {
        monthGroups.set(key, { label: d.toLocaleDateString("vi-VN", { month: "long", year: "numeric" }), items: [] });
      }
      monthGroups.get(key).items.push(s);
    }
  }

  return [...buckets, ...monthGroups.values()].filter((g) => g.items.length > 0);
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ sessions, activeId, onSelect, onNew, onDelete, onRename, loading, open, onClose, collapsed, onToggleCollapse }) {
  const [renamingId, setRenamingId] = useState(null);
  const [renameVal, setRenameVal] = useState("");
  const inputRef = useRef(null);

  useEffect(() => { if (renamingId) inputRef.current?.focus(); }, [renamingId]);

  const startRename = (s) => { setRenamingId(s.id); setRenameVal(s.title); };
  const submitRename = (id) => {
    if (renameVal.trim()) onRename(id, renameVal.trim());
    setRenamingId(null);
  };

  const groups = groupSessionsByTime(sessions);

  return (
    <>
      {/* Backdrop on mobile */}
      {open && (
        <div className="fixed inset-0 z-20 md:hidden" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose} />
      )}
      <aside
        className={`fixed md:relative top-0 left-0 h-full z-30 md:z-auto flex flex-col transition-all duration-200 overflow-hidden ${open ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
        style={{ width: collapsed ? 60 : 260, background: "var(--card-bg)", borderRight: "1px solid var(--divider)", height: "100vh" }}
      >
        {/* Sidebar header */}
        <div className={`flex items-center gap-2 px-3 py-3 border-b ${collapsed ? "flex-col" : ""}`} style={{ borderColor: "var(--divider)" }}>
          {!collapsed && <span className="font-bold text-sm flex-1 truncate" style={{ color: "var(--ink)" }}>Lịch sử luyện nói</span>}
          <button
            onClick={onToggleCollapse}
            className="no-min-h w-7 h-7 rounded-lg items-center justify-center transition-all active:scale-90 hidden md:flex"
            style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
            title={collapsed ? "Mở rộng" : "Thu gọn"}
          >
            <ChevronLeft size={14} style={{ transform: collapsed ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
          </button>
          <button
            onClick={onNew}
            className="no-min-h w-7 h-7 rounded-lg flex items-center justify-center transition-all active:scale-90"
            style={{ background: "var(--electric)", color: "var(--on-electric)" }}
            title="Cuộc trò chuyện mới"
          >
            <Plus size={14} />
          </button>
          <button onClick={onClose} className="no-min-h w-7 h-7 rounded-lg flex items-center justify-center md:hidden" style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}>
            <X size={14} />
          </button>
        </div>

        {/* Session list */}
        {!collapsed && (
          <div className="flex-1 overflow-y-auto py-2">
            {loading && (
              <div className="flex justify-center py-6">
                <Loader2 size={16} className="animate-spin" style={{ color: "var(--ink-soft)" }} />
              </div>
            )}
            {!loading && sessions.length === 0 && (
              <div className="px-4 py-6 text-center text-xs" style={{ color: "var(--ink-soft)" }}>
                Chưa có cuộc trò chuyện nào
              </div>
            )}
            {groups.map((group) => (
              <div key={group.label} className="mb-2">
                <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--ink-soft)" }}>
                  {group.label}
                </div>
                {group.items.map(s => (
                  <div
                    key={s.id}
                    className="group relative flex items-center gap-2 px-3 py-2.5 cursor-pointer transition-colors mx-1 rounded-xl"
                    style={{ background: activeId === s.id ? "var(--hover-bg)" : "transparent" }}
                    onClick={() => { if (renamingId !== s.id) { onSelect(s.id); onClose(); } }}
                  >
                    <MessageSquare size={13} style={{ color: "var(--ink-soft)", flexShrink: 0 }} />
                    <div className="flex-1 min-w-0">
                      {renamingId === s.id ? (
                        <input
                          ref={inputRef}
                          value={renameVal}
                          onChange={e => setRenameVal(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") submitRename(s.id); if (e.key === "Escape") setRenamingId(null); }}
                          onClick={e => e.stopPropagation()}
                          className="w-full text-xs rounded px-1 py-0.5 outline-none"
                          style={{ background: "var(--input-bg)", border: "1px solid var(--electric)", color: "var(--ink)" }}
                        />
                      ) : (
                        <div className="text-xs font-medium truncate" style={{ color: "var(--ink)" }}>{s.title}</div>
                      )}
                    </div>

                    {renamingId === s.id ? (
                      <div className="flex gap-1">
                        <button onClick={e => { e.stopPropagation(); submitRename(s.id); }} className="no-min-h w-5 h-5 flex items-center justify-center rounded" style={{ color: "var(--electric-text)" }}><Check size={11} /></button>
                        <button onClick={e => { e.stopPropagation(); setRenamingId(null); }} className="no-min-h w-5 h-5 flex items-center justify-center rounded" style={{ color: "var(--ink-soft)" }}><X size={11} /></button>
                      </div>
                    ) : (
                      <div className="hidden group-hover:flex gap-1">
                        <button onClick={e => { e.stopPropagation(); startRename(s); }} className="no-min-h w-6 h-6 flex items-center justify-center rounded-lg transition-all" style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}><Pencil size={11} /></button>
                        <button onClick={e => { e.stopPropagation(); onDelete(s.id); }} className="no-min-h w-6 h-6 flex items-center justify-center rounded-lg transition-all" style={{ background: "var(--hover-bg)", color: "var(--error-text)" }}><Trash2 size={11} /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function PracticePage() {
  return (
    <Suspense fallback={null}>
      <PracticePageInner />
    </Suspense>
  );
}

function PracticePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const wordParam = searchParams.get("word");
  const wordIdParam = searchParams.get("word_id");

  // Session management
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Chat state
  const [sessionState, setSessionState] = useState("idle"); // idle | connecting | active
  const [voiceMode, setVoiceMode] = useState(false); // text-only (false) vs voice on (true)
  const [accent, setAccent] = useState("en-US"); // "en-US" | "en-GB" — used for both voice mode and per-message playback
  const [messages, setMessages] = useState([]);
  const [isListening, setIsListening] = useState(false);  // VAD mic is on
  const [isSpeaking, setIsSpeaking] = useState(false);    // Alex is speaking
  const [isThinking, setIsThinking] = useState(false);    // AI is processing
  const [isUserTalking, setIsUserTalking] = useState(false); // VAD detected voice
  const [transcript, setTranscript] = useState("");
  const [textInput, setTextInput] = useState("");
  const [avatarFrame, setAvatarFrame] = useState(0);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [vadReady, setVadReady] = useState(false);

  const vadRef = useRef(null);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const avatarTimerRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const isSpeakingRef = useRef(false);
  const isThinkingRef = useRef(false);
  const voiceModeRef = useRef(false);
  const accentRef = useRef("en-US");
  const activeSessionIdRef = useRef(null);
  const messagesRef = useRef([]);
  const createSessionRef = useRef(null);

  // Keep refs in sync
  useEffect(() => { isSpeakingRef.current = isSpeaking; }, [isSpeaking]);
  useEffect(() => { isThinkingRef.current = isThinking; }, [isThinking]);
  useEffect(() => { accentRef.current = accent; }, [accent]);
  useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);
  useEffect(() => { activeSessionIdRef.current = activeSessionId; }, [activeSessionId]);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  // ── Load sessions ──────────────────────────────────────────────────────────
  const fetchSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const res = await fetch("/api/practice/sessions");
      const data = await res.json();
      setSessions(data.sessions || []);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  // ── Auto-save messages to active session ───────────────────────────────────
  const saveMessages = useCallback((msgs, sessionId) => {
    if (!sessionId || msgs.length === 0) return;
    clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(async () => {
      setIsSaving(true);
      try {
        await fetch(`/api/practice/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: msgs }),
        });
      } finally {
        setIsSaving(false);
      }
    }, 1500);
  }, []);

  // ── Avatar animation ───────────────────────────────────────────────────────
  useEffect(() => {
    if (isSpeaking) {
      avatarTimerRef.current = setInterval(() => setAvatarFrame(f => (f + 1) % AVATAR_FRAMES.length), 400);
    } else {
      clearInterval(avatarTimerRef.current);
      setAvatarFrame(0);
    }
    return () => clearInterval(avatarTimerRef.current);
  }, [isSpeaking]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // ── Select existing session ────────────────────────────────────────────────
  const selectSession = useCallback(async (id) => {
    // Turn off voice mode from any previous session first
    if (vadRef.current) { try { vadRef.current.destroy(); } catch {} vadRef.current = null; }
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch {} recognitionRef.current = null; }
    setIsListening(false);
    setVadReady(false);
    setIsSpeaking(false);
    setIsThinking(false);
    setVoiceMode(false);
    setError(null);

    setSessionState("idle");
    setMessages([]);
    setActiveSessionId(id);

    try {
      const res = await fetch(`/api/practice/sessions/${id}`);
      const data = await res.json();
      setMessages(data.session?.messages || []);
      setSessionState("active");
    } catch { /* silently fail */ }
  }, []);

  // ── Create new session ─────────────────────────────────────────────────────
  const createSession = useCallback(async (firstMessages) => {
    const title = wordParam ? `"${wordParam}"` : "Conversation " + new Date().toLocaleDateString("vi-VN", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
    const res = await fetch("/api/practice/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, messages: firstMessages || [], word_id: wordIdParam || undefined }),
    });
    const data = await res.json();
    if (!res.ok || !data.session) throw new Error("Failed to create session");
    const session = data.session;
    setSessions(prev => [session, ...prev]);
    setActiveSessionId(session.id);
    trackEvent("practice_session_start", { has_word_context: !!wordParam });
    return session.id;
  }, [wordParam, wordIdParam]);
  useEffect(() => { createSessionRef.current = createSession; }, [createSession]);

  // ── Stream a reply from /api/practice, updating the last assistant message
  //    as chunks arrive (produces the ChatGPT-style typing effect) ────────────
  const streamReply = useCallback(async (requestMessages, extra) => {
    const res = await fetch("/api/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: requestMessages, word: wordParam || undefined, ...extra }),
    });
    if (!res.ok || !res.body) throw new Error("Stream failed");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let firstChunk = true;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (!chunk) continue;
      if (firstChunk) { setIsThinking(false); firstChunk = false; }
      full += chunk;
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", content: full };
        return next;
      });
    }

    return full;
  }, [wordParam]);

  // ── Auto-generate a session title from the first exchange (fire-and-forget) ─
  const generateTitle = useCallback(async (sessionId, firstExchange) => {
    if (!sessionId) return;
    try {
      const res = await fetch(`/api/practice/sessions/${sessionId}/title`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: firstExchange }),
      });
      const data = await res.json();
      if (data.session?.title) {
        setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, title: data.session.title } : s)));
      }
    } catch {
      // non-critical — session keeps its placeholder title
    }
  }, []);

  // ── Send message ───────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (userText, currentMessages, sessionId) => {
    const newMessages = [...currentMessages, { role: "user", content: userText }];
    const withPlaceholder = [...newMessages, { role: "assistant", content: "" }];
    setMessages(withPlaceholder);
    setIsThinking(true);

    try {
      const fullReply = await streamReply(newMessages);
      if (!fullReply) throw new Error("No reply");

      const withReply = [...newMessages, { role: "assistant", content: fullReply }];
      setMessages(withReply);
      setIsThinking(false);
      saveMessages(withReply, sessionId);

      // Auto-title the session right after the user's first real message
      // (currentMessages here is just [kickoff, autoGreeting] from startSession
      // for word-tied chats, or [] for a fresh blank-composer chat).
      if (currentMessages.length <= 2) {
        generateTitle(sessionId, newMessages);
      }

      if (voiceModeRef.current) {
        setIsSpeaking(true);
        await speakText(fullReply, accentRef.current);
        setIsSpeaking(false);
      }

      return withReply;
    } catch {
      setIsThinking(false);
      setIsSpeaking(false);
      setError("Có lỗi xảy ra. Thử lại nhé!");
      return currentMessages;
    }
  }, [saveMessages, streamReply, generateTitle]);

  // ── Send typed text message ────────────────────────────────────────────────
  // If there's no session yet (blank ChatGPT-style composer), create one first
  // using the user's own first message — no fake kickoff line.
  const sendTextMessage = useCallback(async () => {
    const text = textInput.trim();
    if (!text || isThinking || isSpeaking) return;
    setTextInput("");

    let sessionId = activeSessionIdRef.current;
    const currentMessages = messagesRef.current;

    if (!sessionId) {
      setSessionState("active");
      // Persist whatever's already on screen (e.g. a word-explainer greeting
      // from startSession) as the session's starting history.
      try {
        sessionId = await createSession(currentMessages);
      } catch {
        setError("Có lỗi xảy ra. Thử lại nhé!");
        return;
      }
    }

    sendMessage(text, currentMessages, sessionId).then((updated) => setMessages(updated));
  }, [textInput, isThinking, isSpeaking, sendMessage, createSession]);

  // ── Start new session (word-focused only) ──────────────────────────────────
  // Shows Alex's opening reply about the word right away, but does NOT create
  // a DB session yet — that only happens once the user sends a real message
  // of their own (in sendTextMessage / VAD), so just viewing the greeting and
  // leaving doesn't leave a junk conversation behind.
  const startSession = useCallback(async () => {
    setSessionState("connecting");
    setError(null);
    setIsThinking(true);

    const kickoff = `Can you teach me the word "${wordParam}"? Please explain what it means, give me an example sentence, and share a common idiom or collocation with it if there is one.`;
    const kickoffMessages = [{ role: "user", content: kickoff }];
    setMessages([...kickoffMessages, { role: "assistant", content: "" }]);

    try {
      const greeting = await streamReply(kickoffMessages, { vocabularyContext: true }) ||
        "Hey! I'm Alex, your English teacher. Great to meet you! What would you like to talk about today?";

      const initMessages = [
        { role: "user", content: kickoff },
        { role: "assistant", content: greeting },
      ];
      setMessages(initMessages);
      setIsThinking(false);
      setSessionState("active");
      // Intentionally no createSession() here — see comment above.
    } catch {
      setIsThinking(false);
      setSessionState("idle");
      setError("Không thể kết nối. Thử lại nhé!");
    }
  }, [wordParam, streamReply]);

  // ── Auto-start only when arriving with a specific word to discuss (from
  //    "Học từ mới") — a deliberate action, so it's fine to kick off right away.
  //    Arriving at /practice directly shows a blank composer instead, like
  //    ChatGPT, and waits for the user's first message. ─────────────────────
  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (wordParam && !autoStartedRef.current && sessionState === "idle" && !sessionsLoading) {
      autoStartedRef.current = true;
      startSession();
    }
  }, [wordParam, sessionState, sessionsLoading, startSession]);

  // ── STT: convert audio blob → text via Web Speech API ─────────────────────
  const transcribeAudio = useCallback((audioFloat32) => {
    return new Promise((resolve) => {
      if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
        resolve(""); return;
      }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SR();
      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      // Convert float32 PCM → WAV blob → play back into recognition
      // Since Web Speech API can't accept blobs directly, we use a short
      // continuous session trick: start recognition right when speech starts.
      // The VAD already detected speech; we just need the text.
      let result = "";
      recognition.onresult = (e) => {
        result = Array.from(e.results).map(r => r[0].transcript).join(" ").trim();
      };
      recognition.onend = () => resolve(result);
      recognition.onerror = () => resolve(result);
      try { recognition.start(); setTimeout(() => recognition.stop(), 200); } catch { resolve(""); }
    });
  }, []);

  // ── VAD: init once per session ─────────────────────────────────────────────
  const startVAD = useCallback(async () => {
    try {
      const { MicVAD } = await import("@ricky0123/vad-web");

      const vad = await MicVAD.new({
        workletURL: "/vad.worklet.bundle.min.js",
        modelURL: "/silero_vad_v5.onnx",
        ortConfig: (ort) => {
          ort.env.wasm.wasmPaths = "/";
          ort.env.wasm.numThreads = 1;
        },
        positiveSpeechThreshold: 0.6,
        negativeSpeechThreshold: 0.4,
        minSpeechFrames: 4,
        preSpeechPadFrames: 10,
        redemptionFrames: 8,

        onSpeechStart: () => {
          // Don't listen while Alex is speaking or AI is thinking
          if (isSpeakingRef.current || isThinkingRef.current) return;
          setIsUserTalking(true);
          setTranscript("");

          // Start Web Speech API in parallel to capture text
          if (("webkitSpeechRecognition" in window) || ("SpeechRecognition" in window)) {
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            const rec = new SR();
            rec.lang = "en-US";
            rec.continuous = true;
            rec.interimResults = true;
            let accumulated = "";

            rec.onresult = (e) => {
              let final = "", interim = "";
              for (const r of e.results) {
                if (r.isFinal) final += r[0].transcript;
                else interim += r[0].transcript;
              }
              accumulated = final;
              setTranscript((final + " " + interim).trim());
              recognitionRef.current._accumulated = accumulated;
            };
            rec.onerror = () => {};
            rec.onend = () => {};
            rec.start();
            recognitionRef.current = rec;
          }
        },

        onSpeechEnd: () => {
          if (isSpeakingRef.current || isThinkingRef.current) {
            setIsUserTalking(false);
            setTranscript("");
            if (recognitionRef.current) {
              try { recognitionRef.current.stop(); } catch {}
              recognitionRef.current = null;
            }
            return;
          }

          setIsUserTalking(false);

          // Stop STT and get accumulated text
          const rec = recognitionRef.current;
          if (rec) {
            try { rec.stop(); } catch {}
            recognitionRef.current = null;
          }

          // Small delay to let final STT result come in
          setTimeout(async () => {
            const text = rec?._accumulated?.trim() || "";
            setTranscript("");
            if (text) {
              const currentMessages = messagesRef.current;
              let sessionId = activeSessionIdRef.current;
              if (!sessionId) {
                try {
                  sessionId = await createSessionRef.current(currentMessages);
                } catch {
                  setError("Có lỗi xảy ra. Thử lại nhé!");
                  return;
                }
              }
              sendMessage(text, currentMessages, sessionId).then(updated => setMessages(updated));
            }
          }, 300);
        },

        onVADMisfire: () => {
          setIsUserTalking(false);
          setTranscript("");
          if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch {}
            recognitionRef.current = null;
          }
        },
      });

      vadRef.current = vad;
      vad.start();
      setIsListening(true);
      setVadReady(true);
      setError(null);
    } catch (err) {
      setError("Không thể bật mic: " + (err.message || "unknown error"));
      setIsListening(false);
    }
  }, [sendMessage]);

  const stopVAD = useCallback(() => {
    if (vadRef.current) {
      try { vadRef.current.destroy(); } catch {}
      vadRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setIsUserTalking(false);
    setTranscript("");
    setVadReady(false);
  }, []);

  // Explicit mic-icon toggle — the only way voice mode turns on/off. Does not
  // touch messages or sessionState; the conversation just keeps going.
  const toggleVoiceMode = useCallback(() => {
    if (voiceMode) {
      stopVAD();
      setVoiceMode(false);
    } else {
      setVoiceMode(true);
      startVAD();
    }
  }, [voiceMode, startVAD, stopVAD]);

  // Stop the mic if the user navigates away or closes the tab while active.
  useEffect(() => {
    return () => {
      if (vadRef.current) { try { vadRef.current.destroy(); } catch {} vadRef.current = null; }
      if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch {} recognitionRef.current = null; }
    };
  }, []);

  // ── Session CRUD ───────────────────────────────────────────────────────────
  const handleDelete = useCallback(async (id) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    if (activeSessionId === id) {
      setActiveSessionId(null);
      setMessages([]);
      setSessionState("idle");
    }
    await fetch(`/api/practice/sessions/${id}`, { method: "DELETE" });
  }, [activeSessionId]);

  const handleRename = useCallback(async (id, title) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, title } : s));
    await fetch(`/api/practice/sessions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  }, []);

  const handleNew = useCallback(() => {
    if (vadRef.current) { try { vadRef.current.destroy(); } catch {} vadRef.current = null; }
    if (recognitionRef.current) { try { recognitionRef.current.stop(); } catch {} recognitionRef.current = null; }
    setActiveSessionId(null);
    setMessages([]);
    setSessionState("idle");
    setVoiceMode(false);
    setError(null);
    setIsListening(false);
    setIsSpeaking(false);
    setSidebarOpen(false);
    autoStartedRef.current = false; // allow the idle→active auto-start effect to fire again
  }, []);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "var(--cream)" }}>
      {/* Sidebar */}
      <Sidebar
        sessions={sessions}
        activeId={activeSessionId}
        onSelect={selectSession}
        onNew={handleNew}
        onDelete={handleDelete}
        onRename={handleRename}
        loading={sessionsLoading}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(v => !v)}
      />

      {/* Main panel */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b flex-shrink-0" style={{ background: "var(--card-bg)", borderColor: "var(--divider)" }}>
          {/* Back button — always visible (not just md:) so there's a way to
              leave /practice on mobile; previously it was hidden below md:
              with only the hamburger shown, which opens the session sidebar
              but has no exit from the page itself. */}
          <button
            onClick={() => { if (typeof window !== "undefined" && window.history.length > 1) router.back(); else router.push("/"); }}
            className="no-min-h w-8 h-8 rounded-xl flex items-center justify-center transition-all active:scale-90"
            style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
          >
            <ArrowLeft size={16} />
          </button>
          <button
            onClick={() => setSidebarOpen(v => !v)}
            className="no-min-h w-8 h-8 rounded-xl flex items-center justify-center transition-all active:scale-90 md:hidden"
            style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}
          >
            <Menu size={16} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-sm truncate" style={{ color: "var(--ink)" }}>
              {sessions.find(s => s.id === activeSessionId)?.title || "Luyện nói với Alex"}
            </div>
            <div className="text-[11px]" style={{ color: "var(--ink-soft)" }}>Native American English Teacher</div>
          </div>
          <div className="flex items-center gap-2">
            {isSaving && <Loader2 size={12} className="animate-spin" style={{ color: "var(--ink-soft)" }} />}
            {/* Accent picker — applies to both voice mode auto-speak and per-message playback */}
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ background: "var(--hover-bg)" }}>
              {[{ key: "en-US", label: "US" }, { key: "en-GB", label: "UK" }].map((a) => (
                <button
                  key={a.key}
                  onClick={() => setAccent(a.key)}
                  className="no-min-h px-2 py-1 rounded-md text-[10px] font-bold transition-all"
                  style={{
                    background: accent === a.key ? "var(--electric)" : "transparent",
                    color: accent === a.key ? "var(--on-electric)" : "var(--ink-soft)",
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
            {voiceMode && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs font-medium hidden sm:block" style={{ color: "var(--electric-text)" }}>Voice</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable chat area */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-lg mx-auto w-full px-4 py-6 flex flex-col gap-5">
            {/* Avatar — full treatment only while voice mode is on */}
            {voiceMode ? (
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all duration-200"
                  style={{
                    background: isSpeaking ? "var(--green-subtle)" : "var(--card-bg)",
                    border: `3px solid ${isSpeaking ? "var(--electric)" : "var(--card-border)"}`,
                    boxShadow: isSpeaking ? "0 0 24px rgba(var(--electric-rgb),0.3)" : "0 4px 20px rgba(0,0,0,0.1)",
                    transform: isSpeaking ? "scale(1.05)" : "scale(1)",
                  }}
                >
                  {AVATAR_FRAMES[avatarFrame]}
                </div>
                <div className="text-center">
                  <div className="font-bold text-sm" style={{ color: "var(--ink)" }}>Alex</div>
                  <div className="text-xs" style={{ color: "var(--ink-soft)" }}>
                    {isThinking ? "Đang suy nghĩ..." : isSpeaking ? "Đang nói..." : "Sẵn sàng nghe"}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-2xl mb-1">🧑‍🏫</div>
                <div className="font-bold text-sm" style={{ color: "var(--ink)" }}>Alex</div>
                <div className="text-xs" style={{ color: "var(--ink-soft)" }}>American English Teacher</div>
              </div>
            )}

            {/* Messages */}
            {messages.length > 0 && (
              <div className="flex flex-col gap-3">
                {messages.map((m, i) => {
                  const isLastAssistant = m.role === "assistant" && i === messages.length - 1;
                  const isStreamingThisBubble = isLastAssistant && (isThinking || (!m.content && !isSpeaking));
                  if (m.role === "assistant" && !m.content && isThinking) return null; // dots below cover this
                  return (
                    <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className="max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed"
                        style={m.role === "user"
                          ? { background: "var(--electric)", color: "var(--on-electric)", borderBottomRightRadius: "4px" }
                          : { background: "var(--card-bg)", color: "var(--ink)", borderBottomLeftRadius: "4px", border: "1px solid var(--card-border)" }
                        }
                      >
                        {m.content}
                        {isStreamingThisBubble && m.content && (
                          <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle animate-pulse" style={{ background: "var(--ink-soft)" }} />
                        )}
                        {m.role === "assistant" && m.content && !isStreamingThisBubble && (
                          <button onClick={() => speakText(m.content, accent)} className="ml-2 opacity-40 hover:opacity-100 inline-flex align-middle">
                            <Volume2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {isThinking && (
                  <div className="flex justify-start">
                    <div className="px-4 py-3 rounded-2xl" style={{ background: "var(--card-bg)", border: "1px solid var(--card-border)" }}>
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => (
                          <div key={i} className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ background: "var(--ink-soft)", animationDelay: `${i * 0.15}s` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Transcript */}
            {isListening && (
              <div className="rounded-xl px-4 py-3 text-center text-sm" style={{ background: "var(--green-subtle)", color: "var(--electric-text)", border: "1px solid var(--green-subtle-border)" }}>
                {transcript || "Đang nghe... hãy nói tiếng Anh"}
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="rounded-xl px-4 py-3 text-center text-sm flex items-center justify-between" style={{ background: "var(--error-soft)", color: "var(--error-text)" }}>
                {error}
                <button onClick={() => setError(null)}><X size={14} /></button>
              </div>
            )}
          </div>
        </div>

        {/* Fixed bottom controls — bottom padding adds the iPhone home-indicator
            safe-area inset on top of the base 1.25rem (py-5) instead of replacing
            it, so notched devices get extra clearance without losing the padding
            everyone else already has. */}
        <div
          className="flex-shrink-0 border-t pt-5"
          style={{ background: "var(--card-bg)", borderColor: "var(--divider)", paddingBottom: "max(1.25rem, calc(0.5rem + env(safe-area-inset-bottom)))" }}
        >
          <div className="max-w-lg mx-auto px-4 flex flex-col items-center gap-3">

            {sessionState === "connecting" && (
              <div className="flex items-center gap-2 px-8 py-3.5 rounded-2xl font-bold text-sm" style={{ background: "var(--hover-bg)", color: "var(--ink-soft)" }}>
                <Loader2 size={18} className="animate-spin" /> Đang kết nối...
              </div>
            )}

            {(sessionState === "active" || sessionState === "idle") && (
              <>
                {/* Text input row — always available; mic icon toggles voice mode */}
                <div className="w-full flex items-center gap-2">
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") sendTextMessage(); }}
                    placeholder="Nhắn tin cho Alex..."
                    disabled={isThinking || isSpeaking}
                    className="flex-1 px-4 py-2.5 rounded-2xl text-sm focus:outline-none transition-all disabled:opacity-50"
                    style={{ background: "var(--input-bg)", border: "1.5px solid var(--input-border)", color: "var(--ink)" }}
                    onFocus={(e) => { e.target.style.borderColor = "var(--electric)"; }}
                    onBlur={(e) => { e.target.style.borderColor = "var(--input-border)"; }}
                  />
                  <button
                    onClick={toggleVoiceMode}
                    disabled={sessionState === "idle"}
                    className="no-min-h w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 disabled:opacity-40 flex-shrink-0"
                    style={{
                      background: voiceMode ? "var(--electric)" : "var(--hover-bg)",
                      color: voiceMode ? "var(--on-electric)" : "var(--ink-soft)",
                    }}
                    title={sessionState === "idle" ? "Gửi tin nhắn trước để bật voice" : voiceMode ? "Tắt voice" : "Bật voice"}
                  >
                    {voiceMode ? <Mic size={16} /> : <MicOff size={16} />}
                  </button>
                  <button
                    onClick={sendTextMessage}
                    disabled={!textInput.trim() || isThinking || isSpeaking}
                    className="no-min-h w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 disabled:opacity-40 flex-shrink-0"
                    style={{ background: "var(--electric)", color: "var(--on-electric)" }}
                  >
                    <Send size={16} />
                  </button>
                </div>

                {/* Full voice UI — only while voice mode is on */}
                {voiceMode && (
                  <>
                    <div className="flex items-center gap-5 mt-2">
                      <div className="relative">
                        <button
                          onClick={toggleVoiceMode}
                          className="rounded-full flex items-center justify-center transition-all active:scale-95"
                          style={{
                            width: 72, height: 72,
                            background: isUserTalking ? "var(--electric)" : isListening ? "var(--green-subtle)" : "var(--card-bg)",
                            border: `3px solid ${isUserTalking ? "var(--electric)" : isListening ? "var(--electric)" : "var(--card-border)"}`,
                            boxShadow: isUserTalking ? "0 0 32px rgba(var(--electric-rgb),0.7)" : isListening ? "0 0 20px rgba(var(--electric-rgb),0.3)" : "0 4px 16px rgba(0,0,0,0.15)",
                            color: isListening ? "var(--electric-text)" : "var(--ink-soft)",
                          }}
                        >
                          {isListening ? <Mic size={28} /> : <MicOff size={24} />}
                        </button>
                        {isListening && !isUserTalking && !isSpeaking && !isThinking && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-400 animate-pulse border-2" style={{ borderColor: "var(--card-bg)" }} />
                        )}
                      </div>
                      <button
                        onClick={toggleVoiceMode}
                        className="w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95"
                        style={{ background: "var(--error)", color: "#fff", boxShadow: "0 4px 12px rgba(239,68,68,0.4)" }}
                        title="Tắt voice"
                      >
                        <PhoneOff size={18} />
                      </button>
                    </div>
                    <p className="text-xs text-center" style={{ color: "var(--ink-soft)" }}>
                      {isThinking ? "Alex đang suy nghĩ..." :
                       isSpeaking ? "Alex đang nói..." :
                       isUserTalking ? "Đang nghe bạn nói..." :
                       "Mic đang bật — cứ tự nhiên nói, hoặc gõ tin nhắn"}
                    </p>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
