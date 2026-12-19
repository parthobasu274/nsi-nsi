import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

interface InteractionStepLike {
  type?: string;
  summary?: Array<{ type?: string; text?: string }>;
  content?: Array<{ type?: string; text?: string }>;
  name?: string;
  arguments?: unknown;
  query?: string;
  queries?: string[];
}

function extractStepsSummary(interaction: {
  id?: string;
  status?: string;
  error?: unknown;
  steps?: InteractionStepLike[];
}) {
  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  let fullOutput = '';
  const timeline: Array<{
    index: number;
    type: string;
    label: string;
    detail?: string;
  }> = [];

  steps.forEach((step, idx) => {
    const stepType = step.type || 'step';
    if (stepType === 'model_output') {
      const texts = (step.content || [])
        .filter((c) => c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text as string);
      if (texts.length > 0) {
        fullOutput += texts.join('');
      }
      timeline.push({
        index: idx + 1,
        type: 'model_output',
        label: 'Synthesizing findings',
      });
    } else if (stepType === 'thought') {
      const thoughtText = Array.isArray(step.summary)
        ? step.summary
            .filter((c) => c.type === 'text' && typeof c.text === 'string')
            .map((c) => c.text as string)
            .join('')
        : '';
      timeline.push({
        index: idx + 1,
        type: 'thought',
        label: 'Planning research step',
        detail: thoughtText || undefined,
      });
    } else if (stepType === 'google_search_call') {
      const q = Array.isArray(step.queries)
        ? step.queries.join(', ')
        : typeof step.query === 'string'
        ? step.query
        : undefined;
      timeline.push({
        index: idx + 1,
        type: 'google_search_call',
        label: 'Searching web sources',
        detail: q,
      });
    } else if (stepType === 'google_search_result') {
      timeline.push({
        index: idx + 1,
        type: 'google_search_result',
        label: 'Reading search results',
      });
    } else if (stepType === 'url_context_call') {
      timeline.push({
        index: idx + 1,
        type: 'url_context_call',
        label: 'Inspecting reference URL',
      });
    } else if (stepType === 'code_execution_call') {
      timeline.push({
        index: idx + 1,
        type: 'code_execution_call',
        label: 'Analyzing data',
      });
    }
  });

  return {
    id: interaction.id,
    status: interaction.status || 'in_progress',
    error: interaction.error ? String(interaction.error) : null,
    timeline,
    reportText: fullOutput,
  };
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(getAiClient()),
    });
  });

  app.post('/api/research', async (req, res) => {
    const { topic, context, previousInteractionId, approvePlan } = req.body as {
      topic?: string;
      context?: string;
      previousInteractionId?: string;
      approvePlan?: boolean;
    };

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({ error: 'অনুগ্রহ করে একটি গবেষণার বিষয় লিখুন।' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(403).json({
        error:
          'ডিপ রিসার্চ চালানোর জন্য একটি সক্রিয় পেইড Gemini API Key প্রয়োজন (Settings > Secrets প্যানেলে GEMINI_API_KEY সেট করুন)। মূল প্রশ্ন ব্যাংক, রিডিং মোড ও মক টেস্ট সম্পূর্ণ অফলাইনেই কাজ করে।',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const prompt = previousInteractionId
        ? topic.trim()
        : `Bangladesh Government & NSI Recruitment Exam Preparation Research:\nTopic: ${topic.trim()}\n${
            context ? `Context: ${context.trim()}\n` : ''
          }\nProvide a structured, well-cited brief in Bengali (with key English terms where helpful) tailored for NSI / BCS job candidates, including verified facts, dates, key figures, and sample exam takeaways with cited URLs.`;

      const interaction = (await ai.interactions.create({
        agent: 'deep-research-preview-04-2026',
        input: prompt,
        background: true,
        stream: false,
        ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
        agent_config: {
          type: 'deep-research',
          thinking_summaries: 'auto',
          ...(approvePlan === false ? { collaborative_planning: true } : {}),
        },
      } as Parameters<typeof ai.interactions.create>[0])) as { id?: string; status?: string };

      res.json({
        interactionId: interaction.id,
        status: interaction.status || 'in_progress',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Deep Research request failed.';
      const statusCode =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  app.get('/api/research/:id', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(403).json({
        error: 'Gemini API key is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.get(req.params.id);
      const summary = extractStepsSummary(
        interaction as unknown as {
          id?: string;
          status?: string;
          error?: unknown;
          steps?: InteractionStepLike[];
        }
      );
      res.json(summary);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to poll research status.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE) ||
      Boolean(process.env.APP_URL);
    if (disableHmr) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NSI PrepDesk server listening on http://localhost:${PORT}`);
  });
}

createServer();
