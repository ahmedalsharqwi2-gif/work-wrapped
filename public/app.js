const $ = (id) => document.getElementById(id);
const SAMPLE = `- Shipped the new billing system in March, 3 weeks ahead of plan
- Moved the team from monthly to weekly releases
- Mentored two new engineers, both got promoted by October
- Outage in June: a bad migration took checkout down for 40 minutes. Wrote the postmortem and added a staging check
- Ran 14 customer interviews, they changed our roadmap twice
- Gave my first conference talk about incident reviews
- Cut cloud costs by 22% by removing unused services
- Struggled with saying no to side requests, burned out a bit in August`;
let lastNotes = '', slides = [], i = 0, plain = '', wrappedData = null, gw = false, who = '';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ev = (o) => {
  if (!o || !o.evidence) return '';
  const q = o.evidence.trim().replace(/[.\s]+$/, '');
  const full = lastNotes.split(/\n+/).map((l) => l.trim().replace(/^[-*\u2022]\s*/, '').replace(/[.\s]+$/, '')).some((l) => l.toLowerCase() === q.toLowerCase());
  return `<p class="ev">From your notes: &ldquo;${full ? '' : '\u2026'}${esc(q)}${full ? '' : '\u2026'}&rdquo;</p>`;
};
function build(w, name) {
  const s = [];
  s.push(`<div class="kick">${esc(name ? name + "'s" : 'Your')} work year</div><div class="big">Wrapped</div><h2>${esc(w.headline)}</h2>`);
  if (w.bigNumber.value) s.push(`<div class="kick">The number</div><div class="big">${esc(w.bigNumber.value)}</div><p>${esc(w.bigNumber.label)}</p>${ev(w.bigNumber)}`);
  s.push(`<div class="kick">Your themes</div><div class="pills">${w.themes.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`);
  if (w.superpower.title) s.push(`<div class="kick">Your superpower</div><h2>${esc(w.superpower.title)}</h2><p>${esc(w.superpower.detail)}</p>${ev(w.superpower)}`);
  if (w.biggestWin.title) s.push(`<div class="kick">Biggest win</div><h2>${esc(w.biggestWin.title)}</h2><p>${esc(w.biggestWin.detail)}</p>${ev(w.biggestWin)}`);
  if (w.growthMoment.title) s.push(`<div class="kick">Growth moment</div><h2>${esc(w.growthMoment.title)}</h2><p>${esc(w.growthMoment.detail)}</p>${ev(w.growthMoment)}`);
  if (w.plotTwist) s.push(`<div class="kick">Plot twist (an AI inference)</div><h2 style="font-size:clamp(24px,5vw,34px)">${esc(w.plotTwist)}</h2><p class="ev">A pattern the AI noticed across your notes. It is a guess, not something you wrote.</p>`);
  if (w.nextYear.length) s.push(`<div class="kick">Next year</div><ul>${w.nextYear.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`);
  s.push(`<div class="kick">The short version</div><p style="font-size:22px">${esc(w.summary)}</p>`);
  return s;
}
function toText(w, name) {
  const L = [`${name ? name + "'s " : ''}Work Wrapped: ${w.headline}`];
  if (w.bigNumber.value) L.push(`${w.bigNumber.value} ${w.bigNumber.label}`);
  L.push('Themes: ' + w.themes.join(', '));
  if (w.plotTwist) L.push('Plot twist (AI inference): ' + w.plotTwist);
  for (const [k, o] of [['Superpower', w.superpower], ['Biggest win', w.biggestWin], ['Growth moment', w.growthMoment]]) if (o.title) L.push(`${k}: ${o.title}. ${o.detail}`);
  if (w.nextYear.length) L.push('Next year: ' + w.nextYear.join('; '));
  L.push(w.summary);
  return L.join('\n');
}
function show() {
  $('card').className = 'card c' + (i % 7); $('card').innerHTML = slides[i];
  $('bars').innerHTML = slides.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
  $('prev').disabled = i === 0; $('next').disabled = i === slides.length - 1;
}
function go(d) { i = Math.max(0, Math.min(slides.length - 1, i + d)); show(); }

$('notes').addEventListener('input', () => {
  const n = $('notes').value.length; $('count').textContent = `${n} / 6000`;
  $('count').style.color = n > 6000 ? '#ffb4a8' : '';
  $('err').textContent = n > 6000 ? `Only the first 6000 characters are used. ${n - 6000} will be left out.` : '';
});
$('sample').onclick = () => { $('notes').value = SAMPLE; $('notes').dispatchEvent(new Event('input')); run(SAMPLE, true); };
async function run(notesIn, sampleMode) {
  const notes = notesIn.trim(), name = $('nm').value.trim(); lastNotes = notes;
  $('err').textContent = notes.length > 6000 ? `Only the first 6000 characters are used. ${notes.length - 6000} will be left out.` : '';
  if (notes.length < 40) { $('err').textContent = 'Add a few more lines about your year (40+ characters), or try the sample.'; return; }
  const b = $('go'); b.disabled = true; b.innerHTML = '<span class="spin"></span>Wrapping...';
  try {
    const call = async () => { const r = await fetch('/api/wrap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes, name }) }); let d = {}; try { d = await r.json(); } catch {} if (r.status === 429) throw new Error('Too many recaps in a minute. Wait a moment and try again.'); if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d; };
    let d = await call();
    if (d.source !== 'ai-gateway') { b.innerHTML = '<span class="spin"></span>Trying the AI again...'; try { const d2 = await call(); if (d2.source === 'ai-gateway') d = d2; } catch {} }
    wrappedData = d.wrapped; who = name; slides = build(d.wrapped, name); plain = toText(d.wrapped, name); i = 0;
    gw = d.source === 'ai-gateway';
    $('src').innerHTML = gw ? `<span class="badge ok">AI Gateway · ${esc(d.model || 'model')}</span> Written by an AI model from your notes. Quotes marked &ldquo;From your notes&rdquo; were matched word for word against your pasted text. The AI&rsquo;s reading of them is not verified. Long lines may be shortened (shown with \u2026).` : `<span class="badge warn">AI catching its breath</span> The AI was unavailable, so this recap uses simple word counts only. Try again in a minute.`;
    $('retry').classList.toggle('hidden', gw); $('input').classList.add('hidden'); $('story').classList.remove('hidden'); show(); window.scrollTo(0, 0);
  } catch (e) { $('err').textContent = e.message || 'Network error. Try again.'; }
  finally { b.disabled = false; b.textContent = 'Wrap my year'; }
}
$('go').onclick = () => run($('notes').value);
$('next').onclick = () => go(1); $('prev').onclick = () => go(-1);
document.addEventListener('keydown', (e) => { if ($('story').classList.contains('hidden')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
$('copy').onclick = () => { const done = (t) => { $('copy').textContent = t; setTimeout(() => ($('copy').textContent = 'Copy as text'), 1800); }; try { navigator.clipboard.writeText(plain).then(() => done('Copied!'), () => done('Copy blocked: select the text instead')); } catch { done('Copy not available here'); } };
$('retry').onclick = () => { $('story').classList.add('hidden'); $('input').classList.remove('hidden'); run(lastNotes); };
$('again').onclick = () => { $('story').classList.add('hidden'); $('input').classList.remove('hidden'); };

let tx = null;
$('card').addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
$('card').addEventListener('touchend', (e) => { if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); });
$('card').addEventListener('click', (e) => e.stopPropagation());
function wrapText(c, text, x, y, maxW, lh) { const words = String(text).split(' '); let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); line = w; y += lh; } else line = t; } c.fillText(line, x, y); return y + lh; }
$('dl').onclick = () => {
  const w = wrappedData; if (!w) return;
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 1080, 1350); g.addColorStop(0, '#7c5cff'); g.addColorStop(1, '#ff5d8f'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = '#fff'; c.font = '700 34px system-ui,sans-serif'; c.fillText(((who ? who + "'s " : '') + 'work year').toUpperCase(), 80, 120);
  c.font = '800 150px system-ui,sans-serif'; c.fillText('Wrapped', 70, 280);
  c.font = '700 54px system-ui,sans-serif'; let y = wrapText(c, w.headline, 80, 380, 920, 66);
  y += 20;
  if (w.bigNumber.value) { c.font = '800 120px system-ui,sans-serif'; c.fillText(w.bigNumber.value, 80, y + 100); c.font = '500 40px system-ui,sans-serif'; y = wrapText(c, w.bigNumber.label, 80, y + 160, 920, 50) + 10; }
  c.font = '700 40px system-ui,sans-serif'; y = wrapText(c, 'Themes: ' + w.themes.join(' · '), 80, y + 40, 920, 50) + 20;
  c.font = '500 38px system-ui,sans-serif'; y = wrapText(c, w.summary, 80, y, 920, 50);
  c.font = '600 26px system-ui,sans-serif'; c.globalAlpha = .85; c.fillText('Made with Work Wrapped · work-wrapped-year.netlify.app', 80, 1280); c.globalAlpha = 1;
  const a = document.createElement('a'); a.download = 'work-wrapped.png'; a.href = cv.toDataURL('image/png'); a.click();
};
