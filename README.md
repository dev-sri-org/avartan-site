# Avartan — website and library

Public site for the Avartan — Taal Practice browser extension, served by GitHub Pages at
https://dev-sri-org.github.io/avartan-site/

- `index.html`: landing page
- `library.html` + `library.js`: the library on the web (reads `library/index.json`)
- `raag-prastuti.html`: Raag Prastuti compendium
- `raags.html` (raags, with an index by thaat) and `taals.html`, both drawn by `raags-taals.js` from `library/raags.json` and `library/taals.json` (`raags-taals.html` forwards to them)
- `privacy.html`: privacy policy (linked from the Chrome Web Store listing)
- `library/`: the library (below)
- `tools/build_library.py`: checks the library and writes `library/index.json`
- `tools/make_raags_taals.py`: writes `library/raags.json` and `library/taals.json`

## The library

One folder per YouTube video:

```
library/
  index.json                          generated: every video and its compositions
  raags.json                          raags: thaat, jati, aroh, avroh, vadi, samvadi, nyas, pakad…
  taals.json                          taals: matras, vibhags, tali/khali, theka, uses
  videos/
    <videoId>/
      video.json                      the video file
      compositions/
        <composition-id>.json         one file per composition
  demo.json, examples.json            old playlist files (Avartan 1.0 loads them by link)
```

**`video.json`** (`"format": "avartan-video"`) holds the video's *track*
(taal, tempo, sam, avartans, sanchay — what Avartan's ⚙️ › Files › ⬇ Save
track writes) and what's said about it, written by hand:

```json
{
  "format": "avartan-video", "version": 1,
  "videoId": "T_AIvgA4ZNA",
  "title": "Teen Taal — E Scale, 120 BPM",
  "description": "One or two sentences.",
  "type": "Practice track", "raag": "", "laya": ["Madhya"], "scale": "E",
  "artist": "", "curator": "Avartan", "curatorUrl": "https://…", "supportUrl": "https://…",
  "tags": ["beginner"], "added": "2026-11-28",
  "track": { "format": "avartan-track", "version": 2, "audio": "youtube:T_AIvgA4ZNA", "settings": {…}, "table": {…} },
  "compositions": [ … kept up to date by build_library.py … ]
}
```

**A composition** is an Avartan notation file (`"format": "avartan-notation"`)
for that video: write it in Avartan (⚙️ › Composition, then ⬇ Download), or
with a script (e.g. `tools/make_kaushik_dhwani_practice.py` in the extension
repo). Add `"video": "../video.json"` so that loading the composition's link
alone also brings its video; `laya` and `tags` (lists) help people find it.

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

1. A new video: make `library/videos/<videoId>/` and write its `video.json`
   (the track from ⚙️ › Files › ⬇ Save track goes under `"track"`).
2. A new composition: put its file in `library/videos/<videoId>/compositions/`.
3. Run `python tools/build_library.py`. It checks everything (formats, video
   ids, matra counts per avartan, that every avartan is in a sanchay…), updates
   each `video.json`'s composition list, and writes `library/index.json` with a
   version per video and composition (so Avartan can say "Update available").
   Fix anything it reports until it says 0 problems.
4. Commit and push; the library page and the extension's Library tab show the
   change after a refresh.

Links: a video's `video.json` link, pasted into Avartan, offers its compositions
to choose from; a composition's link loads it (and its video, if needed). On the
web page: `library.html#<videoId>` and `library.html?q=yaman`.

## Suggestions

People can suggest videos and compositions with the *Suggest a track* issue
form (`.github/ISSUE_TEMPLATE/suggest-a-track.yml`), attaching their files.
Opening it up later: contributors send a pull request adding a composition file
(or a video folder); `tools/build_library.py` exits with an error when something
is wrong, so it can run as a GitHub Actions check on each pull request.

Feedback and support: open an issue in this repository.

## Copyright

Copyright © 2026 Sri Dev. All rights reserved. This site is proprietary; see [LICENSE](LICENSE).
