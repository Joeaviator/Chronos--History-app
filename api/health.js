import { applyCorsHeaders, handleHealth } from '../server/geminiHandler.mjs';

export default function handler(req, res) {
  if (applyCorsHeaders(req, res)) return;
  handleHealth(req, res);
}
