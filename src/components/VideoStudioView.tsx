import React, { useState } from 'react';
import { Check, Copy, Download, Film, Volume2 } from 'lucide-react';
import type { LanguageMode } from '../types/dhanno';

interface StoryboardScene {
  sceneNumber: number;
  startSec: number;
  endSec: number;
  visual: string;
  voiceover: string;
  camera: string;
  transition: string;
}

interface Storyboard {
  title: string;
  hook: string;
  musicMood: string;
  scenes: StoryboardScene[];
  summaryNote?: string;
}

interface VideoStudioViewProps {
  language: LanguageMode;
  onSpeakText: (text: string) => void;
  onLogAudit: (action: string, area: string, outcome: 'completed' | 'blocked', detail?: string) => void;
}

function formatSrtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss},000`;
}

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({
  language,
  onSpeakText,
  onLogAudit,
}) => {
  const [topic, setTopic] = useState('');
  const [durationSec, setDurationSec] = useState(30);
  const [aspect, setAspect] = useState('9:16');
  const [style, setStyle] = useState('सिनेमैटिक हिंदी रील');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [storyboard, setStoryboard] = useState<Storyboard | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/studio/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, durationSec, aspect, style, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'स्टोरीबोर्ड नहीं बन सका।');
      setStoryboard(data.storyboard);
      onLogAudit('वीडियो स्टोरीबोर्ड और हिंदी स्क्रिप्ट तैयार हुई', 'Video Studio', 'completed', topic.slice(0, 60));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटि हुई।');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSrt = () => {
    if (!storyboard?.scenes?.length) return;
    const srt = storyboard.scenes
      .map(
        (sc, idx) =>
          `${idx + 1}\n${formatSrtTime(sc.startSec)} --> ${formatSrtTime(sc.endSec)}\n${sc.voiceover}\n`
      )
      .join('\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dhanno-captions-${Date.now()}.srt`;
    a.click();
    URL.revokeObjectURL(url);
    onLogAudit('SRT कैप्शन फ़ाइल डाउनलोड हुई', 'Video Studio', 'completed');
  };

  const handleCopyScript = async () => {
    if (!storyboard) return;
    const full = [
      `शीर्षक: ${storyboard.title}`,
      `हुक: ${storyboard.hook}`,
      `संगीत भाव: ${storyboard.musicMood}`,
      '',
      ...storyboard.scenes.map(
        (s) =>
          `दृश्य ${s.sceneNumber} (${s.startSec}s–${s.endSec}s)\nविज़ुअल: ${s.visual}\nवॉइसओवर: ${s.voiceover}\nकैमरा: ${s.camera} | ट्रांज़िशन: ${s.transition}`
      ),
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
          वीडियो स्टूडियो
        </h1>
        <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
          वास्तविक Gemini स्टोरीबोर्ड, हिंदी वॉइसओवर स्क्रिप्ट, शॉट लिस्ट और SRT कैप्शन एक्सपोर्ट
        </p>
      </div>

      <div className="mb-6 rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
        <span className="font-semibold">AI Video Rendering (Veo / Omni MP4): कनेक्ट नहीं / Setup Required — </span>
        यहाँ झूठा रेंडरिंग स्टेटस नहीं दिखाया जाएगा। आप इस स्टूडियो से पूरी शूट-रेडी स्क्रिप्ट, सीन-बाय-सीन स्टोरीबोर्ड, ऑडियो प्रीव्यू और `.srt` सबटाइटल बना सकते हैं।
      </div>

      <form
        onSubmit={handleGenerate}
        className="mb-6 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
              वीडियो का विषय या विचार
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="उदाहरण: सुबह की अच्छी आदतें जो दिन भर ऊर्जा देती हैं"
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3.5 py-2.5 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
              शैली (Style)
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2.5 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            >
              <option>सिनेमैटिक हिंदी रील</option>
              <option>शैक्षिक एक्सप्लेनर</option>
              <option>प्रोडक्ट डेमो</option>
              <option>मोटिवेशनल कहानी</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                अवधि (सेकंड)
              </label>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2.5 text-sm font-mono tabular-nums text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
              >
                <option value={15}>15s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
                <option value={90}>90s</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                अनुपात (Ratio)
              </label>
              <select
                value={aspect}
                onChange={(e) => setAspect(e.target.value)}
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2.5 text-sm font-mono text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
              >
                <option value="9:16">9:16 (Reel)</option>
                <option value="16:9">16:9 (YouTube)</option>
                <option value="1:1">1:1 (Square)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {error ? <p className="text-xs text-red-600 dark:text-red-400">{error}</p> : <span />}
          <button
            type="submit"
            disabled={!topic.trim() || loading}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#6250e0] px-5 text-sm font-medium text-white hover:bg-[#5240cf] disabled:opacity-45 dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8] whitespace-nowrap"
          >
            <Film className="h-4 w-4" />
            <span>{loading ? 'स्टोरीबोर्ड बन रहा है...' : 'स्टोरीबोर्ड तैयार करें'}</span>
          </button>
        </div>
      </form>

      {storyboard ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#141724] dark:text-white">
                {storyboard.title}
              </h2>
              <p className="mt-1 text-sm text-[#394158] dark:text-[#c7cee4]">
                <span className="font-medium">शुरुआती हुक:</span> {storyboard.hook}
              </p>
              <p className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                संगीत भाव: {storyboard.musicMood} · अनुपात: {aspect} · कुल {storyboard.scenes.length} दृश्य
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSpeakText(storyboard.scenes.map((s) => s.voiceover).join('। '))
                }
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2e5f0] px-3 text-xs font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034] whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>स्क्रिप्ट सुनें</span>
              </button>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#e2e5f0] px-3 text-xs font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034] whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'कॉपी हुआ' : 'स्क्रिप्ट कॉपी'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSrt}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#6250e0] px-3 text-xs font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>SRT डाउनलोड</span>
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {storyboard.scenes.map((sc) => (
              <div
                key={sc.sceneNumber}
                className="rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]"
              >
                <div className="flex items-center justify-between text-xs text-[#58607a] dark:text-[#9aa3bd]">
                  <span className="font-semibold text-[#141724] dark:text-white">
                    दृश्य {sc.sceneNumber}
                  </span>
                  <span className="font-mono tabular-nums">
                    {sc.startSec}s – {sc.endSec}s
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#1a1f36] dark:text-[#e4e8f7]">
                  <span className="font-medium text-[#5240cf] dark:text-[#a89bff]">वॉइसओवर: </span>
                  {sc.voiceover}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#4b536b] dark:text-[#aeb6cf]">
                  <span className="font-medium">विज़ुअल: </span>
                  {sc.visual}
                </p>
                <div className="mt-2.5 border-t border-[#e2e5f0] pt-2 text-[11px] text-[#58607a] dark:border-[#232c45] dark:text-[#9aa3bd]">
                  कैमरा: {sc.camera} · ट्रांज़िशन: {sc.transition}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#cfd5e6] p-10 text-center text-sm text-[#58607a] dark:border-[#2a3454] dark:text-[#9aa3bd]">
          ऊपर अपना विषय लिखें और "स्टोरीबोर्ड तैयार करें" दबाएँ।
        </div>
      )}
    </div>
  );
};
