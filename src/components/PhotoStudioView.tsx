import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCw, Sparkles, Upload, RefreshCw } from 'lucide-react';
import type { LanguageMode } from '../types/dhanno';
import { RichText } from './RichText';

const BACKDROP_SRC = '/src/assets/images/studio_creative_backdrop_1797695510991.jpg';
const SAMPLE_PORTRAIT = '/src/assets/images/dhanno_avatar_portrait_1797695508415.jpg';

interface Filters {
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sepia: number;
  blur: number;
  rotation: number;
}

const DEFAULT_FILTERS: Filters = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  rotation: 0,
};

const PRESETS: Array<{ name: string; filters: Partial<Filters> }> = [
  { name: 'मूल', filters: DEFAULT_FILTERS },
  { name: 'स्पष्ट', filters: { brightness: 106, contrast: 115, saturation: 118, grayscale: 0, sepia: 0 } },
  { name: 'गर्म शाम', filters: { brightness: 102, contrast: 108, saturation: 115, sepia: 32, grayscale: 0 } },
  { name: 'ब्लैक & व्हाइट', filters: { brightness: 105, contrast: 120, grayscale: 100, sepia: 0 } },
  { name: 'सॉफ्ट ड्रीम', filters: { brightness: 108, contrast: 94, saturation: 110, blur: 1, sepia: 10 } },
];

interface PhotoStudioViewProps {
  language: LanguageMode;
  onLogAudit: (action: string, area: string, outcome: 'completed' | 'blocked', detail?: string) => void;
}

export const PhotoStudioView: React.FC<PhotoStudioViewProps> = ({ language, onLogAudit }) => {
  const [imageSrc, setImageSrc] = useState<string>(SAMPLE_PORTRAIT);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [caption, setCaption] = useState('');
  const [captionPos, setCaptionPos] = useState<'bottom' | 'top'>('bottom');
  const [captionColor, setCaptionColor] = useState('#ffffff');
  const [prompt, setPrompt] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      drawCanvas();
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  useEffect(() => {
    drawCanvas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, caption, captionPos, captionColor]);

  const drawCanvas = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const drawW = Math.round(img.width * scale);
    const drawH = Math.round(img.height * scale);

    const rotRad = (filters.rotation * Math.PI) / 180;
    const swap = Math.abs(filters.rotation % 180) === 90;
    canvas.width = swap ? drawH : drawW;
    canvas.height = swap ? drawW : drawH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rotRad);
    ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%) blur(${filters.blur}px)`;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    if (caption.trim()) {
      ctx.save();
      ctx.filter = 'none';
      const fontSize = Math.max(20, Math.round(canvas.width * 0.045));
      ctx.font = `600 ${fontSize}px 'Noto Sans Devanagari', 'Outfit', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const y = captionPos === 'top' ? fontSize * 1.4 : canvas.height - fontSize * 1.4;

      const gradient = ctx.createLinearGradient(
        0,
        captionPos === 'top' ? 0 : canvas.height - fontSize * 3.2,
        0,
        captionPos === 'top' ? fontSize * 3.2 : canvas.height
      );
      if (captionPos === 'top') {
        gradient.addColorStop(0, 'rgba(0,0,0,0.65)');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, fontSize * 3.2);
      } else {
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, 'rgba(0,0,0,0.7)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, canvas.height - fontSize * 3.2, canvas.width, fontSize * 3.2);
      }

      ctx.fillStyle = captionColor;
      ctx.fillText(caption.trim(), canvas.width / 2, y, canvas.width - 40);
      ctx.restore();
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('कृपया केवल छवि फ़ाइल (PNG, JPEG, WEBP) चुनें।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setError('');
        setAnalysis('');
        setImageSrc(reader.result);
        setFilters(DEFAULT_FILTERS);
        onLogAudit('फोटो संपादक में नई छवि लोड हुई', 'Photo Studio', 'completed', file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `dhanno-photo-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onLogAudit('संपादित फोटो डाउनलोड की गई', 'Photo Studio', 'completed');
    } catch {
      setError('इस छवि को डाउनलोड करने में समस्या आई। कृपया अपनी अपलोड की हुई फोटो उपयोग करें।');
    }
  };

  const handleAnalyze = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setAnalyzing(true);
    setError('');
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: dataUrl,
          prompt,
          mode: 'photo',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'विश्लेषण विफल रहा।');
      setAnalysis(data.analysis);
      onLogAudit('Gemini Vision से फोटो विश्लेषण', 'Photo Studio', 'completed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'विश्लेषण में त्रुटि आई।');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
            फोटो स्टूडियो
          </h1>
          <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
            वास्तविक Canvas एडिटर + Gemini Vision विश्लेषण · AI इमेज जनरेशन सेवा अभी Setup Required
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#e2e5f0] bg-white px-3.5 text-sm font-medium text-[#141724] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#eef0f8] dark:hover:bg-[#1a2238] whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>फोटो चुनें</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2] dark:hover:bg-[#8e80f8] whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>PNG सेव करें</span>
          </button>
        </div>
      </div>

      {/* Honest Creative Integration Status */}
      <div className="mb-6 rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
        <span className="font-semibold">AI Image Generation (Nano Banana): कनेक्ट नहीं / Setup Required — </span>
        टेक्स्ट से नई फोटो जनरेट करने के लिए paid API मॉडल आवश्यक है। अभी इस स्टूडियो में वास्तविक फोटो एडिटिंग, फिल्टर, कैप्शन ओवरले, रोटेशन, PNG डाउनलोड और Gemini Vision विश्लेषण पूरी तरह सक्रिय हैं।
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr] items-start">
        {/* Live Canvas Preview */}
        <div className="space-y-4">
          <div
            className="flex min-h-[340px] items-center justify-center overflow-hidden rounded-2xl border border-[#e2e5f0] p-4 dark:border-[#232c45]"
            style={{
              backgroundImage: `linear-gradient(rgba(11,14,23,0.72), rgba(11,14,23,0.72)), url(${BACKDROP_SRC})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <canvas
              ref={canvasRef}
              className="max-h-[460px] w-auto max-w-full rounded-xl shadow-xl"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setFilters({ ...DEFAULT_FILTERS, ...p.filters })}
                className="min-h-[36px] rounded-lg border border-[#e2e5f0] bg-white px-3 text-xs font-medium text-[#1a1f36] hover:border-[#6250e0] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#d5dbee] dark:hover:border-[#8b7cff] whitespace-nowrap"
              >
                {p.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, rotation: (f.rotation + 90) % 360 }))}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#e2e5f0] bg-white px-3 text-xs font-medium text-[#1a1f36] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#d5dbee] whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>90° घुमाएँ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setCaption('');
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#e2e5f0] bg-white px-3 text-xs font-medium text-[#58607a] hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#121726] dark:text-[#9aa3bd] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>रीसेट</span>
            </button>
          </div>
        </div>

        {/* Adjustments & Gemini Vision */}
        <div className="space-y-5 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="space-y-3.5">
            <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
              रंग और प्रकाश सुधार
            </h2>

            {(
              [
                { key: 'brightness', label: 'चमक (Brightness)', min: 40, max: 180, unit: '%' },
                { key: 'contrast', label: 'कंट्रास्ट (Contrast)', min: 40, max: 180, unit: '%' },
                { key: 'saturation', label: 'सैचुरेशन (Saturation)', min: 0, max: 200, unit: '%' },
                { key: 'sepia', label: 'वार्म / सेपिया', min: 0, max: 100, unit: '%' },
                { key: 'grayscale', label: 'ब्लैक & व्हाइट', min: 0, max: 100, unit: '%' },
                { key: 'blur', label: 'सॉफ्ट ब्लर', min: 0, max: 8, unit: 'px' },
              ] as const
            ).map((item) => (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[#394158] dark:text-[#c7cee4]">{item.label}</span>
                  <span className="font-mono tabular-nums text-[#58607a] dark:text-[#9aa3bd]">
                    {filters[item.key]}
                    {item.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  value={filters[item.key]}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, [item.key]: Number(e.target.value) }))
                  }
                  className="w-full accent-[#6250e0] dark:accent-[#8b7cff]"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2.5 border-t border-[#e2e5f0] pt-4 dark:border-[#232c45]">
            <h3 className="font-display text-sm font-semibold text-[#141724] dark:text-white">
              टेक्स्ट कैप्शन ओवरले
            </h3>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="फोटो पर हिंदी/अंग्रेज़ी कैप्शन लिखें..."
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex gap-1 rounded-lg bg-[#eef0f6] p-0.5 dark:bg-[#192034]">
                <button
                  type="button"
                  onClick={() => setCaptionPos('top')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    captionPos === 'top'
                      ? 'bg-white text-[#141724] shadow-xs dark:bg-[#2a3454] dark:text-white'
                      : 'text-[#58607a] dark:text-[#9aa3bd]'
                  }`}
                >
                  ऊपर
                </button>
                <button
                  type="button"
                  onClick={() => setCaptionPos('bottom')}
                  className={`rounded px-2.5 py-1 font-medium ${
                    captionPos === 'bottom'
                      ? 'bg-white text-[#141724] shadow-xs dark:bg-[#2a3454] dark:text-white'
                      : 'text-[#58607a] dark:text-[#9aa3bd]'
                  }`}
                >
                  नीचे
                </button>
              </div>
              <label className="flex items-center gap-2 text-[#58607a] dark:text-[#9aa3bd]">
                <span>रंग</span>
                <input
                  type="color"
                  value={captionColor}
                  onChange={(e) => setCaptionColor(e.target.value)}
                  className="h-7 w-9 cursor-pointer rounded border border-[#e2e5f0] bg-transparent dark:border-[#232c45]"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#e2e5f0] pt-4 dark:border-[#232c45]">
            <h3 className="font-display text-sm font-semibold text-[#141724] dark:text-white">
              Gemini विज़न विश्लेषण व कैप्शन सुझाव
            </h3>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="उदाहरण: इस फोटो के लिए बेहतर एडिटिंग और कैप्शन सुझाएँ"
              className="w-full rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-[#eef0f8]"
            />
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#6250e0] bg-[#eeecfc] px-4 text-sm font-medium text-[#4c3bc8] hover:bg-[#e5e1fa] disabled:opacity-50 dark:border-[#8b7cff] dark:bg-[#8b7cff]/15 dark:text-[#dcd6ff]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{analyzing ? 'विश्लेषण जारी...' : 'इस फोटो का AI विश्लेषण करें'}</span>
            </button>

            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            {analysis && (
              <div className="max-h-60 overflow-y-auto rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] p-3.5 text-sm dark:border-[#232c45] dark:bg-[#0d111d]">
                <RichText text={analysis} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
