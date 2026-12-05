# Avartan — website and library

Public site for the Avartan — Taal Practice browser extension, served by GitHub Pages at
https://dev-sri-org.github.io/avartan-site/

- `index.html`: landing page
- `library.html` + `library.js`: the library on the web (reads `library/v2/index.json`)
- `raag-prastuti.html`: Raag Prastuti compendium
- `raags.html` (raags, with an index by thaat) and `taals.html`, both drawn by `raags-taals.js` from `library/raags.json` and `library/taals.json` (`raags-taals.html` forwards to them)
- `privacy.html`: privacy policy (linked from the Chrome Web Store listing)
- `library/`: the library (below)
- `tools/build_library.py`: checks the library and writes `library/v2/index.json`
- `tools/make_raags_taals.py`: writes `library/raags.json` and `library/taals.json`

## The library

One folder per YouTube video, in `library/v2/` (the library for Avartan 1.3 on):

```
library/
  raags.json                          raags: thaat, jati, aroh, avroh, vadi, samvadi, nyas, pakad…
  taals.json                          taals: matras, vibhags, tali/khali, theka, uses
  v2/
    index.json                        generated: every video and its compositions
    videos/
      <videoId>/
        video.json                    about the video
        compositions/
          video.json                  the video's own composition (its avartans and sanchay)
          <composition-id>.json       other compositions, one file each
  index.json, videos/                 the library for Avartan 1.2 (old formats, kept as it was)
  demo.json, examples.json            old playlist files (Avartan 1.0 loads them by link)
```

**`video.json`** (`"format": "avartan-video"`, `"version": 2`) is what's said
about the video, written by hand:

```json
{
  "format": "avartan-video", "version": 2,
  "videoId": "T_AIvgA4ZNA",
  "title": "Teen Taal — E Scale, 120 BPM",
  "description": "One or two sentences.",
  "type": "Practice track", "raag": "", "laya": ["Madhya"], "scale": "E",
  "artist": "", "curator": "Avartan", "curatorUrl": "https://…", "supportUrl": "https://…",
  "tags": ["beginner"], "added": "2026-11-28",
  "compositions": [ … kept up to date by build_library.py … ]
}
```

**A composition** is an Avartan composition file (`"format":
"avartan-notation"`, `"version": 2`) for that video: everything it plays with —
its taal, tempo (`bpm`), sam (`offset`, seconds), the matra it starts on
(`bandish`), lanes, its avartans (`time`, `label` and, for a composition with
notes, `notes`: one line of matras separated by spaces) and its sanchay
(`name`, `startTime`, `ang`, `note`, and `"taal": false` for one with no taal,
like an alaap). Write it in Avartan (⚙️ › Composition, then ⬇ Download), or with
a script (e.g. `tools/make_kaushik_dhwani_practice.py` in the extension repo).
Its `kind` is `bandish`, `practice`, `performance` or `dhun` (light music);
`laya` and `tags` (lists) help people find it.

Every video has **its own composition**, `compositions/video.json` (`"id":
"video"`): the recording's avartans and sanchay, without notes. Importing the
video in Avartan imports it. Other compositions usually start from a copy of it
(＋ in Avartan makes one on the same avartans) and add notes.

**`raags.json`** (`"avartan-raags"`) and **`taals.json`** (`"avartan-taals"`)
are reference lists. Avartan fetches them with the index (when their version
changes) and keeps them on the machine: its ℹ️ Raag & Taal view shows the open
video's taal and its composition's raag, and the composition editor suggests
raag names. Notes use the composition grammar (`S r R g G M M# P d D n N`,
`S'` taar, `N,` mandra, ` | ` between phrases). Edit them in
`tools/make_raags_taals.py` and run it, then `build_library.py` (which checks
every note, that taal ids match Avartan's, and notes raag names in videos and
compositions that aren't in the list). `"reviewed": false` until a guru has
been through the raags.

### Adding to the library

1. A new video: make `library/v2/videos/<videoId>/`, write its `video.json`,
   and put its own composition in `compositions/video.json` (in Avartan: mark
   its avartans and sanchay, then ⚙️ › Composition › ⬇ Download; set its
   `"id"` to `"video"`).
2. A new composition: put its file in `library/v2/videos/<videoId>/compositions/`,
   named after its `"id"` (lower case, words joined by `-`).
3. Run `python tools/build_library.py`. It checks everything (formats, video
   ids, matra counts per avartan, that every avartan is in a sanchay…), updates
   each `video.json`'s composition list, and writes `library/v2/index.json` with
   a version per video and composition (so Avartan can say "Update available").
   Fix anything it reports until it says 0 problems.
4. Commit and push; the library page and the extension's Library tab show the
   change after a refresh.

The old library (`library/index.json`, `library/videos/`) is what Avartan 1.2
reads; new videos and compositions go only in `v2/`. Once nobody needs 1.2,
it can go.

Links: `library.html#<videoId>` and `library.html?q=yaman`.

## Suggestions

People can suggest videos and compositions with the *Suggest a track* issue
form (`.github/ISSUE_TEMPLATE/suggest-a-track.yml`), attaching their files.
Opening it up later: contributors send a pull request adding a composition file
(or a video folder); `tools/build_library.py` exits with an error when something
is wrong, so it can run as a GitHub Actions check on each pull request.

Feedback and support: open an issue in this repository.

## Copyright

Copyright © 2026 Sri Dev. All rights reserved. This site is proprietary; see [LICENSE](LICENSE).
