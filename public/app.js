const $ = (id) => document.getElementById(id);
const SAMPLE = `- Shipped the new billing system in March, 3 weeks ahead of plan
- Moved the team from monthly to weekly releases
- Mentored two new engineers, both got promoted by October
- Outage in June: a bad migration took checkout down for 40 minutes. Wrote the postmortem and added a staging check
- Ran 14 customer interviews, they changed our roadmap twice
- Gave my first conference talk about incident reviews
- Cut cloud costs by 22% by removing unused services
- Struggled with saying no to side requests, burned out a bit in August`;
let slides = [], i = 0, plain = '';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function build(w, name) {
  const s = [];
  s.push(`<div class="kick">${esc(name ? name + "'s" : 'Your')} work year</div><div class="big">Wrapped</div><h2>${esc(w.headline)}</h2>`);
  if (w.bigNumber.value) s.push(`<div class="kick">The number</div><div class="big">${esc(w.bigNumber.value)}</div><p>${esc(w.bigNumber.label)}</p>`);
  s.push(`<div class="kick">Your themes</div><div class="pills">${w.themes.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`);
  if (w.superpower.title) s.push(`<div class="kick">Your superpower</div><h2>${esc(w.superpower.title)}</h2><p>${esc(w.superpower.detail)}</p>`);
  if (w.biggestWin.title) s.push(`<div class="kick">Biggest win</div><h2>${esc(w.biggestWin.title)}</h2><p>${esc(w.biggestWin.detail)}</p>`);
  if (w.growthMoment.title) s.push(`<div class="kick">Growth moment</div><h2>${esc(w.growthMoment.title)}</h2><p>${esc(w.growthMoment.detail)}</p>`);
  if (w.nextYear.length) s.push(`<div class="kick">Next year</div><ul>${w.nextYear.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`);
  s.push(`<div class="kick">The short version</div><p style="font-size:22px">${esc(w.summary)}</p>`);
  return s;
}
function toText(w, name) {
  const L = [`${name ? name + "'s " : ''}Work Wrapped: ${w.headline}`];
  if (w.bigNumber.value) L.push(`${w.bigNumber.value} ${w.bigNumber.label}`);
  L.push('Themes: ' + w.themes.join(', '));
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

$('notes').addEventListener('input', () => { $('count').textContent = `${$('notes').value.length} / 6000`; });
$('sample').onclick = () => { $('notes').value = SAMPLE; $('notes').dispatchEvent(new Event('input')); };
$('go').onclick = async () => {
  const notes = $('notes').value.trim(), name = $('nm').value.trim();
  $('err').textContent = '';
  if (notes.length < 40) { $('err').textContent = 'Add a few more lines about your year (40+ characters), or try the sample.'; return; }
  const b = $('go'); b.disabled = true; b.innerHTML = '<span class="spin"></span>Wrapping...';
  try {
    const r = await fetch('/api/wrap', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notes, name }) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || 'Something went wrong.');
    slides = build(d.wrapped, name); plain = toText(d.wrapped, name); i = 0;
    $('src').textContent = d.source === 'ai-gateway' ? 'Written by an AI model via Netlify AI Gateway from your notes.' : 'AI was unavailable, so this recap uses simple word counts only. Try again in a minute.';
    $('input').classList.add('hidden'); $('story').classList.remove('hidden'); show(); window.scrollTo(0, 0);
  } catch (e) { $('err').textContent = e.message || 'Network error. Try again.'; }
  finally { b.disabled = false; b.textContent = 'Wrap my year'; }
};
$('next').onclick = () => go(1); $('prev').onclick = () => go(-1);
$('card').onclick = () => go(1);
document.addEventListener('keydown', (e) => { if ($('story').classList.contains('hidden')) return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
$('copy').onclick = () => navigator.clipboard.writeText(plain).then(() => { $('copy').textContent = 'Copied!'; setTimeout(() => ($('copy').textContent = 'Copy as text'), 1500); });
$('again').onclick = () => { $('story').classList.add('hidden'); $('input').classList.remove('hidden'); };
