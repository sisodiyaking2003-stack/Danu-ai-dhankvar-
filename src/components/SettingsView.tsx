import React, { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import type { AvatarState, DhannoSettings, HealthStatus } from '../types/dhanno';
import { exportAllDataAsJson } from '../utils/storage';
import { DhannoAvatar } from './DhannoAvatar';
import { SourceExporterCard } from './SourceExporterCard';

interface SettingsViewProps {
  settings: DhannoSettings;
  onUpdateSettings: (patch: Partial<DhannoSettings>) => void;
  avatarState: AvatarState;
  health: HealthStatus | null;
  onResetAllData: () => void;
  onLogAudit: (action: string, area: string, outcome: 'completed', detail?: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  avatarState,
  health,
  onResetAllData,
  onLogAudit,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportAllDataAsJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dhanno-ai-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onLogAudit('स्थानीय बैकअप JSON डाउनलोड हुआ', 'Settings', 'completed');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
          सेटिंग्स, अवतार और सुरक्षा
        </h1>
        <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
          थीम, भाषा, DHANNO व्यक्तित्व, होलोग्राफिक अवतार शैली और डेटा बैकअप नियंत्रण
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        {/* General & Personality */}
        <section className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
            पहचान और संवाद प्राथमिकताएँ
          </h2>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
              आपका नाम
            </label>
            <input
              type="text"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                थीम
              </label>
              <select
                value={settings.theme}
                onChange={(e) => onUpdateSettings({ theme: e.target.value as 'dark' | 'light' })}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="dark">डार्क (बैंगनी/नीला एक्सेंट)</option>
                <option value="light">लाइट थीम</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                संवाद भाषा
              </label>
              <select
                value={settings.language}
                onChange={(e) =>
                  onUpdateSettings({
                    language: e.target.value as DhannoSettings['language'],
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="hindi">हिंदी (देवनागरी)</option>
                <option value="hinglish">Hinglish (रोमन हिंदी)</option>
                <option value="english">English</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                व्यक्तित्व स्वर
              </label>
              <select
                value={settings.tone}
                onChange={(e) =>
                  onUpdateSettings({
                    tone: e.target.value as DhannoSettings['tone'],
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="warm">स्नेही व हल्का playful</option>
                <option value="balanced">संतुलित व स्पष्ट</option>
                <option value="professional">पेशेवर व संक्षिप्त</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                उत्तर विस्तार
              </label>
              <select
                value={settings.depth}
                onChange={(e) =>
                  onUpdateSettings({
                    depth: e.target.value as DhannoSettings['depth'],
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="simple">सरल व छोटा</option>
                <option value="detailed">विस्तृत विश्लेषण</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e2e5f0] p-3 text-sm dark:border-[#232c45]">
              <span>चैट में 6-Step तर्क मोड डिफ़ॉल्ट रखें</span>
              <input
                type="checkbox"
                checked={settings.reasoningModeDefault}
                onChange={(e) =>
                  onUpdateSettings({ reasoningModeDefault: e.target.checked })
                }
                className="h-4 w-4 accent-[#6250e0]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#e2e5f0] p-3 text-sm dark:border-[#232c45]">
              <span>सक्रिय मेमोरी को Gemini संदर्भ में शामिल करें</span>
              <input
                type="checkbox"
                checked={settings.useMemoryInChat}
                onChange={(e) =>
                  onUpdateSettings({ useMemoryInChat: e.target.checked })
                }
                className="h-4 w-4 accent-[#6250e0]"
              />
            </label>
          </div>
        </section>

        {/* Holographic Avatar Controls */}
        <section className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
              होलोग्राफिक अवतार सेटिंग्स
            </h2>
            <label className="flex cursor-pointer items-center gap-2 text-xs">
              <span>दिखाएँ</span>
              <input
                type="checkbox"
                checked={settings.avatar.enabled}
                onChange={(e) =>
                  onUpdateSettings({
                    avatar: { ...settings.avatar, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#6250e0]"
              />
            </label>
          </div>

          {settings.avatar.enabled && (
            <div className="flex justify-center py-2">
              <DhannoAvatar
                state={avatarState}
                settings={{ ...settings.avatar, size: 'compact' }}
                showCaption={false}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">एनिमेशन शैली</label>
              <select
                value={settings.avatar.mode}
                onChange={(e) =>
                  onUpdateSettings({
                    avatar: {
                      ...settings.avatar,
                      mode: e.target.value as 'animated' | 'static',
                    },
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="animated">Animated Glow</option>
                <option value="static">Static 2D (कम संसाधन)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#58607a] dark:text-[#9aa3bd]">गति</label>
              <select
                value={settings.avatar.speed}
                onChange={(e) =>
                  onUpdateSettings({
                    avatar: {
                      ...settings.avatar,
                      speed: e.target.value as 'calm' | 'normal' | 'lively',
                    },
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
              >
                <option value="calm">सौम्य (Calm)</option>
                <option value="normal">सामान्य</option>
                <option value="lively">सजीव (Lively)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">चमक / Glow तीव्रता</span>
              <span className="font-mono tabular-nums">{settings.avatar.glowIntensity}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              value={settings.avatar.glowIntensity}
              onChange={(e) =>
                onUpdateSettings({
                  avatar: {
                    ...settings.avatar,
                    glowIntensity: Number(e.target.value),
                  },
                })
              }
              className="w-full accent-[#6250e0] dark:accent-[#8b7cff]"
            />
          </div>
        </section>

        {/* System Status & Security */}
        <section className="space-y-3 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
            सर्वर कनेक्शन और सुरक्षा
          </h2>
          <div className="divide-y divide-[#e2e5f0] text-xs dark:divide-[#232c45]">
            <div className="flex justify-between py-2.5">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">Server-Side Gemini API</span>
              <span className={health?.geminiConfigured ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-amber-600 dark:text-amber-400 font-medium'}>
                {health ? (health.geminiConfigured ? `कनेक्टेड (${health.model})` : 'Secrets कॉन्फ़िगर करें') : 'जाँच जारी...'}
              </span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">डेटा संग्रहण</span>
              <span className="font-medium">स्थानीय ब्राउज़र (localStorage)</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">API Key सुरक्षा</span>
              <span className="font-medium">केवल सर्वर पर (Settings &gt; Secrets)</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-[#58607a] dark:text-[#9aa3bd]">वास्तविक ब्रोकर / फोन नियंत्रण</span>
              <span className="font-medium text-amber-700 dark:text-amber-300">बंद (APK व 2FA आवश्यक)</span>
            </div>
          </div>
        </section>

        {/* Backup & Reset */}
        <section className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
            बैकअप और डेटा नियंत्रण
          </h2>
          <p className="text-xs leading-relaxed text-[#58607a] dark:text-[#9aa3bd]">
            अपनी सभी चैट, मेमोरी, लक्ष्य, पेपर ट्रेड और Audit लॉग को JSON फ़ाइल में सुरक्षित डाउनलोड करें।
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>JSON बैकअप डाउनलोड</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-red-300 px-4 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-950/30 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              <span>सभी स्थानीय डेटा रीसेट</span>
            </button>
          </div>
        </section>
      </div>

      <div className="mt-6">
        <SourceExporterCard onLogAudit={onLogAudit} />
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-[#e2e5f0] bg-white p-6 shadow-xl dark:border-[#232c45] dark:bg-[#121726]">
            <h3 className="font-display text-lg font-semibold text-[#141724] dark:text-white">
              सारा डेटा हटाएँ?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#58607a] dark:text-[#9aa3bd]">
              इससे इस डिवाइस पर सेव सभी बातचीत, मेमोरी, लक्ष्य और पेपर ट्रेड रीसेट हो जाएँगे। पहले JSON बैकअप लेने की सलाह दी जाती है।
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] rounded-xl border border-[#e2e5f0] px-4 text-sm font-medium hover:bg-[#eef0f6] dark:border-[#232c45]"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] rounded-xl bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700"
              >
                हाँ, रीसेट करें
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
