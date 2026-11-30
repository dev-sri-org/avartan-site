# Avartan — website and track library

Public site for the Avartan — Taal Practice browser extension, served by GitHub Pages at
https://dev-sri-org.github.io/avartan-site/

- `index.html`: landing page
- `library.html` + `library.js`: the track library, listing `library/catalog.json`
- `raag-prastuti.html`: Raag Prastuti compendium
- `privacy.html`: privacy policy (linked from the Chrome Web Store listing)
- `library/`: the shared track and playlist files, and `catalog.json`
- `tools/build_catalog.py`: checks the library and fills in track details

## Adding a track to the library

1. In the extension, tick the playlist in the Playlists pane and click 📥.
   The file includes the tracks (taal, sam, avartans, saṃchaya) for its videos.
2. Copy the file into `library/` with a short, lowercase name, e.g.
   `library/yaman-vilambit-ektaal.json`.
3. Add an entry to `entries` in `library/catalog.json`. Write only these
   fields by hand:

   ```json
   {
     "id": "yaman-vilambit-ektaal",
     "file": "yaman-vilambit-ektaal.json",
     "title": "Raag Yaman, vilambit Ektaal",
     "description": "One or two sentences: what it is good for practising.",
     "type": "Bandish",
     "raag": "Yaman",
     "laya": ["Vilambit"],
     "scale": "C#",
     "artist": "Whose recording it is",
     "curator": "Who marked it up",
     "curatorUrl": "https://…",
     "supportUrl": "https://ko-fi.com/…",
     "tags": ["bandish"],
     "added": "2026-12-01"
   }
   ```

   `id`, `file`, `title`, `description`, `curator` and `added` are required;
   leave the others empty (`""` or `[]`) if they don't apply. Use the same
   words for `type` and `laya` across entries (e.g. Practice track, Bandish,
   Recording; Vilambit, Madhya, Drut): they become the page's filters.
4. Run `python tools/build_catalog.py`. It adds each entry's `kind`, `taal`
   and `tracks` (title, video, taal, BPM, avartans) from its file, sorts the
   entries newest first, and reports anything wrong. Fix it until it says
   0 problems.
5. Commit and push; the library page updates within a minute or two.

Link to one entry: `library.html#<id>`; to a search: `library.html?q=yaman`.

## Suggestions

People can suggest tracks with the *Suggest a track* issue form
(`.github/ISSUE_TEMPLATE/suggest-a-track.yml`), attaching their exported
file. Review it, then add it as above with their credit.

Opening it up later: contributors send a pull request that adds the file and
the catalog entry. `tools/build_catalog.py` exits with an error when
something is wrong, so it can run as a GitHub Actions check on each pull
request.

Feedback and support: open an issue in this repository.
