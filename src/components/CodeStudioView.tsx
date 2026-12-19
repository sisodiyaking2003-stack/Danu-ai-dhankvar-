import React, { useState } from 'react';
import { Code2, Copy, Check, Play } from 'lucide-react';
import type { LanguageMode } from '../types/dhanno';
import { RichText } from './RichText';
import { SourceExporterCard } from './SourceExporterCard';

const SAMPLE_KOTLIN = `@Composable
fun DhannoGreetingCard(userName: String, onSpeak: () -> Unit) {
    Surface(tonalElevation = 2.dp) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(text = "नमस्ते $userName! मैं DHANNO AI हूँ।")
            Button(onClick = onSpeak) {
                Text("आवाज़ में सुनें")
            }
        }
    }
}`;

interface CodeStudioViewProps {
  language: LanguageMode;
  onLogAudit: (action: string, area: string, outcome: 'completed' | 'blocked', detail?: string) => void;
}

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function textToHex(str: string): string {
  return Array.from(new TextEncoder().encode(str))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

function hexToText(hex: string): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, '');
  if (clean.length % 2 !== 0) throw new Error('अमान्य Hex लंबाई');
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

export const CodeStudioView: React.FC<CodeStudioViewProps> = ({ language, onLogAudit }) => {
  const [tab, setTab] = useState<'ai' | 'codec' | 'export'>('ai');

  // AI coding assistant state
  const [codeLang, setCodeLang] = useState('kotlin');
  const [task, setTask] = useState('explain');
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState(SAMPLE_KOTLIN);
  const [aiResult, setAiResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Encoder / Decoder state
  const [codecInput, setCodecInput] = useState('{"assistant":"DHANNO AI","lang":"हिंदी"}');
  const [codecOutput, setCodecOutput] = useState('');
  const [codecError, setCodecError] = useState('');
  const [copied, setCopied] = useState(false);

  const runAiAssist = async () => {
    if (!code.trim() && !prompt.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/code/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language: codeLang, task, prompt, uiLang: language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'कोड विश्लेषण विफल रहा।');
      setAiResult(data.result);
      onLogAudit(`कोड सहायता (${task} · ${codeLang})`, 'Coding Studio', 'completed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटि आई।');
    } finally {
      setLoading(false);
    }
  };

  const runCodec = (op: 'b64e' | 'b64d' | 'urle' | 'urld' | 'hexe' | 'hexd' | 'json') => {
    setCodecError('');
    try {
      let out = '';
      if (op === 'b64e') out = utf8ToBase64(codecInput);
      else if (op === 'b64d') out = base64ToUtf8(codecInput);
      else if (op === 'urle') out = encodeURIComponent(codecInput);
      else if (op === 'urld') out = decodeURIComponent(codecInput);
      else if (op === 'hexe') out = textToHex(codecInput);
      else if (op === 'hexd') out = hexToText(codecInput);
      else if (op === 'json') out = JSON.stringify(JSON.parse(codecInput), null, 2);
      setCodecOutput(out);
    } catch (err) {
      setCodecError(`त्रुटि: ${err instanceof Error ? err.message : 'अमान्य इनपुट'}`);
    }
  };

  const copyCodec = async () => {
    if (!codecOutput) return;
    try {
      await navigator.clipboard.writeText(codecOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
            कोडिंग और डिकोडिंग स्टूडियो
          </h1>
          <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
            Kotlin/Compose, TypeScript, Python, SQL सहायता · रक्षात्मक सुरक्षा समीक्षा · Base64/Hex/URL/JSON टूल
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#eef0f6] p-1 dark:bg-[#161e31]">
          <button
            type="button"
            onClick={() => setTab('ai')}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'ai'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            AI कोडिंग सहायक
          </button>
          <button
            type="button"
            onClick={() => setTab('codec')}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'codec'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            Encode / Decode
          </button>
          <button
            type="button"
            onClick={() => setTab('export')}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'export'
                ? 'bg-white text-[#141724] shadow-xs dark:bg-[#273252] dark:text-white'
                : 'text-[#58607a] dark:text-[#9aa3bd]'
            }`}
          >
            पूरा कोड कॉपी
          </button>
        </div>
      </div>

      {tab === 'ai' ? (
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          <div className="space-y-3 rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={codeLang}
                onChange={(e) => setCodeLang(e.target.value)}
                className="rounded-lg border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs font-medium text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
              >
                <option value="kotlin">Kotlin / Compose</option>
                <option value="typescript">TypeScript / React</option>
                <option value="javascript">JavaScript / Node</option>
                <option value="python">Python</option>
                <option value="sql">SQL</option>
                <option value="java">Java</option>
                <option value="html">HTML / CSS</option>
              </select>

              <select
                value={task}
                onChange={(e) => setTask(e.target.value)}
                className="rounded-lg border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-xs font-medium text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
              >
                <option value="explain">कोड समझाएँ</option>
                <option value="debug">बग खोजें व सुधारें</option>
                <option value="security">सुरक्षा जाँच</option>
                <option value="generate">नया कोड लिखें</option>
                <option value="refactor">साफ़ / Refactor करें</option>
              </select>
            </div>

            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="निर्देश (वैकल्पिक): जैसे 'इसमें loading state भी जोड़ें'"
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            />

            <textarea
              rows={13}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              placeholder="यहाँ कोड पेस्ट करें..."
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f4f5fa] p-3 font-mono text-[13px] leading-relaxed text-[#1a1f36] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#0d111d] dark:text-[#e4e8f7]"
            />

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#58607a] dark:text-[#9aa3bd]">
                APK कंपाइलेशन Android Studio में होगा
              </span>
              <button
                type="button"
                onClick={runAiAssist}
                disabled={loading}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] disabled:opacity-45 dark:bg-[#7c6bf2] whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>{loading ? 'जाँच हो रही...' : 'चलाएँ'}</span>
              </button>
            </div>
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>

          <div className="min-h-[380px] rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#141724] dark:text-white">
              <Code2 className="h-4 w-4 text-[#6250e0] dark:text-[#8b7cff]" />
              <span>DHANNO विश्लेषण परिणाम</span>
            </div>
            {aiResult ? (
              <div className="max-h-[520px] overflow-y-auto pr-1">
                <RichText text={aiResult} />
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-[#58607a] dark:text-[#9aa3bd]">
                बाईं ओर अपना कोड या निर्देश देकर "चलाएँ" दबाएँ। यहाँ संरचना, बग सुधार, रक्षात्मक सुरक्षा जाँच या नया कोड दिखेगा।
              </p>
            )}
          </div>
        </div>
      ) : tab === 'codec' ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
            <label className="block text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
              इनपुट डेटा (अधिकृत डेटा केवल)
            </label>
            <textarea
              rows={9}
              value={codecInput}
              onChange={(e) => setCodecInput(e.target.value)}
              spellCheck={false}
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f4f5fa] p-3 font-mono text-[13px] text-[#1a1f36] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#0d111d] dark:text-[#e4e8f7]"
            />
            <div className="flex flex-wrap gap-2">
              {[
                ['b64e', 'Base64 Encode'],
                ['b64d', 'Base64 Decode'],
                ['urle', 'URL Encode'],
                ['urld', 'URL Decode'],
                ['hexe', 'Hex Encode'],
                ['hexd', 'Hex Decode'],
                ['json', 'JSON Format'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => runCodec(key as 'b64e')}
                  className="min-h-[36px] rounded-lg border border-[#e2e5f0] bg-[#f6f7fb] px-3 text-xs font-medium text-[#141724] hover:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#e4e8f7] dark:hover:border-[#8b7cff] whitespace-nowrap"
                >
                  {label}
                </button>
              ))}
            </div>
            {codecError && <p className="text-xs text-red-600 dark:text-red-400">{codecError}</p>}
          </div>

          <div className="space-y-3 rounded-2xl border border-[#e2e5f0] bg-white p-4 dark:border-[#232c45] dark:bg-[#121726]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#394158] dark:text-[#c7cee4]">
                आउटपुट
              </span>
              <button
                type="button"
                onClick={copyCodec}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#6250e0] hover:bg-[#eeecfc] dark:text-[#a89bff] dark:hover:bg-[#8b7cff]/15"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'कॉपी हुआ' : 'कॉपी'}</span>
              </button>
            </div>
            <textarea
              rows={11}
              readOnly
              value={codecOutput}
              placeholder="परिणाम यहाँ दिखेगा..."
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f4f5fa] p-3 font-mono text-[13px] text-[#1a1f36] outline-none dark:border-[#232c45] dark:bg-[#0d111d] dark:text-[#e4e8f7]"
            />
          </div>
        </div>
      ) : (
        <SourceExporterCard onLogAudit={onLogAudit} />
      )}
    </div>
  );
};
