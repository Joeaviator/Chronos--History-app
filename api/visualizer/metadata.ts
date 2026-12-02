import {
  applyCorsHeaders,
  handleVisualizerMetadata,
  type MinimalRequest,
  type MinimalResponse,
} from '../../server/geminiHandler.ts';

export default async function handler(req: MinimalRequest, res: MinimalResponse) {
  if (applyCorsHeaders(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED', retryable: false });
    return;
  }
  await handleVisualizerMetadata(req, res);
}
