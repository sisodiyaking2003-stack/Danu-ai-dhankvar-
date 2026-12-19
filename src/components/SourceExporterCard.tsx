import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, RefreshCw, Terminal } from 'lucide-react';

interface SourceFile {
  path: string;
  size: number;
  content: string;
}

interface ExportPayload {
  totalFiles: number;
  totalBytes: number;
  excludedNote: string;
  files: SourceFile[];
}

interface SourceExporterCardProps {
  onLogAudit?: (action: string, area: string, outcome: 'completed', detail?: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function buildCombinedText(files: SourceFile[]): string {
  const header = [
    '================================================================',
    'DHANNO AI (धन्नो AI) — FULL PROJECT SOURCE BUNDLE',
    `Total Files: ${files.length}`,
    `Generated: ${new Date().toISOString()}`,
    'Setup: Extract files to their paths, set GEMINI_API_KEY in .env,',
    'then run: npm install && npm run dev',
    '================================================================',
    '',
  ].join('\n');

  const body = files
    .map(
      (f) =>
        `==================== FILE: ${f.path} (${f.size} bytes) ====================\n${f.content.replace(/\s*$/, '')}\n`
    )
    .join('\n');

  return header + body;
}

function buildBashInstaller(files: SourceFile[]): string {
  const lines: string[] = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    'echo "Setting up DHANNO AI project files..."',
    '',
  ];

  files.forEach((f, idx) => {
    const dir = f.path.includes('/') ? f.path.slice(0, f.path.lastIndexOf('/')) : '';
    if (dir) {
      lines.push(`mkdir -p "${dir}"`);
    }
    let marker = `__DHANNO_EOF_${idx}__`;
    while (f.content.includes(marker)) {
      marker += '_X';
    }
    lines.push(`cat <<'${marker}' > "${f.path}"`);
    lines.push(f.content.replace(/\n$/, ''));
    lines.push(marker);
    lines.push('');
  });

  lines.push('echo "All source files created!"');
  lines.push('echo "Next steps:"');
  lines.push('echo "  1. cp .env.example .env  (and add your GEMINI_API_KEY)"');
  lines.push('echo "  2. npm install"');
  lines.push('echo "  3. npm run dev"');
  lines.push('');
  return lines.join('\n');
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const SourceExporterCard: React.FC<SourceExporterCardProps> = ({ onLogAudit }) => {
  const [data, setData] = useState<ExportPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPath, setSelectedPath] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedOne, setCopiedOne] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const loadSource = async (): Promise<ExportPayload | null> => {
    if (data) return data;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/export-source');
      const json = (await res.json()) as ExportPayload & { error?: string };
      if (!res.ok) throw new Error(json.error || 'सोर्स कोड लोड नहीं हो सका।');
      setData(json);
      if (json.files.length > 0 && !selectedPath) {
        setSelectedPath(json.files[0].path);
      }
      return json;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटि हुई।');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const selectedFile = useMemo(
    () => data?.files.find((f) => f.path === selectedPath) || data?.files[0] || null,
    [data, selectedPath]
  );

  const handleCopyAll = async () => {
    const payload = await loadSource();
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(buildCombinedText(payload.files));
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2200);
      onLogAudit?.(
        `पूरा सोर्स कोड क्लिपबोर्ड पर कॉपी हुआ (${payload.totalFiles} फाइलें)`,
        'Code Export',
        'completed'
      );
    } catch {
      setError('क्लिपबोर्ड एक्सेस अनुमति नहीं मिली — कृपया ".txt डाउनलोड" बटन उपयोग करें।');
    }
  };

  const handleCopyScript = async () => {
    const payload = await loadSource();
    if (!payload) return;
    try {
      await navigator.clipboard.writeText(buildBashInstaller(payload.files));
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2200);
      onLogAudit?.(
        `ऑटो-सेटअप Bash स्क्रिप्ट क्लिपबोर्ड पर कॉपी हुई (${payload.totalFiles} फाइलें)`,
        'Code Export',
        'completed'
      );
    } catch {
      setError('क्लिपबोर्ड कॉपी विफल — कृपया ".sh स्क्रिप्ट डाउनलोड" बटन उपयोग करें।');
    }
  };

  const handleDownloadTxt = async () => {
    const payload = await loadSource();
    if (!payload) return;
    triggerDownload(
      buildCombinedText(payload.files),
      `dhanno-ai-full-code-${Date.now()}.txt`,
      'text/plain;charset=utf-8'
    );
    onLogAudit?.('पूरा सोर्स कोड .txt डाउनलोड हुआ', 'Code Export', 'completed');
  };

  const handleDownloadSh = async () => {
    const payload = await loadSource();
    if (!payload) return;
    triggerDownload(
      buildBashInstaller(payload.files),
      'setup-dhanno.sh',
      'text/x-shellscript;charset=utf-8'
    );
    onLogAudit?.('setup-dhanno.sh ऑटो-इंस्टॉलर डाउनलोड हुआ', 'Code Export', 'completed');
  };

  const handleCopySingle = async () => {
    if (!selectedFile) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopiedOne(true);
      setTimeout(() => setCopiedOne(false), 1800);
    } catch {
      setError('एकल फ़ाइल कॉपी विफल।');
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
            पूरा कोड एक बार में कॉपी / डाउनलोड करें
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#58607a] dark:text-[#9aa3bd]">
            एक क्लिक में सारी फाइलें कॉपी करें, सिंगल `.txt` डाउनलोड करें, या `setup-dhanno.sh` चलाकर अपने PC/Termux पर पूरा प्रोजेक्ट अपने आप बना लें।
          </p>
        </div>
        {data && (
          <div className="font-mono text-xs tabular-nums text-[#58607a] dark:text-[#9aa3bd]">
            {data.totalFiles} फाइलें · {formatBytes(data.totalBytes)}
          </div>
        )}
      </div>

      {/* One-Click Actions */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={loading}
          onClick={handleCopyAll}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] disabled:opacity-50 dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8] whitespace-nowrap"
        >
          {copiedAll ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copiedAll ? 'पूरा कोड कॉपी हुआ!' : 'सारा कोड एक बार में कॉपी'}</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleCopyScript}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#6250e0] bg-[#eeecfc] px-4 text-sm font-medium text-[#4c3bc8] hover:bg-[#e4e0fa] disabled:opacity-50 dark:border-[#8b7cff] dark:bg-[#8b7cff]/15 dark:text-[#dcd6ff] whitespace-nowrap"
        >
          {copiedScript ? <Check className="h-4 w-4" /> : <Terminal className="h-4 w-4" />}
          <span>{copiedScript ? 'सेटअप स्क्रिप्ट कॉपी हुई!' : '1-कमांड स्क्रिप्ट कॉपी (.sh)'}</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleDownloadTxt}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3.5 text-sm font-medium text-[#141724] hover:bg-[#eef0f6] disabled:opacity-50 dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8] whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          <span>पूरा कोड (.txt)</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={handleDownloadSh}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3.5 text-sm font-medium text-[#141724] hover:bg-[#eef0f6] disabled:opacity-50 dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8] whitespace-nowrap"
        >
          <FileCode2 className="h-4 w-4" />
          <span>setup-dhanno.sh</span>
        </button>

        {!data && (
          <button
            type="button"
            disabled={loading}
            onClick={loadSource}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#e2e5f0] px-3.5 text-sm font-medium text-[#58607a] hover:bg-[#eef0f6] dark:border-[#232c45] dark:text-[#c7cee4] whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'लोड हो रहा...' : 'फ़ाइल सूची देखें'}</span>
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

      <p className="text-[11px] leading-relaxed text-[#58607a] dark:text-[#9aa3bd]">
        <strong>चलाने का तरीका:</strong> <code>setup-dhanno.sh</code> डाउनलोड या पेस्ट करके चलाएँ:{' '}
        <code>bash setup-dhanno.sh &amp;&amp; npm install &amp;&amp; npm run dev</code> (API key केवल अपनी <code>.env</code> फ़ाइल में रखें)।
        {data ? ` ${data.excludedNote}` : ''}
      </p>

      {/* Optional Individual File Browser */}
      {data && selectedFile && (
        <div className="space-y-2.5 border-t border-[#e2e5f0] pt-4 dark:border-[#232c45]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={selectedPath}
              onChange={(e) => setSelectedPath(e.target.value)}
              className="min-w-[220px] flex-1 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 font-mono text-xs text-[#141724] outline-none dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            >
              {data.files.map((f) => (
                <option key={f.path} value={f.path}>
                  {f.path} ({formatBytes(f.size)})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCopySingle}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#e2e5f0] px-3 text-xs font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:hover:bg-[#192034] whitespace-nowrap"
            >
              {copiedOne ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedOne ? 'कॉपी हुआ' : 'यह फ़ाइल कॉपी'}</span>
            </button>
          </div>

          <pre className="max-h-72 overflow-auto rounded-xl border border-[#e2e5f0] bg-[#f4f5fa] p-3 font-mono text-[12px] leading-relaxed text-[#1a1f36] dark:border-[#232c45] dark:bg-[#0d111d] dark:text-[#e4e8f7]">
            <code>{selectedFile.content}</code>
          </pre>
        </div>
      )}
    </section>
  );
};
