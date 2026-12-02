import {
  applyCorsHeaders,
  handleHealth,
  type MinimalRequest,
  type MinimalResponse,
} from '../server/geminiHandler.ts';

export default function handler(req: MinimalRequest, res: MinimalResponse) {
  if (applyCorsHeaders(req, res)) return;
  handleHealth(req, res);
}
