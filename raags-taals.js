// Copyright © 2026 Sri Dev. All rights reserved.
// Raags page (raags.html) and Taals page (taals.html): read library/raags.json
// and library/taals.json (written by tools/make_raags_taals.py), and
// library/v2/index.json to link each raag and taal to the library's videos and
// compositions. <body data-page="raags|taals"> says which. Built with DOM
// calls only (no innerHTML), so text from the files can never become markup.
//
// Links: raags.html#raag-yaman, raags.html#thaat-kalyan, taals.html#taal-teentaal,
// ?q=kalyan, ?lang=hi.
(function () {
  'use strict';

  const LIB = new URL('library/', location.href);
  const PAGE = document.body.dataset.page === 'taals' ? 'taals' : 'raags';
  // The ten thaats (Bhatkhande), in his order, with their notes.
  const THAATS = [
    ['Bilawal', 'बिलावल', 'S R G M P D N'],
    ['Kalyan', 'कल्याण', 'S R G M# P D N'],
    ['Khamaj', 'खमाज', 'S R G M P D n'],
    ['Bhairav', 'भैरव', 'S r G M P d N'],
    ['Purvi', 'पूर्वी', 'S r G M# P d N'],
    ['Marwa', 'मारवा', 'S r G M# P D N'],
    ['Kafi', 'काफ़ी', 'S R g M P D n'],
    ['Asavari', 'आसावरी', 'S R g M P d n'],
    ['Bhairavi', 'भैरवी', 'S r g M P d n'],
    ['Todi', 'तोड़ी', 'S r g M# P d N'],
  ];
  const els = {
    thaats: document.getElementById('thaat-index'),
    q: document.getElementById('q'),
    f1: document.getElementById('f-1'),
    f2: document.getElementById('f-2'),
    count: document.getElementById('count'),
    list: document.getElementById('entries'),
    tabR: document.getElementById('tab-raags'),
    tabT: document.getElementById('tab-taals'),
    en: document.getElementById('lang-en'),
    hi: document.getElementById('lang-hi'),
  };
  const params = new URLSearchParams(location.search);
  const state = {
    tab: PAGE,
    lang: params.get('lang') === 'hi' || (!params.get('lang') && localStorage.getItem('avartan-rt-lang') === 'hi') ? 'hi' : 'en',
  };
  let raags = [];
  let taals = [];
  let videos = [];
  let meta = {};

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'className' || k === 'textContent') el[k] = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean);
  const raagKey = (name) => String(name || '').trim().toLowerCase().replace(/^(raag|raga|rag)\s+/, '').replace(/[^a-z]/g, '');

  // ---- notes (the Avartan composition grammar) ----
  const HI = { S: 'सा', R: 'रे', G: 'ग', M: 'म', P: 'प', D: 'ध', N: 'नि' };
  function note(tok) {
    const m = /^([SrRgGMPdDnN])(#?)([',’]*)$/.exec(tok);
    if (!m) return null;
    const base = m[1];
    const komal = 'rgdn'.includes(base);
    const tivra = m[2] === '#';
    const taar = /['’]/.test(m[3]);
    const mandra = m[3].includes(',');
    const hi = state.lang === 'hi';
    const cls = ['sw', hi ? 'sw-hi' : 'sw-en', komal && hi ? 'sw-komal' : '', tivra ? 'sw-tivra' : '', taar ? 'sw-taar' : '', mandra ? 'sw-mandra' : ''].filter(Boolean).join(' ');
    const text = hi ? HI[base.toUpperCase()] : base;
    return h('span', { className: cls, title: noteName(base, komal, tivra, taar, mandra) }, text);
  }
  function noteName(base, komal, tivra, taar, mandra) {
    const names = { S: 'Sa', R: 'Re', G: 'Ga', M: 'Ma', P: 'Pa', D: 'Dha', N: 'Ni' };
    return [mandra ? 'mandra' : taar ? 'taar' : '', komal ? 'komal' : tivra ? 'tivra' : '', names[base.toUpperCase()]].filter(Boolean).join(' ');
  }
  function notes(text) {
    const out = h('span', { className: 'rt-notes' });
    for (const tok of String(text || '').split(/\s+/).filter(Boolean)) {
      if (tok === '|') out.append(h('span', { className: 'rt-bar', textContent: '|' }));
      else out.append(note(tok) || h('span', { className: 'rt-word', textContent: tok }));
    }
    return out;
  }
  // nyas / varjit: notes, or a note with a word ("R (aroh)")
  const noteList = (items) => list(items).map((x) => {
    const m = /^(\S+)\s*(.*)$/.exec(x);
    const n = m && note(m[1]);
    return n ? h('span', { className: 'rt-item' }, n, m[2] ? h('span', { className: 'muted rt-small', textContent: ` ${m[2]}` }) : null) : h('span', { className: 'rt-item', textContent: x });
  });

  const row = (label, ...value) => [h('dt', { textContent: label }), h('dd', null, ...value)];

  // ---- what the library has for a raag / a taal ----
  function inLibraryForRaag(r) {
    const keys = new Set([raagKey(r.name), raagKey(r.id), ...list(r.aliases).map(raagKey)]);
    const out = [];
    for (const v of videos) {
      if (keys.has(raagKey(v.raag))) out.push({ v, c: null });
      for (const c of v.compositions || []) if (keys.has(raagKey(c.raag))) out.push({ v, c });
    }
    return out;
  }
  function libraryLinks(items) {
    if (!items.length) return null;
    return h('ul', { className: 'rt-lib' }, items.map(({ v, c }) =>
      h('li', null, h('a', { href: `library.html#${encodeURIComponent(v.videoId)}`, textContent: c ? `♪ ${c.title}` : v.title }), c ? h('span', { className: 'muted rt-small', textContent: ` — on ${v.title}` }) : null)));
  }

  // ---- cards ----
  function raagCard(r) {
    const hi = state.lang === 'hi';
    const lib = inLibraryForRaag(r);
    return h(
      'article',
      { className: 'lib-card rt-card', id: `raag-${r.id}` },
      h('div', { className: 'lib-head' },
        h('h3', null, hi && r.nameHi ? r.nameHi : `Raag ${r.name}`, ' ', h('span', { className: 'deva rt-alt', textContent: hi ? r.name : r.nameHi || '' })),
        h('a', { className: 'rt-anchor muted', href: `#raag-${r.id}`, title: 'Link to this raag', textContent: '#' })),
      h('div', { className: 'lib-tags' },
        r.thaat ? h('a', { className: 'lib-tag lib-tag-raag rt-tag-link', href: `#thaat-${r.thaat.toLowerCase()}`, title: 'The raags of this thaat', textContent: `${r.thaat} thaat` }) : null,
        r.jati ? h('span', { className: 'lib-tag', textContent: r.jati }) : null,
        r.time ? h('span', { className: 'lib-tag lib-tag-laya', textContent: r.time.replace(/\s*\(.*\)/, '') }) : null),
      h('dl', { className: 'rt-dl' },
        row('Aroh', notes(r.aroh)),
        row('Avroh', notes(r.avroh)),
        row('Vadi · Samvadi', notes(r.vadi), h('span', { className: 'rt-bar', textContent: '·' }), notes(r.samvadi)),
        list(r.nyas).length ? row('Nyas', ...noteList(r.nyas)) : [],
        row('Varjit', ...(list(r.varjit).length ? noteList(r.varjit) : [h('span', { className: 'muted', textContent: 'none (all seven notes)' })])),
        r.pakad ? row('Pakad', notes(r.pakad)) : [],
        r.chalan ? row('Chalan', notes(r.chalan)) : [],
        r.time ? row('Time', r.time) : [],
        r.notes ? row('Notes', r.notes) : [],
        list(r.aliases).length ? row('Also called', list(r.aliases).join(', ')) : [],
        list(r.similar).length ? row('Similar', ...list(r.similar).map((id, i) => {
          const s = raags.find((x) => x.id === id);
          return [i ? ', ' : '', s ? h('a', { href: `#raag-${s.id}`, textContent: s.name }) : id];
        })) : [],
        lib.length ? row('In the library', libraryLinks(lib)) : []
      )
    );
  }

  // the theka laid out by vibhag, with sam (X), tali (numbers) and khali (0)
  function thekaGrid(t) {
    const marks = String(t.marks || '').split(/\s+/);
    const groups = String(t.theka || '').split('|').map((g) => g.trim().split(/\s+/).filter(Boolean));
    let m = 0;
    return h('div', { className: 'rt-theka' }, groups.map((bols, i) => {
      const mark = marks[i] || '';
      const box = h('div', { className: `rt-vibhag${mark === '0' ? ' rt-khali' : ''}${i === 0 ? ' rt-sam' : ''}` },
        h('div', { className: 'rt-mark', textContent: mark, title: mark === 'X' ? 'Sam' : mark === '0' ? 'Khali' : `Tali ${mark}` }),
        h('div', { className: 'rt-bols' }, bols.map((b) => {
          m++;
          return h('div', { className: 'rt-bol' }, h('span', { textContent: b }), h('span', { className: 'rt-matra muted', textContent: String(m) }));
        })));
      return box;
    }));
  }

  function taalCard(t) {
    const hi = state.lang === 'hi';
    const nVideos = videos.filter((v) => String(v.taal || '').toLowerCase() === String(t.name).toLowerCase()).length;
    const sim = list(t.similar).map((id) => taals.find((x) => x.id === id)).filter(Boolean);
    return h(
      'article',
      { className: 'lib-card rt-card', id: `taal-${t.id}` },
      h('div', { className: 'lib-head' },
        h('h3', null, hi && t.nameHi ? t.nameHi : t.name, ' ', h('span', { className: 'deva rt-alt', textContent: hi ? t.name : t.nameHi || '' })),
        h('span', { className: 'lib-n muted', textContent: `${t.matras} matras` }),
        h('a', { className: 'rt-anchor muted', href: `#taal-${t.id}`, title: 'Link to this taal', textContent: '#' })),
      h('div', { className: 'lib-tags' },
        t.instrument ? h('span', { className: 'lib-tag lib-tag-taal', textContent: t.instrument }) : null,
        ...list(t.laya).map((l) => h('span', { className: 'lib-tag lib-tag-laya', textContent: l }))),
      thekaGrid(t),
      h('dl', { className: 'rt-dl' },
        row('Vibhags', `${list(t.vibhags).join(' + ')} (${list(t.vibhags).length})`),
        row('Tali · khali', t.marks || '—'),
        list(t.usedFor).length ? row('Used for', list(t.usedFor).join(', ')) : [],
        t.description ? row('About', t.description) : [],
        list(t.aliases).length ? row('Also called', list(t.aliases).join(', ')) : [],
        sim.length ? row('Similar', ...sim.map((s, i) => [i ? ', ' : '', h('a', { href: `#taal-${s.id}`, textContent: s.name })])) : [],
        nVideos ? row('In the library', h('a', { href: `library.html?q=${encodeURIComponent(t.name)}`, textContent: `${nVideos} video${nVideos === 1 ? '' : 's'} in ${t.name}` })) : []
      )
    );
  }

  // ---- filters ----
  function fillFilters() {
    const opts = (sel, first, values) => {
      const keep = sel.value;
      sel.replaceChildren(h('option', { value: '', textContent: first }), ...values.map(([v, t]) => h('option', { value: v, textContent: t })));
      sel.value = values.some(([v]) => v === keep) ? keep : '';
    };
    if (state.tab === 'raags') {
      opts(els.f1, 'All thaats', [...new Set(raags.map((r) => r.thaat).filter(Boolean))].sort().map((x) => [x, `${x} thaat`]));
      const times = [...new Set(raags.map((r) => r.time).filter(Boolean))];
      opts(els.f2, 'Any time of day', times.map((x) => [x, x.replace(/\s*\(.*\)/, '')]));
      els.q.placeholder = 'Search raag, note, thaat… (e.g. komal, Kalyan, M#)';
    } else {
      opts(els.f1, 'Any number of matras', [...new Set(taals.map((t) => t.matras))].sort((a, b) => a - b).map((n) => [String(n), `${n} matras`]));
      opts(els.f2, 'Any use', [...new Set(taals.flatMap((t) => list(t.usedFor)))].sort().map((x) => [x, x]));
      els.q.placeholder = 'Search taal, bol, use… (e.g. dhrupad, Tin)';
    }
  }

  function raagHay(r) {
    return [r.name, r.nameHi, r.id, r.thaat, r.jati, r.aroh, r.avroh, r.pakad, r.chalan, r.time, r.notes, ...list(r.aliases), ...list(r.similar)].join(' ').toLowerCase();
  }
  function taalHay(t) {
    return [t.name, t.nameHi, t.id, t.theka, t.instrument, t.description, t.marks, ...list(t.aliases), ...list(t.laya), ...list(t.usedFor)].join(' ').toLowerCase();
  }

  // Raags page: the ten thaats, each with its notes and its raags (links to their cards).
  function renderThaats() {
    if (!els.thaats) return;
    const hi = state.lang === 'hi';
    const byThaat = new Map(THAATS.map(([n]) => [n, []]));
    const other = [];
    for (const r of raags) (byThaat.get(r.thaat) || other).push(r);
    const raagLink = (r) => h('a', { href: `#raag-${r.id}`, textContent: hi && r.nameHi ? r.nameHi : r.name, title: `${r.name} — aroh ${r.aroh}` });
    const box = (name, nameHi, scale, rs) =>
      h('section', { className: 'rt-thaat', id: `thaat-${name.toLowerCase()}` },
        h('div', { className: 'rt-thaat-head' },
          h('strong', { textContent: hi ? nameHi : name }), ' ', h('span', { className: 'deva rt-alt', textContent: hi ? name : nameHi }),
          h('span', { className: 'lib-spacer' }),
          h('span', { className: 'muted rt-small', textContent: `${rs.length} raag${rs.length === 1 ? '' : 's'}` })),
        scale ? notes(scale) : null,
        rs.length
          ? h('div', { className: 'rt-thaat-raags' }, rs.flatMap((r, i) => [i ? h('span', { className: 'muted', textContent: '·' }) : null, raagLink(r)]))
          : h('div', { className: 'muted rt-small', textContent: 'None in the list yet.' }));
    els.thaats.replaceChildren(
      ...THAATS.map(([n, nh, scale]) => box(n, nh, scale, byThaat.get(n).sort((a, b) => a.name.localeCompare(b.name)))),
      ...(other.length ? [box('Other', 'अन्य', '', other)] : [])
    );
  }

  function render() {
    if (els.tabR) els.tabR.classList.toggle('rt-tab-on', state.tab === 'raags');
    if (els.tabT) els.tabT.classList.toggle('rt-tab-on', state.tab === 'taals');
    renderThaats();
    els.en.classList.toggle('rt-lang-on', state.lang === 'en');
    els.hi.classList.toggle('rt-lang-on', state.lang === 'hi');
    const words = els.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown;
    if (state.tab === 'raags') {
      shown = raags.filter((r) => (!els.f1.value || r.thaat === els.f1.value) && (!els.f2.value || r.time === els.f2.value) && words.every((w) => raagHay(r).includes(w)));
      els.list.replaceChildren(...shown.map(raagCard));
      els.count.textContent = raags.length ? `${shown.length} of ${raags.length} raags${meta.raags === false ? ' · not yet reviewed by a guru' : ''}` : 'No raag list.';
    } else {
      shown = taals.filter((t) => (!els.f1.value || String(t.matras) === els.f1.value) && (!els.f2.value || list(t.usedFor).includes(els.f2.value)) && words.every((w) => taalHay(t).includes(w)));
      els.list.replaceChildren(...shown.map(taalCard));
      els.count.textContent = taals.length ? `${shown.length} of ${taals.length} taals` : 'No taal list.';
    }
    if (!shown.length && (raags.length || taals.length)) els.list.append(h('p', { className: 'muted', textContent: 'Nothing matches — try fewer words or clear a filter.' }));
  }

  function setLang(lang) {
    state.lang = lang;
    try {
      localStorage.setItem('avartan-rt-lang', lang);
    } catch (e) {
      // private mode: fine
    }
    render();
  }

  // a #raag-… / #taal-… / #thaat-… link: show it (all of the list), and scroll to it;
  // one for the other page goes there
  function goToHash() {
    const m = /^#(raag|taal|thaat)-(.+)$/.exec(location.hash);
    if (!m) return;
    const tab = m[1] === 'taal' ? 'taals' : 'raags';
    if (state.tab !== tab) {
      location.replace(`${tab}.html${location.hash}`);
      return;
    }
    els.q.value = '';
    els.f1.value = '';
    els.f2.value = '';
    render();
    const el = document.getElementById(`${m[1]}-${decodeURIComponent(m[2])}`);
    if (el) el.scrollIntoView({ block: 'start' });
  }

  async function load() {
    const get = async (f) => {
      try {
        const res = await fetch(new URL(f, LIB), { cache: 'no-cache' });
        return res.ok ? await res.json() : null;
      } catch (e) {
        return null;
      }
    };
    const [r, t, ix] = await Promise.all([get('raags.json'), get('taals.json'), get('v2/index.json')]);
    raags = (r && Array.isArray(r.raags) ? r.raags : []).slice().sort((a, b) => a.name.localeCompare(b.name));
    taals = (t && Array.isArray(t.taals) ? t.taals : []).slice();
    videos = ix && Array.isArray(ix.videos) ? ix.videos : [];
    meta = { raags: r ? r.reviewed === true : null };
    if (!raags.length && !taals.length) {
      els.count.textContent = 'Couldn’t load the lists. Try again in a moment.';
      return;
    }
    if (params.get('q')) els.q.value = params.get('q');
    fillFilters();
    render();
    goToHash();
  }

  els.en.addEventListener('click', () => setLang('en'));
  els.hi.addEventListener('click', () => setLang('hi'));
  els.q.addEventListener('input', render);
  els.f1.addEventListener('change', render);
  els.f2.addEventListener('change', render);
  window.addEventListener('hashchange', goToHash);
  load();
})();
