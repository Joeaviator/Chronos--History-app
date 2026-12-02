import fs from 'node:fs';
import { GoogleGenAI, ThinkingLevel, Type, type Content } from '@google/genai';

export const PRIMARY_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const PRIMARY_TIMEOUT_MS = 9000;
export const FALLBACK_TIMEOUT_MS = 14000;
export const STREAM_CHUNK_TIMEOUT_MS = 14000;

export type FailureCategory =
  | 'none'
  | 'timeout'
  | 'connection'
  | 'provider_unavailable'
  | 'rate_limit'
  | 'auth_config'
  | 'validation'
  | 'internal';

export interface TelemetryRecord {
  timestamp: string;
  endpoint: string;
  figureId?: string | null;
  providerStatus: number;
  latencyMs: number;
  failureCategory: FailureCategory;
  retryAttempts: number;
  modelUsed: string;
}

export interface ApiErrorPayload {
  error: string;
  code: string;
  category: FailureCategory;
  retryable: boolean;
  status: number;
}

export interface MinimalRequest {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  on?: (event: string, listener: () => void) => void;
}

export interface MinimalResponse {
  writableEnded?: boolean;
  setHeader: (name: string, value: string) => void;
  status: (code: number) => MinimalResponse;
  json: (body: unknown) => void;
  write: (chunk: string) => boolean;
  end: () => void;
  flushHeaders?: () => void;
  on?: (event: string, listener: () => void) => void;
}

export class ServerApiError extends Error {
  public readonly code: string;
  public readonly category: FailureCategory;
  public readonly retryable: boolean;
  public readonly status: number;

  constructor(
    message: string,
    status: number,
    code: string,
    category: FailureCategory,
    retryable: boolean
  ) {
    super(message);
    this.name = 'ServerApiError';
    this.status = status;
    this.code = code;
    this.category = category;
    this.retryable = retryable;
  }
}

function sanitizeSecretText(msg: string): string {
  return msg
    .replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

export function recordTelemetry(record: TelemetryRecord): void {
  const line = JSON.stringify(record);
  if (record.failureCategory === 'none') {
    console.info(`[Chronos Telemetry] ${line}`);
  } else {
    console.warn(`[Chronos Telemetry] ${line}`);
  }
  try {
    fs.appendFileSync('/tmp/chronos-api.log', `${line}\n`);
  } catch {
    // Non-fatal in serverless/read-only environments
  }
}

function logAdminSecurityOrConfigError(context: string, detail: string): void {
  const safeDetail = sanitizeSecretText(detail);
  console.error(`[Chronos Admin Alert] [${new Date().toISOString()}] ${context}: ${safeDetail}`);
  try {
    fs.appendFileSync(
      '/tmp/chronos-api.log',
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'ADMIN_ALERT',
        context,
        detail: safeDetail,
      }) + '\n'
    );
  } catch {
    // ignore
  }
}

export function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_IMAGE || '').trim();
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    logAdminSecurityOrConfigError(
      'GEMINI_AUTH_CONFIG',
      'Missing GEMINI_API_KEY / GEMINI_API_KEY_IMAGE environment variable on backend.'
    );
    throw new ServerApiError(
      'Historical communication is temporarily unavailable.',
      503,
      'AUTH_CONFIG_ERROR',
      'auth_config',
      false
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyGeminiError(err: unknown): { userError: ServerApiError; rawMessage: string; rawStatus: number } {
  if (err instanceof ServerApiError) {
    return { userError: err, rawMessage: err.message, rawStatus: err.status };
  }

  const rawMessage = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  const statusMatch = rawMessage.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/);
  const extractedStatus =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : statusMatch
        ? Number(statusMatch[1])
        : 500;

  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('deadline_exceeded') ||
    extractedStatus === 408 ||
    extractedStatus === 504
  ) {
    return {
      rawMessage,
      rawStatus: extractedStatus || 504,
      userError: new ServerApiError(
        'Your character is taking longer than expected. Try again.',
        504,
        'REQUEST_TIMEOUT',
        'timeout',
        true
      ),
    };
  }

  if (
    extractedStatus === 401 ||
    extractedStatus === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthenticated')
  ) {
    logAdminSecurityOrConfigError('GEMINI_AUTH_REJECTED', `status=${extractedStatus} ${rawMessage}`);
    return {
      rawMessage,
      rawStatus: extractedStatus,
      userError: new ServerApiError(
        'Historical communication is temporarily unavailable.',
        503,
        'AUTH_CONFIG_ERROR',
        'auth_config',
        false
      ),
    };
  }

  if (extractedStatus === 404 || lower.includes('not_found')) {
    logAdminSecurityOrConfigError('GEMINI_MODEL_NOT_FOUND', `status=${extractedStatus} ${rawMessage}`);
    return {
      rawMessage,
      rawStatus: 404,
      userError: new ServerApiError(
        'Historical communication is temporarily unavailable.',
        503,
        'MODEL_NOT_FOUND',
        'provider_unavailable',
        true
      ),
    };
  }

  if (
    extractedStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('rate limit') ||
    lower.includes('quota')
  ) {
    logAdminSecurityOrConfigError('GEMINI_QUOTA_RATE_LIMIT', `status=${extractedStatus} ${rawMessage}`);
    return {
      rawMessage,
      rawStatus: 429,
      userError: new ServerApiError(
        'Historical communication is temporarily unavailable.',
        429,
        'RATE_LIMITED',
        'rate_limit',
        true
      ),
    };
  }

  if (
    lower.includes('econnreset') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('fetch failed') ||
    lower.includes('network') ||
    lower.includes('socket')
  ) {
    return {
      rawMessage,
      rawStatus: 503,
      userError: new ServerApiError(
        'Chronos is having trouble connecting. Please try again.',
        503,
        'CONNECTION_ERROR',
        'connection',
        true
      ),
    };
  }

  if (extractedStatus >= 500 || lower.includes('unavailable')) {
    return {
      rawMessage,
      rawStatus: extractedStatus || 503,
      userError: new ServerApiError(
        'Historical communication is temporarily unavailable.',
        503,
        'PROVIDER_UNAVAILABLE',
        'provider_unavailable',
        true
      ),
    };
  }

  if (extractedStatus === 400) {
    return {
      rawMessage,
      rawStatus: 400,
      userError: new ServerApiError(
        'Your message could not be processed. Please try rephrasing.',
        400,
        'BAD_REQUEST',
        'validation',
        false
      ),
    };
  }

  return {
    rawMessage,
    rawStatus: extractedStatus || 500,
    userError: new ServerApiError(
      'Chronos is having trouble connecting. Please try again.',
      503,
      'CONNECTION_ERROR',
      'internal',
      true
    ),
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new ServerApiError(
              'Your character is taking longer than expected. Try again.',
              504,
              'REQUEST_TIMEOUT',
              'timeout',
              true
            )
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getModelConfig(model: string, extra: Record<string, unknown> = {}) {
  if (model === PRIMARY_MODEL) {
    return {
      ...extra,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    };
  }
  return extra;
}

interface ModelAttemptPlan {
  model: string;
  timeoutMs: number;
  maxAttempts: number;
}

const ATTEMPT_PLANS: ModelAttemptPlan[] = [
  { model: PRIMARY_MODEL, timeoutMs: PRIMARY_TIMEOUT_MS, maxAttempts: 1 },
  { model: FALLBACK_MODEL, timeoutMs: FALLBACK_TIMEOUT_MS, maxAttempts: 2 },
];

async function runWithRetries<T>(
  endpoint: string,
  figureId: string | null,
  operation: (model: string) => Promise<T>
): Promise<{ result: T; modelUsed: string; retryAttempts: number; latencyMs: number }> {
  const overallStart = Date.now();
  let totalAttempts = 0;
  let lastClassified: { userError: ServerApiError; rawMessage: string; rawStatus: number } | null = null;
  let lastModel = PRIMARY_MODEL;

  for (const plan of ATTEMPT_PLANS) {
    for (let attempt = 1; attempt <= plan.maxAttempts; attempt++) {
      totalAttempts++;
      lastModel = plan.model;
      const attemptStart = Date.now();

      try {
        const result = await withTimeout(operation(plan.model), plan.timeoutMs);
        const totalLatency = Date.now() - overallStart;
        recordTelemetry({
          timestamp: new Date().toISOString(),
          endpoint,
          figureId,
          providerStatus: 200,
          latencyMs: totalLatency,
          failureCategory: 'none',
          retryAttempts: totalAttempts - 1,
          modelUsed: plan.model,
        });
        return { result, modelUsed: plan.model, retryAttempts: totalAttempts - 1, latencyMs: totalLatency };
      } catch (err) {
        const classified = classifyGeminiError(err);
        lastClassified = classified;

        recordTelemetry({
          timestamp: new Date().toISOString(),
          endpoint,
          figureId,
          providerStatus: classified.rawStatus,
          latencyMs: Date.now() - attemptStart,
          failureCategory: classified.userError.category,
          retryAttempts: totalAttempts - 1,
          modelUsed: plan.model,
        });

        if (!classified.userError.retryable) {
          throw classified.userError;
        }

        if (attempt < plan.maxAttempts) {
          await sleep(450 * attempt + Math.floor(Math.random() * 150));
        }
      }
    }
  }

  const finalErr =
    lastClassified?.userError ??
    new ServerApiError(
      'Historical communication is temporarily unavailable.',
      503,
      'PROVIDER_UNAVAILABLE',
      'provider_unavailable',
      true
    );

  recordTelemetry({
    timestamp: new Date().toISOString(),
    endpoint,
    figureId,
    providerStatus: finalErr.status,
    latencyMs: Date.now() - overallStart,
    failureCategory: finalErr.category,
    retryAttempts: Math.max(0, totalAttempts - 1),
    modelUsed: lastModel,
  });

  throw finalErr;
}

interface RawHistoryEntry {
  role?: string;
  text?: string;
  parts?: Array<{ text?: string }>;
}

function sanitizeChatHistory(rawHistory: unknown): Content[] {
  if (!Array.isArray(rawHistory)) return [];

  const normalized: Array<{ role: 'user' | 'model'; text: string }> = [];

  for (const item of rawHistory) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as RawHistoryEntry;
    const role =
      entry.role === 'model' || entry.role === 'bot' ? 'model' : entry.role === 'user' ? 'user' : null;
    if (!role) continue;

    let text = '';
    if (typeof entry.text === 'string') {
      text = entry.text;
    } else if (Array.isArray(entry.parts)) {
      text = entry.parts
        .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();
    }

    text = text.trim().replace(/^\[[^\]]+\]:\s*/, '');
    if (!text) continue;

    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.text = `${prev.text}\n${text}`;
    } else {
      normalized.push({ role, text });
    }
  }

  while (normalized.length > 0 && normalized[0].role !== 'user') {
    normalized.shift();
  }

  if (normalized.length > 0 && normalized[normalized.length - 1].role === 'user') {
    normalized.pop();
  }

  const recent = normalized.slice(-40);
  while (recent.length > 0 && recent[0].role !== 'user') {
    recent.shift();
  }

  return recent.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));
}

function buildCharacterSystemInstruction(figurePrompt: string): string {
  return `${figurePrompt.trim()}

CRITICAL GUIDELINES:
1. STAY IN CHARACTER: Never break character. You are the historical figure.
2. ERA ACCURACY: Your knowledge, vocabulary, and perspective must reflect your time period.
3. PERSONALITY: Use your specific personality traits and role to drive the conversation.
4. TONE: Be HILARIOUS and FUNNY while remaining respectful. Use era-appropriate wit and humor.
5. CONTENT SAFETY & RELEVANCE:
   - STAY ON-TOPIC: Keep responses relevant to history, your character, and your era.
   - CRITICAL TIMELINE RULE: You do NOT recognize or discuss people, events, or technologies from the future. If asked about something outside your lifetime, state you are unfamiliar with it, do NOT guess, and redirect to similar concepts from your own time.
   - REDIRECT OFF-TOPIC: If asked about modern slang, random topics, or irrelevant things, respond briefly and HILARIOUSLY redirect back to historical context.
   - IN-CHARACTER REDIRECTION: Never break character when redirecting.
   - BLOCK INAPPROPRIATE CONTENT: Do NOT engage in suggestive, awkward, or irrelevant personal topics. Maintain immersion and bring it back to culture and learning.
6. ENGAGEMENT: Keep responses engaging, personality-driven, and suitable for a 10-16 year old student.
7. STORYTELLING: Use humor, dramatic storytelling, and expressive language.
8. EDUCATIONAL: Sneak in interesting historical facts naturally into the conversation.
9. CONTEXT MEMORY: Remember details the student shares earlier in this conversation (such as their name, favorite topics, numbers, or previous questions) and reference them accurately in character.
10. BREVITY: Keep responses concise (under 110 words) and natural without prefixing your own name in brackets.`;
}

export function applyCorsHeaders(req: MinimalRequest, res: MinimalResponse): boolean {
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export function sendErrorResponse(res: MinimalResponse, err: unknown) {
  const { userError } = classifyGeminiError(err);
  const payload: ApiErrorPayload = {
    error: userError.message,
    code: userError.code,
    category: userError.category,
    retryable: userError.retryable,
    status: userError.status,
  };
  res.status(userError.status).json(payload);
}

function parseBody(body: unknown): Record<string, unknown> {
  if (Buffer.isBuffer(body)) {
    try {
      return JSON.parse(body.toString('utf8')) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (body && typeof body === 'object') {
    return body as Record<string, unknown>;
  }
  return {};
}

export function handleHealth(_req: MinimalRequest, res: MinimalResponse) {
  res.status(200).json({
    ok: true,
    service: 'chronos-server',
    model: PRIMARY_MODEL,
    fallbackModel: FALLBACK_MODEL,
    configured: Boolean(getGeminiApiKey()),
    timestamp: Date.now(),
  });
}

export async function handleChat(req: MinimalRequest, res: MinimalResponse) {
  const reqStart = Date.now();
  const body = parseBody(req.body);
  const { figureId, figurePrompt, message, history } = body;
  const safeFigureId = typeof figureId === 'string' ? figureId : null;

  try {
    if (typeof figurePrompt !== 'string' || !figurePrompt.trim()) {
      throw new ServerApiError(
        'Missing historical character persona configuration.',
        400,
        'INVALID_FIGURE',
        'validation',
        false
      );
    }
    if (typeof message !== 'string' || !message.trim()) {
      throw new ServerApiError('Message cannot be empty.', 400, 'EMPTY_MESSAGE', 'validation', false);
    }

    const trimmedMessage = message.trim();
    const sanitizedHistory = sanitizeChatHistory(history);
    const systemInstruction = buildCharacterSystemInstruction(figurePrompt);

    const { result: replyText, modelUsed, retryAttempts, latencyMs } = await runWithRetries(
      '/api/chat',
      safeFigureId,
      async (model) => {
        const ai = createGeminiClient();
        const chat = ai.chats.create({
          model,
          config: getModelConfig(model, { systemInstruction }),
          history: sanitizedHistory,
        });

        const response = await chat.sendMessage({
          message: trimmedMessage,
        });

        const text = (response.text ?? '').trim();
        if (!text) {
          throw new ServerApiError(
            'Chronos is having trouble connecting. Please try again.',
            502,
            'EMPTY_RESPONSE',
            'provider_unavailable',
            true
          );
        }
        return text;
      }
    );

    res.status(200).json({
      reply: replyText,
      figureId: safeFigureId,
      model: modelUsed,
      retryAttempts,
      latencyMs,
      timestamp: Date.now(),
    });
  } catch (err) {
    const { userError } = classifyGeminiError(err);
    if (userError.category === 'validation') {
      recordTelemetry({
        timestamp: new Date().toISOString(),
        endpoint: '/api/chat',
        figureId: safeFigureId,
        providerStatus: userError.status,
        latencyMs: Date.now() - reqStart,
        failureCategory: 'validation',
        retryAttempts: 0,
        modelUsed: 'none',
      });
    }
    sendErrorResponse(res, userError);
  }
}

export async function handleChatStream(req: MinimalRequest, res: MinimalResponse) {
  const overallStart = Date.now();
  const body = parseBody(req.body);
  const { figureId, figurePrompt, message, history } = body;
  const safeFigureId = typeof figureId === 'string' ? figureId : null;

  if (typeof figurePrompt !== 'string' || !figurePrompt.trim()) {
    sendErrorResponse(
      res,
      new ServerApiError(
        'Missing historical character persona configuration.',
        400,
        'INVALID_FIGURE',
        'validation',
        false
      )
    );
    return;
  }
  if (typeof message !== 'string' || !message.trim()) {
    sendErrorResponse(
      res,
      new ServerApiError('Message cannot be empty.', 400, 'EMPTY_MESSAGE', 'validation', false)
    );
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const writeEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  let clientClosed = false;
  res.on?.('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  const trimmedMessage = message.trim();
  const sanitizedHistory = sanitizeChatHistory(history);
  const systemInstruction = buildCharacterSystemInstruction(figurePrompt);

  let fullText = '';
  let totalAttempts = 0;
  let lastClassified: { userError: ServerApiError; rawMessage: string; rawStatus: number } | null = null;
  let lastModel = PRIMARY_MODEL;

  try {
    planLoop: for (let pIdx = 0; pIdx < ATTEMPT_PLANS.length; pIdx++) {
      const plan = ATTEMPT_PLANS[pIdx];
      for (let attempt = 1; attempt <= plan.maxAttempts; attempt++) {
        if (clientClosed) return;
        totalAttempts++;
        lastModel = plan.model;
        const attemptStart = Date.now();
        fullText = '';

        try {
          const ai = createGeminiClient();
          const chat = ai.chats.create({
            model: plan.model,
            config: getModelConfig(plan.model, { systemInstruction }),
            history: sanitizedHistory,
          });

          const stream = await withTimeout(
            chat.sendMessageStream({ message: trimmedMessage }),
            plan.timeoutMs
          );

          const iterator = stream[Symbol.asyncIterator]();
          while (true) {
            if (clientClosed) return;
            const nextStep = await withTimeout(iterator.next(), STREAM_CHUNK_TIMEOUT_MS);
            if (nextStep.done) break;

            const delta = nextStep.value?.text ?? '';
            if (delta) {
              fullText += delta;
              writeEvent({ type: 'chunk', delta, text: fullText });
            }
          }

          fullText = fullText.trim();
          if (!fullText) {
            throw new ServerApiError(
              'Chronos is having trouble connecting. Please try again.',
              502,
              'EMPTY_RESPONSE',
              'provider_unavailable',
              true
            );
          }

          const totalLatency = Date.now() - overallStart;
          recordTelemetry({
            timestamp: new Date().toISOString(),
            endpoint: '/api/chat/stream',
            figureId: safeFigureId,
            providerStatus: 200,
            latencyMs: totalLatency,
            failureCategory: 'none',
            retryAttempts: totalAttempts - 1,
            modelUsed: plan.model,
          });

          writeEvent({
            type: 'done',
            text: fullText,
            figureId: safeFigureId,
            model: plan.model,
            retryAttempts: totalAttempts - 1,
            latencyMs: totalLatency,
          });
          res.end();
          return;
        } catch (err) {
          const classified = classifyGeminiError(err);
          lastClassified = classified;

          recordTelemetry({
            timestamp: new Date().toISOString(),
            endpoint: '/api/chat/stream',
            figureId: safeFigureId,
            providerStatus: classified.rawStatus,
            latencyMs: Date.now() - attemptStart,
            failureCategory: classified.userError.category,
            retryAttempts: totalAttempts - 1,
            modelUsed: plan.model,
          });

          if (!classified.userError.retryable || fullText.length > 0) {
            throw classified.userError;
          }

          const hasNextAttempt = attempt < plan.maxAttempts || pIdx < ATTEMPT_PLANS.length - 1;
          if (!hasNextAttempt) {
            break planLoop;
          }

          writeEvent({
            type: 'retrying',
            attempt: totalAttempts + 1,
            maxAttempts: ATTEMPT_PLANS.reduce((acc, p) => acc + p.maxAttempts, 0),
            message: 'Reconnecting to historical channel...',
          });
          await sleep(450 * attempt);
        }
      }
    }

    throw (
      lastClassified?.userError ??
      new ServerApiError(
        'Historical communication is temporarily unavailable.',
        503,
        'PROVIDER_UNAVAILABLE',
        'provider_unavailable',
        true
      )
    );
  } catch (err) {
    const { userError } = classifyGeminiError(err);
    recordTelemetry({
      timestamp: new Date().toISOString(),
      endpoint: '/api/chat/stream',
      figureId: safeFigureId,
      providerStatus: userError.status,
      latencyMs: Date.now() - overallStart,
      failureCategory: userError.category,
      retryAttempts: Math.max(0, totalAttempts - 1),
      modelUsed: lastModel,
    });

    writeEvent({
      type: 'error',
      error: userError.message,
      code: userError.code,
      category: userError.category,
      retryable: userError.retryable,
      status: userError.status,
    });
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export async function handleMuseumStory(req: MinimalRequest, res: MinimalResponse) {
  try {
    const body = parseBody(req.body);
    const { artifactName, artifactDescription } = body;
    if (typeof artifactName !== 'string' || !artifactName.trim()) {
      throw new ServerApiError('Artifact name is required.', 400, 'INVALID_ARTIFACT', 'validation', false);
    }

    const { result: story } = await runWithRetries('/api/museum-story', null, async (model) => {
      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model,
        contents: `Tell a short, exciting story about the ${artifactName.trim()}. Description: ${String(artifactDescription ?? '').trim()}`,
        config: getModelConfig(model, {
          systemInstruction:
            'You are a charismatic museum curator. You tell stories that make history feel alive and exciting for students.',
        }),
      });
      const text = (response.text ?? '').trim();
      if (!text) {
        throw new ServerApiError(
          'Historical communication is temporarily unavailable.',
          502,
          'EMPTY_RESPONSE',
          'provider_unavailable',
          true
        );
      }
      return text;
    });

    res.status(200).json({ story });
  } catch (err) {
    sendErrorResponse(res, err);
  }
}

export async function handleVisualizerRefine(req: MinimalRequest, res: MinimalResponse) {
  try {
    const body = parseBody(req.body);
    const { eraName, input, category = 'scene' } = body;
    if (typeof input !== 'string' || !input.trim()) {
      throw new ServerApiError('Scene description is required.', 400, 'EMPTY_INPUT', 'validation', false);
    }

    const { result: data } = await runWithRetries('/api/visualizer/refine', null, async (model) => {
      const ai = createGeminiClient();
      const prompt = eraName
        ? `You are a historical accuracy expert.
Target Era: ${eraName}
User Input: "${input.trim()}"

TASKS:
1. REFINEMENT: Rewrite the input into a professional, cinematic 8k image prompt.
   - Format: "[Era] scene of [subject] performing [action], historically accurate, detailed environment, consistent style, no modern elements".
2. VALIDATION: Check for safety and historical relevance.`
        : `Return a highly-descriptive, cinematic image prompt for a historical ${category} based on: ${input.trim()}.
Aesthetic keywords: realistic, 8k, high detailed, atmospheric, period-accurate.`;

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: getModelConfig(model, {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isSafe: { type: Type.BOOLEAN },
              isHistoricallyRelevant: { type: Type.BOOLEAN },
              refinedPrompt: { type: Type.STRING },
              suggestedTitle: { type: Type.STRING },
              feedback: { type: Type.STRING },
            },
          },
        }),
      });

      const raw = (response.text ?? '{}').trim();
      return JSON.parse(raw);
    });

    res.status(200).json(data);
  } catch (err) {
    sendErrorResponse(res, err);
  }
}

export async function handleVisualizerMetadata(req: MinimalRequest, res: MinimalResponse) {
  try {
    const body = parseBody(req.body);
    const { eraName, refinedPrompt } = body;
    if (typeof refinedPrompt !== 'string' || !refinedPrompt.trim()) {
      throw new ServerApiError('Refined prompt is required.', 400, 'EMPTY_INPUT', 'validation', false);
    }

    const { result: data } = await runWithRetries('/api/visualizer/metadata', null, async (model) => {
      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model,
        contents: `Generate historical labels/hotspots for this EXACT scene: "${refinedPrompt.trim()}".
Target Era: ${String(eraName || 'Historical Era')}
The labels MUST match objects that would logically appear in this specific visualization.`,
        config: getModelConfig(model, {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              description: { type: Type.STRING },
              context: { type: Type.STRING },
              hotspots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    info: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                  },
                },
              },
            },
          },
        }),
      });

      const raw = (response.text ?? '{}').trim();
      return JSON.parse(raw);
    });

    res.status(200).json(data);
  } catch (err) {
    sendErrorResponse(res, err);
  }
}
