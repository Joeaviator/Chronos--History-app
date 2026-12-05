import { applyCorsHeaders, handleVisualizerGeminiPrompt } from '../../server/geminiHandler.mjs';

export default async function handler(req, res) {
  if (applyCorsHeaders(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED', retryable: false });
    return;
  }
  await handleVisualizerGeminiPrompt(req, res);
}
