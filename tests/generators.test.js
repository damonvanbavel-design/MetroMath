// Test alle vraaggeneratoren: geen kapotte tekst, goed antwoord wordt goedgerekend, foutmelding vuurt niet op het goede antwoord.
const { STATIONS, F, parseAns, judge, ansHTML } = require('./load-core.js');
const N = +process.argv[2] || 1500;
let errs = 0, n = 0; const seen = {};
const bad = s => /undefined|NaN|null|\[object|Infinity/.test(s);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const log = (...a) => { errs++; if (errs < 40) console.log(...a); };
for (const s of STATIONS) {
  if (s.boss) continue;
  for (const k of ['goals', 'why', 'pre', 'words', 'intro', 'examples', 'summary', 'explain', 'mistakes']) if (!s[k]) log('MISSING', s.id, k);
  const stat = [s.why, s.pre, s.summary, s.explain, ...(s.goals || []), ...(s.words || []).flat(), ...(s.intro || []).flatMap(c => [c.t, c.h]), ...(s.mistakes || []).flat(), ...(s.examples || []).flatMap(e => [e.q, ...e.steps.flatMap(x => [x.eq, x.why || ''])]), ...Object.values(s.levels || {}).flatMap(v => [v.t, v.h])].join('|');
  if (bad(stat)) log('STATIC', s.id, strip(stat).match(/.{0,60}(undefined|NaN|null|Infinity).{0,30}/)?.[0]);
  for (const l of [1, 2, 3]) for (let i = 0; i < N; i++) {
    n++; let q;
    try { q = s.gen(l); } catch (e) { log('THROW', s.id, l, e.message); continue; }
    const all = [q.html, q.label || '', q.tip || '', ...q.hints, ...q.sol.map(x => x.eq + (x.why || '')), ...(q.options || [])].join('|');
    if (bad(all) || q.hints.length !== 3 || !q.sol.length) { log('BAD', s.id, l, strip(all).slice(0, 300)); continue; }
    if (q.kind === 'choice') {
      if (new Set(q.options).size !== q.options.length || q.correct < 0) log('CHOICE', s.id, l, q.options);
      continue;
    }
    if (!(q.ans instanceof F)) { log('ANS', s.id, l); continue; }
    const typed = q.ansText !== undefined ? q.ansText : q.ans.toString();
    const r = judge(q, typed);
    if (!r || !r.ok) log('ROUNDTRIP', s.id, l, strip(q.html), typed, r && r.msg);
    // diag wordt alleen bij een fout antwoord getoond (zie judge), dus een toevallige match met het goede antwoord is onschuldig
    for (const st of q.sol) { const m = strip(st.eq).match(/links (\S+), rechts (\S+)/); if (m && m[1] !== m[2]) log('CONTROLE', s.id, strip(st.eq)); }
    seen[s.id] = (seen[s.id] || 0) + 1;
  }
  if (s.mc) for (let i = 0; i < 200; i++) { const m = s.mc(); if (bad(m.lines.join() + m.explain) || m.wrong < 1 || m.wrong >= m.lines.length) log('MC', s.id); }
}
const ids = STATIONS.map(s => s.id); if (new Set(ids).size !== ids.length) log('DUPLICATE IDS');
console.log(`${STATIONS.filter(s => !s.boss).length} stations, ${n} vragen, fouten: ${errs}`);
process.exit(errs ? 1 : 0);
