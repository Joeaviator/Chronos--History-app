import { recordTelemetry, ServerApiError, sendErrorResponse } from './geminiHandler.mjs';

export const OPENAI_IMAGE_MODEL = 'gpt-image-1-mini';
const OPENAI_TIMEOUT_MS = 45000;

function sanitizeSecretText(msg) {
  return String(msg)
    .replace(/sk-[0-9A-Za-z_-]+/g, '[REDACTED_OPENAI_KEY]')
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

export function getOpenAiApiKey() {
  return (process.env.OPENAI_API_KEY || '').trim();
}

function sendJson(res, status, payload) {
  if (typeof res.status === 'function') {
    res.status(status).json(payload);
    return;
  }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function parseBodyValue(body) {
  if (Buffer.isBuffer(body)) {
    try {
      return JSON.parse(body.toString('utf8'));
    } catch {
      return {};
    }
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  if (body && typeof body === 'object') {
    return body;
  }
  return {};
}

async function readRequestBody(req) {
  if (req.body !== undefined) {
    return parseBodyValue(req.body);
  }
  if (typeof req[Symbol.asyncIterator] === 'function' && !req.readableEnded) {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    if (chunks.length > 0) {
      return parseBodyValue(Buffer.concat(chunks));
    }
  }
  return {};
}

export async function handleVisualizerGenerate(req, res) {
  const start = Date.now();
  try {
    const body = await readRequestBody(req);
    const { prompt, quality = 'low', size = '1536x1024' } = body;

    if (typeof prompt !== 'string' || !prompt.trim()) {
      throw new ServerApiError('Scene prompt is required.', 400, 'EMPTY_PROMPT', 'validation', false);
    }

    const safePrompt = prompt.trim().slice(0, 1500);
    const safeQuality = quality === 'medium' ? 'medium' : 'low';
    const safeSize = size === '1024x1024' ? '1024x1024' : '1536x1024';
    const creditsUsed = safeQuality === 'medium' ? 2 : 1;

    const apiKey = getOpenAiApiKey();
    if (!apiKey) {
      sendJson(res, 200, {
        ok: false,
        fallback: true,
        provider: 'preview',
        model: 'pollinations-flux',
        reason: 'OPENAI_NOT_CONFIGURED',
        creditsUsed: 0,
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS);

    let openAiResponse;
    try {
      openAiResponse = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: OPENAI_IMAGE_MODEL,
          prompt: safePrompt,
          size: safeSize,
          quality: safeQuality,
          n: 1,
          output_format: 'webp',
          output_compression: 82,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!openAiResponse.ok) {
      const rawErr = sanitizeSecretText(await openAiResponse.text().catch(() => ''));
      console.error(`[Chronos OpenAI Image Error] status=${openAiResponse.status} detail=${rawErr.slice(0, 300)}`);

      if (openAiResponse.status === 401 || openAiResponse.status === 403) {
        throw new ServerApiError(
          'Studio image generation key is invalid or unauthorized.',
          503,
          'OPENAI_AUTH_ERROR',
          'auth_config',
          false
        );
      }
      if (openAiResponse.status === 429) {
        throw new ServerApiError(
          'Image studio rate limit reached. Try again shortly or browse the free Time Atlas.',
          429,
          'OPENAI_RATE_LIMIT',
          'rate_limit',
          true
        );
      }
      throw new ServerApiError(
        'Studio image generation is temporarily unavailable.',
        502,
        'OPENAI_GENERATION_FAILED',
        'provider_unavailable',
        true
      );
    }

    const payload = await openAiResponse.json();
    const b64 = payload?.data?.[0]?.b64_json;
    const directUrl = payload?.data?.[0]?.url;

    const imageUrl =
      typeof b64 === 'string' && b64.length > 0
        ? `data:image/webp;base64,${b64}`
        : typeof directUrl === 'string' && directUrl.startsWith('https://')
          ? directUrl
          : '';

    if (!imageUrl) {
      throw new ServerApiError(
        'Studio image generator returned an empty image.',
        502,
        'OPENAI_EMPTY_IMAGE',
        'provider_unavailable',
        true
      );
    }

    recordTelemetry({
      timestamp: new Date().toISOString(),
      endpoint: '/api/visualizer/generate',
      figureId: null,
      providerStatus: 200,
      latencyMs: Date.now() - start,
      failureCategory: 'none',
      retryAttempts: 0,
      modelUsed: `${OPENAI_IMAGE_MODEL}:${safeQuality}`,
    });

    sendJson(res, 200, {
      ok: true,
      fallback: false,
      provider: 'openai',
      model: OPENAI_IMAGE_MODEL,
      quality: safeQuality,
      size: safeSize,
      creditsUsed,
      imageUrl,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      sendErrorResponse(
        res,
        new ServerApiError('Image rendering took too long. Please try again.', 504, 'IMAGE_TIMEOUT', 'timeout', true)
      );
      return;
    }
    sendErrorResponse(res, err);
  }
}
