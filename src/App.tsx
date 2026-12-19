import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Brain,
  Code2,
  Film,
  Image as ImageIcon,
  Layers,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  OctagonAlert,
  Settings,
  Smartphone,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  AuditEntry,
  AvatarState,
  ChatMessage,
  ChatThread,
  DhannoSettings,
  HealthStatus,
  MemoryItem,
  NavSection,
  PaperTrade,
  ProjectGoal,
} from './types/dhanno';
import {
  DEFAULT_SETTINGS,
  DEFAULT_VIRTUAL_CASH,
  INITIAL_GOALS,
  INITIAL_MEMORIES,
  INITIAL_TRADES,
  clearAllLocalData,
  createInitialThread,
  loadAudit,
  loadGoals,
  loadMemories,
  loadPaperCash,
  loadSettings,
  loadThreads,
  loadTrades,
  saveAudit,
  saveGoals,
  saveMemories,
  savePaperCash,
  saveSettings,
  saveThreads,
  saveTrades,
} from './utils/storage';
import { ChatView } from './components/ChatView';
import { VoiceView } from './components/VoiceView';
import { PhotoStudioView } from './components/PhotoStudioView';
import { VideoStudioView } from './components/VideoStudioView';
import { TradingView } from './components/TradingView';
import { PhoneAssistantView } from './components/PhoneAssistantView';
import { CodeStudioView } from './components/CodeStudioView';
import { MemoryProjectsView } from './components/MemoryProjectsView';
import { BlueprintView } from './components/BlueprintView';
import { SettingsView } from './components/SettingsView';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstanceLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'chat', label: 'AI चैट', icon: MessageSquare },
  { id: 'voice', label: 'वॉयस असिस्टेंट', icon: Mic },
  { id: 'photo', label: 'फोटो स्टूडियो', icon: ImageIcon },
  { id: 'video', label: 'वीडियो स्टूडियो', icon: Film },
  { id: 'trading', label: 'पेपर ट्रेडिंग', icon: TrendingUp },
  { id: 'phone', label: 'फोन सहायक', icon: Smartphone },
  { id: 'code', label: 'कोडिंग स्टूडियो', icon: Code2 },
  { id: 'memory', label: 'मेमोरी व लक्ष्य', icon: Brain },
  { id: 'blueprint', label: '190 मॉड्यूल', icon: Layers },
  { id: 'settings', label: 'सेटिंग्स', icon: Settings },
];

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('chat');
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);

  const [settings, setSettings] = useState<DhannoSettings>(() => loadSettings());
  const [threads, setThreads] = useState<ChatThread[]>(() => loadThreads());
  const [activeThreadId, setActiveThreadId] = useState<string>(() => loadThreads()[0]?.id || '');
  const [memories, setMemories] = useState<MemoryItem[]>(() => loadMemories());
  const [goals, setGoals] = useState<ProjectGoal[]>(() => loadGoals());
  const [trades, setTrades] = useState<PaperTrade[]>(() => loadTrades());
  const [paperCash, setPaperCash] = useState<number>(() => loadPaperCash());
  const [audit, setAudit] = useState<AuditEntry[]>(() => loadAudit());

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [stoppedBanner, setStoppedBanner] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as WindowWithSpeech).SpeechRecognition ||
        (window as WindowWithSpeech).webkitSpeechRecognition
    );

  // Sync theme on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist local collections
  useEffect(() => saveThreads(threads), [threads]);
  useEffect(() => saveMemories(memories), [memories]);
  useEffect(() => saveGoals(goals), [goals]);
  useEffect(() => saveTrades(trades), [trades]);
  useEffect(() => savePaperCash(paperCash), [paperCash]);
  useEffect(() => saveAudit(audit), [audit]);

  // Ensure activeThreadId always points to an existing thread
  useEffect(() => {
    if (!threads.some((t) => t.id === activeThreadId) && threads.length > 0) {
      setActiveThreadId(threads[0].id);
    }
  }, [threads, activeThreadId]);

  // Check backend health once on mount
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: HealthStatus) => setHealth(data))
      .catch(() => setHealth(null));
  }, []);

  // Load TTS voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => setAvailableVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const addAudit = useCallback(
    (
      action: string,
      area: string,
      outcome: AuditEntry['outcome'],
      detail?: string,
      permission = 'उपयोगकर्ता सत्र'
    ) => {
      setAudit((prev) => [
        {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          action,
          area,
          permission,
          outcome,
          detail,
        },
        ...prev,
      ]);
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<DhannoSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...patch,
      avatar: patch.avatar ? { ...prev.avatar, ...patch.avatar } : prev.avatar,
      voice: patch.voice ? { ...prev.voice, ...patch.voice } : prev.voice,
    }));
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    (rawText: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !settings.voice.ttsEnabled) {
        return;
      }
      const clean = rawText
        .replace(/```[\s\S]*?```/g, 'कोड ब्लॉक स्क्रीन पर दिखाया गया है।')
        .replace(/[*_`#]/g, '')
        .slice(0, 1200);
      if (!clean.trim()) return;

      stopSpeaking();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.rate = settings.voice.rate;
      utter.pitch = settings.voice.pitch;

      const voices = window.speechSynthesis.getVoices();
      const chosen =
        voices.find((v) => v.name === settings.voice.voiceName) ||
        (settings.language === 'english'
          ? voices.find((v) => v.lang.toLowerCase().startsWith('en-in'))
          : voices.find((v) => v.lang.toLowerCase().startsWith('hi'))) ||
        voices[0];

      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      } else {
        utter.lang = settings.language === 'english' ? 'en-IN' : 'hi-IN';
      }

      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utter);
    },
    [settings.language, settings.voice, stopSpeaking]
  );

  const stopVoiceInput = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const startVoiceInput = useCallback(
    (onResult: (transcript: string) => void) => {
      if (!speechSupported) return;
      stopSpeaking();
      const SpeechCtor =
        (window as WindowWithSpeech).SpeechRecognition ||
        (window as WindowWithSpeech).webkitSpeechRecognition;
      if (!SpeechCtor) return;

      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }

      const rec = new SpeechCtor();
      rec.lang = settings.language === 'english' ? 'en-IN' : 'hi-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        if (transcript.trim()) onResult(transcript.trim());
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    },
    [settings.language, speechSupported, stopSpeaking]
  );

  const handleEmergencyStop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsLoading(false);
    stopVoiceInput();
    try {
      recognitionRef.current?.abort();
    } catch {
      // ignore
    }
    stopSpeaking();
    setStoppedBanner(true);
    addAudit(
      'Emergency Stop दबाया गया — सभी सक्रिय कार्य तुरंत रोके गए',
      'Owner Safety',
      'stopped',
      'AI अनुरोध, TTS और माइक्रोफ़ोन तत्काल बंद किए गए।',
      'Owner Override'
    );
  }, [addAudit, stopSpeaking, stopVoiceInput]);

  const handleCancelRequest = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsLoading(false);
    addAudit('चालू AI अनुरोध रद्द किया गया', 'AI Chat', 'cancelled');
  }, [addAudit]);

  const sendMessage = useCallback(
    async (text: string, reasoningMode: boolean, autoSpeakOverride?: boolean) => {
      const targetId = activeThreadId || threads[0]?.id;
      if (!targetId) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      };

      const existing = threads.find((t) => t.id === targetId);
      const historyForApi = (existing?.messages || []).slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? {
                ...t,
                title:
                  t.messages.length <= 1 ? text.slice(0, 38) : t.title,
                updatedAt: new Date().toISOString(),
                messages: [...t.messages, userMsg],
              }
            : t
        )
      );

      setIsLoading(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            history: historyForApi,
            language: settings.language,
            tone: settings.tone,
            depth: settings.depth,
            reasoningMode,
            userName: settings.userName,
            memories: settings.useMemoryInChat
              ? memories.filter((m) => m.enabled).map((m) => ({ key: m.key, value: m.value }))
              : [],
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'AI उत्तर प्राप्त नहीं हो सका।');

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          workflow: data.workflow || null,
          caveat: data.caveat || '',
          nextActions: data.nextActions || [],
          model: data.model,
        };

        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetId
              ? {
                  ...t,
                  updatedAt: new Date().toISOString(),
                  messages: [...t.messages, assistantMsg],
                }
              : t
          )
        );

        if (autoSpeakOverride || settings.voice.autoSpeakReplies) {
          speakText(data.reply);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: err instanceof Error ? err.message : 'अनुरोध पूरा नहीं हो सका।',
          timestamp: new Date().toISOString(),
          error: true,
        };
        setThreads((prev) =>
          prev.map((t) =>
            t.id === targetId
              ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, errMsg] }
              : t
          )
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsLoading(false);
      }
    },
    [activeThreadId, memories, settings, speakText, threads]
  );

  const avatarState: AvatarState = stoppedBanner
    ? 'stopped'
    : isListening
    ? 'listening'
    : isLoading
    ? 'thinking'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  const lastAssistantReply =
    threads
      .find((t) => t.id === activeThreadId)
      ?.messages.filter((m) => m.role === 'assistant' && !m.error)
      .slice(-1)[0]?.content || '';

  const handleSelectNav = (id: NavSection) => {
    setActiveNav(id);
    setMoreDrawerOpen(false);
  };

  const handleResetAll = () => {
    clearAllLocalData();
    const fresh = createInitialThread();
    setSettings(DEFAULT_SETTINGS);
    setThreads([fresh]);
    setActiveThreadId(fresh.id);
    setMemories(INITIAL_MEMORIES);
    setGoals(INITIAL_GOALS);
    setTrades(INITIAL_TRADES);
    setPaperCash(DEFAULT_VIRTUAL_CASH);
    setAudit([
      {
        id: `aud-reset-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: 'सभी स्थानीय डेटा रीसेट किया गया',
        area: 'Settings',
        permission: 'Owner Override',
        outcome: 'completed',
      },
    ]);
  };

  const mobileTabs: Array<{ id: NavSection | 'more'; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'chat', label: 'चैट', icon: MessageSquare },
    { id: 'voice', label: 'वॉइस', icon: Mic },
    { id: 'photo', label: 'फोटो', icon: ImageIcon },
    { id: 'trading', label: 'ट्रेडिंग', icon: TrendingUp },
    { id: 'more', label: 'अधिक', icon: Menu },
  ];

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeNav);

  return (
    <div className="flex min-h-screen bg-[#f6f7fb] text-[#141724] dark:bg-[#0b0e17] dark:text-[#eef0f8]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#e2e5f0] bg-white lg:flex dark:border-[#232c45] dark:bg-[#0e1320]">
        <div className="flex h-16 items-center border-b border-[#e2e5f0] px-5 dark:border-[#232c45]">
          <span className="font-display text-lg font-bold tracking-tight text-[#141724] dark:text-white whitespace-nowrap shrink-0">
            DHANNO AI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#eeecfc] text-[#4c3bc8] dark:bg-[#8b7cff]/15 dark:text-[#e4dfff]'
                    : 'text-[#454d66] hover:bg-[#f2f4fa] hover:text-[#141724] dark:text-[#a6afc9] dark:hover:bg-[#171f33] dark:hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#e2e5f0] px-4 py-3 text-[11px] leading-relaxed text-[#58607a] dark:border-[#232c45] dark:text-[#8690ab]">
          <div>हिंदी-प्रथम AI सहायक · Web Companion</div>
          <div className="mt-0.5">स्थानीय डेटा · Server Gemini API</div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Bar (Compact 56px mobile, 64px desktop) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#e2e5f0] bg-white/95 px-4 backdrop-blur-md lg:h-16 lg:px-6 dark:border-[#232c45] dark:bg-[#0e1320]/95">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-display text-base font-bold tracking-tight text-[#141724] lg:hidden dark:text-white whitespace-nowrap shrink-0">
              DHANNO AI
            </span>
            <span className="hidden text-sm font-medium text-[#58607a] lg:inline dark:text-[#a6afc9] whitespace-nowrap truncate">
              {activeNavMeta?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              title={settings.theme === 'dark' ? 'लाइट थीम' : 'डार्क थीम'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e2e5f0] text-[#454d66] hover:bg-[#eef0f6] dark:border-[#232c45] dark:text-[#cfd5e8] dark:hover:bg-[#192034]"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={handleEmergencyStop}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
            >
              <OctagonAlert className="h-4 w-4 shrink-0" />
              <span>Emergency Stop</span>
            </button>
          </div>
        </header>

        {/* Active View */}
        <main className="min-w-0 flex-1">
          {activeNav === 'chat' && (
            <ChatView
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={setActiveThreadId}
              onCreateThread={() => {
                const fresh = createInitialThread();
                setThreads((prev) => [fresh, ...prev]);
                setActiveThreadId(fresh.id);
              }}
              onRenameThread={(id, title) =>
                setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, title } : t)))
              }
              onToggleArchive={(id) =>
                setThreads((prev) =>
                  prev.map((t) => (t.id === id ? { ...t, archived: !t.archived } : t))
                )
              }
              onDeleteThread={(id) => {
                setThreads((prev) => {
                  const next = prev.filter((t) => t.id !== id);
                  return next.length > 0 ? next : [createInitialThread()];
                });
              }}
              onSendMessage={(text, rm) => sendMessage(text, rm)}
              onCancelRequest={handleCancelRequest}
              isLoading={isLoading}
              settings={settings}
              onUpdateSettings={updateSettings}
              memories={memories}
              avatarState={avatarState}
              onSpeakText={speakText}
              onStopSpeaking={stopSpeaking}
              isSpeaking={isSpeaking}
              speechSupported={speechSupported}
              isListening={isListening}
              onStartVoiceInput={startVoiceInput}
              onStopVoiceInput={stopVoiceInput}
              stoppedBanner={stoppedBanner}
              onClearStoppedBanner={() => setStoppedBanner(false)}
            />
          )}

          {activeNav === 'voice' && (
            <VoiceView
              settings={settings}
              onUpdateSettings={updateSettings}
              avatarState={avatarState}
              isLoading={isLoading}
              isListening={isListening}
              isSpeaking={isSpeaking}
              speechSupported={speechSupported}
              availableVoices={availableVoices}
              lastReply={lastAssistantReply}
              onStartVoiceTurn={(cb) => startVoiceInput(cb)}
              onStopVoiceInput={stopVoiceInput}
              onSendVoiceMessage={(text) => {
                if (stoppedBanner) setStoppedBanner(false);
                return sendMessage(text, false, true);
              }}
              onSpeakText={speakText}
              onStopSpeaking={stopSpeaking}
            />
          )}

          {activeNav === 'photo' && (
            <PhotoStudioView
              language={settings.language}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}

          {activeNav === 'video' && (
            <VideoStudioView
              language={settings.language}
              onSpeakText={speakText}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}

          {activeNav === 'trading' && (
            <TradingView
              trades={trades}
              cash={paperCash}
              language={settings.language}
              onAddTrade={(trade, cost) => {
                setTrades((prev) => [trade, ...prev]);
                setPaperCash((c) => Math.max(0, Math.round((c - cost) * 100) / 100));
              }}
              onUpdateTradePrice={(id, newPrice) =>
                setTrades((prev) =>
                  prev.map((t) => (t.id === id ? { ...t, currentPrice: newPrice } : t))
                )
              }
              onCloseTrade={(id) => {
                const target = trades.find((t) => t.id === id);
                if (!target || target.status === 'CLOSED') return;
                const pnl =
                  (target.direction === 'BUY'
                    ? target.currentPrice - target.entryPrice
                    : target.entryPrice - target.currentPrice) * target.quantity;
                const returnedCapital = target.entryPrice * target.quantity + pnl;
                setTrades((prev) =>
                  prev.map((t) =>
                    t.id === id
                      ? {
                          ...t,
                          status: 'CLOSED',
                          realizedPnl: Math.round(pnl * 100) / 100,
                          closedAt: new Date().toISOString(),
                        }
                      : t
                  )
                );
                setPaperCash((c) => Math.max(0, Math.round((c + returnedCapital) * 100) / 100));
              }}
              onResetAccount={() => {
                setTrades(INITIAL_TRADES);
                setPaperCash(DEFAULT_VIRTUAL_CASH);
              }}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}

          {activeNav === 'phone' && (
            <PhoneAssistantView
              language={settings.language}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}

          {activeNav === 'code' && (
            <CodeStudioView
              language={settings.language}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}

          {activeNav === 'memory' && (
            <MemoryProjectsView
              memories={memories}
              onAddMemory={(item) => {
                setMemories((prev) => [
                  { ...item, id: `mem-${Date.now()}`, updatedAt: new Date().toISOString() },
                  ...prev,
                ]);
                addAudit(`नई मेमोरी जोड़ी: ${item.key}`, 'Memory', 'completed');
              }}
              onToggleMemory={(id) =>
                setMemories((prev) =>
                  prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m))
                )
              }
              onDeleteMemory={(id) => {
                setMemories((prev) => prev.filter((m) => m.id !== id));
                addAudit('एक मेमोरी प्रविष्टि हटाई गई', 'Memory', 'completed');
              }}
              goals={goals}
              onAddGoal={(g) =>
                setGoals((prev) => [
                  { ...g, id: `goal-${Date.now()}`, updatedAt: new Date().toISOString() },
                  ...prev,
                ])
              }
              onUpdateGoalProgress={(id, progress) =>
                setGoals((prev) =>
                  prev.map((g) =>
                    g.id === id
                      ? {
                          ...g,
                          progress,
                          status: progress >= 100 ? 'done' : 'active',
                          updatedAt: new Date().toISOString(),
                        }
                      : g
                  )
                )
              }
              onDeleteGoal={(id) => setGoals((prev) => prev.filter((g) => g.id !== id))}
              audit={audit}
              onClearAudit={() => setAudit([])}
            />
          )}

          {activeNav === 'blueprint' && <BlueprintView />}

          {activeNav === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={updateSettings}
              avatarState={avatarState}
              health={health}
              onResetAllData={handleResetAll}
              onLogAudit={(action, area, outcome, detail) =>
                addAudit(action, area, outcome, detail)
              }
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (5 Tabs, Compact Thumb Zone) */}
      <nav className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 items-center border-t border-[#e2e5f0] bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-[#232c45] dark:bg-[#0e1320]/95">
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isMore = tab.id === 'more';
          const isActive = isMore ? moreDrawerOpen : activeNav === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                isMore ? setMoreDrawerOpen((v) => !v) : handleSelectNav(tab.id as NavSection)
              }
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#6250e0] dark:text-[#a89bff]'
                  : 'text-[#58607a] dark:text-[#9aa3bd]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile "More" Bottom Sheet Drawer */}
      {moreDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreDrawerOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-[#e2e5f0] bg-white p-5 pb-8 dark:border-[#232c45] dark:bg-[#121726]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-semibold text-[#141724] dark:text-white">
                सभी DHANNO मॉड्यूल
              </span>
              <button
                type="button"
                onClick={() => setMoreDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#eef0f6] dark:hover:bg-[#192034]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((i) =>
                ['video', 'phone', 'code', 'memory', 'blueprint', 'settings'].includes(i.id)
              ).map((item) => {
                const Icon = item.icon;
                const selected = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 text-sm font-medium ${
                      selected
                        ? 'border-[#6250e0] bg-[#eeecfc] text-[#4c3bc8] dark:border-[#8b7cff] dark:bg-[#8b7cff]/15 dark:text-[#dcd6ff]'
                        : 'border-[#e2e5f0] text-[#1a1f36] dark:border-[#232c45] dark:text-[#dce1f0]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
