(function () {
  const { WEST, SWARS, RAGAS, SAPTAK, noteFreq, analyze, swarIndexOfKey } = window.Music;
  const { detectPitchYIN, rms } = window.Pitch;

  const $ = (id) => document.getElementById(id);
  const el = {
    saNote: $('saNote'), saOctave: $('saOctave'), saHz: $('saHz'),
    raga: $('raga'), ragaInfo: $('ragaInfo'), tuning: $('tuning'),
    fineTune: $('fineTune'), fineTuneVal: $('fineTuneVal'), calibrate: $('calibrate'),
    tolerance: $('tolerance'), toleranceVal: $('toleranceVal'), sensitivity: $('sensitivity'),
    startBtn: $('startBtn'), status: $('status'),
    swarDeva: $('swarDeva'), swarName: $('swarName'), saptak: $('saptak'), ragaWarn: $('ragaWarn'),
    needle: $('needle'), meterZone: $('meterZone'),
    cents: $('cents'), freq: $('freq'), target: $('target'),
    chips: $('chips'), trace: $('trace'), ladder: $('ladder'),
  };

  // ---------- state ----------
  const STORE_KEY = 'swarTracker.settings.v1';
  const defaults = { saNote: 4, saOctave: 4, raga: 'yaman', tuning: 'et', fineTune: 0, tolerance: 10, sensitivity: 60, custom: 'SRGmPDN' };
  let settings = Object.assign({}, defaults, safeLoad());
  let allowed = new Set();

  function safeLoad() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch {} }

  // ---------- controls ----------
  WEST.forEach((n, i) => el.saNote.add(new Option(n, i)));
  RAGAS.forEach((r) => el.raga.add(new Option(r.name, r.id)));

  el.saNote.value = settings.saNote;
  el.saOctave.value = settings.saOctave;
  el.raga.value = settings.raga;
  el.tuning.value = settings.tuning;
  el.fineTune.value = settings.fineTune;
  el.tolerance.value = settings.tolerance;
  el.sensitivity.value = settings.sensitivity;

  const nominalSa = () => noteFreq(+settings.saNote, +settings.saOctave, 440);
  const saFreq = () => nominalSa() * Math.pow(2, settings.fineTune / 1200);

  function ragaSwars() {
    if (settings.raga === 'custom') return settings.custom;
    return (RAGAS.find((r) => r.id === settings.raga) || RAGAS[0]).swars;
  }

  function refresh() {
    settings.saNote = +el.saNote.value;
    settings.saOctave = +el.saOctave.value;
    settings.raga = el.raga.value;
    settings.tuning = el.tuning.value;
    settings.fineTune = +el.fineTune.value;
    settings.tolerance = +el.tolerance.value;
    settings.sensitivity = +el.sensitivity.value;
    save();

    allowed = new Set([...ragaSwars()].map(swarIndexOfKey));
    el.fineTuneVal.textContent = (settings.fineTune > 0 ? '+' : '') + settings.fineTune;
    el.toleranceVal.textContent = settings.tolerance;
    el.saHz.textContent = `Sa = ${WEST[settings.saNote]}${settings.saOctave} ≈ ${saFreq().toFixed(1)} Hz (Sa = top 3 holes closed)`;
    el.meterZone.style.left = `${50 - settings.tolerance}%`;
    el.meterZone.style.width = `${settings.tolerance * 2}%`;

    const r = RAGAS.find((x) => x.id === settings.raga);
    const parts = [`Swars: ${[...ragaSwars()].map((k) => SWARS[swarIndexOfKey(k)].name).join(', ')}`];
    if (r && r.thaat && r.thaat !== '—') parts.push(`Thaat: ${r.thaat}`);
    if (r && r.aroha) parts.push(`Aroha: ${r.aroha}`, `Avaroha: ${r.avaroha}`);
    el.ragaInfo.innerHTML = parts.map(escapeHtml).join('<br>');
    buildChips();
    buildLadder();
  }

  // Swar with saptak dots drawn by CSS (dots below = mandra, above = taar).
  function swarHTML(deva, octave) {
    const n = Math.min(2, Math.abs(octave));
    const dots = n ? `<span class="dots ${octave < 0 ? 'below' : 'above'}">${'<i></i>'.repeat(n)}</span>` : '';
    // komal (॒) and tivra (॑) are drawn by CSS too: fonts render the Unicode marks poorly.
    const cls = deva.includes('\u0952') ? ' komal' : deva.includes('\u0951') ? ' tivra-hi' : '';
    return `<span class="sw${cls}">${deva.replace(/[\u0951\u0952]/g, '')}${dots}</span>`;
  }

  // Bansuri range: mandra Pa (all holes closed) up to taar Pa = two octaves.
  const RANGE_LO = -5, RANGE_HI = 19; // semitones from Sa
  function buildLadder() {
    el.ladder.innerHTML = '';
    for (let pos = RANGE_LO; pos <= RANGE_HI; pos++) {
      const i = ((pos % 12) + 12) % 12;
      if (!allowed.has(i)) continue;
      const o = Math.floor(pos / 12);
      const d = document.createElement('div');
      d.className = 'rung' + (i === 0 ? ' sa' : '') + (o < 0 ? ' mandra' : o > 0 ? ' taar' : '');
      d.dataset.pos = pos;
      d.innerHTML = `<span class="d">${swarHTML(SWARS[i].deva, o)}</span><span class="l">${SWARS[i].key}</span>`;
      d.title = `${SWARS[i].name} — ${SAPTAK[String(o)]}`;
      el.ladder.appendChild(d);
    }
  }

  function escapeHtml(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function buildChips() {
    el.chips.innerHTML = '';
    SWARS.forEach((s, i) => {
      const b = document.createElement('button');
      b.className = 'chip' + (allowed.has(i) ? ' in-raga' : '');
      b.dataset.index = i;
      b.innerHTML = `<span class="d">${swarHTML(s.deva, 0)}</span><span class="l">${s.name}</span>`;
      b.title = allowed.has(i) ? 'In raga — click to remove' : 'Not in raga — click to add';
      b.addEventListener('click', () => toggleSwar(i));
      el.chips.appendChild(b);
    });
  }

  function toggleSwar(i) {
    if (i === 0) return; // Sa always present
    const set = new Set(allowed);
    set.has(i) ? set.delete(i) : set.add(i);
    settings.custom = SWARS.filter((_, k) => set.has(k)).map((s) => s.key).join('');
    el.raga.value = 'custom';
    refresh();
  }

  ['saNote', 'saOctave', 'raga', 'tuning', 'fineTune', 'tolerance', 'sensitivity'].forEach((k) =>
    el[k].addEventListener('input', refresh));

  // ---------- audio ----------
  let audioCtx = null, analyser = null, stream = null, buf = null, running = false;
  const recent = [];          // recent raw frequencies for median smoothing
  let smoothCents = null;     // smoothed deviation for the needle
  let lastStableFreq = null;
  const history = [];         // {t, cents, inTune, inRaga}

  el.startBtn.addEventListener('click', () => (running ? stop() : start()));

  async function start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      el.status.textContent = 'Microphone not available. Open this page via http://localhost or https://';
      return false;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      el.status.textContent = 'Microphone permission denied: ' + e.message;
      return false;
    }
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 4096;
    src.connect(analyser);
    buf = new Float32Array(analyser.fftSize);
    running = true;
    el.startBtn.textContent = '⏹ Stop';
    el.startBtn.classList.add('on');
    el.status.textContent = 'Listening… play a steady note.';
    requestAnimationFrame(loop);
    keepAwake();
    if (window.matchMedia('(max-width: 860px)').matches) el.startBtn.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  // Keep a phone screen on while listening (where supported).
  let wakeLock = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch {}
  }
  document.addEventListener('visibilitychange', () => {
    if (running && document.visibilityState === 'visible') keepAwake();
  });

  function stop() {
    running = false;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) audioCtx.close();
    audioCtx = analyser = stream = null;
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    el.startBtn.textContent = '🎤 Start listening';
    el.startBtn.classList.remove('on');
    el.status.textContent = 'Stopped.';
    showIdle();
    stopListeners.forEach((fn) => fn());
  }

  function gateLevel() {
    const s = settings.sensitivity / 100;
    return 0.001 + 0.05 * Math.pow(1 - s, 2);
  }

  function median(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

  function loop() {
    if (!running) return;
    analyser.getFloatTimeDomainData(buf);
    const level = rms(buf);
    const now = performance.now();
    let result = null;

    if (level > gateLevel()) {
      const sa = saFreq();
      result = detectPitchYIN(buf, audioCtx.sampleRate, { minFreq: Math.max(60, sa / 2.2), maxFreq: Math.min(4000, sa * 5) });
    }

    if (result && result.clarity > 0.8) {
      const f = result.freq;
      // reset smoothing on a note change (> ~70 cents jump)
      if (recent.length && Math.abs(1200 * Math.log2(f / median(recent))) > 70) recent.length = 0;
      recent.push(f);
      if (recent.length > 5) recent.shift();
      const fm = median(recent);
      lastStableFreq = fm;
      emit(showPitch(fm, now));
    } else {
      recent.length = 0;
      if (lastStableFreq !== null) showIdle();
      lastStableFreq = null;
      history.push({ t: now, cents: null });
      emit(null);
    }

    trimHistory(now);
    drawTrace(now);
    requestAnimationFrame(loop);
  }

  function showPitch(freq, now) {
    const a = analyze(freq, saFreq(), settings.tuning, allowed);
    const sw = a.chromatic;
    const s = SWARS[sw.index];
    smoothCents = smoothCents === null ? sw.dev : smoothCents * 0.6 + sw.dev * 0.4;
    const inTune = Math.abs(smoothCents) <= settings.tolerance;

    el.swarDeva.innerHTML = swarHTML(s.deva, sw.octave);
    el.swarName.textContent = s.name;
    el.saptak.textContent = SAPTAK[String(sw.octave)] || '';
    el.swarDeva.className = 'swar-deva ' + (!a.inRaga ? 'bad' : inTune ? 'good' : 'warn');

    if (a.inRaga) {
      el.ragaWarn.textContent = '';
    } else {
      const rn = a.ragaNearest;
      const dir = rn.dev > 0 ? 'above' : 'below';
      el.ragaWarn.textContent = `Not in raag · nearest ${SWARS[rn.index].name} (${Math.abs(rn.dev).toFixed(0)}¢ ${dir})`;
    }

    const c = Math.max(-50, Math.min(50, smoothCents));
    el.needle.style.left = `${50 + c}%`;
    el.needle.className = 'meter-needle ' + (inTune ? 'good' : 'warn');
    const sign = smoothCents > 0 ? '+' : '';
    el.cents.textContent = `${sign}${smoothCents.toFixed(0)}¢ ${inTune ? '✓' : smoothCents > 0 ? '↑ sharp' : '↓ flat'}`;
    el.cents.className = 'val ' + (inTune ? 'good' : 'warn');
    el.freq.textContent = `${freq.toFixed(1)} Hz`;
    el.target.textContent = `${sw.targetFreq.toFixed(1)} Hz`;

    document.querySelectorAll('.chip').forEach((ch) => ch.classList.toggle('active', +ch.dataset.index === sw.index));
    const pos = sw.octave * 12 + sw.index;
    document.querySelectorAll('.rung').forEach((r) => r.classList.toggle('active', +r.dataset.pos === pos));
    history.push({ t: now, cents: a.cents, inTune, inRaga: a.inRaga });
    return { pos, index: sw.index, octave: sw.octave, dev: smoothCents, inTune, inRaga: a.inRaga };
  }

  // ---------- frames for other views (capture) ----------
  const frameListeners = [], stopListeners = [];
  function emit(p) {
    if (!frameListeners.length || !audioCtx) return;
    // Time of this frame on the AudioContext clock, as the player heard the clicks:
    // centre of the analysis window, minus output + approximate input latency.
    const lat = (audioCtx.outputLatency || audioCtx.baseLatency || 0) + 0.015;
    const t = audioCtx.currentTime - analyser.fftSize / 2 / audioCtx.sampleRate - lat;
    frameListeners.forEach((fn) => fn(t, p));
  }


  function showIdle() {
    smoothCents = null;
    el.swarDeva.textContent = '–';
    el.swarDeva.className = 'swar-deva';
    el.swarName.innerHTML = '&nbsp;';
    el.saptak.innerHTML = '&nbsp;';
    el.ragaWarn.textContent = '';
    el.needle.style.left = '50%';
    el.needle.className = 'meter-needle idle';
    el.cents.textContent = '–'; el.cents.className = 'val';
    el.freq.textContent = '–'; el.target.textContent = '–';
    document.querySelectorAll('.chip.active, .rung.active').forEach((c) => c.classList.remove('active'));
  }

  // ---------- calibration ----------
  el.calibrate.addEventListener('click', () => {
    if (!running || !lastStableFreq) {
      el.status.textContent = 'Start listening and play a steady Sa (top 3 holes closed), then click "Set from my Sa".';
      return;
    }
    let off = 1200 * Math.log2(lastStableFreq / nominalSa());
    off = off - 1200 * Math.round(off / 1200); // fold octave
    if (Math.abs(off) > 100) {
      el.status.textContent = `That note is ${off.toFixed(0)} cents away from ${WEST[settings.saNote]} — check the flute scale selection.`;
      return;
    }
    el.fineTune.value = Math.round(off);
    refresh();
    el.status.textContent = `Calibrated: your Sa is ${off > 0 ? '+' : ''}${off.toFixed(0)} cents from ${WEST[settings.saNote]}.`;
  });

  // ---------- pitch trace ----------
  const WINDOW_MS = 8000;
  const Y_MIN = -600, Y_MAX = 2000; // mandra Pa to taar Pa (cents from Sa), with margin
  function trimHistory(now) { while (history.length && now - history[0].t > WINDOW_MS) history.shift(); }

  function drawTrace(now) {
    const cv = el.trace;
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return; // tuner tab hidden
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const left = 56;
    const y = (c) => h - ((c - Y_MIN) / (Y_MAX - Y_MIN)) * h;
    const x = (t) => left + (1 - (now - t) / WINDOW_MS) * (w - left);

    const tbl = window.Music.TUNINGS[settings.tuning];
    ctx.font = '12px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    for (let o = -1; o <= 1; o++) {
      for (let i = 0; i < 12; i++) {
        if (!allowed.has(i)) continue;
        const c = o * 1200 + tbl[i];
        if (c < Y_MIN || c > Y_MAX) continue;
        const yy = y(c);
        ctx.strokeStyle = i === 0 ? 'rgba(255,200,90,0.55)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = i === 0 ? 1.5 : 1;
        ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(w, yy); ctx.stroke();
        ctx.fillStyle = i === 0 ? '#ffc85a' : '#9aa4b8';
        const label = SWARS[i].deva.replace(/[\u0951\u0952]/g, '');
        const lw = ctx.measureText(label).width;
        ctx.fillText(label, 8, yy);
        if (/[rgdn]/.test(SWARS[i].key)) ctx.fillRect(8, yy + 6, lw, 1.2);      // komal: line under
        if (SWARS[i].key === 'M') ctx.fillRect(8 + lw / 2 - 0.6, yy - 13, 1.2, 5); // tivra: stroke above
        // saptak dots: below = mandra, above = taar
        if (o !== 0) {
          const cx = 8 + lw / 2;
          const dy = o < 0 ? 9 : -10;
          ctx.beginPath(); ctx.arc(cx, yy + dy, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    let prev = null;
    for (const p of history) {
      if (p.cents === null) { prev = null; continue; }
      if (prev) {
        ctx.strokeStyle = !p.inRaga ? '#ff5d6c' : p.inTune ? '#3ddc97' : '#ffb84d';
        ctx.beginPath(); ctx.moveTo(x(prev.t), y(prev.cents)); ctx.lineTo(x(p.t), y(p.cents)); ctx.stroke();
      }
      prev = p;
    }
  }

  function idleDraw() { if (!running) { drawTrace(performance.now()); } }
  window.addEventListener('resize', idleDraw);

  // ---------- tabs ----------
  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === b));
    document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== 'panel-' + b.dataset.tab; });
    try { localStorage.setItem('swarDarpan.tab', b.dataset.tab); } catch {}
    idleDraw();
  }));
  try { const t = localStorage.getItem('swarDarpan.tab'); if (t) document.querySelector(`.tab[data-tab="${t}"]`)?.click(); } catch {}

  // ---------- API for capture-ui.js ----------
  window.SD = {
    start: () => (running ? Promise.resolve(true) : start()),
    isRunning: () => running,
    ctx: () => audioCtx,
    onFrame: (fn) => frameListeners.push(fn),
    onStop: (fn) => stopListeners.push(fn),
    swarHTML,
    setStatus: (t) => { el.status.textContent = t; },
    describe: () => {
      const r = RAGAS.find((x) => x.id === settings.raga);
      return `Raag ${r ? r.name : ''} · Sa = ${WEST[settings.saNote]} (bansuri)`;
    },
  };

  refresh();
  showIdle();
  idleDraw();
})();
