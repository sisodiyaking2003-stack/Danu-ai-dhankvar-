import type {
  AuditEntry,
  ChatThread,
  DhannoSettings,
  MemoryItem,
  PaperTrade,
  ProjectGoal,
} from '../types/dhanno';

const KEYS = {
  settings: 'dhanno_settings_v1',
  theme: 'dhanno_theme_v1',
  threads: 'dhanno_threads_v1',
  memories: 'dhanno_memories_v1',
  goals: 'dhanno_goals_v1',
  trades: 'dhanno_trades_v1',
  cash: 'dhanno_paper_cash_v1',
  audit: 'dhanno_audit_v1',
};

export const DEFAULT_VIRTUAL_CASH = 100000;

export const DEFAULT_SETTINGS: DhannoSettings = {
  userName: 'Ajay',
  theme: 'dark',
  language: 'hindi',
  tone: 'warm',
  depth: 'simple',
  experienceMode: 'simple',
  reasoningModeDefault: true,
  useMemoryInChat: true,
  fontSize: 'normal',
  avatar: {
    enabled: true,
    mode: 'animated',
    size: 'medium',
    glowIntensity: 68,
    speed: 'calm',
  },
  voice: {
    ttsEnabled: true,
    rate: 1.0,
    pitch: 1.05,
    voiceName: '',
    autoSpeakReplies: false,
  },
};

export const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: 'mem-1',
    key: 'उपयोगकर्ता नाम',
    value: 'Ajay Sisodiya — हिंदी-प्रथम संवाद और ईमानदार व्यावहारिक मार्गदर्शन पसंद करते हैं।',
    category: 'profile',
    enabled: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mem-2',
    key: 'पहचान सीमा',
    value: 'DHANNO AI एक काल्पनिक AI सहायक है, वास्तविक व्यक्ति या पत्नी नहीं।',
    category: 'safety',
    enabled: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'mem-3',
    key: 'ट्रेडिंग नीति',
    value: 'शुरुआत केवल Paper Trading और सख्त Stop-Loss जोखिम नियंत्रण से।',
    category: 'preference',
    enabled: true,
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_GOALS: ProjectGoal[] = [
  {
    id: 'goal-1',
    title: 'DHANNO AI Web Companion v1',
    description: 'हिंदी चैट, वॉयस, अवतार, स्टूडियो, पेपर ट्रेडिंग और सुरक्षा नियंत्रण का नियमित उपयोग।',
    progress: 75,
    status: 'active',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'goal-2',
    title: 'Native Android APK (com.dhanno.assistant)',
    description: 'Android Studio में Kotlin + Jetpack Compose और Accessibility अनुमति के साथ अगला चरण।',
    progress: 20,
    status: 'paused',
    updatedAt: new Date().toISOString(),
  },
];

export const INITIAL_TRADES: PaperTrade[] = [
  {
    id: 'pt-demo-1',
    symbol: 'NIFTYBEES',
    direction: 'BUY',
    quantity: 50,
    entryPrice: 258.5,
    stopLoss: 252.0,
    targetPrice: 271.5,
    currentPrice: 263.2,
    status: 'OPEN',
    realizedPnl: 0,
    openedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    note: 'प्रारंभिक उदाहरण पेपर पोजीशन (कोई वास्तविक पैसा शामिल नहीं)',
  },
];

export function createInitialThread(): ChatThread {
  return {
    id: `thread-${Date.now()}`,
    title: 'DHANNO के साथ नई बातचीत',
    archived: false,
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content:
          'नमस्ते Ajay! मैं **DHANNO AI** हूँ — आपका हिंदी-प्रथम, काल्पनिक AI सहायक। आज किस काम से शुरुआत करें: योजना बनाना, कोडिंग समीक्षा, फोटो/वीडियो स्टोरीबोर्ड, या पेपर ट्रेडिंग जोखिम गणित?',
        model: 'gemini-helium',
      },
    ],
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadSettings(): DhannoSettings {
  const saved = readJson<Partial<DhannoSettings>>(KEYS.settings, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    avatar: { ...DEFAULT_SETTINGS.avatar, ...(saved.avatar || {}) },
    voice: { ...DEFAULT_SETTINGS.voice, ...(saved.voice || {}) },
  };
}

export function saveSettings(settings: DhannoSettings): void {
  writeJson(KEYS.settings, settings);
  try {
    localStorage.setItem(KEYS.theme, settings.theme);
  } catch {
    // ignore
  }
}

export function loadThreads(): ChatThread[] {
  const saved = readJson<ChatThread[]>(KEYS.threads, []);
  return Array.isArray(saved) && saved.length > 0 ? saved : [createInitialThread()];
}

export function saveThreads(threads: ChatThread[]): void {
  writeJson(KEYS.threads, threads.slice(0, 40));
}

export function loadMemories(): MemoryItem[] {
  return readJson<MemoryItem[]>(KEYS.memories, INITIAL_MEMORIES);
}

export function saveMemories(items: MemoryItem[]): void {
  writeJson(KEYS.memories, items);
}

export function loadGoals(): ProjectGoal[] {
  return readJson<ProjectGoal[]>(KEYS.goals, INITIAL_GOALS);
}

export function saveGoals(goals: ProjectGoal[]): void {
  writeJson(KEYS.goals, goals);
}

export function loadTrades(): PaperTrade[] {
  return readJson<PaperTrade[]>(KEYS.trades, INITIAL_TRADES);
}

export function saveTrades(trades: PaperTrade[]): void {
  writeJson(KEYS.trades, trades);
}

export function loadPaperCash(): number {
  const val = readJson<number>(KEYS.cash, DEFAULT_VIRTUAL_CASH);
  return typeof val === 'number' && Number.isFinite(val) ? val : DEFAULT_VIRTUAL_CASH;
}

export function savePaperCash(cash: number): void {
  writeJson(KEYS.cash, Math.max(0, Math.round(cash * 100) / 100));
}

export function loadAudit(): AuditEntry[] {
  return readJson<AuditEntry[]>(KEYS.audit, [
    {
      id: 'audit-boot',
      timestamp: new Date().toISOString(),
      action: 'DHANNO AI Web Companion प्रारंभ हुआ',
      area: 'System',
      permission: 'Local Storage + Server API',
      outcome: 'completed',
      detail: 'Firebase अस्वीकृत होने के कारण सभी रिकॉर्ड आपके ब्राउज़र में स्थानीय रूप से सेव हैं।',
    },
  ]);
}

export function saveAudit(entries: AuditEntry[]): void {
  writeJson(KEYS.audit, entries.slice(0, 120));
}

export function exportAllDataAsJson(): string {
  return JSON.stringify(
    {
      app: 'DHANNO AI (धन्नो AI)',
      exportedAt: new Date().toISOString(),
      settings: loadSettings(),
      threads: loadThreads(),
      memories: loadMemories(),
      goals: loadGoals(),
      paperCash: loadPaperCash(),
      trades: loadTrades(),
      audit: loadAudit(),
    },
    null,
    2
  );
}

export function clearAllLocalData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}

export function formatTimeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('hi-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('hi-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value);
}
