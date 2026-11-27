// Undersong · Resonance-Augmented Writing (RAW)
// The Voice is yours. The Listening and the Resonance sing beneath it.
// Ground rules: the machine never writes in the Voice; a lift is always your action;
// lifted words keep a trace; the Listening may rest; every resonance has a source.

const ROOT = document.getElementById('undersong');
if (ROOT) main();

function main() {
  document.body.classList.add('us-page');

  // ---------------- storage (per viewer, never shared) ----------------
  const STORE = 'undersong.score.v1', SETS = 'undersong.settings.v1';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const now = () => new Date().toISOString();

  const settings = Object.assign({
    engine: 'simple', model: 'Qwen3-0.6B', lang: 'en', restraint: 'medium',
    ollamaUrl: 'http://localhost:11434', ollamaModel: 'qwen3:1.7b', autoload: false,
  }, store.get(SETS, {}));
  settings.sources = Object.assign({ wikipedia: true, wikiquote: true, openlibrary: true, crossref: true, snl: true }, settings.sources || {});
  const saveSettings = () => store.set(SETS, settings);

  const newBar = () => ({ id: uid(), started: now(), voice: '', listening: null, resonance: [] });
  const newScore = () => ({ format: 'undersong-score', version: '0.1', created: now(), bars: [newBar()] });
  let score = store.get(STORE, null);
  if (!score || !Array.isArray(score.bars) || !score.bars.length) score = newScore();
  let saveTimer = null;
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => store.set(STORE, score), 300); };

  const RESTRAINT = {
    eager:    { words: 4,  pause: 1600, delta: 12 },
    medium:   { words: 6,  pause: 2500, delta: 24 },
    sparing:  { words: 10, pause: 4000, delta: 48 },
  };
  const LANGS = { en: 'English', no: 'Norwegian Bokmål', nn: 'Norwegian Nynorsk', sv: 'Swedish', da: 'Danish', de: 'German', fr: 'French' };
  const MODELS = {
    'Qwen3-0.6B': { label: 'Qwen3 0.6B · about 0.5 GB', f16: 'Qwen3-0.6B-q4f16_1-MLC', f32: 'Qwen3-0.6B-q4f32_1-MLC' },
    'Qwen3-1.7B': { label: 'Qwen3 1.7B · about 1 GB, better', f16: 'Qwen3-1.7B-q4f16_1-MLC', f32: 'Qwen3-1.7B-q4f32_1-MLC' },
  };
  const WEBLLM_URL = 'https://esm.run/@mlc-ai/web-llm@0.2.85';

  // ---------------- layout ----------------
  ROOT.innerHTML = `
    <div class="us-head">
      <div><span class="us-title">Undersong</span><span class="us-tag">resonance-augmented writing</span></div>
      <div class="us-links">
        <span class="us-status" id="us-status"></span>
        <button class="us-link" id="us-load" hidden>load local model</button>
        <button class="us-link" id="us-set">settings</button>
        <button class="us-link" id="us-exp-md">export text</button>
        <button class="us-link" id="us-exp-json">export score</button>
        <button class="us-link" id="us-new">new score</button>
      </div>
    </div>
    <div class="us-settings" id="us-settings">
      <div><label for="s-engine">the Listening</label>
        <select id="s-engine">
          <option value="simple">simple listening · no model</option>
          <option value="webllm">local model in this browser (WebGPU)</option>
          <option value="ollama">Ollama on this computer</option>
        </select>
        <p>No tokens, no server. Simple listening picks out key words. A local model reads what you mean.</p></div>
      <div><label for="s-model">local model</label>
        <select id="s-model">${Object.entries(MODELS).map(([k, m]) => `<option value="${k}">${m.label}</option>`).join('')}</select>
        <p>Downloaded once, then cached by the browser. Needs Chrome or Edge with WebGPU.</p></div>
      <div><label for="s-lang">language of the sources</label>
        <select id="s-lang">${Object.entries(LANGS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
        <p>The only thing that leaves your browser is the search words.</p></div>
      <div><label>the Resonance listens to</label><div id="s-sources"></div>
        <p>Store norske leksikon is used when the language is Norwegian.</p></div>
      <div><label for="s-restraint">restraint</label>
        <select id="s-restraint"><option value="eager">eager · listens often</option><option value="medium">medium</option><option value="sparing">sparing · mostly rests</option></select>
        <p>How much the Listening needs before it says anything.</p></div>
      <div><label for="s-ourl">Ollama address</label><input id="s-ourl">
        <label for="s-omodel" style="margin-top:.5rem">Ollama model</label><input id="s-omodel">
        <p>Start Ollama with OLLAMA_ORIGINS set to this site's address.</p></div>
    </div>
    <div class="us-score" id="us-score"></div>
    <div class="us-foot">
      <span class="us-hint"><kbd>Enter</kbd> closes a bar · <kbd>Shift</kbd>+<kbd>Enter</kbd> new line · drag a resonance up, or click <i>lift</i> · <kbd>Alt</kbd>-click a trace to remove it</span>
      <span>Only the Voice is yours to publish. The score stays in this browser.</span>
    </div>`;
  const $ = s => ROOT.querySelector(s);
  const scoreEl = $('#us-score');

  // ---------------- engines: the Listening ----------------
  const STOP = new Set(('a an and are as at be been but by can could did do does for from had has have he her his how i if in into is it its just me more my no not of on or our out she so some than that the their them then there these they this to too up us was we were what when where which who why will with would you your ' +
    'said says asked once also even still really maybe perhaps ' +
    'og i jeg det at en et den til er som på de med han av ikke der så var meg seg men ett har om vi min mitt ha hadde hun nå over da ved fra du ut sin dem oss opp man kan hans hvor eller hva skal selv sjøl her alle vil bli ble blitt kunne inn når være kom noen noe ville dere deg deres kun ja etter ned skulle denne for hvis dette mot vært hvem disse hver hvordan også bare mer mye').split(' '));

  // tokens of a passage: words in order, with sentence breaks as null
  function tokens(text) {
    const out = [];
    text.split(/(?<=[.!?:;])\s+|\n+/).forEach(sentence => {
      const words = sentence.replace(/[^\p{L}\p{N}\s'’-]/gu, ' ').split(/\s+/).filter(Boolean);
      words.forEach((w, i) => {
        const lw = w.toLowerCase();
        const content = !/['’]/.test(w) && !STOP.has(lw) && w.length >= 4;
        out.push({ w, lw, content, cap: content && i > 0 && /^\p{Lu}/u.test(w) });
      });
      out.push(null);
    });
    return out;
  }
  const contentWords = text => [...new Set(tokens(text).filter(t => t && t.content).map(t => t.lw))];

  // phrases: runs of words that stand together in the text, a short joining word allowed
  function phrases(text) {
    const runs = []; let run = [], pend = null;
    const flush = () => {
      const c = run.filter(x => x.content);
      if (c.length >= 2) runs.push({ text: run.slice(0, 5).map(x => x.w).join(' '), n: Math.min(c.length, 4), caps: c.some(x => x.cap) });
      run = []; pend = null;
    };
    for (const t of tokens(text)) {
      if (!t) { flush(); continue; }
      if (t.content) { if (pend && run.length) run.push(pend); pend = null; run.push(t); }
      else if (run.length && !pend && t.w.length <= 4) pend = t;
      else flush();
    }
    flush();
    return runs.sort((a, b) => (b.n + (b.caps ? 1 : 0)) - (a.n + (a.caps ? 1 : 0)));
  }

  // pairs of the writer's words that stand close (within six words), even with small words between
  function nearPairs(text) {
    const out = [];
    const toks = tokens(text);
    for (let i = 0; i < toks.length; i++) {
      if (!toks[i] || !toks[i].content) continue;
      for (let j = i + 2; j < Math.min(toks.length, i + 7); j++) {
        if (!toks[j]) break;
        if (!toks[j].content) continue;
        const between = toks.slice(i + 1, j);
        if (between.every(t => t && !t.content)) out.push({ text: `${toks[i].w} ${toks[j].w}`, score: toks[i].w.length + toks[j].w.length - 0.3 * (j - i) });
      }
    }
    return out.sort((a, b) => b.score - a.score).map(x => x.text);
  }

  function simpleListen(text) {
    const toks = tokens(text).filter(Boolean);
    const caps = [...new Set(toks.filter(t => t.cap).map(t => t.w))];
    const keys = [...new Set(toks.filter(t => t.content && !t.cap).map(t => t.lw))].sort((a, b) => b.length - a.length).slice(0, 3);
    const runs = phrases(text).map(r => r.text);
    const covered = runs.slice(0, 2).join(' ').toLowerCase();
    const pairs = nearPairs(text).filter(p => !p.toLowerCase().split(' ').every(w => covered.includes(w)));
    const queries = [...new Set([...runs.slice(0, 2), ...pairs.slice(0, 2)].filter(Boolean))].slice(0, 3);
    const essence = runs[0] || [...caps, ...keys].slice(0, 3).join(' · ') || 'listening';
    const lookup = queries.length > 0 || caps.length > 0;
    return { essence, lookup, queries, names: caps.slice(0, 2), echo: null };
  }

  const PROMPT = lang => `You are the Listening in Undersong, a writing tool. You never write the writer's text.
Read the latest passage. Reply with ONE JSON object and nothing else, with these keys:
"essence": at most 6 words, what the writer is doing or thinking about.
"lookup": true if something could resonate, else false.
"queries": 1 to 3 encyclopedia searches in ${LANGS[lang]}. Each combines 2 to 4 words that belong together in the passage, a concept and never a single word.
"names": 0 to 2 real people, works or ideas that resonate with the passage. Only names you are certain exist. Empty if unsure.
"echo": {"text": one sentence of at most 25 words, in the passage's own language, offering a counter-voice, a question or another angle. No quotations, no facts, no names. "key": 1 to 3 words naming that angle}. Use empty strings if nothing is worth saying.
Example passage: "The city felt different after the river was buried under the motorway."
Example reply: {"essence":"a lost river, a changed city","lookup":true,"queries":["buried rivers cities","river under motorway"],"names":["Jane Jacobs"],"echo":{"text":"Is it the city that changed, or what you can no longer hear in it?","key":"the missing sound"}}
Never copy the example. /no_think`;

  const EXAMPLE_NAMES = ['jane jacobs'];
  function parseListen(raw, text) {
    const txt = String(raw || '').replace(/<think>[\s\S]*?<\/think>/g, '');
    const m = txt.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      const j = JSON.parse(m[0]);
      const arr = v => (Array.isArray(v) ? v : (v ? [v] : [])).map(s => String(s).trim().slice(0, 60)).filter(Boolean);
      const low = text.toLowerCase();
      const queries = arr(j.queries).concat(arr(j.query)).filter(q => q.split(/\s+/).length >= 2).slice(0, 3);
      const names = arr(j.names).filter(n => !EXAMPLE_NAMES.includes(n.toLowerCase()) || low.includes(n.toLowerCase())).slice(0, 2);
      let echo = null;
      if (j.echo && typeof j.echo === 'object' && String(j.echo.text || '').trim().length > 8) {
        echo = { text: String(j.echo.text).trim().slice(0, 220), key: String(j.echo.key || '').trim().slice(0, 40) };
      } else if (typeof j.echo === 'string' && j.echo.trim().length > 8) echo = { text: j.echo.trim().slice(0, 220), key: '' };
      if (echo && /example|city felt different/i.test(echo.text)) echo = null;
      const lookup = (j.lookup === true || j.lookup === 'true') && (queries.length > 0 || names.length > 0);
      return { essence: String(j.essence || '').slice(0, 80) || 'listening', lookup, queries, names, echo };
    } catch { return null; }
  }

  let webllm = null, mlc = null, mlcLoading = false;
  async function loadWebLLM() {
    if (mlc || mlcLoading) return;
    if (!navigator.gpu) { setStatus('WebGPU is not available here · try Chrome or Edge, or Ollama'); return; }
    mlcLoading = true; renderStatus();
    try {
      const adapter = await navigator.gpu.requestAdapter();
      const f16 = adapter && adapter.features.has('shader-f16');
      const id = MODELS[settings.model][f16 ? 'f16' : 'f32'];
      webllm = webllm || await import(WEBLLM_URL);
      mlc = await webllm.CreateMLCEngine(id, { initProgressCallback: p => renderStatus(p.progress || 0, p.text) });
      settings.autoload = true; saveSettings();
    } catch (e) {
      console.error(e); mlc = null;
      setStatus('the model did not load · simple listening for now');
    }
    mlcLoading = false; renderStatus();
  }

  // a small model is better with phrases from the text itself: add them to its own queries
  function withPhrases(l, text) {
    const s = simpleListen(text);
    l.queries = [...new Set([...(l.queries || []), ...s.queries])].slice(0, 3);
    if (!l.lookup && (l.names.length || s.queries.length)) l.lookup = s.lookup;
    return l;
  }

  async function engineListen(text, context) {
    const lang = settings.lang;
    const user = (context ? `Earlier: ${context}\n\n` : '') + `Latest passage: ${text}`;
    if (settings.engine === 'webllm' && mlc) {
      const r = await mlc.chat.completions.create({ messages: [{ role: 'system', content: PROMPT(lang) }, { role: 'user', content: user }], temperature: 0.4, max_tokens: 240 });
      const l = parseListen(r.choices[0].message.content, text);
      return l ? { ...withPhrases(l, text), by: settings.model.replace('-', ' ') } : { ...simpleListen(text), by: 'simple' };
    }
    if (settings.engine === 'ollama') {
      try {
        const r = await fetch(settings.ollamaUrl.replace(/\/$/, '') + '/api/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: settings.ollamaModel, stream: false, format: 'json', options: { temperature: 0.4 },
            messages: [{ role: 'system', content: PROMPT(lang) }, { role: 'user', content: user }] }) });
        const j = await r.json();
        const l = parseListen(j.message && j.message.content, text);
        if (l) return { ...withPhrases(l, text), by: settings.ollamaModel };
      } catch (e) { console.warn(e); setStatus('Ollama did not answer · simple listening for now'); }
    }
    return { ...simpleListen(text), by: 'simple' };
  }

  // ---------------- sources: the Resonance ----------------
  const decode = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
  const trimTo = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + ' …';
  async function wiki(query, lang, limit = 5) {
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=${limit}&srprop=snippet&format=json&origin=*`;
    const r = await fetch(u);
    const j = await r.json();
    return ((j.query && j.query.search) || []).map(x => ({
      title: x.title,
      snippet: trimTo(decode(x.snippet.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(), 150),
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(x.title.replace(/ /g, '_'))}`,
      source: `Wikipedia (${lang})`,
    }));
  }
  const stem = w => w.toLowerCase().slice(0, 5);   // think, thinking, thinker all meet
  function nameMatches(name, title) {
    const t = title.toLowerCase();
    const parts = name.toLowerCase().split(/[\s.,()-]+/).filter(p => p.length >= 3);
    return parts.length > 0 && parts.filter(p => t.includes(p)).length >= Math.ceil(parts.length / 2);
  }

  // ---------------- more voices: four further open sources ----------------
  const SOURCES = {
    wikipedia: { label: 'Wikipedia', kind: 'encyclopedia' },
    wikiquote: { label: 'Wikiquote', kind: 'quote' },
    openlibrary: { label: 'Open Library', kind: 'book' },
    crossref: { label: 'Crossref', kind: 'research' },
    snl: { label: 'Store norske leksikon', kind: 'encyclopedia', norwegianOnly: true },
  };
  const health = {};   // source -> 'answered' | 'did not answer'
  function withTimeout(p, ms = 7000) {
    return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  }
  async function getJSON(url) {
    const r = await withTimeout(fetch(url));
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const short = (s, n = 6) => { const w = String(s).split(/\s+/); return w.length <= n ? s : w.slice(0, n).join(' ') + ' …'; };

  async function fromWikiquote(q, lang) {
    const j = await getJSON(`https://${lang}.wikiquote.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=4&srprop=snippet&format=json&origin=*`);
    return ((j.query && j.query.search) || []).map(x => ({
      kind: 'quote', title: x.title, lift: x.title,
      snippet: trimTo(decode(x.snippet.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(), 170),
      url: `https://${lang}.wikiquote.org/wiki/${encodeURIComponent(x.title.replace(/ /g, '_'))}`, source: `Wikiquote (${lang})`,
    }));
  }
  async function fromOpenLibrary(q) {
    const j = await getJSON(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=5&fields=key,title,author_name,first_publish_year`);
    return (j.docs || []).filter(d => d.title).map(d => {
      const who = (d.author_name || [])[0] || '';
      return { kind: 'book', title: d.title, lift: short(d.title),
        snippet: [who, d.first_publish_year].filter(Boolean).join(', '),
        url: `https://openlibrary.org${d.key}`, source: 'Open Library' };
    });
  }
  async function fromCrossref(q) {
    const j = await getJSON(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=5&select=DOI,title,author,issued,container-title`);
    return ((j.message && j.message.items) || []).filter(x => x.title && x.title[0]).map(x => {
      const a = (x.author || [])[0], year = x.issued && x.issued['date-parts'] && x.issued['date-parts'][0][0];
      const who = a ? (a.family || a.name || '') : '';
      return { kind: 'research', title: decode(x.title[0].replace(/<[^>]+>/g, '')), lift: who ? `${who}${year ? ' (' + year + ')' : ''}` : short(x.title[0]),
        snippet: [who + ((x.author || []).length > 1 ? ' et al.' : ''), year, (x['container-title'] || [])[0]].filter(Boolean).join(', '),
        url: `https://doi.org/${x.DOI}`, source: 'Crossref' };
    });
  }
  async function fromSNL(q) {
    const j = await getJSON(`https://snl.no/api/v1/search?query=${encodeURIComponent(q)}&limit=4`);
    return (Array.isArray(j) ? j : (j.results || [])).map(x => {
      const title = x.headword || x.title || '';
      const text = x.first_two_sentences || decode(String(x.snippet || '').replace(/<[^>]+>/g, ''));
      return { kind: 'encyclopedia', title, lift: title, snippet: trimTo(String(text).replace(/\s+/g, ' ').trim(), 170),
        url: x.article_url || x.permalink || `https://snl.no/${encodeURIComponent(title.replace(/ /g, '_'))}`, source: 'Store norske leksikon' };
    }).filter(x => x.title);
  }
  async function fromWikipedia(q, lang) {
    return (await wiki(q, lang, 5)).map(x => ({ ...x, kind: 'encyclopedia', lift: x.title.replace(/\s*\(.*?\)\s*$/, '') }));
  }
  function activeSources(lang) {
    return Object.keys(SOURCES).filter(k => settings.sources[k] && (!SOURCES[k].norwegianOnly || ['no', 'nn'].includes(lang)));
  }

  // combinations count: a source must touch the writer's own words
  async function resonate(l, text, lang) {
    const offered = new Set(score.bars.flatMap(b => b.resonance.map(r => r.title)));
    const stems = [...new Set(contentWords(text).map(stem))];
    const qs = l.queries;
    const jobs = [];
    const add = (src, fn) => jobs.push(fn().then(items => { health[src] = 'answered'; return items.map(x => ({ ...x, src })); }, e => { console.warn(src, e); health[src] = 'did not answer'; return []; }));
    for (const src of activeSources(lang)) {
      if (src === 'wikipedia') qs.forEach(q => add(src, () => fromWikipedia(q, lang)));
      if (src === 'wikiquote') qs.slice(0, 2).forEach(q => add(src, () => fromWikiquote(q, lang)));
      if (src === 'openlibrary') qs.slice(0, 1).forEach(q => add(src, () => fromOpenLibrary(q)));
      if (src === 'crossref') qs.slice(0, 1).forEach(q => add(src, () => fromCrossref(q)));
      if (src === 'snl') qs.slice(0, 2).forEach(q => add(src, () => fromSNL(q)));
    }
    const all = (await Promise.all(jobs)).flat();
    renderHealth();
    // score every candidate by how many of the writer's words it touches
    const cand = new Map();
    for (const x of all) {
      if (offered.has(x.title)) continue;
      const hay = (x.title + ' ' + x.snippet).toLowerCase();
      const hits = stems.filter(s => hay.includes(s)).length;
      const titleHits = stems.filter(s => x.title.toLowerCase().includes(s)).length;
      const need = x.kind === 'book' ? Math.min(1, stems.length) : Math.min(2, stems.length);   // book titles are short
      if (hits < need) continue;
      const sc = hits + 0.5 * titleHits;
      const prev = cand.get(x.title);
      if (!prev || prev.sc < sc) cand.set(x.title, { ...x, sc });
    }
    const ranked = [...cand.values()].sort((a, b) => b.sc - a.sc);
    // one from each source first, so the Resonance has several voices; then the strongest
    const picks = [];
    for (const src of Object.keys(SOURCES)) { const best = ranked.find(x => x.src === src); if (best) picks.push(best); }
    for (const x of ranked) { if (picks.length >= 4) break; if (!picks.includes(x)) picks.push(x); }
    const out = picks.slice(0, 4).map(({ sc, src, ...x }) => x);
    for (const n of l.names) {
      if (out.length >= 5) break;
      try {
        const r = (await wiki(n, lang, 1))[0];
        if (r && !offered.has(r.title) && !out.find(p => p.title === r.title) && nameMatches(n, r.title))
          out.push({ ...r, kind: 'encyclopedia', lift: r.title.replace(/\s*\(.*?\)\s*$/, ''), named: true });
      } catch (e) { /* Wikipedia silent */ }
    }
    return out;
  }

  // ---------------- the listening loop ----------------
  const plain = bar => { const el = voiceEl(bar.id); return (el ? el.innerText : '').replace(/\s+/g, ' ').trim(); };
  const queue = []; let busy = false;
  function schedule(bar, reason) {
    if (!queue.find(q => q.bar === bar)) queue.push({ bar, reason });
    pump();
  }
  async function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const { bar, reason } = queue.shift();
    try { await listen(bar, reason); } catch (e) { console.warn(e); }
    busy = false; pump();
  }
  async function listen(bar, reason) {
    const R = RESTRAINT[settings.restraint];
    const text = plain(bar);
    const words = text.split(' ').filter(Boolean).length;
    if (!text || (words < R.words && reason !== 'close')) return;
    if (bar.heard === text) return;
    if (reason !== 'close' && bar.heard && Math.abs(text.length - bar.heard.length) < R.delta) return;
    bar.heard = text;
    showThinking(bar);
    const i = score.bars.indexOf(bar);
    const context = score.bars.slice(Math.max(0, i - 2), i).map(b => plain(b)).filter(Boolean).join(' ');
    const l = await engineListen(text, context);
    bar.listening = { essence: l.essence, lookup: !!l.lookup, queries: l.queries, names: l.names, by: l.by, at: now() };
    let added = 0;
    if (l.lookup) {
      try {
        const found = await resonate(l, text, settings.lang);
        found.forEach(x => bar.resonance.push({ id: uid(), ...x, status: 'offered', at: now() }));
        added += found.length;
      } catch (e) { console.warn(e); setStatus('Wikipedia did not answer'); }
    }
    if (l.echo) {
      const echoes = bar.resonance.filter(r => r.kind === 'echo' && r.status === 'offered');
      echoes.forEach(e => bar.resonance.splice(bar.resonance.indexOf(e), 1));   // one fresh echo per bar
      bar.resonance.push({ id: uid(), kind: 'echo', title: l.echo.key || 'another angle', snippet: l.echo.text,
        source: `${l.by} · the model's own words, unverified`, url: '', status: 'offered', at: now() });
      added++;
    }
    if (!added && !bar.resonance.length) bar.listening.lookup = false;
    save(); renderListen(bar); renderRes(bar);
  }

  // ---------------- voice editing ----------------
  function sanitize(el) {
    const out = document.createElement('div');
    const walk = (node, into) => {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) into.appendChild(document.createTextNode(n.nodeValue));
        else if (n.nodeName === 'BR') into.appendChild(document.createElement('br'));
        else if (n.nodeName === 'SPAN' && n.classList.contains('us-trace')) {
          const s = document.createElement('span');
          s.className = n.classList.contains('us-trace-echo') ? 'us-trace us-trace-echo' : 'us-trace';
          ['data-item', 'data-src', 'data-url', 'title'].forEach(a => n.getAttribute(a) && s.setAttribute(a, n.getAttribute(a)));
          s.textContent = n.textContent; if (s.textContent) into.appendChild(s);
        } else if (n.nodeName === 'DIV' || n.nodeName === 'P') {
          if (into.childNodes.length) into.appendChild(document.createElement('br'));
          walk(n, into);
        } else walk(n, into);
      });
    };
    walk(el, out);
    return out.innerHTML;
  }

  let lastCaret = null; // {barId, range}
  document.addEventListener('selectionchange', () => {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    const r = sel.getRangeAt(0);
    const v = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement)?.closest?.('.us-voice');
    if (v && ROOT.contains(v)) lastCaret = { barId: v.dataset.bar, range: r.cloneRange() };
  });

  const timers = {};
  function onInput(bar, el) {
    bar.voice = sanitize(el);
    save();
    clearTimeout(timers[bar.id]);
    timers[bar.id] = setTimeout(() => schedule(bar, 'pause'), RESTRAINT[settings.restraint].pause);
  }

  function onKey(bar, el, e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!plain(bar)) return;
      clearTimeout(timers[bar.id]);
      schedule(bar, 'close');
      const i = score.bars.indexOf(bar);
      if (i === score.bars.length - 1) addBar();
      else focusEnd(score.bars[i + 1]);
    } else if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      document.execCommand('insertLineBreak');
    } else if (e.key === 'Backspace' && !el.textContent && score.bars.length > 1) {
      e.preventDefault();
      const i = score.bars.indexOf(bar);
      if (bar.resonance.some(r => r.status === 'lifted')) return;
      score.bars.splice(i, 1);
      barEl(bar.id).remove();
      save(); renumber();
      focusEnd(score.bars[Math.max(0, i - 1)]);
    }
  }

  function addBar() {
    const n = score.bars.length;
    // items left behind two bars ago become untouched: available, not chosen
    score.bars.slice(0, Math.max(0, n - 1)).forEach(b => b.resonance.forEach(r => {
      if (r.status === 'offered') { r.status = 'untouched'; renderRes(b); }
    }));
    const bar = newBar();
    score.bars.push(bar);
    scoreEl.appendChild(buildBar(bar, n));
    save(); focusEnd(bar);
    barEl(bar.id).scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function focusEnd(bar) {
    const el = voiceEl(bar.id); if (!el) return;
    el.focus();
    const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  // ---------------- the lift ----------------
  function findItem(id) {
    for (const b of score.bars) { const r = b.resonance.find(x => x.id === id); if (r) return [b, r]; }
    return [null, null];
  }
  function lift(itemId, atRange) {
    const [fromBar, item] = findItem(itemId); if (!item) return;
    let target = null, range = atRange || null;
    if (range) {
      const v = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement).closest('.us-voice');
      target = v && score.bars.find(b => b.id === v.dataset.bar);
    }
    if (!target && lastCaret) { target = score.bars.find(b => b.id === lastCaret.barId); range = lastCaret.range; }
    if (!target) { target = score.bars[score.bars.length - 1]; range = null; }
    const el = voiceEl(target.id);
    if (!range || !el.contains(range.startContainer)) { range = document.createRange(); range.selectNodeContents(el); range.collapse(false); }

    const word = item.lift || item.title.replace(/\s*\(.*?\)\s*$/, '');
    const span = document.createElement('span');
    span.className = 'us-trace';
    span.textContent = word;
    span.dataset.item = item.id; span.dataset.src = item.source; span.dataset.url = item.url;
    span.title = item.kind === 'echo'
      ? `Lifted from the model's own words (unverified): \u201C${item.snippet}\u201D. Alt-click removes the trace.`
      : `Lifted from ${item.title} · ${item.source}. Rewrite around it. Alt-click removes the trace.`;
    if (item.kind === 'echo') span.classList.add('us-trace-echo');
    const before = range.startContainer.nodeType === 3 ? range.startContainer.nodeValue.slice(0, range.startOffset) : '';
    const frag = document.createDocumentFragment();
    if (before && !/\s$/.test(before)) frag.appendChild(document.createTextNode(' '));
    frag.appendChild(span);
    const after = document.createTextNode(' ');
    frag.appendChild(after);
    range.deleteContents(); range.insertNode(frag);

    item.status = 'lifted'; item.liftedAt = now(); item.liftedInto = target.id;
    target.voice = sanitize(el);
    save(); renderRes(fromBar);
    el.focus();
    const r2 = document.createRange(); r2.setStart(after, 1); r2.collapse(true);
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(r2);
  }

  // ---------------- rendering ----------------
  const barEl = id => scoreEl.querySelector(`.us-bar[data-bar="${id}"]`);
  const voiceEl = id => scoreEl.querySelector(`.us-voice[data-bar="${id}"]`);
  const hhmm = iso => { const d = new Date(iso); return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function buildBar(bar, i) {
    const d = document.createElement('div');
    d.className = 'us-bar'; d.dataset.bar = bar.id;
    d.innerHTML = `
      <div class="us-margin"><span class="us-num">bar ${i + 1}</span><span class="us-time">${hhmm(bar.started)}</span></div>
      <div class="us-lines">
        <div class="us-voice" contenteditable="true" spellcheck="true" data-bar="${bar.id}" aria-label="the Voice, bar ${i + 1}"
             data-placeholder="${i === 0 ? 'Write. The undersong listens beneath you.' : ''}"></div>
        <div class="us-listen" aria-live="polite"></div>
        <div class="us-res"></div>
      </div>`;
    const v = d.querySelector('.us-voice');
    v.innerHTML = bar.voice || '';
    v.addEventListener('input', () => onInput(bar, v));
    v.addEventListener('keydown', e => onKey(bar, v, e));
    v.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
    v.addEventListener('click', e => {
      const t = e.target.closest('.us-trace');
      if (t && e.altKey) { t.replaceWith(document.createTextNode(t.textContent)); onInput(bar, v); }
    });
    v.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/undersong-item')) { e.preventDefault(); v.classList.add('us-drop'); } });
    v.addEventListener('dragleave', () => v.classList.remove('us-drop'));
    v.addEventListener('drop', e => {
      const id = e.dataTransfer.getData('text/undersong-item'); if (!id) return;
      e.preventDefault(); v.classList.remove('us-drop');
      let r = null;
      if (document.caretRangeFromPoint) r = document.caretRangeFromPoint(e.clientX, e.clientY);
      else if (document.caretPositionFromPoint) { const p = document.caretPositionFromPoint(e.clientX, e.clientY); if (p) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); } }
      lift(id, r);
    });
    setTimeout(() => { renderListen(bar); renderRes(bar); });
    return d;
  }

  function showThinking(bar) {
    const el = barEl(bar.id)?.querySelector('.us-listen'); if (!el) return;
    el.innerHTML = '<span class="us-thinking">· · ·</span>';
  }
  function renderListen(bar) {
    const el = barEl(bar.id)?.querySelector('.us-listen'); if (!el) return;
    const l = bar.listening;
    if (!l) { el.innerHTML = ''; return; }
    el.innerHTML = l.lookup
      ? `${esc(l.essence)} · <span class="us-q">look up</span> ${(l.queries || [l.query]).filter(Boolean).map(q => '\u201C' + esc(q) + '\u201D').join(' \u00b7 ')}${l.names && l.names.length ? ' · <span class="us-q">names</span> ' + l.names.map(esc).join(', ') : ''}`
      : `<span class="us-rest" title="a rest: nothing to add"></span>${esc(l.essence)}`;
    el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 2500);
  }
  function renderRes(bar) {
    const el = barEl(bar.id)?.querySelector('.us-res'); if (!el) return;
    el.innerHTML = '';
    bar.resonance.forEach(r => {
      const d = document.createElement('div');
      d.className = `us-item ${r.status} us-${r.kind || 'encyclopedia'}${Date.now() - Date.parse(r.at || 0) < 1500 ? ' us-new' : ''}`; d.draggable = r.status !== 'lifted'; d.dataset.item = r.id;
      const meta = r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a>` : esc(r.source);
      const snip = r.kind === 'quote' ? `\u201C${esc(r.snippet)}\u201D` : esc(r.snippet);
      d.innerHTML = `<span class="us-kind">${esc(r.kind === 'echo' ? 'counter-voice' : (r.kind || 'encyclopedia'))}</span><span class="us-src">${esc(r.title)}</span> <span class="us-snip">${snip}</span>
        <span class="us-meta">${meta}${r.named ? ' · named by the model, found on Wikipedia' : ''}</span>
        ${r.status === 'lifted' ? '' : '<button class="us-lift" title="Lift into the Voice where your cursor is">↑ lift</button>'}
        <span class="us-status-tag">${r.status}</span>`;
      d.addEventListener('dragstart', e => { e.dataTransfer.setData('text/undersong-item', r.id); e.dataTransfer.effectAllowed = 'copy'; });
      const b = d.querySelector('.us-lift');
      if (b) { b.addEventListener('mousedown', e => e.preventDefault()); b.addEventListener('click', () => lift(r.id)); }
      el.appendChild(d);
    });
  }
  function renumber() {
    scoreEl.querySelectorAll('.us-bar').forEach((d, i) => { d.querySelector('.us-num').textContent = `bar ${i + 1}`; });
  }
  function renderAll() {
    scoreEl.innerHTML = '';
    score.bars.forEach((b, i) => scoreEl.appendChild(buildBar(b, i)));
  }

  // ---------------- status line + settings ----------------
  let statusNote = '';
  function setStatus(s) { statusNote = s; renderStatus(); setTimeout(() => { if (statusNote === s) { statusNote = ''; renderStatus(); } }, 6000); }
  function renderStatus(progress, text) {
    const el = $('#us-status'), load = $('#us-load');
    load.hidden = !(settings.engine === 'webllm' && !mlc && !mlcLoading);
    load.textContent = `load ${settings.model.replace('-', ' ')}`;
    if (mlcLoading) {
      const pct = Math.round((progress || 0) * 100);
      el.innerHTML = `loading <b>${settings.model.replace('-', ' ')}</b> ${pct}%<span class="us-progress"><i style="width:${pct}%"></i></span>`;
      if (text) el.title = text;
      return;
    }
    const who = settings.engine === 'webllm' ? (mlc ? `${settings.model.replace('-', ' ')}, local` : 'simple, until the model is loaded')
      : settings.engine === 'ollama' ? `Ollama · ${settings.ollamaModel}` : 'simple, no model';
    el.innerHTML = statusNote ? esc(statusNote) : `listening: <b>${esc(who)}</b>`;
  }

  const S = id => $(id);
  S('#s-engine').value = settings.engine; S('#s-model').value = settings.model; S('#s-lang').value = settings.lang;
  S('#s-restraint').value = settings.restraint; S('#s-ourl').value = settings.ollamaUrl; S('#s-omodel').value = settings.ollamaModel;
  const bind = (id, key) => S(id).addEventListener('change', e => {
    settings[key] = e.target.value; saveSettings();
    if (key === 'model' && mlc) { mlc = null; settings.autoload = false; saveSettings(); }
    renderStatus();
  });
  bind('#s-engine', 'engine'); bind('#s-model', 'model'); bind('#s-lang', 'lang'); bind('#s-restraint', 'restraint');
  bind('#s-ourl', 'ollamaUrl'); bind('#s-omodel', 'ollamaModel');
  function renderHealth() {
    const box = $('#s-sources'); if (!box) return;
    box.innerHTML = Object.entries(SOURCES).map(([k, v]) => `<label class="us-check"><input type="checkbox" data-src="${k}" ${settings.sources[k] ? 'checked' : ''}> ${v.label}
      <span class="us-health ${health[k] === 'answered' ? 'ok' : health[k] ? 'no' : ''}">${health[k] || ''}</span></label>`).join('');
    box.querySelectorAll('input').forEach(i => i.addEventListener('change', e => { settings.sources[e.target.dataset.src] = e.target.checked; saveSettings(); }));
  }
  renderHealth();
  $('#us-set').addEventListener('click', () => $('#us-settings').classList.toggle('open'));
  $('#us-load').addEventListener('click', loadWebLLM);

  // ---------------- export ----------------
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('#us-exp-md').addEventListener('click', () => {
    const text = score.bars.map(b => plain(b)).filter(Boolean).join('\n\n');
    const lifted = score.bars.flatMap(b => b.resonance.filter(r => r.status === 'lifted'));
    const traces = lifted.length ? '\n\n---\n\nTraces\n\n' + lifted.map(r => r.kind === 'echo' ? `- ${r.title} · ${r.source}: "${r.snippet}"` : `- ${r.title} · ${r.source} · ${r.url}`).join('\n') : '';
    download('undersong.md', text + traces + '\n', 'text/markdown');
  });
  $('#us-exp-json').addEventListener('click', () => {
    const out = { ...score, exported: now(), bars: score.bars.map(b => ({ ...b, voiceText: plain(b), heard: undefined })) };
    download('undersong-score.json', JSON.stringify(out, null, 2), 'application/json');
  });
  $('#us-new').addEventListener('click', () => {
    if (!confirm('Start a new score? The current one is cleared from this browser.')) return;
    score = newScore(); store.set(STORE, score); renderAll(); focusEnd(score.bars[0]);
  });

  renderAll();
  renderStatus();
  if (settings.engine === 'webllm' && settings.autoload) loadWebLLM();
  setTimeout(() => focusEnd(score.bars[score.bars.length - 1]), 50);
}
