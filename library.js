// Track library: reads library/catalog.json and lists its entries, with
// search and filters. Built with DOM calls only (no innerHTML), so text from
// the catalog can never become markup.
(function () {
  'use strict';

  const BASE = new URL('library/', location.href);
  const els = {
    q: document.getElementById('q'),
    taal: document.getElementById('f-taal'),
    laya: document.getElementById('f-laya'),
    type: document.getElementById('f-type'),
    count: document.getElementById('count'),
    list: document.getElementById('entries'),
  };
  let entries = [];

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
  const safeUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : null);
  const fileUrl = (e) => new URL(e.file, BASE).href;

  function haystack(e) {
    return [
      e.title, e.description, e.type, e.raag, e.artist, e.curator, e.scale,
      ...list(e.laya), ...list(e.taal), ...list(e.tags),
      ...(e.tracks || []).map((t) => `${t.title} ${t.taal}`),
    ].join(' ').toLowerCase();
  }

  function fillSelect(sel, values) {
    [...new Set(values)].filter(Boolean).sort().forEach((v) => sel.append(h('option', { value: v, textContent: v })));
  }

  async function copyLink(e, btn) {
    const url = fileUrl(e);
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = '✓ Copied';
    } catch {
      window.prompt('Copy this link:', url);
    }
    setTimeout(() => (btn.textContent = 'Copy link'), 1800);
  }

  function trackRow(t) {
    const bits = [t.notation ? `♪ notation: ${t.notation}` : '', t.taal, t.bpm ? `${t.bpm} bpm` : '', t.avartans ? `${t.avartans} avartans` : '', t.samchaya && !t.notation ? `${t.samchaya} saṃchaya` : '']
      .filter(Boolean).join(' · ');
    const vid = /^[\w-]{11}$/.test(t.videoId || '') ? t.videoId : null;
    return h('li', null,
      vid
        ? h('a', { href: `https://www.youtube.com/watch?v=${vid}`, target: '_blank', rel: 'noopener', textContent: t.title || vid })
        : h('span', { textContent: t.title || 'Untitled' }),
      bits ? h('span', { className: 'muted', textContent: ` — ${bits}` }) : null
    );
  }

  function card(e) {
    const tags = [
      ...list(e.taal).map((v) => ['taal', v]),
      ...list(e.laya).map((v) => ['laya', v]),
      e.raag ? ['raag', `Raag ${e.raag}`] : null,
      e.scale ? ['scale', `Scale ${e.scale}`] : null,
      e.type ? ['type', e.type] : null,
    ].filter(Boolean);
    const copyBtn = h('button', { className: 'lib-btn lib-primary', type: 'button', textContent: 'Copy link', title: 'Copy the link to paste into Avartan' });
    copyBtn.addEventListener('click', () => copyLink(e, copyBtn));
    const curatorUrl = safeUrl(e.curatorUrl);
    const supportUrl = safeUrl(e.supportUrl);
    const n = (e.tracks || []).length;

    return h('article', { className: 'lib-card', id: e.id },
      h('div', { className: 'lib-head' },
        h('h3', null, e.title),
        h('span', { className: 'muted lib-n', textContent: `${n} track${n === 1 ? '' : 's'}` })
      ),
      h('div', { className: 'lib-tags' }, tags.map(([k, v]) => h('span', { className: `lib-tag lib-tag-${k}`, textContent: v }))),
      e.description ? h('p', { textContent: e.description }) : null,
      n ? h('ul', { className: 'lib-tracks' }, e.tracks.map(trackRow)) : null,
      h('div', { className: 'lib-foot' },
        copyBtn,
        h('a', { className: 'lib-btn', href: fileUrl(e), download: '', textContent: 'Download' }),
        h('span', { className: 'lib-spacer' }),
        h('span', { className: 'muted lib-by' },
          e.artist ? `${e.artist} · ` : '',
          'curated by ',
          curatorUrl ? h('a', { href: curatorUrl, target: '_blank', rel: 'noopener', textContent: e.curator }) : e.curator || 'Avartan',
          e.updated || e.added ? ` · ${e.updated || e.added}` : ''
        ),
        supportUrl ? h('a', { className: 'lib-btn lib-support', href: supportUrl, target: '_blank', rel: 'noopener', textContent: '☕ Support' }) : null
      )
    );
  }

  function render() {
    const q = els.q.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const shown = entries.filter((e) =>
      (!els.taal.value || list(e.taal).includes(els.taal.value)) &&
      (!els.laya.value || list(e.laya).includes(els.laya.value)) &&
      (!els.type.value || e.type === els.type.value) &&
      words.every((w) => e._hay.includes(w))
    );
    els.list.replaceChildren(...shown.map(card));
    const tracks = shown.reduce((n, e) => n + (e.tracks || []).length, 0);
    els.count.textContent = shown.length
      ? `${shown.length} of ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} · ${tracks} track${tracks === 1 ? '' : 's'}`
      : 'Nothing matches — try fewer words or clear a filter.';
  }

  fetch(new URL('catalog.json', BASE), { cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then((c) => {
      entries = (c.entries || []).filter((e) => e && e.file && e.title);
      entries.forEach((e) => (e._hay = haystack(e)));
      fillSelect(els.taal, entries.flatMap((e) => list(e.taal)));
      fillSelect(els.laya, entries.flatMap((e) => list(e.laya)));
      fillSelect(els.type, entries.map((e) => e.type));
      // ?q=yaman or #entry-id deep links
      const params = new URLSearchParams(location.search);
      if (params.get('q')) els.q.value = params.get('q');
      render();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    })
    .catch(() => {
      els.count.textContent = 'The library could not be loaded. Please try again later.';
    });

  for (const el of [els.q, els.taal, els.laya, els.type]) el.addEventListener('input', render);
})();
