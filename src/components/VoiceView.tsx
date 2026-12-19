import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Square, Volume2 } from 'lucide-react';
import type { AvatarState, DhannoSettings } from '../types/dhanno';
import { DhannoAvatar } from './DhannoAvatar';

interface VoiceViewProps {
  settings: DhannoSettings;
  onUpdateSettings: (patch: Partial<DhannoSettings>) => void;
  avatarState: AvatarState;
  isLoading: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  speechSupported: boolean;
  availableVoices: SpeechSynthesisVoice[];
  lastReply: string;
  onStartVoiceTurn: (onTranscript: (text: string) => void) => void;
  onStopVoiceInput: () => void;
  onSendVoiceMessage: (text: string) => Promise<void>;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
}

export const VoiceView: React.FC<VoiceViewProps> = ({
  settings,
  onUpdateSettings,
  avatarState,
  isLoading,
  isListening,
  isSpeaking,
  speechSupported,
  availableVoices,
  lastReply,
  onStartVoiceTurn,
  onStopVoiceInput,
  onSendVoiceMessage,
  onSpeakText,
  onStopSpeaking,
}) => {
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setErrorMsg('');
  }, [isListening]);

  const handleToggleMic = () => {
    if (!speechSupported) {
      setErrorMsg('आपके ब्राउज़र में Speech-to-Text उपलब्ध नहीं है। नीचे टेक्स्ट लिखकर सुनें।');
      return;
    }
    if (isListening) {
      onStopVoiceInput();
      return;
    }
    onStopSpeaking();
    setLiveTranscript('');
    onStartVoiceTurn(async (text) => {
      setLiveTranscript(text);
      if (text.trim()) {
        await onSendVoiceMessage(text.trim());
      }
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim() || isLoading) return;
    const msg = manualText.trim();
    setManualText('');
    setLiveTranscript(msg);
    await onSendVoiceMessage(msg);
  };

  const hindiAndEnglishVoices = availableVoices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith('hi') ||
      v.lang.toLowerCase().startsWith('en-in') ||
      v.lang.toLowerCase().startsWith('en-')
  );
  const voiceOptions = hindiAndEnglishVoices.length > 0 ? hindiAndEnglishVoices : availableVoices;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
          वॉयस असिस्टेंट स्टूडियो
        </h1>
        <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
          बोलकर हिंदी, Hinglish या English में बात करें · वेब Speech-to-Text और Text-to-Speech सक्रिय
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] items-stretch">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e2e5f0] bg-white px-6 py-8 text-center dark:border-[#232c45] dark:bg-[#121726]">
          <DhannoAvatar
            state={avatarState}
            settings={{ ...settings.avatar, enabled: true, size: 'large' }}
            showCaption={true}
          />

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={isLoading}
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm font-medium text-white transition-colors whitespace-nowrap disabled:opacity-50 ${
                isListening
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-[#6250e0] hover:bg-[#5240cf] dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8]'
              }`}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              <span>{isListening ? 'सुनना रोकें' : isLoading ? 'सोच रही हूँ...' : 'बोलना शुरू करें'}</span>
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-4 text-sm font-medium text-[#141724] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8] whitespace-nowrap"
              >
                <Square className="h-4 w-4" />
                <span>आवाज़ रोकें</span>
              </button>
            )}
          </div>

          {errorMsg && (
            <p className="mt-3 text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
          )}

          <div className="mt-6 w-full space-y-3 border-t border-[#e2e5f0] pt-5 text-left dark:border-[#232c45]">
            <div>
              <div className="text-[11px] font-medium text-[#58607a] dark:text-[#9aa3bd]">
                आपने कहा
              </div>
              <p className="mt-1 min-h-[24px] text-sm text-[#141724] dark:text-[#e7eaf5]">
                {liveTranscript || 'अभी कोई आवाज़ इनपुट नहीं।'}
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-[#58607a] dark:text-[#9aa3bd]">
                <span>DHANNO का अंतिम उत्तर</span>
                {lastReply && (
                  <button
                    type="button"
                    onClick={() => onSpeakText(lastReply)}
                    className="inline-flex items-center gap-1 text-[#6250e0] hover:underline dark:text-[#9d90ff]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>दोबारा सुनें</span>
                  </button>
                )}
              </div>
              <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-[#394158] dark:text-[#c7cee4]">
                {lastReply || 'बातचीत शुरू करने के लिए माइक बटन दबाएँ।'}
              </p>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="mt-4 flex w-full gap-2">
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="या यहाँ लिखकर वॉयस उत्तर सुनें..."
              className="min-h-[42px] flex-1 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            />
            <button
              type="submit"
              disabled={!manualText.trim() || isLoading}
              className="min-h-[42px] rounded-xl border border-[#e2e5f0] px-4 text-sm font-medium text-[#141724] hover:bg-[#eef0f6] disabled:opacity-45 dark:border-[#232c45] dark:text-white dark:hover:bg-[#1f2942] whitespace-nowrap"
            >
              पूछें
            </button>
          </form>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#e2e5f0] bg-white p-6 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
                आवाज़ और गति नियंत्रण
              </h2>
              <p className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                ब्राउज़र में उपलब्ध हिंदी/अंग्रेज़ी TTS आवाज़ चुनें।
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                TTS आवाज़ प्रोफ़ाइल
              </label>
              <select
                value={settings.voice.voiceName}
                onChange={(e) =>
                  onUpdateSettings({
                    voice: { ...settings.voice, voiceName: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
              >
                <option value="">सिस्टम डिफ़ॉल्ट (हिंदी/अंग्रेज़ी प्राथमिकता)</option>
                {voiceOptions.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-[#394158] dark:text-[#c7cee4]">बोलने की गति</span>
                <span className="font-mono tabular-nums text-[#58607a] dark:text-[#9aa3bd]">
                  {settings.voice.rate.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={settings.voice.rate}
                onChange={(e) =>
                  onUpdateSettings({
                    voice: { ...settings.voice, rate: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#6250e0] dark:accent-[#8b7cff]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-[#394158] dark:text-[#c7cee4]">पिच (स्वर)</span>
                <span className="font-mono tabular-nums text-[#58607a] dark:text-[#9aa3bd]">
                  {settings.voice.pitch.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.25}
                step={0.05}
                value={settings.voice.pitch}
                onChange={(e) =>
                  onUpdateSettings({
                    voice: { ...settings.voice, pitch: Number(e.target.value) },
                  })
                }
                className="w-full accent-[#6250e0] dark:accent-[#8b7cff]"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#e2e5f0] p-3 text-sm dark:border-[#232c45]">
              <span>चैट के जवाब स्वतः बोलकर सुनाएँ</span>
              <input
                type="checkbox"
                checked={settings.voice.autoSpeakReplies}
                onChange={(e) =>
                  onUpdateSettings({
                    voice: { ...settings.voice, autoSpeakReplies: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#6250e0]"
              />
            </label>
          </div>

          <div className="space-y-1.5 border-t border-[#e2e5f0] pt-4 text-xs leading-relaxed text-[#58607a] dark:border-[#232c45] dark:text-[#9aa3bd]">
            <div className="font-semibold text-[#141724] dark:text-white">
              आवाज़ सहमति और पारदर्शिता नीति
            </div>
            <p>
              किसी वास्तविक व्यक्ति की आवाज़ की नकल (voice cloning) बिना स्पष्ट, सूचित सहमति के इस ऐप में शामिल नहीं है।
            </p>
            <p>
              Gemini Live API (द्वि-दिशात्मक ऑडियो स्ट्रीमिंग) अभी Web Companion में जुड़ा नहीं है — वर्तमान में ब्राउज़र SpeechRecognition व SpeechSynthesis सक्रिय हैं।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
