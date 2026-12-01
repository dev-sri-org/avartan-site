"""Checks the library and fills in each catalog entry's track details.

Usage (from the site folder):  python tools/build_catalog.py

You write the editorial fields of each entry in library/catalog.json by hand
(title, description, raag, laya, curator…). This script reads each entry's
file and adds what can be read from it, so it never goes stale:

    kind      "playlist" or "track"
    tracks    [{ title, videoId, taal, bpm, avartans, samchaya }]
    taal      the taals used, e.g. ["Teentaal"]
    updated   today, if the derived fields changed

It also reports problems: missing or broken files, unknown formats, missing
fields, duplicate ids, and files in library/ that no entry lists.
Exit code 1 if anything is wrong, so it can run as a check later (e.g. on
pull requests).
"""
import datetime
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / 'library'
CATALOG = LIB / 'catalog.json'

# Taal ids as the extension stores them (avartan.js TAALS).
TAALS = {
    'teentaal': 'Teentaal', 'tilwada': 'Tilwada', 'ektaal': 'Ektaal',
    'vilambitektaal': 'Vilambit Ektaal', 'chautaal': 'Chautaal',
    'jhaptaal': 'Jhaptaal', 'sooltaal': 'Sooltaal', 'rupak': 'Rupak',
    'jhoomra': 'Jhoomra', 'deepchandi': 'Deepchandi',
    'adachautaal': 'Ada Chautaal', 'dhamar': 'Dhamar', 'dadra': 'Dadra',
    'keherwa': 'Keherwa', 'custom': 'Custom taal',
}
REQUIRED = ['id', 'file', 'title', 'description', 'curator', 'added']
EDITORIAL = ['id', 'file', 'title', 'description', 'type', 'raag', 'laya', 'scale',
             'artist', 'curator', 'curatorUrl', 'supportUrl', 'tags', 'added']
DERIVED = ['kind', 'taal', 'tracks']

problems = []


def problem(msg):
    problems.append(msg)
    print('  ✗', msg)


def track_info(track, fallback_vid='', fallback_title=''):
    track = track if isinstance(track, dict) else {}
    settings = track.get('settings') if isinstance(track.get('settings'), dict) else {}
    table = track.get('table') if isinstance(track.get('table'), dict) else {}
    audio = track.get('audio') or ''
    vid = audio[8:] if isinstance(audio, str) and audio.startswith('youtube:') else fallback_vid
    taal_id = settings.get('taal')
    bpm = settings.get('bpm') or table.get('bpm')
    markers = table.get('markers') if isinstance(table.get('markers'), list) else []
    groups = table.get('groups') if isinstance(table.get('groups'), list) else []
    times = [float(m['time']) for m in markers if isinstance(m, dict) and isinstance(m.get('time'), (int, float))]
    starts = [float(g['startTime']) for g in groups if isinstance(g, dict) and isinstance(g.get('startTime'), (int, float))]
    ungrouped = sum(1 for t in times if not starts or t < min(starts))
    info = {
        'ungrouped': ungrouped,
        'title': (track.get('title') or table.get('title') or fallback_title or vid or '').strip(),
        'videoId': vid,
        'taal': TAALS.get(taal_id, '') if taal_id else '',
        'bpm': round(float(bpm), 1) if isinstance(bpm, (int, float)) and bpm > 0 else None,
        'avartans': len(markers),
        'samchaya': len(groups),
    }
    if info['bpm'] is not None and info['bpm'] == int(info['bpm']):
        info['bpm'] = int(info['bpm'])
    return info


def derive(entry):
    path = LIB / entry['file']
    if not path.is_file():
        problem(f"{entry['id']}: file library/{entry['file']} not found")
        return None
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
    except Exception as e:  # noqa: BLE001
        problem(f"{entry['id']}: library/{entry['file']} is not valid JSON ({e})")
        return None

    tracks, kind = [], None
    if isinstance(data, dict) and isinstance(data.get('playlists'), list):
        kind = 'playlist'
        for pl in data['playlists']:
            for it in (pl or {}).get('items') or []:
                if not isinstance(it, dict):
                    continue
                if not it.get('track'):
                    problem(f"{entry['id']}: '{it.get('label') or it.get('url')}' has no track data (export with the tracks included)")
                info = track_info(it.get('track'), it.get('videoId', ''), it.get('label', ''))
                nt = it.get('notation')
                if isinstance(nt, dict):
                    if nt.get('format') != 'avartan-notation' or not nt.get('title') or not nt.get('samchaya'):
                        problem(f"{entry['id']}: '{info['title']}' has a notation that isn't a valid notation file")
                    elif nt.get('videoId') and nt.get('videoId') != info['videoId']:
                        problem(f"{entry['id']}: '{info['title']}' has a notation for another video ({nt.get('videoId')})")
                    else:
                        info['notation'] = nt['title']
                tracks.append(info)
    elif isinstance(data, dict) and (data.get('settings') or data.get('table')):
        kind = 'track'
        tracks.append(track_info(data))
    else:
        problem(f"{entry['id']}: library/{entry['file']} is neither a playlist nor a track file")
        return None

    for t in tracks:
        if not t['videoId']:
            problem(f"{entry['id']}: a track has no video id")
        if t.pop('ungrouped', 0):
            problem(f"{entry['id']}: '{t['title']}' has avartans before its first saṃchaya "
                    "(every avartan must be in one; the extension adds 'Saṃchaya 0' at 0:00)")
    taals = []
    for t in tracks:
        if t['taal'] and t['taal'] not in taals:
            taals.append(t['taal'])
    return {'kind': kind, 'taal': taals, 'tracks': tracks}


def main():
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))
    if catalog.get('format') != 'avartan-library':
        problem('catalog.json: format should be "avartan-library"')
    entries = catalog.get('entries') or []
    seen, listed, changed = set(), {'catalog.json'}, False

    for i, e in enumerate(entries):
        name = e.get('id') or f'entry {i + 1}'
        print(f'{name}')
        for k in REQUIRED:
            if not e.get(k):
                problem(f'{name}: "{k}" is missing')
        if e.get('id') in seen:
            problem(f'{name}: duplicate id')
        seen.add(e.get('id'))
        if not e.get('file'):
            continue
        listed.add(e['file'])
        d = derive(e)
        if d is None:
            continue
        if any(e.get(k) != d[k] for k in DERIVED):
            changed = True
        # editorial fields first, in a fixed order; then the derived ones
        ordered = {k: e[k] for k in EDITORIAL if k in e}
        ordered.update({k: v for k, v in e.items() if k not in ordered and k not in DERIVED and k != 'updated'})
        ordered.update(d)
        ordered['updated'] = datetime.date.today().isoformat() if any(e.get(k) != d[k] for k in DERIVED) else e.get('updated', e.get('added'))
        entries[i] = ordered
        print(f"  ✓ {d['kind']}, {len(d['tracks'])} track(s), {', '.join(d['taal']) or 'taal not set'}")

    for f in sorted(LIB.glob('*.json')):
        if f.name not in listed:
            problem(f'library/{f.name} is not listed in catalog.json')

    entries.sort(key=lambda e: e.get('added', ''), reverse=True)
    catalog['entries'] = entries
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f"\n{len(entries)} entr{'y' if len(entries) == 1 else 'ies'}; catalog {'updated' if changed else 'unchanged'}; "
          f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(main())
