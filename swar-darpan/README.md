# Swar Darpan (स्वर दर्पण) — Bansuri swar & raag tuner

A static web page that listens through your microphone, detects the pitch of your bansuri,
and shows the swar (Sa Re Ga Ma…) relative to your flute's scale and chosen raga — plus how
many cents sharp (higher) or flat (lower) you are.

- Choose the flute scale (Sa = note with top 3 holes closed, e.g. E for an "E bass" bansuri).
- Choose a raga; swars outside the raga are shown in red with the nearest raga swar.
- Click swar chips to build a custom raga.
- "Set from my Sa" calibrates for a flute that is slightly sharp/flat.
- Equal-tempered or just-intonation swar positions.

## Run locally
Microphone access needs `localhost` or HTTPS. From the `avartan-site` folder:

```
python -m http.server 8000
```
Then open http://localhost:8000/swar-darpan/

Published with the rest of avartan-site on GitHub Pages at `/swar-darpan/`.
