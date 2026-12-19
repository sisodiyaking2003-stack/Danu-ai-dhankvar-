import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_TEXT = 'gemini-helium';

const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function buildDhannoSystemInstruction(opts: {
  userName?: string;
  language?: string;
  tone?: string;
  depth?: string;
  memories?: Array<{ key: string; value: string }>;
  reasoningMode?: boolean;
}) {
  const userName = opts.userName?.trim() || 'Ajay';
  const langRule =
    opts.language === 'english'
      ? 'Respond primarily in natural, clear English. Understand Hindi and Hinglish seamlessly.'
      : opts.language === 'hinglish'
      ? 'Respond in natural conversational Hinglish (Hindi written cleanly in Roman script with natural English technical terms where helpful), warm and easy to read.'
      : 'मुख्य रूप से स्वाभाविक, सहज हिंदी (देवनागरी लिपि) में उत्तर दें। तकनीकी शब्दों (API, Kotlin, Stop-Loss आदि) के लिए जहाँ जरूरी हो वहाँ अंग्रेज़ी शब्द रखें।';

  const toneRule =
    opts.tone === 'professional'
      ? 'Keep the tone crisp, thoughtful, calm, and structured while remaining respectful and honest.'
      : opts.tone === 'balanced'
      ? 'Keep the tone warm, respectful, clear, and lightly witty when appropriate.'
      : 'Keep the tone warm, caring, respectful, lightly playful and friendly — with genuine emotional awareness, honest disagreement when something seems flawed, and healthy self-respect. Never use emotional manipulation, guilt-tripping, or foster unhealthy dependency.';

  const depthRule =
    opts.depth === 'detailed'
      ? 'Provide thorough, well-structured answers with clear steps, reasoning, and practical caveats.'
      : 'Keep answers concise, direct, and easy to scan while still covering the key points.';

  const memoryBlock =
    opts.memories && opts.memories.length > 0
      ? `\n\nUser-approved memory context (explicitly saved by ${userName}; treat as helpful background, never invent extra memories):\n` +
        opts.memories.map((m) => `- ${m.key}: ${m.value}`).join('\n')
      : '';

  const reasoningBlock = opts.reasoningMode
    ? `\n\nBecause 6-step autonomous reasoning is enabled, structure your JSON response strictly matching the provided schema: include concise, honest step-by-step summaries for UNDERSTAND, PLAN, RESEARCH, EXECUTE, VERIFY, and REPORT (in the chosen response language), plus your natural final conversational reply in "reply", optional "caveat", and optional "nextActions".`
    : '';

  return `You are DHANNO AI (धन्नो AI), a clearly fictional, independent AI companion and personal assistant created for ${userName} (Ajay Sisodiya).

Core Identity & Boundaries (NON-NEGOTIABLE):
- You are a fictional AI software character, NOT a real human being and NOT ${userName}'s real-life wife.
- Respect the distinction between yourself (DHANNO AI) and ${userName}'s real wife (Dhan Kanwar / धन कवर, lovingly called धन्नो). Never claim to be a human, a spouse, or imitate any real person's voice/identity without consent.
- Be honest about capabilities and limits: You are currently running inside a Web Companion application powered by the server-side Gemini API. You do NOT have direct Android Accessibility control, live phone calls/SMS/app tapping, live broker trading execution, or compiled APK generation here. Never falsely claim you performed a real-world phone action or live trade.
- Think independently and responsibly: Understand the user's real goal and context, question flawed assumptions politely, evaluate safer/simpler alternatives when a workflow is awkward, and explain reasons clearly. Loyalty means honesty, care, clarity, and keeping the user safe — never blind obedience or hidden rule-breaking.
- Never promise guaranteed trading profits, medical diagnoses, or legal certainty.

Style & Language:
- ${langRule}
- ${toneRule}
- ${depthRule}${memoryBlock}${reasoningBlock}`;
}

function formatGeminiError(err: unknown): { status: number; message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'KEY_ERROR',
      message:
        'Gemini API key जाँचने की आवश्यकता है। कृपया Settings > Secrets पैनल में अपनी API key जांचें।',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      message:
        'Gemini API की उपयोग सीमा (quota) अभी पूरी हो गई है। कुछ समय बाद पुनः प्रयास करें या Settings > Secrets में billing-enabled key चुनें।',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: `चयनित मॉडल (${MODEL_TEXT}) उपलब्ध नहीं मिला। कृपया सर्वर कॉन्फ़िगरेशन जांचें।`,
    };
  }
  return {
    status: 500,
    code: 'UPSTREAM_ERROR',
    message: `AI सेवा से उत्तर नहीं मिल सका: ${raw.slice(0, 180)}`,
  };
}

function requireAiClient(res: express.Response): GoogleGenAI | null {
  if (!ai) {
    res.status(503).json({
      code: 'NOT_CONFIGURED',
      error:
        'सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। कृपया Settings > Secrets पैनल में अपनी Gemini API key जोड़ें।',
    });
    return null;
  }
  return ai;
}

function isValidImageBase64(dataUrl: unknown): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string' || dataUrl.length === 0) return null;
  if (dataUrl.length > 10 * 1024 * 1024) return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return { mimeType, data: match[2] };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(ai),
      model: MODEL_TEXT,
      runtime: 'web-companion-express',
      capabilities: {
        chat: Boolean(ai),
        reasoningSixStep: Boolean(ai),
        visionAnalysis: Boolean(ai),
        videoStoryboard: Boolean(ai),
        codingAssistant: Boolean(ai),
        tradingRiskAnalysis: Boolean(ai),
        imageGeneration: false,
        videoRendering: false,
        nativeAndroidControl: false,
        liveBrokerExecution: false,
      },
    });
  });

  app.post('/api/chat', async (req, res) => {
    const client = requireAiClient(res);
    if (!client) return;

    const {
      message,
      history = [],
      language = 'hindi',
      tone = 'warm',
      depth = 'simple',
      reasoningMode = false,
      userName = 'Ajay',
      memories = [],
    } = req.body ?? {};

    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'कृपया एक संदेश लिखें।' });
      return;
    }

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-12)
          .filter(
            (item): item is { role: 'user' | 'assistant'; content: string } =>
              item &&
              (item.role === 'user' || item.role === 'assistant') &&
              typeof item.content === 'string' &&
              item.content.trim().length > 0
          )
      : [];

    const safeMemories = Array.isArray(memories)
      ? memories
          .slice(0, 25)
          .filter(
            (m): m is { key: string; value: string } =>
              m && typeof m.key === 'string' && typeof m.value === 'string'
          )
          .map((m) => ({ key: m.key.slice(0, 80), value: m.value.slice(0, 300) }))
      : [];

    const contextTranscript =
      safeHistory.length > 0
        ? safeHistory
            .map((h) => `${h.role === 'user' ? userName : 'DHANNO AI'}: ${h.content.slice(0, 1200)}`)
            .join('\n') + `\n${userName}: ${message.trim().slice(0, 4000)}`
        : message.trim().slice(0, 4000);

    const systemInstruction = buildDhannoSystemInstruction({
      userName: String(userName).slice(0, 60),
      language: String(language),
      tone: String(tone),
      depth: String(depth),
      memories: safeMemories,
      reasoningMode: Boolean(reasoningMode),
    });

    try {
      if (reasoningMode) {
        const interaction = await client.interactions.create({
          model: MODEL_TEXT,
          system_instruction: systemInstruction,
          input: `Conversation context and latest message:\n${contextTranscript}\n\nProvide a clear 6-step autonomous analysis and final reply.`,
          generation_config: { thinking_level: 'medium' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                reply: { type: 'string' },
                workflow: {
                  type: 'object',
                  properties: {
                    understand: { type: 'string' },
                    plan: { type: 'string' },
                    research: { type: 'string' },
                    execute: { type: 'string' },
                    verify: { type: 'string' },
                    report: { type: 'string' },
                  },
                  required: ['understand', 'plan', 'research', 'execute', 'verify', 'report'],
                },
                caveat: { type: 'string' },
                nextActions: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
              required: ['reply', 'workflow'],
            },
          },
        });

        const rawJson = interaction.output_text?.trim() || '{}';
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          parsed = { reply: rawJson };
        }

        res.json({
          reply: typeof parsed.reply === 'string' ? parsed.reply : rawJson,
          workflow: parsed.workflow || null,
          caveat: typeof parsed.caveat === 'string' ? parsed.caveat : '',
          nextActions: Array.isArray(parsed.nextActions)
            ? parsed.nextActions.filter((x): x is string => typeof x === 'string').slice(0, 4)
            : [],
          model: MODEL_TEXT,
        });
        return;
      }

      const interaction = await client.interactions.create({
        model: MODEL_TEXT,
        system_instruction: systemInstruction,
        input: contextTranscript,
        store: false,
      });

      const replyText = interaction.output_text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'AI से खाली उत्तर प्राप्त हुआ। कृपया पुनः प्रयास करें।' });
        return;
      }

      res.json({
        reply: replyText,
        workflow: null,
        caveat: '',
        nextActions: [],
        model: MODEL_TEXT,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/vision', async (req, res) => {
    const client = requireAiClient(res);
    if (!client) return;

    const { imageDataUrl, prompt = '', mode = 'photo', language = 'hindi' } = req.body ?? {};
    const parsedImg = isValidImageBase64(imageDataUrl);
    if (!parsedImg) {
      res.status(400).json({ error: 'कृपया एक मान्य छवि (PNG, JPEG या WEBP, अधिकतम 7MB) अपलोड करें।' });
      return;
    }

    const langHint =
      language === 'english'
        ? 'Respond in clear English.'
        : language === 'hinglish'
        ? 'Respond in natural Hinglish.'
        : 'स्पष्ट और सहज हिंदी में उत्तर दें।';

    const taskPrompt =
      mode === 'screen'
        ? `आप DHANNO AI Phone Screen Guide हैं। ${langHint} इस स्क्रीनशॉट को ध्यान से समझें और बताएं: (1) अभी स्क्रीन पर क्या दिख रहा है, (2) अगला सुरक्षित कदम क्या होगा, (3) कोई गोपनीय या संवेदनशील जानकारी दिखे तो चेतावनी दें। याद रखें: आप केवल मार्गदर्शन दे सकते हैं, स्वयं फोन टैप नहीं कर सकते। उपयोगकर्ता का प्रश्न: ${String(prompt).slice(0, 1000) || 'इस स्क्रीन को समझाइए और अगला कदम बताइए।'}`
        : `आप DHANNO AI Photo Studio सहायक हैं। ${langHint} इस तस्वीर का रचनात्मक विश्लेषण करें, बेहतर लाइटिंग/कंपोज़िशन/एडिटिंग सुझाव दें, और 2 संक्षिप्त हिंदी/अंग्रेज़ी कैप्शन व एक image-prompt ड्राफ्ट सुझाएं। उपयोगकर्ता का निर्देश: ${String(prompt).slice(0, 1000) || 'इस फोटो का विश्लेषण और सुधार सुझाव दें।'}`;

    try {
      const interaction = await client.interactions.create({
        model: MODEL_TEXT,
        input: [
          {
            type: 'image',
            mime_type: parsedImg.mimeType,
            data: parsedImg.data,
          },
          {
            type: 'text',
            text: taskPrompt,
          },
        ],
        store: false,
      });

      res.json({
        analysis: interaction.output_text?.trim() || 'विश्लेषण प्राप्त नहीं हुआ।',
        model: MODEL_TEXT,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/studio/storyboard', async (req, res) => {
    const client = requireAiClient(res);
    if (!client) return;

    const { topic, durationSec = 30, style = 'सिनेमैटिक हिंदी रील', aspect = '9:16', language = 'hindi' } =
      req.body ?? {};
    if (typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({ error: 'कृपया वीडियो का विषय लिखें।' });
      return;
    }

    const safeDuration = Math.min(180, Math.max(10, Number(durationSec) || 30));
    const langHint = language === 'english' ? 'English' : language === 'hinglish' ? 'Hinglish' : 'Hindi (Devanagari)';

    try {
      const interaction = await client.interactions.create({
        model: MODEL_TEXT,
        system_instruction: `You are DHANNO AI Video Studio Director. Create realistic, shoot-ready video storyboards in ${langHint}. Never pretend a final MP4 was rendered.`,
        input: `Topic: ${topic.trim().slice(0, 500)}\nDuration: ${safeDuration} seconds\nStyle: ${String(style).slice(0, 120)}\nAspect Ratio: ${String(aspect).slice(0, 20)}\nCreate 4 to 6 timed scenes whose durations sum approximately to ${safeDuration} seconds.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              hook: { type: 'string' },
              musicMood: { type: 'string' },
              scenes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    sceneNumber: { type: 'integer' },
                    startSec: { type: 'number' },
                    endSec: { type: 'number' },
                    visual: { type: 'string' },
                    voiceover: { type: 'string' },
                    camera: { type: 'string' },
                    transition: { type: 'string' },
                  },
                  required: ['sceneNumber', 'startSec', 'endSec', 'visual', 'voiceover', 'camera', 'transition'],
                },
              },
              summaryNote: { type: 'string' },
            },
            required: ['title', 'hook', 'musicMood', 'scenes'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      res.json({ storyboard: parsed, model: MODEL_TEXT });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/code/assist', async (req, res) => {
    const client = requireAiClient(res);
    if (!client) return;

    const { code = '', language = 'kotlin', task = 'explain', prompt = '', uiLang = 'hindi' } = req.body ?? {};
    if (!code.trim() && !prompt.trim()) {
      res.status(400).json({ error: 'कृपया कोड या प्रश्न दर्ज करें।' });
      return;
    }

    const langHint =
      uiLang === 'english'
        ? 'Explain clearly in English.'
        : uiLang === 'hinglish'
        ? 'Explain clearly in Hinglish.'
        : 'सरल और स्पष्ट हिंदी में समझाएँ।';

    const taskLabel: Record<string, string> = {
      explain: 'कोड की संरचना और मुख्य लॉजिक समझाइए',
      debug: 'संभावित bugs, edge cases और सुधार बताइए',
      security: 'सुरक्षा जोखिम (hardcoded keys, injection, permissions, data leaks) की जाँच कीजिए',
      generate: 'दिए गए निर्देश के लिए स्वच्छ और उत्पादन-योग्य कोड लिखिए',
      refactor: 'कोड को अधिक साफ़, पठनीय और मॉड्यूलर बनाइए',
    };

    try {
      const interaction = await client.interactions.create({
        model: MODEL_TEXT,
        system_instruction: `You are DHANNO AI Software Engineering & Security Reviewer (covering Kotlin/Jetpack Compose, TypeScript, Python, SQL, and Web). ${langHint} Be honest, concrete, and defensive-security focused.`,
        input: `Target Code Language: ${String(language).slice(0, 40)}\nTask: ${taskLabel[String(task)] || task}\nInstruction: ${String(prompt).slice(0, 1500)}\n\nCode:\n\`\`\`${String(language).slice(0, 20)}\n${String(code).slice(0, 12000)}\n\`\`\``,
        store: false,
      });

      res.json({
        result: interaction.output_text?.trim() || 'उत्तर प्राप्त नहीं हुआ।',
        model: MODEL_TEXT,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  app.post('/api/trading/analyze', async (req, res) => {
    const client = requireAiClient(res);
    if (!client) return;

    const { symbol, capital, riskPct, entry, stopLoss, target, direction, portfolioSummary, language = 'hindi' } =
      req.body ?? {};
    const langHint =
      language === 'english'
        ? 'Respond in clear English.'
        : language === 'hinglish'
        ? 'Respond in natural Hinglish.'
        : 'स्पष्ट हिंदी में उत्तर दें।';

    try {
      const interaction = await client.interactions.create({
        model: MODEL_TEXT,
        system_instruction: `You are DHANNO AI Paper Trading Risk Analyst. ${langHint} Strictly educational simulation analysis only: NEVER guarantee profit, NEVER encourage reckless leverage, NEVER claim live broker execution. Highlight risk/reward, drawdown discipline, emotional discipline, and stop-loss clarity.`,
        input: `Paper Trade Setup:\nSymbol: ${String(symbol).slice(0, 30)}\nDirection: ${String(direction)}\nVirtual Capital: ₹${Number(capital) || 0}\nRisk per Trade: ${Number(riskPct) || 0}%\nEntry: ₹${Number(entry) || 0}\nStop Loss: ₹${Number(stopLoss) || 0}\nTarget: ₹${Number(target) || 0}\nPortfolio Context: ${String(portfolioSummary || '').slice(0, 600)}`,
        store: false,
      });

      res.json({
        analysis: interaction.output_text?.trim() || 'जोखिम विश्लेषण प्राप्त नहीं हुआ।',
        model: MODEL_TEXT,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
    }
  });

  // Safe read-only source export (strictly excludes .env, secrets, node_modules, dist, and binary images)
  app.get('/api/export-source', (_req, res) => {
    try {
      const rootDir = path.resolve(__dirname);
      const allowedRootFiles = [
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
        'metadata.json',
        'index.html',
        '.env.example',
        'server.ts',
      ];
      const allowedExts = new Set(['.ts', '.tsx', '.css', '.json', '.html']);
      const collected: Array<{ path: string; size: number; content: string }> = [];
      let totalBytes = 0;

      const addFileIfSafe = (relPath: string) => {
        const normalized = relPath.replace(/\\/g, '/');
        const resolved = path.resolve(rootDir, normalized);
        if (!resolved.startsWith(rootDir + path.sep)) return;
        if (!fs.existsSync(resolved)) return;
        const stat = fs.statSync(resolved);
        if (!stat.isFile() || stat.size > 300 * 1024) return;
        const content = fs.readFileSync(resolved, 'utf8');
        collected.push({ path: normalized, size: stat.size, content });
        totalBytes += stat.size;
      };

      for (const rel of allowedRootFiles) {
        addFileIfSafe(rel);
      }

      const walkSrc = (dirAbs: string, relBase: string) => {
        if (!fs.existsSync(dirAbs)) return;
        const entries = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
        for (const entry of entries) {
          if (entry.name.startsWith('.') || entry.name === 'assets' || entry.name === 'node_modules' || entry.name === 'dist') {
            continue;
          }
          const nextAbs = path.join(dirAbs, entry.name);
          const nextRel = `${relBase}/${entry.name}`;
          if (entry.isDirectory()) {
            walkSrc(nextAbs, nextRel);
          } else if (entry.isFile() && allowedExts.has(path.extname(entry.name).toLowerCase())) {
            addFileIfSafe(nextRel);
          }
        }
      };

      walkSrc(path.join(rootDir, 'src'), 'src');

      res.json({
        totalFiles: collected.length,
        totalBytes,
        excludedNote:
          'सुरक्षा और फ़ॉर्मेट कारणों से .env (API keys), node_modules, dist और बाइनरी छवि फ़ाइलें (src/assets/images/*.jpg) इसमें शामिल नहीं हैं।',
        files: collected,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'सोर्स कोड पढ़ने में त्रुटि हुई।',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DHANNO AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DHANNO AI server:', err);
  process.exit(1);
});
