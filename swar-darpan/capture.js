// Capture: taals, turning a stream of pitch frames into notes per matra, and text export.
// Symbols follow Avartan's notation: – rest, : previous note held.
(function (root) {
  // vibhags: matras per vibhag; marks: X = sam, 0 = khali, numbers = tali.
  const TAALS = [
    { id: 'teentaal', name: 'Teentaal (16)', vibhags: [4, 4, 4, 4], marks: ['X', '2', '0', '3'] },
    { id: 'ektaal', name: 'Ektaal (12)', vibhags: [2, 2, 2, 2, 2, 2], marks: ['X', '0', '2', '0', '3', '4'] },
    { id: 'jhaptaal', name: 'Jhaptaal (10)', vibhags: [2, 3, 2, 3], marks: ['X', '2', '0', '3'] },
    { id: 'rupak', name: 'Rupak (7)', vibhags: [3, 2, 2], marks: ['0', '1', '2'] },
    { id: 'keherwa', name: 'Keherwa (8)', vibhags: [4, 4], marks: ['X', '0'] },
    { id: 'dadra', name: 'Dadra (6)', vibhags: [3, 3], marks: ['X', '0'] },
    { id: 'chautal', name: 'Chautal (12)', vibhags: [2, 2, 2, 2, 2, 2], marks: ['X', '0', '2', '0', '3', '4'] },
    { id: 'adachautal', name: 'Ada Chautal (14)', vibhags: [2, 2, 2, 2, 2, 2, 2], marks: ['X', '2', '0', '3', '0', '4', '0'] },
    { id: 'dhamar', name: 'Dhamar (14)', vibhags: [5, 2, 3, 4], marks: ['X', '2', '0', '3'] },
    { id: 'deepchandi', name: 'Deepchandi (14)', vibhags: [3, 4, 3, 4], marks: ['X', '2', '0', '3'] },
    { id: 'jhoomra', name: 'Jhoomra (14)', vibhags: [3, 4, 3, 4], marks: ['X', '2', '0', '3'] },
    { id: 'tilwada', name: 'Tilwada (16)', vibhags: [4, 4, 4, 4], marks: ['X', '2', '0', '3'] },
    { id: 'sooltaal', name: 'Sooltaal (10)', vibhags: [2, 2, 2, 2, 2], marks: ['X', '0', '2', '3', '0'] },
    { id: 'free', name: 'No taal — free (just the notes)', vibhags: [], marks: [] },
  ];
  for (const t of TAALS) t.matras = t.vibhags.reduce((a, b) => a + b, 0);

  // Matra (0-based) → { vibhag, first, mark } for one taal.
  function matraInfo(taal, m) {
    let start = 0;
    for (let v = 0; v < taal.vibhags.length; v++) {
      if (m < start + taal.vibhags[v]) return { vibhag: v, first: m === start, mark: taal.marks[v] };
      start += taal.vibhags[v];
    }
    return { vibhag: -1, first: false, mark: '' };
  }

  // frames: [{t, pos}] in time order, pos = octave*12 + swarIndex, or null for silence.
  // Returns runs [{pos, start, end}] with blips shorter than minDur merged away.
  function toRuns(frames, minDur) {
    minDur = minDur || 0.06;
    if (!frames.length) return [];
    let runs = [];
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const end = i + 1 < frames.length ? frames[i + 1].t : f.t + 1 / 60;
      const last = runs[runs.length - 1];
      if (last && last.pos === f.pos) last.end = end;
      else runs.push({ pos: f.pos, start: f.t, end });
    }
    // Absorb short runs (pitch flicker, tonguing noise) into a neighbour, shortest first.
    let changed = true;
    while (changed && runs.length > 1) {
      changed = false;
      let k = -1, shortest = Infinity;
      for (let i = 0; i < runs.length; i++) {
        const d = runs[i].end - runs[i].start;
        if (d < minDur && d < shortest) { shortest = d; k = i; }
      }
      if (k === -1) break;
      const prev = runs[k - 1], next = runs[k + 1];
      // prefer the neighbour with the same pitch on both sides, else the previous one
      const into = prev && next && prev.pos === next.pos ? prev : prev || next;
      if (into === prev) prev.end = runs[k].end; else next.start = runs[k].start;
      runs.splice(k, 1);
      changed = true;
      // merge neighbours that now match
      const merged = [];
      for (const r of runs) {
        const l = merged[merged.length - 1];
        if (l && l.pos === r.pos) l.end = r.end; else merged.push(r);
      }
      runs = merged;
    }
    return runs;
  }

  // One slot [a, b): note (onset or late onset), hold (same note continues) or rest.
  function slotSymbol(runs, a, b, prevPos) {
    const dur = new Map();
    let total = 0, silent = 0;
    for (const r of runs) {
      if (r.end <= a) continue;
      if (r.start >= b) break;
      const d = Math.min(b, r.end) - Math.max(a, r.start);
      total += d;
      if (r.pos === null) { silent += d; continue; }
      dur.set(r.pos, (dur.get(r.pos) || 0) + d);
    }
    const span = b - a;
    if (total < span * 0.4 || silent > span * 0.5 || dur.size === 0) return { k: 'r' };
    let best = null, bestD = -1;
    for (const [p, d] of dur) if (d > bestD) { best = p; bestD = d; }
    // continuing from before this slot, and the previous slot already showed it → hold
    const run = runs.find((r) => r.pos === best && r.start < b && r.end > a);
    if (run && run.start < a - 0.001 && prevPos === best) return { k: 'h', pos: best };
    return { k: 'n', pos: best };
  }

  // Reduce "S : R :" → "S R", "S : : :" → "S" (only when it keeps the rhythm exact).
  function compress(slots) {
    let s = slots;
    if (s.every((x) => x.k === 'r')) return [s[0]];
    if (s.every((x) => x.k === 'h')) return [s[0]];
    while (s.length > 1 && s.length % 2 === 0 && s.every((x, i) => i % 2 === 0 || x.k === 'h')) {
      s = s.filter((_, i) => i % 2 === 0);
    }
    return s;
  }

  // Cells for matras firstGlobal .. lastGlobal (inclusive), each a compressed slot list.
  // Global matra g starts at t0 + (g - firstGlobal) * beat.
  function buildCells(runs, opts) {
    const { t0, beat, sub, firstGlobal, lastGlobal } = opts;
    const cells = [];
    let prevPos = null;
    for (let g = firstGlobal; g <= lastGlobal; g++) {
      const ms = t0 + (g - firstGlobal) * beat;
      const slots = [];
      for (let s = 0; s < sub; s++) {
        const a = ms + (s * beat) / sub, b = ms + ((s + 1) * beat) / sub;
        const sym = slotSymbol(runs, a, b, prevPos);
        prevPos = sym.k === 'r' ? null : sym.pos;
        slots.push(sym);
      }
      cells.push({ g, slots: compress(slots) });
    }
    return cells;
  }

  // Free mode: the notes in order, with – for clear gaps.
  function freeSequence(runs, minNote, minRest) {
    minNote = minNote || 0.08; minRest = minRest || 0.3;
    const out = [];
    for (const r of runs) {
      const d = r.end - r.start;
      if (r.pos === null) { if (d >= minRest && out.length && out[out.length - 1].k !== 'r') out.push({ k: 'r' }); }
      else if (d >= minNote) out.push({ k: 'n', pos: r.pos });
    }
    if (out.length && out[out.length - 1].k === 'r') out.pop();
    return out;
  }

  // ---- text ----
  const EN = ['S', 'r', 'R', 'g', 'G', 'M', 'M^', 'P', 'd', 'D', 'n', 'N'];
  const HI = ['सा', 'रे॒', 'रे', 'ग॒', 'ग', 'म', 'म॑', 'प', 'ध॒', 'ध', 'नि॒', 'नि'];
  function symText(sym, script) {
    if (sym.k === 'r') return '–';
    if (sym.k === 'h') return ':';
    const i = ((sym.pos % 12) + 12) % 12, o = Math.floor(sym.pos / 12);
    const base = (script === 'hi' ? HI : EN)[i];
    return (o < 0 ? '.'.repeat(-o) : '') + base + (o > 0 ? "'".repeat(o) : '');
  }
  const cellText = (cell, script) => cell.slots.map((s) => symText(s, script)).join('');

  // Text: one line per avartan, matras padded into columns, a mark row on top.
  function toText(cells, taal, script, header) {
    const lines = header ? [header, ''] : [];
    if (taal.id === 'free') {
      lines.push(cells.map((s) => symText(s, script)).join(' '));
      return lines.join('\n');
    }
    const N = taal.matras;
    const byAv = new Map();
    for (const c of cells) {
      const av = Math.floor(c.g / N);
      if (!byAv.has(av)) byAv.set(av, new Array(N).fill(''));
      byAv.get(av)[c.g % N] = cellText(c, script);
    }
    const width = new Array(N).fill(1);
    for (const row of byAv.values()) row.forEach((t, m) => { width[m] = Math.max(width[m], [...t].length); });
    const join = (fn) => {
      let s = '';
      for (let m = 0; m < N; m++) {
        const info = matraInfo(taal, m);
        if (m > 0) s += info.first ? ' | ' : '  ';
        s += fn(m).padEnd(width[m]);
      }
      return s.replace(/\s+$/, '');
    };
    lines.push(join((m) => { const i = matraInfo(taal, m); return i.first ? i.mark : ''; }));
    for (const row of byAv.values()) lines.push(join((m) => row[m]));
    return lines.join('\n');
  }

  root.Capture = { TAALS, matraInfo, toRuns, slotSymbol, compress, buildCells, freeSequence, symText, toText };
  if (typeof module !== 'undefined') module.exports = root.Capture;
})(typeof window !== 'undefined' ? window : globalThis);
