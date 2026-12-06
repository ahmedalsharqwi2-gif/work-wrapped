import { buildPrompt, extractJson, normalize, verifyEvidence, fallback, makeLimiter, MAX_INPUT } from './lib.mjs';

const MODEL = 'claude-haiku-5-5';
const allow = makeLimiter(6, 60_000);
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  let body;
  try { body = await req.json(); } catch { return json({ error: 'Send JSON like {"notes":"..."}' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Send JSON like {"notes":"..."}' }, 400);
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, MAX_INPUT) : '';
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '';
  if (notes.length < 40) return json({ error: 'Add a few more lines about your year (40+ characters).' }, 400);

  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'anon';
  if (!allow(ip)) return json({ error: 'The AI is catching its breath (about 6 recaps per minute per visitor). Try again in a minute.', limited: true }, 429);

  const base = process.env.ANTHROPIC_BASE_URL, key = process.env.ANTHROPIC_API_KEY;
  if (!base || !key) return json({ wrapped: fallback(notes), source: 'fallback' });
  try {
    const r = await fetch(`${base}/v1/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1800, messages: [{ role: 'user', content: buildPrompt(notes, name) }] }),
      signal: AbortSignal.timeout(22_000),
    });
    if (!r.ok) throw new Error('gateway ' + r.status);
    const data = await r.json();
    const text = (data.content || []).map((c) => c.text || '').join('');
    const wrapped0 = normalize(extractJson(text));
    if (!wrapped0) throw new Error('bad model output');
    const wrapped = verifyEvidence(wrapped0, notes);
    return json({ wrapped, source: 'ai-gateway', model: MODEL });
  } catch (e) {
    console.error('wrap failed', e && e.message);
    return json({ wrapped: fallback(notes), source: 'fallback' });
  }
};

// Platform-level limit: holds across all function instances (the in-memory limiter above does not).
export const config = { path: '/api/wrap', rateLimit: { windowSize: 60, windowLimit: 6, aggregateBy: ['ip', 'domain'] } };
