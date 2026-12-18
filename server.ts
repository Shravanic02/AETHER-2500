import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRateLimiter, securityHeaders } from './server/middleware/security';
import {
  generateAetherStructuredResponse,
  streamAetherResponse,
  type ChatTurnInput,
} from './server/services/aetherCoreService';
import { AETHER_DEFAULT_MODEL, isGeminiConfigured } from './server/services/geminiClient';
import type { ModuleId, SystemHealthStatus } from './src/types/aether';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODULES = new Set<ModuleId>([
  'core',
  'learning',
  'health',
  'safety',
  'communication',
  'environment',
  'resources',
  'decisions',
  'earth',
]);

function validateChatBody(body: unknown): {
  message: string;
  history: ChatTurnInput[];
  moduleContext: ModuleId;
  language: string;
} {
  if (!body || typeof body !== 'object') {
    throw Object.assign(new Error('Invalid JSON payload.'), { statusCode: 400 });
  }

  const record = body as Record<string, unknown>;
  const rawMessage = typeof record.message === 'string' ? record.message.trim() : '';
  if (!rawMessage || rawMessage.length > 8000) {
    throw Object.assign(
      new Error('Message must be a non-empty string up to 8,000 characters.'),
      { statusCode: 400 },
    );
  }

  const rawModule = typeof record.moduleContext === 'string' ? record.moduleContext : 'core';
  const moduleContext: ModuleId = ALLOWED_MODULES.has(rawModule as ModuleId)
    ? (rawModule as ModuleId)
    : 'core';

  const rawLang = typeof record.language === 'string' ? record.language.trim() : 'English';
  const language = rawLang.length >= 2 && rawLang.length <= 40 ? rawLang : 'English';

  const history: ChatTurnInput[] = [];
  if (Array.isArray(record.history)) {
    for (const item of record.history.slice(-10)) {
      if (
        item &&
        typeof item === 'object' &&
        ((item as { role?: unknown }).role === 'user' ||
          (item as { role?: unknown }).role === 'assistant') &&
        typeof (item as { content?: unknown }).content === 'string'
      ) {
        const content = (item as { content: string }).content.trim().slice(0, 6000);
        if (content) {
          history.push({
            role: (item as { role: 'user' | 'assistant' }).role,
            content,
          });
        }
      }
    }
  }

  return { message: rawMessage, history, moduleContext, language };
}

function extractApiError(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const maybeStatus = (err as { statusCode?: unknown; status?: unknown }).statusCode ??
      (err as { status?: unknown }).status;
    const message = err instanceof Error ? err.message : String(err);

    if (typeof maybeStatus === 'number' && maybeStatus >= 400 && maybeStatus < 600) {
      return { status: maybeStatus, message };
    }
    if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
      return {
        status: 403,
        message: 'Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      return {
        status: 429,
        message: 'Gemini API quota reached. Please retry shortly or check your API plan.',
      };
    }
    return { status: 500, message };
  }
  return { status: 500, message: 'Unexpected server error.' };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(express.json({ limit: '1mb' }));

  const aiRateLimiter = createRateLimiter(30);

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = isGeminiConfigured();
    const payload: SystemHealthStatus = {
      status: geminiConfigured ? 'ok' : 'degraded',
      geminiConfigured,
      model: AETHER_DEFAULT_MODEL,
      stage: 1,
      timestamp: new Date().toISOString(),
      modules: {
        core: 'live',
        learning: 'planned',
        health: 'planned',
        safety: 'planned',
        communication: 'planned',
        environment: 'planned',
        resources: 'planned',
        decisions: 'planned',
        earth: 'planned',
      },
    };
    res.json(payload);
  });

  app.post('/api/aether/chat', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const validated = validateChatBody(req.body);
      const result = await generateAetherStructuredResponse(validated);
      res.json(result);
    } catch (err) {
      const mapped = extractApiError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/aether/stream', aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const validated = validateChatBody(req.body);
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const result = await streamAetherResponse(validated, (delta) => {
        res.write(`data: ${JSON.stringify({ type: 'delta', text: delta })}\n\n`);
      });

      res.write(
        `data: ${JSON.stringify({ type: 'done', modelUsed: result.modelUsed, fullText: result.fullText })}\n\n`,
      );
      res.end();
    } catch (err) {
      const mapped = extractApiError(err);
      if (!res.headersSent) {
        res.status(mapped.status).json({ error: mapped.message });
      } else {
        res.write(`data: ${JSON.stringify({ type: 'error', error: mapped.message })}\n\n`);
        res.end();
      }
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
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AETHER 2500 server running on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start AETHER 2500 server:', err);
  process.exit(1);
});
