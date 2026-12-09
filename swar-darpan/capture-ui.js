// Capture tab: record what is played into the matras of a taal.
(function () {
  const { TAALS, matraInfo, toRuns, buildCells, freeSequence, toText } = window.Capture;
  const { SWARS } = window.Music;
  const SD = window.SD;
  const $ = (id) => document.getElementById(id);
  const el = {
    taal: $('capTaal'), bpm: $('capBpm'), bpmVal: $('capBpmVal'), start: $('capStart'), sub: $('capSub'),
    script: $('capScript'), click: $('capClick'), rec: $('capRec'), beat: $('capBeat'), swar: $('capSwar'),
    grid: $('capGrid'), copy: $('capCopy'), save: $('capSave'), clear: $('capClear'),
  };
  const COUNT_IN = 4;
  const KEY = 'swarDarpan.capture.v1';

  // ---------- settings ----------
  TAALS.forEach((t) => el.taal.add(new Option(t.name, t.id)));
  let cfg = Object.assign({ taal: 'teentaal', bpm: 80, start: 1, sub: 2, script: 'hi', click: true }, load());
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  el.taal.value = cfg.taal; el.bpm.value = cfg.bpm; el.sub.value = cfg.sub; el.script.value = cfg.script; el.click.checked = cfg.click;
  const taal = () => TAALS.find((t) => t.id === cfg.taal) || TAALS[0];

  function fillStart() {
    const t = taal();
    el.start.innerHTML = '';
    for (let m = 1; m <= Math.max(1, t.matras); m++) {
      const i = matraInfo(t, m - 1);
      el.start.add(new Option(`${m}${i.first ? ` (${i.mark})` : ''}`, m));
    }
    el.start.value = Math.min(cfg.start, Math.max(1, t.matras));
  }

  function readCfg() {
    const prevTaal = cfg.taal;
    cfg = { taal: el.taal.value, bpm: +el.bpm.value, start: +el.start.value || 1, sub: +el.sub.value, script: el.script.value, click: el.click.checked };
    if (cfg.taal !== prevTaal) { cfg.start = 1; fillStart(); }
    el.bpmVal.textContent = cfg.bpm;
    const free = cfg.taal === 'free';
    [el.bpm, el.start, el.sub, el.click].forEach((x) => { x.disabled = free || !!rec; });
    el.taal.disabled = !!rec;
    try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {}
    render();
  }
  ['taal', 'bpm', 'start', 'sub', 'script', 'click'].forEach((k) => el[k].addEventListener('input', readCfg));

  // ---------- recording state ----------
  let rec = null;   // active recording
  let take = null;  // last finished or active take: {taal, bpm, sub, startMatra, t0, beat, frames, header}

  SD.onFrame((t, p) => {
    el.swar.innerHTML = p ? swarHTML(p.pos) + `<small class="${p.inTune ? 'good' : 'warn'}">${p.dev > 0 ? '+' : ''}${p.dev.toFixed(0)}¢</small>` : '–';
    el.swar.className = 'cap-swar' + (p && !p.inRaga ? ' bad' : '');
    if (rec) rec.frames.push({ t, pos: p ? p.pos : null });
  });
  SD.onStop(() => { if (rec) stopRec(); });

  el.rec.addEventListener('click', async () => {
    if (rec) return stopRec();
    if (!(await SD.start())) return;
    startRec();
  });

  function startRec() {
    const ctx = SD.ctx();
    const t = taal();
    const free = t.id === 'free';
    const beat = 60 / cfg.bpm;
    const lead = 0.15;
    const now = ctx.currentTime + lead;
    take = {
      taal: t, bpm: cfg.bpm, sub: cfg.sub, beat,
      firstGlobal: free ? 0 : cfg.start - 1,
      t0: free ? now : now + COUNT_IN * beat,
      frames: [],
      header: `${free ? 'Free' : `${t.name.replace(/ \(\d+\)/, '')} · ${cfg.bpm} BPM`} · ${SD.describe()} · ${new Date().toLocaleString()}`,
    };
    rec = { frames: take.frames, nextBeat: free ? Infinity : now, beatNo: -COUNT_IN, timer: null, raf: 0 };
    if (!free) rec.timer = setInterval(schedule, 25);
    schedule();
    el.rec.textContent = '■ Stop';
    el.rec.classList.add('on');
    SD.setStatus(free ? 'Recording — play freely.' : `Count-in ${COUNT_IN} beats, then play from matra ${cfg.start}.`);
    readCfg();
    tick();
  }

  function stopRec() {
    if (!rec) return;
    clearInterval(rec.timer);
    cancelAnimationFrame(rec.raf);
    rec = null;
    el.rec.textContent = '● Record';
    el.rec.classList.remove('on');
    el.beat.textContent = '–';
    el.beat.className = 'cap-beat';
    SD.setStatus('Recording stopped. Copy or download the notes below.');
    readCfg();
  }

  // ---------- metronome (look-ahead scheduler on the audio clock) ----------
  let noise = null;
  function schedule() {
    const ctx = SD.ctx();
    if (!rec || !ctx) return;
    while (rec.nextBeat < ctx.currentTime + 0.12) {
      if (cfg.click) click(ctx, rec.nextBeat, beatKind(rec.beatNo));
      rec.nextBeat += take.beat;
      rec.beatNo++;
    }
  }
  function beatKind(n) {
    if (n < 0) return 'count';
    const m = (take.firstGlobal + n) % take.taal.matras;
    const i = matraInfo(take.taal, m);
    if (m === 0) return 'sam';
    if (i.first) return i.mark === '0' ? 'khali' : 'tali';
    return 'beat';
  }
  // Short filtered noise ticks: no clear pitch, so the detector ignores them.
  function click(ctx, when, kind) {
    if (!noise || noise.sampleRate !== ctx.sampleRate) {
      noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
    }
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = { sam: 5200, tali: 3800, khali: 1800, beat: 3000, count: 2400 }[kind];
    f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.value = { sam: 1.6, tali: 1.0, khali: 1.0, beat: 0.45, count: 0.8 }[kind];
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(when);
  }

  // ---------- live beat display + periodic re-render ----------
  let lastRender = 0;
  function tick() {
    if (!rec) return;
    const ctx = SD.ctx();
    if (ctx && take.taal.id !== 'free') {
      const n = Math.floor((ctx.currentTime - take.t0) / take.beat);
      if (n < 0) {
        el.beat.textContent = String(-n);
        el.beat.className = 'cap-beat count';
      } else {
        const g = take.firstGlobal + n, m = g % take.taal.matras, i = matraInfo(take.taal, m);
        el.beat.innerHTML = `<b>${m + 1}</b><span>${i.first ? i.mark : ''}</span><small>avartan ${Math.floor(g / take.taal.matras) + 1}</small>`;
        el.beat.className = 'cap-beat' + (m === 0 ? ' sam' : '');
      }
    }
    if (performance.now() - lastRender > 200) { lastRender = performance.now(); render(); }
    rec.raf = requestAnimationFrame(tick);
  }

  // ---------- rendering ----------
  function swarHTML(pos) {
    const i = ((pos % 12) + 12) % 12, o = Math.floor(pos / 12);
    if (cfg.script === 'hi') return SD.swarHTML(SWARS[i].deva, o);
    const letter = ['S', 'r', 'R', 'g', 'G', 'M', 'M', 'P', 'd', 'D', 'n', 'N'][i];
    const tivra = i === 6 ? ' tivra' : '';
    if (o > 0) return `<span class="sw${tivra}">${letter}${'′'.repeat(o)}</span>`;
    return SD.swarHTML(letter, o).replace('class="sw"', `class="sw${tivra}"`);
  }
  function symHTML(s) {
    if (s.k === 'r') return '<span class="rest">–</span>';
    if (s.k === 'h') return '<span class="hold">:</span>';
    return swarHTML(s.pos);
  }

  function currentCells() {
    if (!take) return null;
    const runs = toRuns(take.frames.filter((f) => f.t >= take.t0 - 0.5));
    const free = take.taal.id === 'free';
    if (free) return { free, seq: freeSequence(runs) };
    const end = rec ? SD.ctx().currentTime : (take.frames.length ? take.frames[take.frames.length - 1].t : take.t0);
    const played = Math.floor((end - take.t0) / take.beat); // matras fully or partly elapsed
    if (played < 0) return { free, cells: [], live: -1 };
    const lastGlobal = take.firstGlobal + played - (rec ? 1 : 0);
    const cells = lastGlobal >= take.firstGlobal
      ? buildCells(runs, { t0: take.t0, beat: take.beat, sub: take.sub, firstGlobal: take.firstGlobal, lastGlobal }) : [];
    return { free, cells, live: rec ? take.firstGlobal + played : -1 };
  }

  function render() {
    const r = currentCells();
    if (!r) { el.grid.innerHTML = '<p class="hint center">Choose a taal and tempo, press ● Record, wait for the count-in and play.</p>'; return; }
    if (r.free) {
      el.grid.innerHTML = `<div class="free-seq">${r.seq.map((s) => `<span class="m">${symHTML(s)}</span>`).join('') || '<span class="hint">…</span>'}</div>`;
      return;
    }
    const t = take.taal, N = t.matras;
    const byG = new Map(r.cells.map((c) => [c.g, c]));
    const lastG = Math.max(r.live, r.cells.length ? r.cells[r.cells.length - 1].g : take.firstGlobal);
    const avartans = Math.floor(lastG / N) + 1;
    let html = '';
    for (let av = 0; av < avartans; av++) {
      html += `<div class="avartan"><div class="av-no">${av + 1}</div><div class="vibhags">`;
      let m = 0;
      t.vibhags.forEach((size, v) => {
        html += `<div class="vibhag"><div class="mark${t.marks[v] === 'X' ? ' sam' : t.marks[v] === '0' ? ' khali' : ''}">${t.marks[v]}</div><div class="matras">`;
        for (let k = 0; k < size; k++, m++) {
          const g = av * N + m;
          const c = byG.get(g);
          const cls = g === r.live ? ' live' : g < take.firstGlobal ? ' pre' : '';
          const inner = c ? c.slots.map(symHTML).join('') : '';
          const group = c && c.slots.length > 1 ? ' group' : '';
          html += `<div class="m${cls}"><div class="notes${group}">${inner || '&nbsp;'}</div><div class="mn">${m + 1}</div></div>`;
        }
        html += '</div></div>';
      });
      html += '</div></div>';
    }
    el.grid.innerHTML = html;
    if (rec) el.grid.querySelector('.m.live')?.scrollIntoView({ block: 'nearest' });
  }

  // ---------- export ----------
  function text() {
    const r = currentCells();
    if (!r) return '';
    return toText(r.free ? r.seq : r.cells, take.taal, cfg.script, take.header) +
      '\n\n– rest   : held   komal = lowercase (r g d n) / ॒   tivra = M^ / ॑   .S = mandra   S\' = taar\n';
  }
  el.copy.addEventListener('click', async () => {
    const t = text();
    if (!t) return SD.setStatus('Nothing captured yet.');
    try { await navigator.clipboard.writeText(t); SD.setStatus('Notes copied to the clipboard.'); }
    catch { SD.setStatus('Copy failed — use Download instead.'); }
  });
  el.save.addEventListener('click', () => {
    const t = text();
    if (!t) return SD.setStatus('Nothing captured yet.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' }));
    a.download = `swar-darpan-${take.taal.id}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  el.clear.addEventListener('click', () => { if (rec) stopRec(); take = null; render(); SD.setStatus('Cleared.'); });

  fillStart();
  readCfg();
})();
