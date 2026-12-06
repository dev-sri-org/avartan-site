// Copyright © 2026 Sri Dev. All rights reserved.
// The thaats page: two ladders (one swar per rung), the 32 seven-swar scales,
// the jati grid and the raag table. Raags come from library/raags.json and
// link to their cards on raags.html.
(() => {
  const POS = ['S', 'r', 'R', 'g', 'G', 'M', 'M#', 'P', 'd', 'D', 'n', 'N'];
  const HI = ['सा', 'रे॒', 'रे', 'ग॒', 'ग', 'म', 'म॑', 'प', 'ध॒', 'ध', 'नि॒', 'नि'];
  const LAB = { S: 'S', r: 'r', R: 'R', g: 'g', G: 'G', M: 'M', 'M#': 'M♯', P: 'P', d: 'd', D: 'D', n: 'n', N: 'N' };
  const NAMES = { r: 'Re', R: 'Re', g: 'Ga', G: 'Ga', M: 'Ma', 'M#': 'Ma', d: 'Dha', D: 'Dha', n: 'Ni', N: 'Ni' };
  const kind = (s) => (s === 'M#' ? 't' : /^[rgdn]$/.test(s) ? 'k' : 's');
  const form = (s) => ({ k: 'komal', t: 'tivra', s: 'shuddh' })[kind(s)];
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const THAATS = {
    'S R G M P D N': 'Bilawal', 'S R G M# P D N': 'Kalyan', 'S R G M P D n': 'Khamaj', 'S R g M P D n': 'Kafi',
    'S R g M P d n': 'Asavari', 'S r g M P d n': 'Bhairavi', 'S r G M P d N': 'Bhairav', 'S r G M# P d N': 'Purvi',
    'S r G M# P D N': 'Marwa', 'S r g M# P d N': 'Todi',
  };
  const JN = { Sampurna: 7, Shadav: 6, Audav: 5 };
  const JORD = ['Sampurna', 'Shadav', 'Audav'];
  const raagHref = (r) => `raags.html#raag-${encodeURIComponent(r.id)}`;
  const thaatHref = (t) => `raags.html#thaat-${encodeURIComponent(t.toLowerCase())}`;

  // the 32 scales
  const SC = [];
  for (let b = 0; b < 32; b++) {
    const f = { r: b & 8, g: b & 2, d: b & 4, n: b & 1, m: b & 16 };
    const notes = ['S', f.r ? 'r' : 'R', f.g ? 'g' : 'G', f.m ? 'M#' : 'M', 'P', f.d ? 'd' : 'D', f.n ? 'n' : 'N'];
    const key = notes.join(' ');
    const k = [f.r, f.g, f.d, f.n].filter(Boolean).length;
    SC.push({ notes, key, k, tiv: !!f.m, bits: b & 15, bright: (f.m ? 1 : 0) - k, thaat: THAATS[key] || '' });
  }
  const byKey = Object.fromEntries(SC.map((s) => [s.key, s]));
  const thaatSc = Object.fromEntries(SC.filter((s) => s.thaat).map((s) => [s.thaat, s]));
  const komalOrder = (s) => s.k * 100 + (s.tiv ? 50 : 0) + s.bits;
  [...SC].sort((a, b) => komalOrder(a) - komalOrder(b)).forEach((s, i) => (s.rank = i + 1));
  const tone = (s) => { const t = (1 - s.bright) / 5; return `color-mix(in oklab, var(--th-t) ${Math.round((1 - t) * 100)}%, var(--th-k))`; };
  const diff = (a, b) => a.notes.map((n, i) => (n !== b.notes[i] ? i : -1)).filter((i) => i >= 0);
  const strip = (notes) => `<span class="th-strip" aria-label="${esc(notes.join(' '))}">${POS.map((p) => (notes.includes(p) ? `<i class="th-${kind(p)}">${esc(LAB[p])}</i>` : '<i class="th-o"></i>')).join('')}</span>`;
  const thaatName = (t) => `<a class="th-th" href="${thaatHref(t)}"><i class="th-dot"></i>${esc(t)}</a>`;

  let RAAGS = [];
  const byJati = (a, b) => b.size - a.size || JORD.indexOf(a.ja) - JORD.indexOf(b.ja) || a.name.localeCompare(b.name);
  const raagChip = (r, c, sub) => `<a class="th-chip" style="--c:${c}" href="${raagHref(r)}" title="${esc(`${r.name}: ${r.jati}. Open its pakad, chalan and more`)}"><b>${esc(r.name)}</b><em>${esc(sub)}</em></a>`;
  const jshort = (r) => `${r.ja[0]}–${r.jv[0]}`;

  // ladders
  const LADDERS = [
    { title: 'Shuddh Ma: all shuddh to all komal', sub: 'Kalyan, one step brighter, then Bilawal and down to Bhairavi.', rows: ['Kalyan', 'Bilawal', 'Khamaj', 'Kafi', 'Asavari', 'Bhairavi'],
      foot: 'Bilawal to Bhairavi: Ni, Ga, Dha, then Re turn komal. Each rung is the rung above sung from its Pa: Kalyan from Pa gives Bilawal, Bilawal from Pa gives Khamaj, and so on.' },
    { title: 'Tivra Ma: Kalyan to Todi', sub: 'The same walk with Ma kept tivra.', rows: ['Kalyan', 'Marwa', 'Purvi', 'Todi', 'S r g M# P d n'],
      foot: 'Re, Dha, Ga, then Ni turn komal. The last rung (all four komal with tivra Ma) is not one of the ten thaats.' },
  ];
  function drawLadders() {
    const head = `<div class="th-row"><div class="th-hd th-hd-l">Rung</div>${POS.map((p, i) => `<div class="th-hd">${esc(LAB[p])}<small>${HI[i]}</small></div>`).join('')}</div>`;
    document.getElementById('ladders').innerHTML = LADDERS.map((L) => {
      let prev = null;
      const rows = L.rows.map((id) => {
        const s = thaatSc[id] || byKey[id];
        const ch = prev ? diff(prev, s).map((i) => s.notes[i]) : [];
        const change = !prev ? 'Ma tivra, rest shuddh' : ch.map((n) => `${NAMES[n]} ${form(n)}`).join(', ');
        const nr = RAAGS.filter((r) => r.thaat === s.thaat).length;
        prev = s;
        const name = s.thaat ? `<a href="${thaatHref(s.thaat)}">${esc(s.thaat)}</a>` : 'No thaat';
        return `<div class="th-row" style="--c:${tone(s)}"><div class="th-nm">${name}<small>${esc(change)}${nr ? ` · ${nr} raag${nr > 1 ? 's' : ''}` : ''}</small></div>${POS.map((p) => `<div class="th-cell">${s.notes.includes(p) ? `<span class="th-nt th-${kind(p)}${ch.includes(p) ? ' th-ch' : ''}">${esc(LAB[p])}</span>` : '<span class="th-gap"></span>'}</div>`).join('')}</div>`;
      }).join('');
      return `<article class="th-lad"><h3>${esc(L.title)}</h3><p class="th-sub">${esc(L.sub)}</p><div class="th-sg">${head}${rows}</div><p class="th-foot">${esc(L.foot)}</p></article>`;
    }).join('');
  }

  // the 32-scale table
  let onlyThaat = false, sortMode = 'komal';
  function drawScales() {
    const list = SC.filter((s) => !onlyThaat || s.thaat).sort((a, b) => (sortMode === 'komal' ? komalOrder(a) - komalOrder(b) : b.bright - a.bright || komalOrder(a) - komalOrder(b)));
    document.querySelector('#scales tbody').innerHTML = list.map((s) => {
      const rs = RAAGS.filter((r) => s.thaat && r.thaat === s.thaat).sort(byJati);
      const nb = SC.filter((o) => o.thaat && diff(o, s).length === 1).map((o) => {
        const n = o.notes[diff(o, s)[0]];
        return `<a class="th-chip" style="--c:${tone(o)}" href="${thaatHref(o.thaat)}" title="${esc(`${NAMES[n]} ${form(n)}`)}"><b>${esc(o.thaat)}</b><em>${esc(LAB[n])}</em></a>`;
      });
      const none = '<span class="muted">—</span>';
      return `<tr class="${s.thaat ? 'th-named' : ''}" style="--c:${tone(s)}"><td class="th-n">${s.rank}</td><td>${strip(s.notes)}</td><td>${s.thaat ? thaatName(s.thaat) : none}</td><td class="th-n">${s.k}</td><td>${s.tiv ? 'tivra' : 'shuddh'}</td><td>${rs.length ? `<div class="th-chips">${rs.map((r) => raagChip(r, tone(s), jshort(r))).join('')}</div>` : none}</td><td>${nb.length ? `<div class="th-chips">${nb.join('')}</div>` : none}</td></tr>`;
    }).join('');
  }

  // jati grid
  function drawJati() {
    const sub = { Sampurna: '7 swaras', Shadav: '6 swaras', Audav: '5 swaras' };
    let out = '<div class="th-h th-corner">Aroh ↓ · Avroh →</div>' + JORD.map((v) => `<div class="th-h th-hc">${v}<small>avroh, ${sub[v]}</small></div>`).join('');
    for (const a of JORD) {
      out += `<div class="th-h">${a}<small>aroh, ${sub[a]}</small></div>`;
      for (const v of JORD) {
        const rs = RAAGS.filter((r) => r.ja === a && r.jv === v).sort((x, y) => x.sc.rank - y.sc.rank || x.name.localeCompare(y.name));
        out += `<div class="th-cj" data-l="${a}–${v}">${rs.length ? `<span class="th-cnt">${rs.length}</span><div class="th-chips">${rs.map((r) => raagChip(r, tone(r.sc), r.thaat)).join('')}</div>` : '<span class="muted">No raag in the list</span>'}</div>`;
      }
    }
    document.getElementById('jgrid').innerHTML = out;
  }

  // raag table
  let rsort = 'ladder';
  function drawRaags() {
    const list = [...RAAGS].sort(rsort === 'name' ? (a, b) => a.name.localeCompare(b.name) : rsort === 'jati' ? byJati : (a, b) => a.sc.rank - b.sc.rank || byJati(a, b));
    document.querySelector('#rtab tbody').innerHTML = list.map((r) => `<tr style="--c:${tone(r.sc)}"><td><a class="th-raag" href="${raagHref(r)}">${esc(r.name)}</a></td><td>${thaatName(r.thaat)}</td><td>${esc(r.jati)}</td><td>${strip(r.used)}</td><td>${r.varjit.length ? esc(r.varjit.join(', ')) : '<span class="muted">none</span>'}</td><td class="th-mono">${esc(r.aroh)}</td><td class="th-mono">${esc(r.avroh)}</td></tr>`).join('');
  }

  const group = (ids, set) => ids.forEach((id) => document.getElementById(id).addEventListener('click', () => {
    ids.forEach((j) => document.getElementById(j).setAttribute('aria-pressed', String(j === id)));
    set(id);
  }));
  group(['f-all', 'f-thaat'], (id) => { onlyThaat = id === 'f-thaat'; drawScales(); });
  group(['s-komal', 's-bright'], (id) => { sortMode = id === 's-komal' ? 'komal' : 'bright'; drawScales(); });
  group(['r-ladder', 'r-jati', 'r-name'], (id) => { rsort = id.slice(2); drawRaags(); });

  // the stacked tables on a phone: each cell labelled with its column
  const label = (t) => { const hs = [...t.tHead.rows[0].cells].map((c) => c.textContent); for (const tr of t.tBodies[0].rows) [...tr.cells].forEach((c, i) => (c.dataset.l = hs[i] || '')); };
  const drawAll = () => { drawLadders(); drawScales(); drawJati(); drawRaags(); document.querySelectorAll('.th-stack').forEach(label); };
  for (const id of ['f-all', 'f-thaat', 's-komal', 's-bright', 'r-ladder', 'r-jati', 'r-name']) document.getElementById(id).addEventListener('click', () => document.querySelectorAll('.th-stack').forEach(label));

  async function load() {
    const count = document.getElementById('count');
    let data = null;
    try {
      const res = await fetch(new URL('library/raags.json', location.href), { cache: 'no-cache' });
      if (res.ok) data = await res.json();
    } catch (e) { /* drawn without raags below */ }
    RAAGS = (data && Array.isArray(data.raags) ? data.raags : [])
      .filter((r) => r && typeof r.name === 'string' && thaatSc[r.thaat] && typeof r.jati === 'string')
      .map((r) => {
        const [ja, jv] = r.jati.split(/[–-]/);
        const set = new Set();
        for (const m of `${r.aroh || ''} ${r.avroh || ''}`.matchAll(/([SrRgGMPdDnN])(#?)/g)) set.add(m[1] + m[2]);
        return { id: String(r.id || ''), name: r.name, thaat: r.thaat, jati: r.jati, ja: JN[ja] ? ja : 'Sampurna', jv: JN[jv] ? jv : 'Sampurna',
          size: (JN[ja] || 7) + (JN[jv] || 7), aroh: r.aroh || '', avroh: r.avroh || '', varjit: Array.isArray(r.varjit) ? r.varjit : [],
          used: POS.filter((p) => set.has(p)), sc: thaatSc[r.thaat] };
      });
    count.textContent = RAAGS.length ? `${RAAGS.length} raags. Click one for its card on the Raags page.` : 'Couldn’t load the raags. The ladders and scales are shown without them; try again in a moment.';
    drawAll();
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: 'start' }); }
  }
  drawAll();
  load();
})();
