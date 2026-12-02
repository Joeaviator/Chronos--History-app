import { imageCache } from "../lib/imageCache";

export interface StudioImageResult {
  imageUrl: string;
  provider: 'openai' | 'pollinations';
  model: string;
  creditsUsed: number;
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
  options: { quality?: 'low' | 'medium'; size?: '1536x1024' | '1024x1024' } = {}
): Promise<StudioImageResult> {
  const { quality = 'low', size = '1536x1024' } = options;
  const cacheKey = `studio_${quality}_${size}_${refinedPrompt}`;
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
        const previewUrl = buildPollinationsUrl(refinedPrompt, 1280, 720);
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

  const previewUrl = buildPollinationsUrl(refinedPrompt, 1280, 720);
  imageCache.set(cacheKey, previewUrl);
  return {
    imageUrl: previewUrl,
    provider: 'pollinations',
    model: 'pollinations-flux',
    creditsUsed: 1,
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
