export type NavSection =
  | 'chat'
  | 'voice'
  | 'photo'
  | 'video'
  | 'trading'
  | 'phone'
  | 'code'
  | 'memory'
  | 'blueprint'
  | 'settings';

export type LanguageMode = 'hindi' | 'hinglish' | 'english';
export type ToneMode = 'warm' | 'balanced' | 'professional';
export type DepthMode = 'simple' | 'detailed';
export type ExperienceMode = 'simple' | 'advanced';
export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'stopped';

export interface SixStepWorkflow {
  understand: string;
  plan: string;
  research: string;
  execute: string;
  verify: string;
  report: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  workflow?: SixStepWorkflow | null;
  caveat?: string;
  nextActions?: string[];
  model?: string;
  error?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  archived: boolean;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  category: 'profile' | 'preference' | 'project' | 'safety' | 'note';
  enabled: boolean;
  updatedAt: string;
}

export interface ProjectGoal {
  id: string;
  title: string;
  description: string;
  progress: number;
  status: 'active' | 'paused' | 'done';
  dueDate?: string;
  updatedAt: string;
}

export interface PaperTrade {
  id: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  quantity: number;
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
  currentPrice: number;
  status: 'OPEN' | 'CLOSED';
  realizedPnl: number;
  openedAt: string;
  closedAt?: string;
  note?: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  area: string;
  permission: string;
  outcome: 'completed' | 'blocked' | 'stopped' | 'cancelled';
  detail?: string;
}

export interface AvatarSettings {
  enabled: boolean;
  mode: 'animated' | 'static';
  size: 'compact' | 'medium' | 'large';
  glowIntensity: number;
  speed: 'calm' | 'normal' | 'lively';
}

export interface VoiceSettings {
  ttsEnabled: boolean;
  rate: number;
  pitch: number;
  voiceName: string;
  autoSpeakReplies: boolean;
}

export interface DhannoSettings {
  userName: string;
  theme: 'dark' | 'light';
  language: LanguageMode;
  tone: ToneMode;
  depth: DepthMode;
  experienceMode: ExperienceMode;
  reasoningModeDefault: boolean;
  useMemoryInChat: boolean;
  fontSize: 'normal' | 'large';
  avatar: AvatarSettings;
  voice: VoiceSettings;
}

export type ModuleStatus = 'active' | 'simulated' | 'setup_required' | 'native_android';

export interface BlueprintModule {
  id: number;
  part: string;
  title: string;
  description: string;
  status: ModuleStatus;
  note?: string;
}

export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
  runtime: string;
  capabilities: {
    chat: boolean;
    reasoningSixStep: boolean;
    visionAnalysis: boolean;
    videoStoryboard: boolean;
    codingAssistant: boolean;
    tradingRiskAnalysis: boolean;
    imageGeneration: boolean;
    videoRendering: boolean;
    nativeAndroidControl: boolean;
    liveBrokerExecution: boolean;
  };
}
