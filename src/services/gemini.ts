import {
  PrimarySourceAnalysis,
  RoundtableIntent,
  RoundtableMode,
  RoundtableSpeakerTarget,
  RoundtableStreamEvent,
  RoundtableTurn,
  ScholarStudyPack,
  WhatIfScenario,
} from '../types';

export type ConnectionState = 'connected' | 'connecting' | 'retrying' | 'error';

export interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

export class ChatApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryable: boolean;

  constructor(message: string, status = 500, code = 'CHAT_ERROR', retryable = true) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

export interface SendCharacterMessageOptions {
  figureId: string;
  figurePrompt: string;
  message: string;
  history?: ChatHistoryTurn[];
  signal?: AbortSignal;
  onChunk?: (partialText: string) => void;
  onStatusChange?: (state: ConnectionState, detail?: string) => void;
}

export interface BackendHealth {
  ok: boolean;
  configured: boolean;
  model?: string;
  imageEngine?: 'openai' | 'preview';
  imageModel?: string;
}

const CLIENT_TIMEOUT_MS = 26000;
const MAX_CLIENT_ATTEMPTS = 2;

function isHtmlContentType(contentType: string): boolean {
  return contentType.toLowerCase().includes('text/html');
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ChatApiError('Request was cancelled.', 499, 'ABORTED', false));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new ChatApiError('Request was cancelled.', 499, 'ABORTED', false));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function createAttemptSignal(timeoutMs: number, externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  didTimeout: () => boolean;
} {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    },
  };
}

function normalizeClientError(err: unknown, timedOut: boolean): ChatApiError {
  if (err instanceof ChatApiError) return err;

  if (timedOut) {
    return new ChatApiError(
      'Your character is taking longer than expected. Try again.',
      504,
      'CLIENT_TIMEOUT',
      true
    );
  }

  if (err instanceof DOMException && err.name === 'AbortError') {
    return new ChatApiError('Request was cancelled.', 499, 'ABORTED', false);
  }

  return new ChatApiError(
    'Chronos is having trouble connecting. Please try again.',
    503,
    'CONNECTION_ERROR',
    true
  );
}

async function parseErrorResponse(res: Response): Promise<ChatApiError> {
  const contentType = res.headers.get('content-type') || '';
  if (isHtmlContentType(contentType)) {
    return new ChatApiError(
      'Chronos backend API route is unavailable on this deployment.',
      res.status || 502,
      'API_ROUTE_UNAVAILABLE',
      false
    );
  }

  let payload: { error?: string; code?: string; retryable?: boolean } | null = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  const retryable =
    typeof payload?.retryable === 'boolean'
      ? payload.retryable
      : res.status === 408 || res.status === 429 || res.status >= 500;

  const message =
    payload?.error ||
    (res.status === 405
      ? 'Chronos backend API endpoint is not deployed on this host (HTTP 405).'
      : res.status === 504 || res.status === 408
        ? 'Your character is taking longer than expected. Try again.'
        : res.status === 429 || res.status >= 502
          ? 'Historical communication is temporarily unavailable.'
          : 'Chronos is having trouble connecting. Please try again.');

  return new ChatApiError(message, res.status, payload?.code || `HTTP_${res.status}`, retryable);
}

async function executeJsonChatAttempt(
  options: SendCharacterMessageOptions,
  attemptSignal: AbortSignal
): Promise<string> {
  const { figureId, figurePrompt, message, history = [], onChunk } = options;

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      figureId,
      figurePrompt,
      message,
      history,
    }),
    signal: attemptSignal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const contentType = response.headers.get('content-type') || '';
  if (isHtmlContentType(contentType)) {
    throw new ChatApiError(
      'Chronos backend API route is unavailable on this deployment.',
      502,
      'API_ROUTE_UNAVAILABLE',
      false
    );
  }

  let data: { reply?: string } | null = null;
  try {
    data = await response.json();
  } catch {
    throw new ChatApiError(
      'Incomplete response received from the server.',
      502,
      'INVALID_JSON',
      true
    );
  }

  if (typeof data?.reply === 'string' && data.reply.trim()) {
    const reply = data.reply.trim();
    onChunk?.(reply);
    return reply;
  }

  throw new ChatApiError('Incomplete response received from the server.', 502, 'EMPTY_RESPONSE', true);
}

async function executeStreamingChatAttempt(
  options: SendCharacterMessageOptions,
  attemptSignal: AbortSignal
): Promise<string> {
  const { figureId, figurePrompt, message, history = [], onChunk } = options;

  const response = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      figureId,
      figurePrompt,
      message,
      history,
    }),
    signal: attemptSignal,
  });

  const contentType = response.headers.get('content-type') || '';

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (isHtmlContentType(contentType)) {
    throw new ChatApiError(
      'Chronos streaming API route returned HTML instead of an event stream.',
      502,
      'API_ROUTE_UNAVAILABLE',
      true
    );
  }

  if (!contentType.includes('text/event-stream') || !response.body) {
    let data: { reply?: string } | null = null;
    try {
      data = await response.json();
    } catch {
      throw new ChatApiError(
        'Unexpected response format from chat stream.',
        502,
        'INVALID_STREAM_RESPONSE',
        true
      );
    }
    if (typeof data?.reply === 'string' && data.reply.trim()) {
      onChunk?.(data.reply.trim());
      return data.reply.trim();
    }
    throw new ChatApiError('Incomplete response received from the server.', 502, 'EMPTY_RESPONSE', true);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalText = '';
  let receivedDone = false;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;

      let evt: {
        type?: string;
        text?: string;
        error?: string;
        code?: string;
        retryable?: boolean;
        status?: number;
        attempt?: number;
        maxAttempts?: number;
      };

      try {
        evt = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (evt.type === 'chunk' && typeof evt.text === 'string') {
        finalText = evt.text;
        onChunk?.(evt.text);
      } else if (evt.type === 'retrying') {
        options.onStatusChange?.(
          'retrying',
          `Reconnecting (${evt.attempt ?? 2}/${evt.maxAttempts ?? 3})...`
        );
      } else if (evt.type === 'done' && typeof evt.text === 'string') {
        finalText = evt.text.trim();
        receivedDone = true;
      } else if (evt.type === 'error') {
        throw new ChatApiError(
          evt.error || 'Connection interrupted during transmission.',
          evt.status || 503,
          evt.code || 'STREAM_ERROR',
          evt.retryable !== false
        );
      }
    }
  }

  if (!receivedDone || !finalText.trim()) {
    throw new ChatApiError(
      'The response stream was interrupted before completion. Please retry.',
      503,
      'STREAM_INTERRUPTED',
      true
    );
  }

  return finalText.trim();
}

export async function sendCharacterMessage(options: SendCharacterMessageOptions): Promise<string> {
  const { signal, onStatusChange, onChunk } = options;

  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    onStatusChange?.(
      attempt === 1 ? 'connecting' : 'retrying',
      attempt === 1 ? 'Transmitting...' : `Retrying (${attempt}/${MAX_CLIENT_ATTEMPTS})...`
    );

    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(CLIENT_TIMEOUT_MS, signal);

    try {
      const text =
        attempt === 1
          ? await executeStreamingChatAttempt(options, attemptSignal)
          : await executeJsonChatAttempt(options, attemptSignal);
      cleanup();
      onStatusChange?.('connected', 'Link Active');
      return text;
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;

      if (normalized.code === 'ABORTED' || !normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        onStatusChange?.('error', normalized.message);
        throw normalized;
      }

      // Clear any incomplete streamed preview before falling back cleanly
      onChunk?.('');
      const backoffMs = 650 * attempt + Math.floor(Math.random() * 150);
      onStatusChange?.('retrying', `Connection hiccup — retrying (${attempt + 1}/${MAX_CLIENT_ATTEMPTS})...`);
      await sleep(backoffMs, signal);
    }
  }

  const finalErr = lastError ?? new ChatApiError('Failed to reach historical character.', 503, 'FAILED', true);
  onStatusChange?.('error', finalErr.message);
  throw finalErr;
}

export async function getHistoricalResponse(
  figurePrompt: string,
  userMessage: string,
  history: { role: 'user' | 'model'; parts: { text: string }[] }[] = [],
  figureId = 'custom'
): Promise<string> {
  const normalizedHistory: ChatHistoryTurn[] = history.map((h) => ({
    role: h.role,
    text: h.parts.map((p) => p.text).join('').trim(),
  }));

  return sendCharacterMessage({
    figureId,
    figurePrompt,
    message: userMessage,
    history: normalizedHistory,
  });
}

export async function getMuseumStory(artifactName: string, artifactDescription: string): Promise<string> {
  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch('/api/museum-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ artifactName, artifactDescription }),
        signal: attemptSignal,
      });
      cleanup();

      if (!response.ok) {
        throw await parseErrorResponse(response);
      }

      const contentType = response.headers.get('content-type') || '';
      if (isHtmlContentType(contentType)) {
        throw new ChatApiError(
          'Chronos backend API route is unavailable on this deployment.',
          502,
          'API_ROUTE_UNAVAILABLE',
          false
        );
      }

      const data = await response.json();
      if (typeof data?.story !== 'string' || !data.story.trim()) {
        throw new ChatApiError('Incomplete story returned by curator.', 502, 'EMPTY_RESPONSE', true);
      }
      return data.story.trim();
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;
      if (!normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        throw normalized;
      }
      await sleep(700 * attempt);
    }
  }

  throw lastError ?? new ChatApiError('Unable to load artifact story.', 503, 'MUSEUM_ERROR', true);
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  const { signal, cleanup } = createAttemptSignal(5000);
  try {
    const res = await fetch('/api/health', { signal });
    cleanup();
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || isHtmlContentType(contentType)) {
      return { ok: false, configured: false };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      configured: Boolean(data?.configured),
      model: data?.model,
      imageEngine: data?.imageEngine === 'openai' ? 'openai' : 'preview',
      imageModel: typeof data?.imageModel === 'string' ? data.imageModel : undefined,
    };
  } catch {
    cleanup();
    return { ok: false, configured: false };
  }
}

export interface RoundtableParticipantPayload {
  id: string;
  name: string;
  period: string;
  category?: string;
  description?: string;
  personalityTraits?: string[];
  systemPrompt: string;
}

export interface RoundtableHistoryPayload {
  role: 'user' | 'model';
  speakerId?: string;
  speakerName?: string;
  text: string;
}

export interface RoundtableRequestOptions {
  figureA: RoundtableParticipantPayload;
  figureB: RoundtableParticipantPayload;
  message: string;
  mode?: RoundtableMode;
  target?: RoundtableSpeakerTarget;
  intent?: RoundtableIntent;
  lastSpeakerSlot?: 'a' | 'b' | null;
  history?: RoundtableHistoryPayload[];
}

export async function sendRoundtableMessage(options: RoundtableRequestOptions): Promise<RoundtableTurn[]> {
  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(60000);
    try {
      const response = await fetch('/api/roundtable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(options),
        signal: attemptSignal,
      });
      cleanup();

      if (!response.ok) {
        throw await parseErrorResponse(response);
      }

      const contentType = response.headers.get('content-type') || '';
      if (isHtmlContentType(contentType)) {
        throw new ChatApiError(
          'Chronos backend API route is unavailable on this deployment.',
          502,
          'API_ROUTE_UNAVAILABLE',
          false
        );
      }

      const data = await response.json();
      if (Array.isArray(data?.turns) && data.turns.length > 0) {
        return data.turns as RoundtableTurn[];
      }
      throw new ChatApiError('Incomplete roundtable response.', 502, 'EMPTY_RESPONSE', true);
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;
      if (!normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        throw normalized;
      }
      await sleep(700 * attempt);
    }
  }

  throw lastError ?? new ChatApiError('Unable to reach Roundtable relay.', 503, 'ROUNDTABLE_ERROR', true);
}

export async function streamRoundtableExchange(
  options: RoundtableRequestOptions & {
    signal?: AbortSignal;
    onEvent: (event: RoundtableStreamEvent) => void;
  }
): Promise<{ turns: RoundtableTurn[]; aborted: boolean }> {
  const { signal, onEvent, ...payload } = options;

  const response = await fetch('/api/roundtable/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const contentType = response.headers.get('content-type') || '';
  if (isHtmlContentType(contentType)) {
    throw new ChatApiError(
      'Chronos Roundtable streaming route is unavailable on this deployment.',
      502,
      'API_ROUTE_UNAVAILABLE',
      false
    );
  }

  // Graceful fallback if an intermediary returns JSON instead of SSE
  if (!contentType.includes('text/event-stream') || !response.body) {
    const data = await response.json();
    const turns = Array.isArray(data?.turns) ? (data.turns as RoundtableTurn[]) : [];
    if (!turns.length) {
      throw new ChatApiError('Incomplete roundtable response.', 502, 'EMPTY_RESPONSE', true);
    }
    onEvent({
      type: 'round_complete',
      turns,
      mode: data.mode || payload.mode || 'open',
      target: data.target || payload.target || 'both',
      turnOrder: data.turnOrder || turns.map((t, i) => t.slot || (i === 0 ? 'a' : 'b')),
      model: data.model || 'roundtable',
      latencyMs: data.latencyMs || 0,
    });
    return { turns, aborted: false };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalTurns: RoundtableTurn[] = [];
  let streamError: ChatApiError | null = null;

  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith('data:')) return;
    const jsonText = trimmed.slice(5).trim();
    if (!jsonText) return;
    let parsed: RoundtableStreamEvent;
    try {
      parsed = JSON.parse(jsonText) as RoundtableStreamEvent;
    } catch {
      return;
    }
    if (parsed.type === 'round_complete') {
      finalTurns = parsed.turns;
    } else if (parsed.type === 'error') {
      streamError = new ChatApiError(
        parsed.error || 'Roundtable connection interrupted.',
        502,
        parsed.code || 'ROUNDTABLE_STREAM_ERROR',
        Boolean(parsed.retryable)
      );
    }
    onEvent(parsed);
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';
      for (const block of chunks) {
        for (const line of block.split('\n')) {
          processLine(line);
        }
      }
    }
    if (buffer.trim()) {
      for (const line of buffer.split('\n')) {
        processLine(line);
      }
    }
  } catch (err: any) {
    if (signal?.aborted || err?.name === 'AbortError') {
      return { turns: finalTurns, aborted: true };
    }
    throw normalizeClientError(err, false);
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
  }

  if (streamError) {
    throw streamError;
  }

  return { turns: finalTurns, aborted: Boolean(signal?.aborted) };
}

export async function generateWhatIfSimulation(options: {
  era: string;
  premise: string;
  previousScenario?: { title: string; era: string; alternateOutcomeSummary: string } | null;
  followUpDecision?: string;
}): Promise<WhatIfScenario> {
  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch('/api/what-if', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(options),
        signal: attemptSignal,
      });
      cleanup();

      if (!response.ok) {
        throw await parseErrorResponse(response);
      }

      const contentType = response.headers.get('content-type') || '';
      if (isHtmlContentType(contentType)) {
        throw new ChatApiError(
          'Chronos backend API route is unavailable on this deployment.',
          502,
          'API_ROUTE_UNAVAILABLE',
          false
        );
      }

      const data = await response.json();
      if (data?.scenario && typeof data.scenario.title === 'string') {
        return data.scenario as WhatIfScenario;
      }
      throw new ChatApiError('Incomplete simulation returned by server.', 502, 'EMPTY_RESPONSE', true);
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;
      if (!normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        throw normalized;
      }
      await sleep(700 * attempt);
    }
  }

  throw lastError ?? new ChatApiError('Unable to generate alternate timeline.', 503, 'WHATIF_ERROR', true);
}

export async function generateScholarStudyPack(options: {
  topic: string;
  era?: string;
  difficulty?: string;
  conversationContext?: string;
}): Promise<ScholarStudyPack> {
  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch('/api/scholar/study-pack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(options),
        signal: attemptSignal,
      });
      cleanup();

      if (!response.ok) {
        throw await parseErrorResponse(response);
      }

      const contentType = response.headers.get('content-type') || '';
      if (isHtmlContentType(contentType)) {
        throw new ChatApiError(
          'Chronos backend API route is unavailable on this deployment.',
          502,
          'API_ROUTE_UNAVAILABLE',
          false
        );
      }

      const data = await response.json();
      if (data?.studyPack && typeof data.studyPack.topic === 'string') {
        return data.studyPack as ScholarStudyPack;
      }
      throw new ChatApiError('Incomplete study pack returned by server.', 502, 'EMPTY_RESPONSE', true);
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;
      if (!normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        throw normalized;
      }
      await sleep(700 * attempt);
    }
  }

  throw lastError ?? new ChatApiError('Unable to generate study pack.', 503, 'SCHOLAR_ERROR', true);
}

export async function analyzePrimarySource(options: {
  sourceText: string;
  titleHint?: string;
}): Promise<PrimarySourceAnalysis> {
  let lastError: ChatApiError | null = null;

  for (let attempt = 1; attempt <= MAX_CLIENT_ATTEMPTS; attempt++) {
    const { signal: attemptSignal, cleanup, didTimeout } = createAttemptSignal(CLIENT_TIMEOUT_MS);
    try {
      const response = await fetch('/api/scholar/analyze-source', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(options),
        signal: attemptSignal,
      });
      cleanup();

      if (!response.ok) {
        throw await parseErrorResponse(response);
      }

      const contentType = response.headers.get('content-type') || '';
      if (isHtmlContentType(contentType)) {
        throw new ChatApiError(
          'Chronos backend API route is unavailable on this deployment.',
          502,
          'API_ROUTE_UNAVAILABLE',
          false
        );
      }

      const data = await response.json();
      if (data?.analysis && typeof data.analysis.title === 'string') {
        return data.analysis as PrimarySourceAnalysis;
      }
      throw new ChatApiError('Incomplete source analysis returned by server.', 502, 'EMPTY_RESPONSE', true);
    } catch (err) {
      cleanup();
      const normalized = normalizeClientError(err, didTimeout());
      lastError = normalized;
      if (!normalized.retryable || attempt >= MAX_CLIENT_ATTEMPTS) {
        throw normalized;
      }
      await sleep(700 * attempt);
    }
  }

  throw lastError ?? new ChatApiError('Unable to analyze source text.', 503, 'SCHOLAR_SOURCE_ERROR', true);
}

