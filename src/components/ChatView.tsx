import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Mic,
  MicOff,
  Pencil,
  Plus,
  Search,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AvatarState,
  ChatMessage,
  ChatThread,
  DhannoSettings,
  MemoryItem,
} from '../types/dhanno';
import { formatTimeShort } from '../utils/storage';
import { DhannoAvatar } from './DhannoAvatar';
import { RichText } from './RichText';

interface ChatViewProps {
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onCreateThread: () => void;
  onRenameThread: (id: string, title: string) => void;
  onToggleArchive: (id: string) => void;
  onDeleteThread: (id: string) => void;
  onSendMessage: (text: string, reasoningMode: boolean) => Promise<void>;
  onCancelRequest: () => void;
  isLoading: boolean;
  settings: DhannoSettings;
  onUpdateSettings: (patch: Partial<DhannoSettings>) => void;
  memories: MemoryItem[];
  avatarState: AvatarState;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  isSpeaking: boolean;
  speechSupported: boolean;
  isListening: boolean;
  onStartVoiceInput: (onResult: (transcript: string) => void) => void;
  onStopVoiceInput: () => void;
  stoppedBanner: boolean;
  onClearStoppedBanner: () => void;
}

const STARTER_PROMPTS = [
  'आज के मेरे काम की एक साफ़ योजना बनाओ',
  'Kotlin और Jetpack Compose में DHANNO AI का फोल्डर स्ट्रक्चर समझाओ',
  '₹1,00,000 कैपिटल पर 1% रिस्क नियम क्या होता है?',
  'मुझे एक ईमानदार और समझदार दोस्त की तरह सलाह दो',
];

const WORKFLOW_STEPS: Array<{ key: keyof NonNullable<ChatMessage['workflow']>; label: string }> = [
  { key: 'understand', label: '1. समझना (Understand)' },
  { key: 'plan', label: '2. योजना (Plan)' },
  { key: 'research', label: '3. जाँच/शोध (Research)' },
  { key: 'execute', label: '4. निष्पादन (Execute)' },
  { key: 'verify', label: '5. सत्यापन (Verify)' },
  { key: 'report', label: '6. रिपोर्ट (Report)' },
];

export const ChatView: React.FC<ChatViewProps> = ({
  threads,
  activeThreadId,
  onSelectThread,
  onCreateThread,
  onRenameThread,
  onToggleArchive,
  onDeleteThread,
  onSendMessage,
  onCancelRequest,
  isLoading,
  settings,
  onUpdateSettings,
  memories,
  avatarState,
  onSpeakText,
  onStopSpeaking,
  isSpeaking,
  speechSupported,
  isListening,
  onStartVoiceInput,
  onStopVoiceInput,
  stoppedBanner,
  onClearStoppedBanner,
}) => {
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showThreadsDrawer, setShowThreadsDrawer] = useState(false);
  const [reasoningMode, setReasoningMode] = useState(settings.reasoningModeDefault);
  const [openWorkflows, setOpenWorkflows] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const endRef = useRef<HTMLDivElement>(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0],
    [threads, activeThreadId]
  );

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads
      .filter((t) => t.archived === showArchived)
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [threads, search, showArchived]);

  const activeMemoriesCount = useMemo(() => memories.filter((m) => m.enabled).length, [memories]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeThread?.messages.length, isLoading]);

  const submit = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || isLoading) return;
    if (stoppedBanner) onClearStoppedBanner();
    setInput('');
    await onSendMessage(text, reasoningMode);
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const toggleWorkflow = (id: string) => {
    setOpenWorkflows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleMic = () => {
    if (isListening) {
      onStopVoiceInput();
      return;
    }
    onStartVoiceInput((transcript) => {
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    });
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] flex-col overflow-hidden lg:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#e2e5f0] bg-[#fbfcfe] dark:border-[#232c45] dark:bg-[#0e1320] xl:flex">
        <div className="border-b border-[#e2e5f0] p-3 dark:border-[#232c45]">
          <button
            type="button"
            onClick={onCreateThread}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-[#6250e0] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#5240cf] dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8] whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>नई बातचीत</span>
          </button>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#737c96]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="चैट खोजें..."
              className="w-full rounded-lg border border-[#e2e5f0] bg-white py-1.5 pr-2.5 pl-8 text-xs text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#141b2d] dark:text-[#eef0f8] dark:focus:border-[#8b7cff]"
            />
          </div>

          <div className="mt-2 flex items-center gap-1 rounded-lg bg-[#eef0f6] p-0.5 dark:bg-[#161e31]">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                !showArchived
                  ? 'bg-white text-[#141724] shadow-xs dark:bg-[#232d48] dark:text-white'
                  : 'text-[#58607a] hover:text-[#141724] dark:text-[#9aa3bd] dark:hover:text-white'
              }`}
            >
              सक्रिय
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`flex-1 rounded-md py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                showArchived
                  ? 'bg-white text-[#141724] shadow-xs dark:bg-[#232d48] dark:text-white'
                  : 'text-[#58607a] hover:text-[#141724] dark:text-[#9aa3bd] dark:hover:text-white'
              }`}
            >
              संग्रहित
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredThreads.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#58607a] dark:text-[#9aa3bd]">
              कोई बातचीत नहीं मिली।
            </div>
          ) : (
            filteredThreads.map((t) => {
              const selected = t.id === activeThread?.id;
              return (
                <div
                  key={t.id}
                  className={`group rounded-lg p-2 transition-colors ${
                    selected
                      ? 'bg-[#eeecfc] text-[#3f31b8] dark:bg-[#8b7cff]/15 dark:text-[#e4dfff]'
                      : 'text-[#282e42] hover:bg-[#eef0f6] dark:text-[#cfd5e8] dark:hover:bg-[#171f33]'
                  }`}
                >
                  {editingThreadId === t.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editingTitle.trim()) onRenameThread(t.id, editingTitle.trim());
                        setEditingThreadId(null);
                      }}
                      className="flex gap-1"
                    >
                      <input
                        autoFocus
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onBlur={() => {
                          if (editingTitle.trim()) onRenameThread(t.id, editingTitle.trim());
                          setEditingThreadId(null);
                        }}
                        className="w-full rounded border border-[#6250e0] bg-white px-2 py-0.5 text-xs text-[#141724] outline-none dark:bg-[#0b0e17] dark:text-white"
                      />
                    </form>
                  ) : (
                    <div className="flex items-start justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectThread(t.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-medium">{t.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#58607a] dark:text-[#8d96b2] tabular-nums">
                          {t.messages.length} संदेश · {formatTimeShort(t.updatedAt)}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          title="नाम बदलें"
                          onClick={() => {
                            setEditingThreadId(t.id);
                            setEditingTitle(t.title);
                          }}
                          className="rounded p-1 hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title={t.archived ? 'वापस सक्रिय करें' : 'संग्रहित करें'}
                          onClick={() => onToggleArchive(t.id)}
                          className="rounded p-1 hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <Archive className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="हटाएँ"
                          onClick={() => onDeleteThread(t.id)}
                          className="rounded p-1 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col bg-[#f6f7fb] dark:bg-[#0b0e17]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e5f0] bg-white px-4 py-2.5 dark:border-[#232c45] dark:bg-[#101524]">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowThreadsDrawer((v) => !v)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#e2e5f0] px-2.5 text-xs font-medium text-[#141724] hover:bg-[#eef0f6] xl:hidden dark:border-[#232c45] dark:text-[#eef0f8] dark:hover:bg-[#192034] whitespace-nowrap shrink-0"
            >
              <span>इतिहास ({threads.length})</span>
            </button>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-semibold text-[#141724] dark:text-white">
                {activeThread?.title}
              </h2>
              <p className="text-[11px] text-[#58607a] dark:text-[#9aa3bd] whitespace-nowrap truncate">
                {settings.language === 'hindi' ? 'हिंदी-प्रथम' : settings.language === 'hinglish' ? 'Hinglish' : 'English'} ·{' '}
                {settings.useMemoryInChat ? `${activeMemoriesCount} मेमोरी सक्रिय` : 'मेमोरी बंद'} · Gemini Live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCreateThread}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#e2e5f0] px-2.5 text-xs font-medium text-[#141724] hover:bg-[#eef0f6] xl:hidden dark:border-[#232c45] dark:text-[#eef0f8] dark:hover:bg-[#192034] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>नई चैट</span>
            </button>

            <button
              type="button"
              onClick={() => setReasoningMode((v) => !v)}
              className={`inline-flex min-h-[36px] items-center rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                reasoningMode
                  ? 'border-[#6250e0] bg-[#eeecfc] text-[#4c3bc8] dark:border-[#8b7cff] dark:bg-[#8b7cff]/15 dark:text-[#dcd6ff]'
                  : 'border-[#e2e5f0] text-[#58607a] hover:bg-[#eef0f6] dark:border-[#232c45] dark:text-[#9aa3bd] dark:hover:bg-[#192034]'
              }`}
            >
              6-Step तर्क: {reasoningMode ? 'चालू' : 'बंद'}
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  depth: settings.depth === 'detailed' ? 'simple' : 'detailed',
                })
              }
              className="hidden min-h-[36px] items-center rounded-lg border border-[#e2e5f0] px-2.5 text-xs font-medium text-[#58607a] hover:bg-[#eef0f6] sm:inline-flex dark:border-[#232c45] dark:text-[#9aa3bd] dark:hover:bg-[#192034] whitespace-nowrap shrink-0"
            >
              उत्तर: {settings.depth === 'detailed' ? 'विस्तृत' : 'सरल'}
            </button>
          </div>
        </div>

        {showThreadsDrawer && (
          <div className="border-b border-[#e2e5f0] bg-white p-3 xl:hidden dark:border-[#232c45] dark:bg-[#111728]">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#58607a] dark:text-[#9aa3bd]">
              <span>सहेजी गई बातचीत</span>
              <button
                type="button"
                onClick={() => setShowThreadsDrawer(false)}
                className="text-[#6250e0] dark:text-[#8b7cff]"
              >
                बंद करें
              </button>
            </div>
            <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
              {threads.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectThread(t.id);
                      setShowThreadsDrawer(false);
                    }}
                    className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-xs font-medium truncate ${
                      t.id === activeThread?.id
                        ? 'bg-[#eeecfc] text-[#4c3bc8] dark:bg-[#8b7cff]/15 dark:text-[#dcd6ff]'
                        : 'hover:bg-[#eef0f6] dark:hover:bg-[#192034]'
                    }`}
                  >
                    {t.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteThread(t.id)}
                    className="rounded p-1.5 text-red-500 hover:bg-red-500/10"
                    title="हटाएँ"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {stoppedBanner && (
          <div className="flex items-center justify-between gap-3 border-b border-red-300 bg-red-50 px-4 py-2 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/50 dark:text-red-200">
            <span>Emergency Stop सक्रिय किया गया — सभी चालू AI अनुरोध और आवाज़ तुरंत रोके गए।</span>
            <button
              type="button"
              onClick={onClearStoppedBanner}
              className="rounded border border-red-400/50 px-2 py-0.5 font-medium hover:bg-red-100 dark:hover:bg-red-900/40 whitespace-nowrap"
            >
              फिर से शुरू करें
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 pb-24 lg:pb-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {activeThread?.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const wfOpen = Boolean(openWorkflows[msg.id]);

              return (
                <article
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[11px] text-[#58607a] dark:text-[#8e97b2]">
                    <span className="font-medium text-[#141724] dark:text-[#cfd5e8]">
                      {isUser ? settings.userName : 'DHANNO AI'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatTimeShort(msg.timestamp)}</span>
                    {!isUser && msg.model && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.model}</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'bg-[#6250e0] text-white dark:bg-[#5c4ad8]'
                        : msg.error
                        ? 'border border-red-300 bg-red-50 text-red-900 dark:border-red-500/40 dark:bg-red-950/35 dark:text-red-100'
                        : 'border border-[#e2e5f0] bg-white text-[#1a1f36] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#e7eaf5]'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <RichText text={msg.content} />
                    )}

                    {!isUser && msg.caveat && (
                      <div className="mt-3 rounded-xl border border-amber-300/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                        <span className="font-semibold">ध्यान देने योग्य सीमा: </span>
                        {msg.caveat}
                      </div>
                    )}

                    {!isUser && msg.workflow && (
                      <div className="mt-3 border-t border-[#e2e5f0] pt-2.5 dark:border-[#232c45]">
                        <button
                          type="button"
                          onClick={() => toggleWorkflow(msg.id)}
                          className="flex w-full items-center justify-between text-xs font-medium text-[#5240cf] hover:opacity-85 dark:text-[#b4a9ff]"
                        >
                          <span>6-Step कार्य प्रवाह (UNDERSTAND → REPORT)</span>
                          {wfOpen ? (
                            <ChevronUp className="h-4 w-4 shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 shrink-0" />
                          )}
                        </button>

                        {wfOpen && (
                          <div className="mt-2.5 space-y-2 rounded-xl bg-[#f6f7fb] p-3 text-xs dark:bg-[#0d111d]">
                            {WORKFLOW_STEPS.map((st) => (
                              <div key={st.key} className="leading-relaxed">
                                <span className="font-semibold text-[#141724] dark:text-white">
                                  {st.label}:{' '}
                                </span>
                                <span className="text-[#454d66] dark:text-[#b8c0d9]">
                                  {msg.workflow?.[st.key]}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {!isUser && msg.nextActions && msg.nextActions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#e2e5f0] pt-2.5 dark:border-[#232c45]">
                        {msg.nextActions.map((act, i) => (
                          <button
                            key={i}
                            type="button"
                            disabled={isLoading}
                            onClick={() => submit(act)}
                            className="rounded-lg border border-[#d8dcef] bg-[#f6f7fb] px-2.5 py-1 text-left text-xs text-[#282e42] transition-colors hover:border-[#6250e0] hover:text-[#4c3bc8] dark:border-[#2a3553] dark:bg-[#171f33] dark:text-[#d5dbee] dark:hover:border-[#8b7cff]"
                          >
                            {act}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isUser && !msg.error && (
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-[#58607a] dark:text-[#8e97b2]">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#eef0f6] dark:hover:bg-[#192034]"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedId === msg.id ? 'कॉपी हुआ' : 'कॉपी'}</span>
                      </button>

                      {settings.voice.ttsEnabled && (
                        <button
                          type="button"
                          onClick={() =>
                            isSpeaking ? onStopSpeaking() : onSpeakText(msg.content)
                          }
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-[#eef0f6] dark:hover:bg-[#192034]"
                        >
                          {isSpeaking ? (
                            <VolumeX className="h-3.5 w-3.5" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" />
                          )}
                          <span>{isSpeaking ? 'रोकें' : 'सुनें'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}

            {activeThread && activeThread.messages.length <= 1 && !isLoading && (
              <div className="pt-2">
                <p className="mb-2 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                  जल्दी शुरुआत के लिए चुनें:
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => submit(p)}
                      className="rounded-xl border border-[#e2e5f0] bg-white px-3.5 py-2.5 text-left text-sm text-[#1a1f36] transition-colors hover:border-[#6250e0] hover:bg-[#f9f8ff] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#dce1f0] dark:hover:border-[#8b7cff] dark:hover:bg-[#182036]"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex items-start">
                <div className="rounded-2xl border border-[#e2e5f0] bg-white px-4 py-3 text-sm text-[#58607a] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#b4bdd6]">
                  {reasoningMode
                    ? 'DHANNO AI 6-Step तर्क से सोच रही है...'
                    : 'DHANNO AI उत्तर तैयार कर रही है...'}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>

        <div className="border-t border-[#e2e5f0] bg-white px-3 py-3 pb-20 lg:pb-3 dark:border-[#232c45] dark:bg-[#101524]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="mx-auto flex max-w-3xl items-end gap-2"
          >
            {speechSupported && (
              <button
                type="button"
                onClick={handleMic}
                title={isListening ? 'माइक्रोफ़ोन बंद करें' : 'बोलकर लिखें'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isListening
                    ? 'border-red-500 bg-red-600 text-white'
                    : 'border-[#e2e5f0] bg-[#f6f7fb] text-[#141724] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#161e31] dark:text-[#eef0f8] dark:hover:bg-[#1f2942]'
                }`}
              >
                {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>
            )}

            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder={
                isListening
                  ? 'सुन रही हूँ... बोलिए'
                  : 'हिंदी, Hinglish या English में कुछ भी पूछें...'
              }
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3.5 py-2.5 text-[15px] text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#161e31] dark:text-[#eef0f8] dark:focus:border-[#8b7cff]"
            />

            {isLoading ? (
              <button
                type="button"
                onClick={onCancelRequest}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700 whitespace-nowrap"
              >
                <Square className="h-4 w-4" />
                <span>रोकें</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white transition-colors hover:bg-[#5240cf] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8] whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">भेजें</span>
              </button>
            )}
          </form>
        </div>
      </section>

      {settings.avatar.enabled && (
        <aside className="hidden w-64 shrink-0 flex-col items-center justify-between border-l border-[#e2e5f0] bg-[#fbfcfe] px-5 py-6 lg:flex dark:border-[#232c45] dark:bg-[#0e1320]">
          <div className="w-full text-center">
            <h3 className="font-display text-sm font-semibold text-[#141724] dark:text-white">
              DHANNO Presence
            </h3>
            <p className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd]">
              स्वर: {settings.tone === 'warm' ? 'स्नेही व स्पष्ट' : settings.tone === 'balanced' ? 'संतुलित' : 'पेशेवर'}
            </p>
          </div>

          <DhannoAvatar
            state={avatarState}
            settings={{ ...settings.avatar, size: 'medium' }}
            showCaption={true}
          />

          <div className="w-full space-y-2.5 border-t border-[#e2e5f0] pt-4 text-xs dark:border-[#232c45]">
            <div className="flex items-center justify-between text-[#58607a] dark:text-[#9aa3bd]">
              <span>अवतार शैली</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    avatar: {
                      ...settings.avatar,
                      mode: settings.avatar.mode === 'animated' ? 'static' : 'animated',
                    },
                  })
                }
                className="font-medium text-[#6250e0] hover:underline dark:text-[#9d90ff]"
              >
                {settings.avatar.mode === 'animated' ? 'Animated' : 'Static 2D'}
              </button>
            </div>
            <div className="flex items-center justify-between text-[#58607a] dark:text-[#9aa3bd]">
              <span>जवाब बोलकर सुनाएँ</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    voice: {
                      ...settings.voice,
                      autoSpeakReplies: !settings.voice.autoSpeakReplies,
                    },
                  })
                }
                className="font-medium text-[#6250e0] hover:underline dark:text-[#9d90ff]"
              >
                {settings.voice.autoSpeakReplies ? 'चालू' : 'बंद'}
              </button>
            </div>
            <p className="pt-1 text-[11px] leading-relaxed text-[#58607a] dark:text-[#8690ab]">
              आपकी वास्तविक पत्नी (धन कवर) और काल्पनिक AI सहायक (DHANNO AI) की पहचान अलग रखी गई है।
            </p>
          </div>
        </aside>
      )}
    </div>
  );
};
