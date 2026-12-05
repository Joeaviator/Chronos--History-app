import { imageCache } from "../lib/imageCache";

export interface StudioImageResult {
  imageUrl: string;
  provider: 'openai' | 'pollinations';
  model: string;
  creditsUsed: number;
}

export interface GeminiPromptSceneResult {
  title: string;
  era: string;
  location: string;
  geminiResponse: string;
  refinedPrompt: string;
  context: string;
  hotspots: { id: string; label: string; info: string; x: number; y: number }[];
  model: string;
  imageResult: StudioImageResult;
}

/**
 * Generates a high-quality image URL using server-side prompt refinement (for preview mode).
 */
export async function generateChronosImage(
  description: string,
  options: { width?: number; height?: number; category?: string } = {}
): Promise<string> {
  const { width = 1024, height = 1024, category = 'scene' } = options;

  const cacheKey = `${description}_${width}x${height}_${category}`;
  const cached = imageCache.get(cacheKey);
  if (cached) return cached;

  try {
    let refinedPrompt = description;

    try {
      const response = await fetch('/api/visualizer/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: description, category }),
      });
      if (response.ok) {
        const data = await response.json();
        if (typeof data?.refinedPrompt === 'string' && data.refinedPrompt.trim()) {
          refinedPrompt = data.refinedPrompt.trim();
        }
      }
    } catch (refineError) {
      console.error("[ImageGen] Server refinement skipped, using raw description", refineError);
    }

    const seed = Math.floor(Math.random() * 1000000);
    const sanitizedPrompt = refinedPrompt.replace(/[^\w\s,.-]/gi, ' ').substring(0, 400);
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(sanitizedPrompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;

    imageCache.set(cacheKey, imageUrl);
    return imageUrl;
  } catch (error) {
    console.error("Historical generation refinement failed:", error);
    const seed = Math.floor(Math.random() * 100000);
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(description.substring(0, 100).replace(/[^\w\s]/gi, ' '))}?width=${width}&height=${height}&model=flux&seed=${seed}`;
  }
}

/**
 * Generates a Visualizer scene image via OpenAI gpt-image-1-mini when configured on the backend,
 * falling back cleanly to preview mode if OPENAI_API_KEY is not yet configured.
 */
export async function generateStudioSceneImage(
  refinedPrompt: string,
  options: {
    quality?: 'low' | 'medium';
    size?: '1536x1024' | '1024x1024';
    aspectRatio?: '16:9' | '4:3' | '1:1';
  } = {}
): Promise<StudioImageResult> {
  const { quality = 'low', size = '1536x1024', aspectRatio = '16:9' } = options;
  const dims =
    aspectRatio === '1:1'
      ? { width: 1024, height: 1024 }
      : aspectRatio === '4:3'
        ? { width: 1200, height: 900 }
        : { width: 1280, height: 720 };

  const cacheKey = `studio_${quality}_${size}_${aspectRatio}_${refinedPrompt}`;
  const cached = imageCache.get(cacheKey);
  if (cached) {
    return {
      imageUrl: cached,
      provider: cached.startsWith('data:') ? 'openai' : 'pollinations',
      model: cached.startsWith('data:') ? 'gpt-image-1-mini' : 'pollinations-flux',
      creditsUsed: 0,
    };
  }

  try {
    const res = await fetch('/api/visualizer/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: refinedPrompt, quality, size }),
    });

    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (data?.ok && typeof data.imageUrl === 'string' && data.imageUrl) {
        if (!data.imageUrl.startsWith('data:')) {
          imageCache.set(cacheKey, data.imageUrl);
        }
        return {
          imageUrl: data.imageUrl,
          provider: 'openai',
          model: data.model || 'gpt-image-1-mini',
          creditsUsed: Number(data.creditsUsed || (quality === 'medium' ? 2 : 1)),
        };
      }
      if (data?.fallback) {
        const previewUrl = buildPollinationsUrl(refinedPrompt, dims.width, dims.height);
        imageCache.set(cacheKey, previewUrl);
        return {
          imageUrl: previewUrl,
          provider: 'pollinations',
          model: 'pollinations-flux',
          creditsUsed: 1,
        };
      }
    } else if (!res.ok && ct.includes('application/json')) {
      const errData = await res.json().catch(() => null);
      if (errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('Studio image') || err.message.includes('rate limit'))) {
      throw err;
    }
    console.warn('[StudioImage] Falling back to preview generator:', err);
  }

  const previewUrl = buildPollinationsUrl(refinedPrompt, dims.width, dims.height);
  imageCache.set(cacheKey, previewUrl);
  return {
    imageUrl: previewUrl,
    provider: 'pollinations',
    model: 'pollinations-flux',
    creditsUsed: 1,
  };
}

/**
 * Sends a freeform user prompt to Gemini on the server to obtain a direct Gemini response
 * plus a refined visual prompt, then renders the accompanying scene image.
 */
export async function generateGeminiPromptAndImage(params: {
  prompt: string;
  style?: string;
  aspectRatio?: '16:9' | '4:3' | '1:1';
}): Promise<GeminiPromptSceneResult> {
  const { prompt, style = 'Cinematic Realism', aspectRatio = '16:9' } = params;
  const res = await fetch('/api/visualizer/gemini-prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, style, aspectRatio }),
  });

  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    throw new Error(
      data?.error || 'Gemini could not process that prompt right now. Please try again.'
    );
  }

  const refinedPrompt =
    typeof data?.refinedPrompt === 'string' && data.refinedPrompt.trim()
      ? data.refinedPrompt.trim()
      : `${prompt.trim()}, ${style}`;

  const imageResult = await generateStudioSceneImage(refinedPrompt, {
    quality: 'low',
    size: aspectRatio === '1:1' ? '1024x1024' : '1536x1024',
    aspectRatio,
  });

  return {
    title: String(data?.title || 'Gemini Visual Scene'),
    era: String(data?.era || 'Custom Vision'),
    location: String(data?.location || style),
    geminiResponse: String(data?.geminiResponse || '').trim(),
    refinedPrompt,
    context: String(data?.context || '').trim(),
    hotspots: Array.isArray(data?.hotspots) ? data.hotspots : [],
    model: String(data?.model || 'gemini-4-hydrogen'),
    imageResult,
  };
}

function buildPollinationsUrl(prompt: string, width: number, height: number): string {
  const seed = Math.floor(Math.random() * 1000000);
  const sanitizedPrompt = prompt.replace(/[^\w\s,.-]/gi, ' ').substring(0, 400);
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(sanitizedPrompt)}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;
}

export function getFixedPFP(figureId: string): string {
  return `https://image.pollinations.ai/prompt/Cinematic%20realistic%20portrait%20of%20${figureId}%2C%20historical%20figure%2C%20historical%20clothing%2C%20high%20detail?width=200&height=200&model=flux`;
}
