import React, { useRef, useState } from 'react';
import { ShieldCheck, Smartphone, Upload } from 'lucide-react';
import type { LanguageMode } from '../types/dhanno';
import { RichText } from './RichText';

interface SimulatedAction {
  id: string;
  label: string;
  app: string;
  impact: string;
  risk: string;
}

const SAMPLE_ACTIONS: SimulatedAction[] = [
  {
    id: 'call',
    label: 'कॉल लगाने का प्रीव्यू',
    app: 'Phone Dialer (सिमुलेशन)',
    impact: 'डायलर खुलेगा, लेकिन बिना पुष्टि कॉल नहीं लगेगी।',
    risk: 'उच्च संवेदनशीलता — स्पष्ट पुष्टि आवश्यक',
  },
  {
    id: 'sms',
    label: 'SMS ड्राफ्ट भेजने का प्रीव्यू',
    app: 'Messages (सिमुलेशन)',
    impact: 'संदेश केवल समीक्षा हेतु दिखाया जाएगा।',
    risk: 'उच्च संवेदनशीलता — प्राप्तकर्ता व टेक्स्ट सत्यापन आवश्यक',
  },
  {
    id: 'settings',
    label: 'बैटरी / वाई-फाई गाइड',
    app: 'Android Settings (सिमुलेशन)',
    impact: 'सेटिंग बदलने के बजाय कदम-दर-कदम मार्गदर्शन दिया जाएगा।',
    risk: 'मध्यम संवेदनशीलता — उपयोगकर्ता नियंत्रण',
  },
];

interface PhoneAssistantViewProps {
  language: LanguageMode;
  onLogAudit: (
    action: string,
    area: string,
    outcome: 'completed' | 'blocked' | 'cancelled',
    detail?: string
  ) => void;
}

export const PhoneAssistantView: React.FC<PhoneAssistantViewProps> = ({
  language,
  onLogAudit,
}) => {
  const [screenPreview, setScreenPreview] = useState<string>('');
  const [question, setQuestion] = useState('');
  const [analysis, setAnalysis] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState<SimulatedAction | null>(null);
  const [actionResult, setActionResult] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenPreview(reader.result);
        setAnalysis('');
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeScreen = async () => {
    if (!screenPreview) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: screenPreview,
          prompt: question,
          mode: 'screen',
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'स्क्रीन विश्लेषण विफल।');
      setAnalysis(data.analysis);
      onLogAudit('स्क्रीनशॉट मार्गदर्शन (Gemini Vision)', 'Phone Assistant', 'completed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'त्रुटि आई।');
    } finally {
      setLoading(false);
    }
  };

  const permissions = [
    {
      name: 'माइक्रोफ़ोन (आवाज़ इनपुट)',
      purpose: 'सिर्फ तब जब आप माइक बटन दबाएँ।',
      status: 'ब्राउज़र अनुमति पर निर्भर',
    },
    {
      name: 'स्क्रीनशॉट अपलोड (Vision गाइड)',
      purpose: 'केवल आपके द्वारा चुनी गई तस्वीर का विश्लेषण।',
      status: 'ऑन-डिमांड सक्रिय',
    },
    {
      name: 'स्थानीय ब्राउज़र स्टोरेज',
      purpose: 'चैट इतिहास, मेमोरी और पेपर ट्रेड सेव रखने के लिए।',
      status: 'सक्रिय (Firebase बंद)',
    },
    {
      name: 'Android Accessibility / ऑटो-टैप',
      purpose: 'दूसरे ऐप पढ़ना/दबाना, कॉल या SMS नियंत्रण।',
      status: 'लॉक्ड — Native Kotlin APK आवश्यक',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 lg:pb-10">
      <div className="mb-5">
        <h1 className="font-display text-2xl font-semibold text-[#141724] dark:text-white">
          फोन सहायक और अनुमति डैशबोर्ड
        </h1>
        <p className="mt-1 text-sm text-[#58607a] dark:text-[#9aa3bd]">
          स्क्रीनशॉट समझकर अगले कदम का मार्गदर्शन · कार्रवाई पुष्टि प्रीव्यू · पारदर्शी अनुमतियाँ
        </p>
      </div>

      <div className="mb-6 rounded-xl border border-amber-300/60 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
        <span className="font-semibold">ईमानदार प्लेटफ़ॉर्म सीमा: </span>
        ब्राउज़र सुरक्षा के कारण यह Web Companion सीधे आपके Android फोन के अन्य ऐप टैप नहीं कर सकता और न कॉल/SMS लगा सकता है। लाइव Phone Co-Pilot के लिए नेटिव Kotlin APK (`com.dhanno.assistant`) आवश्यक है।
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] items-start">
        {/* Real Gemini Vision Screenshot Guide */}
        <section className="space-y-4 rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
                स्क्रीनशॉट समझकर अगला कदम जानें
              </h2>
              <p className="mt-0.5 text-xs text-[#58607a] dark:text-[#9aa3bd]">
                पासवर्ड या OTP वाले स्क्रीनशॉट अपलोड न करें।
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 text-xs font-medium hover:bg-[#eef0f6] dark:border-[#232c45] dark:bg-[#192034] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>स्क्रीनशॉट चुनें</span>
            </button>
          </div>

          {screenPreview ? (
            <div className="overflow-hidden rounded-xl border border-[#e2e5f0] bg-[#0b0e17] p-2 text-center dark:border-[#232c45]">
              <img
                src={screenPreview}
                alt="अपलोड किया गया फोन स्क्रीनशॉट"
                className="mx-auto max-h-64 rounded-lg object-contain"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#cfd5e6] px-4 py-10 text-center text-xs text-[#58607a] dark:border-[#2a3454] dark:text-[#9aa3bd]">
              <Smartphone className="mb-2 h-7 w-7 opacity-60" />
              <span>किसी भी ऐप स्क्रीन का स्क्रीनशॉट अपलोड करें और पूछें कि आगे क्या करना है।</span>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="उदाहरण: इस सेटिंग में नोटिफिकेशन कैसे बंद करूँ?"
              className="flex-1 rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] px-3 py-2 text-sm text-[#141724] outline-none focus:border-[#6250e0] dark:border-[#232c45] dark:bg-[#192034] dark:text-white"
            />
            <button
              type="button"
              disabled={!screenPreview || loading}
              onClick={handleAnalyzeScreen}
              className="min-h-[40px] rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] disabled:opacity-45 dark:bg-[#7c6bf2] whitespace-nowrap"
            >
              {loading ? 'पढ़ रही हूँ...' : 'समझाएँ'}
            </button>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          {analysis && (
            <div className="max-h-64 overflow-y-auto rounded-xl border border-[#e2e5f0] bg-[#f6f7fb] p-4 dark:border-[#232c45] dark:bg-[#0d111d]">
              <RichText text={analysis} />
            </div>
          )}
        </section>

        {/* Action Confirmation Simulator + Permissions Matrix */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
            <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
              कार्रवाई पुष्टि प्रीव्यू (सिमुलेशन)
            </h2>
            <p className="mt-1 text-xs text-[#58607a] dark:text-[#9aa3bd]">
              किसी भी संवेदनशील फोन कार्य से पहले DHANNO प्रभाव और जोखिम दिखाकर पुष्टि माँगेगी।
            </p>
            <div className="mt-3 space-y-2">
              {SAMPLE_ACTIONS.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    setPendingAction(act);
                    setActionResult('');
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#e2e5f0] px-3.5 py-2.5 text-left text-sm hover:border-[#6250e0] dark:border-[#232c45] dark:hover:border-[#8b7cff]"
                >
                  <span>{act.label}</span>
                  <span className="text-xs text-[#6250e0] dark:text-[#9d90ff]">प्रीव्यू</span>
                </button>
              ))}
            </div>
            {actionResult && (
              <p className="mt-3 rounded-lg bg-[#f6f7fb] px-3 py-2 text-xs text-[#394158] dark:bg-[#0d111d] dark:text-[#c7cee4]">
                {actionResult}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#e2e5f0] bg-white p-5 dark:border-[#232c45] dark:bg-[#121726]">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#6250e0] dark:text-[#8b7cff]" />
              <h2 className="font-display text-base font-semibold text-[#141724] dark:text-white">
                अनुमति डैशबोर्ड
              </h2>
            </div>
            <div className="divide-y divide-[#e2e5f0] dark:divide-[#232c45]">
              {permissions.map((perm) => (
                <div key={perm.name} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-sm">
                    <span className="font-medium text-[#141724] dark:text-white">{perm.name}</span>
                    <span className="text-[11px] text-[#58607a] dark:text-[#9aa3bd]">
                      {perm.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#58607a] dark:text-[#9aa3bd]">{perm.purpose}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Action Confirmation Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e2e5f0] bg-white p-6 shadow-xl dark:border-[#232c45] dark:bg-[#121726]">
            <h3 className="font-display text-lg font-semibold text-[#141724] dark:text-white">
              कार्रवाई पुष्टि आवश्यक
            </h3>
            <div className="mt-3 space-y-2 rounded-xl bg-[#f6f7fb] p-3.5 text-xs dark:bg-[#0d111d]">
              <div><span className="font-semibold">कार्य:</span> {pendingAction.label}</div>
              <div><span className="font-semibold">ऐप/स्रोत:</span> {pendingAction.app}</div>
              <div><span className="font-semibold">प्रभाव:</span> {pendingAction.impact}</div>
              <div className="text-amber-700 dark:text-amber-300">
                <span className="font-semibold">सुरक्षा स्तर:</span> {pendingAction.risk}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onLogAudit(`फोन एक्शन रद्द: ${pendingAction.label}`, 'Phone Assistant', 'cancelled');
                  setActionResult(`"${pendingAction.label}" रद्द किया गया — Audit लॉग में दर्ज।`);
                  setPendingAction(null);
                }}
                className="min-h-[40px] rounded-xl border border-[#e2e5f0] px-4 text-sm font-medium hover:bg-[#eef0f6] dark:border-[#232c45]"
              >
                रद्द करें
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogAudit(
                    `फोन एक्शन सिमुलेशन पुष्टि: ${pendingAction.label}`,
                    'Phone Assistant',
                    'completed',
                    'कोई वास्तविक कॉल/SMS/सिस्टम बदलाव नहीं किया गया'
                  );
                  setActionResult(
                    `सिमुलेशन पुष्टि दर्ज: "${pendingAction.label}" (वेब वातावरण में कोई वास्तविक फोन कार्य निष्पादित नहीं होता)।`
                  );
                  setPendingAction(null);
                }}
                className="min-h-[40px] rounded-xl bg-[#6250e0] px-4 text-sm font-medium text-white hover:bg-[#5240cf] dark:bg-[#7c6bf2]"
              >
                सिमुलेशन पुष्टि
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
