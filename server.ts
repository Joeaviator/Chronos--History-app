import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  applyCorsHeaders,
  FALLBACK_MODEL,
  handleChat,
  handleChatStream,
  handleHealth,
  handleMuseumStory,
  handleRoundtable,
  handleRoundtableStream,
  handleScholarAnalyzeSource,
  handleScholarStudyPack,
  handleVisualizerMetadata,
  handleVisualizerRefine,
  handleVisualizerGeminiPrompt,
  handleWhatIf,
  PRIMARY_MODEL,
} from './server/geminiHandler.mjs';
import { handleVisualizerGenerate } from './server/openaiImageHandler.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (applyCorsHeaders(req, res)) {
      return;
    }
    next();
  });

  app.get('/api/health', (req: Request, res: Response) => {
    handleHealth(req, res);
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    await handleChat(req, res);
  });

  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    await handleChatStream(req, res);
  });

  app.post('/api/museum-story', async (req: Request, res: Response) => {
    await handleMuseumStory(req, res);
  });

  app.post('/api/visualizer/refine', async (req: Request, res: Response) => {
    await handleVisualizerRefine(req, res);
  });

  app.post('/api/visualizer/metadata', async (req: Request, res: Response) => {
    await handleVisualizerMetadata(req, res);
  });

  app.post('/api/visualizer/generate', async (req: Request, res: Response) => {
    await handleVisualizerGenerate(req, res);
  });

  app.post('/api/visualizer/gemini-prompt', async (req: Request, res: Response) => {
    await handleVisualizerGeminiPrompt(req, res);
  });

  app.post('/api/roundtable', async (req: Request, res: Response) => {
    await handleRoundtable(req, res);
  });

  app.post('/api/roundtable/stream', async (req: Request, res: Response) => {
    await handleRoundtableStream(req, res);
  });

  app.post('/api/what-if', async (req: Request, res: Response) => {
    await handleWhatIf(req, res);
  });

  app.post('/api/scholar/study-pack', async (req: Request, res: Response) => {
    await handleScholarStudyPack(req, res);
  });

  app.post('/api/scholar/analyze-source', async (req: Request, res: Response) => {
    await handleScholarAnalyzeSource(req, res);
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'NOT_FOUND', retryable: false });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Chronos Server] Running on http://0.0.0.0:${PORT} (mode: ${process.env.NODE_ENV || 'development'}, primaryModel: ${PRIMARY_MODEL}, fallbackModel: ${FALLBACK_MODEL})`
    );
  });
}

startServer().catch((err) => {
  console.error('[Chronos Server] Fatal startup error:', err);
  process.exit(1);
});
