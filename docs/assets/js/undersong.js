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
      <div><label for="s-lang">sources from Wikipedia in</label>
        <select id="s-lang">${Object.entries(LANGS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
        <p>The only thing that leaves your browser is the search words.</p></div>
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

  function simpleListen(text) {
    const caps = [], plain = [];
    text.split(/(?<=[.!?:;])\s+|\n+/).forEach(sentence => {
      const words = sentence.replace(/[^\p{L}\p{N}\s'\u2019-]/gu, ' ').split(/\s+/).filter(Boolean);
      words.forEach((w, i) => {
        if (/['\u2019]/.test(w)) return;            // contractions are never the point
        const lw = w.toLowerCase();
        if (STOP.has(lw) || w.length < 4) return;
        if (i > 0 && /^\p{Lu}/u.test(w)) caps.push(w); else plain.push(lw);
      });
    });
    const ranked = [...new Set([...caps, ...plain.sort((a, b) => b.length - a.length)])];
    const keys = ranked.slice(0, 3);
    const lookup = caps.length > 0 || (keys[0] && keys[0].length >= 7);
    return { essence: keys.length ? keys.join(' \u00b7 ') : 'listening', lookup: !!lookup, query: caps.length ? [...new Set(caps)].slice(0, 2).join(' ') : keys.join(' ') };
  }

  const PROMPT = lang => `You are the Listening in Undersong, a writing tool. You never write the writer's text and never suggest wording.
Read the writer's latest passage. Reply with one JSON object and nothing else:
{"essence": "<at most 6 words: what the writer is doing or thinking about>", "lookup": <true or false>, "query": "<2 to 5 words to search an encyclopedia, written in ${LANGS[lang]}>"}
Set lookup to true only when a person, work, idea, place or fact could resonate with the passage. Otherwise false, and query empty. /no_think`;

  function parseListen(raw) {
    const txt = String(raw || '').replace(/<think>[\s\S]*?<\/think>/g, '');
    const m = txt.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      const j = JSON.parse(m[0]);
      return { essence: String(j.essence || '').slice(0, 80) || 'listening', lookup: j.lookup === true || j.lookup === 'true', query: String(j.query || '').slice(0, 80) };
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

  async function engineListen(text, context) {
    const lang = settings.lang;
    const user = (context ? `Earlier: ${context}\n\n` : '') + `Latest passage: ${text}`;
    if (settings.engine === 'webllm' && mlc) {
      const r = await mlc.chat.completions.create({ messages: [{ role: 'system', content: PROMPT(lang) }, { role: 'user', content: user }], temperature: 0.2, max_tokens: 120 });
      return { ...(parseListen(r.choices[0].message.content) || simpleListen(text)), by: settings.model };
    }
    if (settings.engine === 'ollama') {
      try {
        const r = await fetch(settings.ollamaUrl.replace(/\/$/, '') + '/api/chat', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: settings.ollamaModel, stream: false, format: 'json', options: { temperature: 0.2 },
            messages: [{ role: 'system', content: PROMPT(lang) }, { role: 'user', content: user }] }) });
        const j = await r.json();
        return { ...(parseListen(j.message && j.message.content) || simpleListen(text)), by: 'ollama:' + settings.ollamaModel };
      } catch (e) { console.warn(e); setStatus('Ollama did not answer · simple listening for now'); }
    }
    return { ...simpleListen(text), by: 'simple' };
  }

  // ---------------- sources: the Resonance ----------------
  const decode = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
  const trimTo = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + ' …';
  async function wiki(query, lang) {
    const u = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=4&srprop=snippet&format=json&origin=*`;
    const r = await fetch(u);
    const j = await r.json();
    return ((j.query && j.query.search) || []).map(x => ({
      title: x.title,
      snippet: trimTo(decode(x.snippet.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(), 150),
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(x.title.replace(/ /g, '_'))}`,
      source: `Wikipedia (${lang})`,
    }));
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
    bar.listening = { essence: l.essence, lookup: l.lookup && !!l.query, query: l.query, by: l.by, at: now() };
    if (bar.listening.lookup) {
      try {
        const offered = new Set(score.bars.flatMap(b => b.resonance.map(r => r.title)));
        const found = (await wiki(l.query, settings.lang)).filter(x => !offered.has(x.title)).slice(0, 2);
        found.forEach(x => bar.resonance.push({ id: uid(), ...x, status: 'offered', at: now() }));
        if (!found.length && !bar.resonance.length) bar.listening.lookup = false;
      } catch (e) { console.warn(e); setStatus('Wikipedia did not answer'); }
    }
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
          s.className = 'us-trace';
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

    const word = item.title.replace(/\s*\(.*?\)\s*$/, '');
    const span = document.createElement('span');
    span.className = 'us-trace';
    span.textContent = word;
    span.dataset.item = item.id; span.dataset.src = item.source; span.dataset.url = item.url;
    span.title = `Lifted from ${item.title} · ${item.source}. Rewrite around it. Alt-click removes the trace.`;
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
      ? `${esc(l.essence)} · <span class="us-q">look up</span> ${esc(l.query)}`
      : `<span class="us-rest" title="a rest: nothing to add"></span>${esc(l.essence)}`;
    el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 2500);
  }
  function renderRes(bar) {
    const el = barEl(bar.id)?.querySelector('.us-res'); if (!el) return;
    el.innerHTML = '';
    bar.resonance.forEach(r => {
      const d = document.createElement('div');
      d.className = `us-item ${r.status}`; d.draggable = r.status !== 'lifted'; d.dataset.item = r.id;
      d.innerHTML = `<span class="us-src">${esc(r.title)}</span> <span class="us-snip">${esc(r.snippet)}</span>
        <span class="us-meta"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a></span>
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
    const traces = lifted.length ? '\n\n---\n\nTraces\n\n' + lifted.map(r => `- ${r.title} · ${r.source} · ${r.url}`).join('\n') : '';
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
