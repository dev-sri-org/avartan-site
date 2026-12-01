// Library page: reads library/index.json (written by tools/build_library.py)
// and lists every video with its compositions, with search and filters.
// Built with DOM calls only (no innerHTML), so text from the index can never
// become markup.
(function () {
  'use strict';

  const BASE = new URL('library/', location.href);
  const els = {
    q: document.getElementById('q'),
    taal: document.getElementById('f-taal'),
    raag: document.getElementById('f-raag'),
    kind: document.getElementById('f-kind'),
    count: document.getElementById('count'),
    list: document.getElementById('entries'),
  };
  let videos = [];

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
  const fileUrl = (path) => new URL(path, BASE).href;
  const raagsOf = (v) => [v.raag, ...v.compositions.map((c) => c.raag)].filter(Boolean);

  function haystack(v) {
    return [
      v.title, v.description, v.type, v.raag, v.artist, v.curator, v.scale, v.taal, ...list(v.laya), ...list(v.tags),
      ...v.compositions.flatMap((c) => [c.title, c.raag, c.author, c.kind, c.description, ...list(c.tags), ...list(c.angs)]),
    ].join(' ').toLowerCase();
  }

  function fillSelect(sel, values) {
    [...new Set(values)].filter(Boolean).sort().forEach((v) => sel.append(h('option', { value: v, textContent: v })));
  }

  function copyButton(path, label) {
    const text = label || 'Copy link';
    const btn = h('button', { className: 'lib-btn lib-primary', type: 'button', textContent: text, title: 'Copy the link to paste into Avartan' });
    btn.addEventListener('click', async () => {
      const url = fileUrl(path);
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = '✓ Copied';
      } catch {
        window.prompt('Copy this link:', url);
      }
      setTimeout(() => (btn.textContent = text), 1800);
    });
    return btn;
  }

  function compositionRow(c) {
    const bits = [c.raag && `Raag ${c.raag}`, c.kind === 'performance' ? 'performance' : '', ...list(c.angs), `${c.sanchay} sanchay`, c.author && `by ${c.author}`].filter(Boolean);
    return h(
      'li',
      { className: 'lib-comp' },
      h('div', { className: 'lib-comp-head' },
        h('span', { className: 'lib-comp-title', textContent: `♪ ${c.title}` }),
        h('span', { className: 'lib-spacer' }),
        copyButton(c.file),
        h('a', { className: 'lib-btn', href: fileUrl(c.file), download: '', textContent: 'Download' })
      ),
      h('div', { className: 'muted lib-comp-bits', textContent: bits.join(' · ') }),
      c.description ? h('p', { className: 'lib-comp-desc', textContent: c.description }) : null
    );
  }

  function card(v) {
    const tags = [
      v.taal ? ['taal', v.taal] : null,
      v.bpm ? ['bpm', `${v.bpm} bpm`] : null,
      ...list(v.laya).map((x) => ['laya', x]),
      v.raag ? ['raag', `Raag ${v.raag}`] : null,
      v.scale ? ['scale', `Scale ${v.scale}`] : null,
      v.type ? ['type', v.type] : null,
    ].filter(Boolean);
    const curatorUrl = safeUrl(v.curatorUrl);
    const supportUrl = safeUrl(v.supportUrl);
    const n = v.compositions.length;
    return h(
      'article',
      { className: 'lib-card', id: v.videoId },
      h('div', { className: 'lib-head' },
        h('h3', null, h('a', { href: `https://www.youtube.com/watch?v=${v.videoId}`, target: '_blank', rel: 'noopener', textContent: v.title })),
        h('span', { className: 'muted lib-n', textContent: `${n} composition${n === 1 ? '' : 's'}` })
      ),
      h('div', { className: 'lib-tags' }, tags.map(([k, t]) => h('span', { className: `lib-tag lib-tag-${k}`, textContent: t }))),
      v.description ? h('p', { textContent: v.description }) : null,
      h('p', { className: 'muted lib-facts', textContent: [v.avartans && `${v.avartans} avartans`, v.sanchay && `${v.sanchay} sanchay`].filter(Boolean).join(' · ') }),
      n ? h('ul', { className: 'lib-comps' }, v.compositions.map(compositionRow)) : null,
      h('div', { className: 'lib-foot' },
        copyButton(v.file, n ? 'Copy video link' : 'Copy link'),
        h('a', { className: 'lib-btn', href: fileUrl(v.file), download: '', textContent: 'Download' }),
        h('span', { className: 'lib-spacer' }),
        h('span', { className: 'muted lib-by' },
          v.artist ? `${v.artist} · ` : '',
          'curated by ',
          curatorUrl ? h('a', { href: curatorUrl, target: '_blank', rel: 'noopener', textContent: v.curator }) : v.curator || 'Avartan',
          v.updated ? ` · ${v.updated}` : ''
        ),
        supportUrl ? h('a', { className: 'lib-btn lib-support', href: supportUrl, target: '_blank', rel: 'noopener', textContent: '☕ Support' }) : null
      )
    );
  }

  function render() {
    const words = els.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const shown = videos.filter(
      (v) =>
        (!els.taal.value || v.taal === els.taal.value) &&
        (!els.raag.value || raagsOf(v).includes(els.raag.value)) &&
        (els.kind.value !== 'with' || v.compositions.length) &&
        words.every((w) => v._hay.includes(w))
    );
    els.list.replaceChildren(...shown.map(card));
    const comps = shown.reduce((n, v) => n + v.compositions.length, 0);
    els.count.textContent = shown.length
      ? `${shown.length} of ${videos.length} video${videos.length === 1 ? '' : 's'} · ${comps} composition${comps === 1 ? '' : 's'}`
      : 'Nothing matches — try fewer words or clear a filter.';
  }

  fetch(new URL('index.json', BASE), { cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then((ix) => {
      videos = (ix.videos || []).filter((v) => v && v.videoId && v.title);
      videos.forEach((v) => {
        v.compositions = Array.isArray(v.compositions) ? v.compositions : [];
        v._hay = haystack(v);
      });
      fillSelect(els.taal, videos.map((v) => v.taal));
      fillSelect(els.raag, videos.flatMap(raagsOf));
      const params = new URLSearchParams(location.search);
      if (params.get('q')) els.q.value = params.get('q');
      render();
      if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    })
    .catch(() => {
      els.count.textContent = 'The library could not be loaded. Please try again later.';
    });

  for (const el of [els.q, els.taal, els.raag, els.kind]) el.addEventListener('input', render);
})();
