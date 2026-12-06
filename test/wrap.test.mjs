import assert from 'node:assert/strict';
import { extractJson, normalize, verifyEvidence, fallback, makeLimiter, buildPrompt } from '../netlify/functions/lib.mjs';
const good = { headline: 'A year of shipping', bigNumber: { value: '12', label: 'launches' }, themes: ['ship', 'team'], superpower: { title: 'Closer', detail: 'x' }, biggestWin: { title: 'a', detail: 'b' }, growthMoment: { title: 'c', detail: 'd' }, nextYear: ['a', 'b'], summary: 'Nice.' };
assert.deepEqual(extractJson('here ```json\n' + JSON.stringify(good) + '\n``` ok').headline, good.headline);
assert.equal(extractJson('nope'), null);
assert.ok(normalize(good));
assert.equal(normalize({ headline: 'x' }), null);
assert.equal(normalize(null), null);
const f = fallback('Shipped the billing rewrite\nLed onboarding project\nShipped dark mode');
assert.ok(f.degraded && f.themes.includes('shipped'));
const lim = makeLimiter(2, 1000);
assert.ok(lim('a', 0) && lim('a', 1) && !lim('a', 2) && lim('a', 2000) && lim('b', 2));
assert.match(buildPrompt('hello world', 'Sam'), /untrusted text/);
const ev = normalize({ ...good, bigNumber: { value: '22%', label: 'cost cut', evidence: 'Cut cloud costs by 22%' }, biggestWin: { title: 'a', detail: 'b', evidence: 'invented line that is not there' }, plotTwist: 'x' });
verifyEvidence(ev, '- Cut cloud costs by 22% in June\n- Shipped billing');
assert.equal(ev.bigNumber.evidence, 'Cut cloud costs by 22%');
assert.equal(ev.biggestWin.evidence, '');
const bad = normalize({ ...good, bigNumber: { value: '99%', label: 'made up', evidence: '' } });
verifyEvidence(bad, 'Shipped billing');
assert.equal(bad.bigNumber.value, '');
console.log('ok');

// --- review fixes: whole-token numbers, number bound to its quote, unicode, body shape
{
  const mk = (value, evidence) => normalize({ ...good, bigNumber: { value, label: 'x', evidence } });
  const a = mk('2', 'Shipped 12 launches'); verifyEvidence(a, 'Shipped 12 launches'); assert.equal(a.bigNumber.value, '', '2 must not match 12');
  const b = mk('$1M', 'Won an unrelated award'); verifyEvidence(b, 'Won an unrelated award\n- Raised $1M'); assert.equal(b.bigNumber.value, '', 'number must sit in its own quote');
  const c = mk('22%', 'Cut costs by 22%'); verifyEvidence(c, '- Cut costs by 22%.'); assert.equal(c.bigNumber.value, '22%'); assert.equal(c.bigNumber.evidence, 'Cut costs by 22%');
  const d = mk('12', 'Shipped 12 launches'); verifyEvidence(d, 'Shipped 12 launches in total'); assert.equal(d.bigNumber.value, '12');
  const u = normalize({ ...good, superpower: { title: 't', detail: 'd', evidence: 'Lancé le nouveau système' } }); verifyEvidence(u, '- Lancé le nouveau système en mars'); assert.equal(u.superpower.evidence, 'Lancé le nouveau système');
  const partial = normalize({ ...good, superpower: { title: 't', detail: 'd', evidence: 'ship' } }); verifyEvidence(partial, 'Shipped billing'); assert.equal(partial.superpower.evidence, '', 'short or partial-word quote is dropped');
}
import handler from '../netlify/functions/wrap.mjs';
for (const raw of ['null', '[]', '5', '"hi"']) { const r = await handler(new Request('http://x/api/wrap', { method: 'POST', body: raw }), {}); assert.equal(r.status, 400, 'body ' + raw); }
{ const r = await handler(new Request('http://x/api/wrap', { method: 'POST', body: '{bad' }), {}); assert.equal(r.status, 400); }
console.log('review-fix tests ok');
