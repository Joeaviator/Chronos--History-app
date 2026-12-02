import { imageCache } from "../lib/imageCache";

/**
 * Generates a high-quality image URL using server-side prompt refinement.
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

export function getFixedPFP(figureId: string): string {
  return `https://image.pollinations.ai/prompt/Cinematic%20realistic%20portrait%20of%20${figureId}%2C%20historical%20figure%2C%20historical%20clothing%2C%20high%20detail?width=200&height=200&model=flux`;
}
