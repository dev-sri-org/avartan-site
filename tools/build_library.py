"""Checks the library and writes its index.

Usage (from the site folder):  python tools/build_library.py

The library is one folder per video:

    library/videos/<videoId>/video.json            the video file
    library/videos/<videoId>/compositions/*.json   its compositions

video.json ("avartan-video") holds the video's track (taal, tempo, sam,
avartans, sanchay — the same as a track file) and what's said about it
(title, description, scale, laya, type, curator…), which you write by hand.
Each composition is an Avartan notation file ("avartan-notation") for that
video: you write it in the extension (Settings › Composition › ⬇ Download)
or with a script, and drop it into the video's compositions folder.

This script then:
- checks every video and composition (formats, the video ids match their
  folder, every avartan has the taal's matra count, notes parse roughly);
- keeps each video.json's "compositions" list in step with its folder;
- checks the reference lists library/raags.json and library/taals.json
  (see tools/make_raags_taals.py) and warns about raag names it doesn't know;
- writes library/index.json, which the extension's Library browser and the
  site's library page read: every video, with its compositions, and a
  version for each (a hash of the file), so Avartan can tell what changed.

Exit code 1 if anything is wrong, so it can run as a check on pull requests.
"""
import datetime
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / 'library'
VIDEOS = LIB / 'videos'
INDEX = LIB / 'index.json'
LEGACY = {'demo.json', 'examples.json'}  # playlist files 1.0 users load by link
REFS = {'raags.json': ('avartan-raags', 'raags'), 'taals.json': ('avartan-taals', 'taals')}  # reference lists

# Taal ids as the extension stores them, with their matra counts.
TAALS = {
    'teentaal': ('Teentaal', 16), 'tilwada': ('Tilwada', 16), 'ektaal': ('Ektaal', 12),
    'vilambitektaal': ('Vilambit Ektaal', 12), 'chautaal': ('Chautaal', 12),
    'jhaptaal': ('Jhaptaal', 10), 'sooltaal': ('Sooltaal', 10), 'rupak': ('Rupak', 7),
    'jhoomra': ('Jhoomra', 14), 'deepchandi': ('Deepchandi', 14),
    'adachautaal': ('Ada Chautaal', 14), 'dhamar': ('Dhamar', 14), 'dadra': ('Dadra', 6),
    'keherwa': ('Keherwa', 8), 'custom': ('Custom taal', None),
}
VIDEO_WORDS = ['title', 'description', 'type', 'raag', 'laya', 'scale', 'artist',
               'curator', 'curatorUrl', 'supportUrl', 'tags', 'added']
NOTE = re.compile(r"^[:(<)>{}\-Xx]*$|^[(<)>{}:]*([SrRgGMPdDnN][#',’~]*[(<)>{}]*\+?)+:?$")

problems = []
warnings = []
today = datetime.date.today().isoformat()


def problem(msg):
    problems.append(msg)
    print('  ✗', msg)


def version_of(data):
    return hashlib.sha1(json.dumps(data, ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:12]


def as_list(v):
    return v if isinstance(v, list) else [v] if v else []


def check_composition(path, vid, taal_of_video):
    try:
        c = json.loads(path.read_text(encoding='utf-8'))
    except Exception as e:  # noqa: BLE001
        problem(f'{path.relative_to(LIB)}: not valid JSON ({e})')
        return None
    rel = path.relative_to(LIB).as_posix()
    if c.get('format') != 'avartan-notation':
        problem(f'{rel}: "format" should be "avartan-notation"')
        return None
    if c.get('videoId') and c['videoId'] != vid:
        problem(f'{rel}: says it is for video {c["videoId"]}, but it is in {vid}\'s folder')
    for k in ('title', 'taal'):
        if not c.get(k):
            problem(f'{rel}: "{k}" is missing')
    sanchay = c.get('sanchay') or c.get('samchaya') or []
    if not sanchay:
        problem(f'{rel}: no sanchay')
    taal = c.get('taal', '')
    n = TAALS.get(taal, (None, None))[1]
    if taal and taal not in TAALS:
        problem(f'{rel}: unknown taal "{taal}"')
    if taal_of_video and taal and taal != taal_of_video:
        problem(f'{rel}: in {taal}, but the video is set to {taal_of_video}')
    avartans = 0
    for s in sanchay:
        rows = s.get('avartans') or []
        avartans += len(rows) * max(1, int(s.get('repeat') or 1))
        for i, row in enumerate(rows, 1):
            toks = row if isinstance(row, list) else str(row).split()
            if n and len(toks) != n:
                problem(f'{rel}: {s.get("name")}, avartan {i}: {len(toks)} matras, {TAALS[taal][0]} has {n}')
            bad = [t for t in toks if not isinstance(t, list) and not NOTE.match(str(t))]
            if bad:
                problem(f'{rel}: {s.get("name")}, avartan {i}: can\'t read {", ".join(bad[:3])}')
    angs = []
    for s in sanchay:
        if s.get('ang') and s['ang'] not in angs:
            angs.append(s['ang'])
    cid = re.sub(r'[^a-z0-9]+', '-', str(c.get('id') or path.stem).lower()).strip('-')
    return {
        'id': cid,
        'title': c.get('title', ''),
        'raag': c.get('raag', ''),
        'taal': TAALS.get(taal, (taal, None))[0],
        'kind': c.get('kind', 'composition'),
        'author': c.get('author', ''),
        'laya': as_list(c.get('laya')),
        'tags': as_list(c.get('tags')),
        'angs': angs,
        'description': c.get('description', ''),
        'sanchay': len(sanchay),
        'avartans': avartans,
        'file': rel,
        'version': version_of(c),
    } | ({'readOnly': True} if c.get('readOnly') is True else {})


def track_facts(track):
    settings = track.get('settings') or {}
    table = track.get('table') or {}
    markers = table.get('markers') or []
    groups = table.get('groups') or []
    bpm = settings.get('bpm') or table.get('bpm')
    if isinstance(bpm, float) and bpm == int(bpm):
        bpm = int(bpm)
    return {
        'taalId': settings.get('taal', ''),
        'taal': TAALS.get(settings.get('taal', ''), ('', None))[0],
        'bpm': bpm,
        'avartans': len(markers),
        'sanchay': len(groups),
    }


def raag_key(name):
    return re.sub(r'[^a-z]', '', re.sub(r'^(raag|raga|rag)\s+', '', str(name).strip().lower()))


def check_refs():
    """The raag and taal lists: their entries in the index, and the raag names known."""
    refs, known = {}, set()
    for fname, (fmt, key) in REFS.items():
        f = LIB / fname
        if not f.is_file():
            problem(f'library/{fname}: missing')
            continue
        try:
            d = json.loads(f.read_text(encoding='utf-8'))
        except Exception as e:  # noqa: BLE001
            problem(f'library/{fname}: not valid JSON ({e})')
            continue
        items = d.get(key) if isinstance(d.get(key), list) else []
        if d.get('format') != fmt or not items:
            problem(f'library/{fname}: should be "{fmt}" with a "{key}" list')
            continue
        ids = [x.get('id') for x in items]
        if len(set(ids)) != len(ids) or not all(ids):
            problem(f'library/{fname}: every entry needs its own "id"')
        for x in items:
            if key == 'taals':
                if x['id'] not in TAALS:
                    problem(f'library/{fname}: "{x["id"]}" is not a taal id Avartan knows')
                elif sum(x.get('vibhags', [])) != x.get('matras') or TAALS[x['id']][1] != x.get('matras'):
                    problem(f'library/{fname}: {x["id"]}: matras and vibhags don’t add up')
            else:
                for f2 in ('aroh', 'avroh', 'pakad', 'chalan'):
                    for tok in str(x.get(f2, '')).split():
                        if tok != '|' and not NOTE.match(tok):
                            problem(f'library/{fname}: {x["id"]}: {f2}: “{tok}” isn’t a note')
                known.add(raag_key(x['name']))
                known.update(raag_key(a) for a in x.get('aliases', []))
        refs[key] = {'file': fname, 'version': version_of(d), 'count': len(items)}
        print(f'{fname}: {len(items)} {key}')
    return refs, known


def main():
    refs, known_raags = check_refs()
    old = {}
    if INDEX.exists():
        try:
            for v in json.loads(INDEX.read_text(encoding='utf-8')).get('videos', []):
                old[v['videoId']] = v
        except Exception:  # noqa: BLE001
            pass

    videos = []
    for folder in sorted(p for p in VIDEOS.iterdir() if p.is_dir()) if VIDEOS.exists() else []:
        vid = folder.name
        print(vid)
        vf = folder / 'video.json'
        if not vf.is_file():
            problem(f'videos/{vid}: no video.json')
            continue
        try:
            v = json.loads(vf.read_text(encoding='utf-8'))
        except Exception as e:  # noqa: BLE001
            problem(f'videos/{vid}/video.json: not valid JSON ({e})')
            continue
        if v.get('format') != 'avartan-video':
            problem(f'videos/{vid}/video.json: "format" should be "avartan-video"')
        if v.get('videoId') != vid:
            problem(f'videos/{vid}/video.json: "videoId" should be "{vid}" (the folder name)')
        if not re.fullmatch(r'[\w-]{11}', vid):
            problem(f'videos/{vid}: the folder name should be the 11-character YouTube video id')
        for k in ('title', 'description', 'curator', 'added'):
            if not v.get(k):
                problem(f'videos/{vid}/video.json: "{k}" is missing')
        track = v.get('track') or {}
        if track.get('format') != 'avartan-track':
            problem(f'videos/{vid}/video.json: "track" should be an Avartan track (format "avartan-track")')
        if track.get('audio') and track['audio'] != f'youtube:{vid}':
            problem(f'videos/{vid}/video.json: the track is for {track["audio"]}')
        facts = track_facts(track)
        groups = (track.get('table') or {}).get('groups') or []
        markers = (track.get('table') or {}).get('markers') or []
        if markers and groups and min(m['time'] for m in markers) < min(g['startTime'] for g in groups):
            problem(f'videos/{vid}: avartans before the first sanchay (every avartan must be in one)')

        comps = []
        cdir = folder / 'compositions'
        for cf in sorted(cdir.glob('*.json')) if cdir.exists() else []:
            c = check_composition(cf, vid, facts['taalId'])
            if c:
                if c['raag'] and known_raags and raag_key(c['raag']) not in known_raags:
                    warnings.append(f'videos/{vid}: composition “{c["title"]}”: raag “{c["raag"]}” isn’t in raags.json')
                prev = next((x for x in old.get(vid, {}).get('compositions', []) if x['id'] == c['id']), None)
                c['updated'] = prev['updated'] if prev and prev.get('version') == c['version'] else today
                comps.append(c)
                print(f'  ♪ {c["title"]} ({c["sanchay"]} sanchay, {c["avartans"]} avartans)')
        ids = [c['id'] for c in comps]
        if len(set(ids)) != len(ids):
            problem(f'videos/{vid}: two compositions have the same id')

        # the video file lists its compositions (written back, so it's always in step)
        listing = [{k: c[k] for k in ('id', 'title', 'raag', 'kind', 'author')} | {'file': f'compositions/{Path(c["file"]).name}'} for c in comps]
        if v.get('compositions') != listing:
            v['compositions'] = listing
            vf.write_text(json.dumps(v, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
            print('  (composition list in video.json updated)')

        version = version_of(track)
        prev = old.get(vid)
        entry = {
            'videoId': vid,
            **{k: v.get(k, '' if k not in ('laya', 'tags') else []) for k in VIDEO_WORDS},
            'taal': facts['taal'],
            'bpm': facts['bpm'],
            'avartans': facts['avartans'],
            'sanchay': facts['sanchay'],
            'file': f'videos/{vid}/video.json',
            'version': version,
            'updated': prev['updated'] if prev and prev.get('version') == version else today,
            'compositions': [{k: c[k] for k in c if k != 'taal'} for c in comps],
        }
        # read-only: its taal, tempo, sam and avartans can't be changed in Avartan
        if (track.get('settings') or {}).get('readOnly') is True:
            entry['readOnly'] = True
        entry['laya'] = as_list(entry['laya'])
        entry['tags'] = as_list(entry['tags'])
        videos.append(entry)
        print(f'  ✓ {facts["taal"] or "taal not set"}, {facts["bpm"]} bpm, {facts["avartans"]} avartans, {len(comps)} composition(s)')

    for f in sorted(LIB.glob('*.json')):
        if f.name not in LEGACY | set(REFS) | {'index.json'}:
            problem(f'library/{f.name}: files go in a video folder now (library/videos/<videoId>/…)')

    videos.sort(key=lambda e: e['title'])
    videos.sort(key=lambda e: e.get('added', ''), reverse=True)  # newest first, then by title
    index = {
        'format': 'avartan-library-index',
        'version': 1,
        'name': 'Avartan library',
        'generated': today,
        **refs,
        'videos': videos,
    }
    text = json.dumps(index, ensure_ascii=False, indent=2) + '\n'
    prev_ix = json.loads(INDEX.read_text(encoding='utf-8')) if INDEX.exists() else {}
    changed = prev_ix.get('videos') != videos or any(prev_ix.get(k) != v for k, v in refs.items())
    for v in videos:
        if v.get('raag') and known_raags and raag_key(v['raag']) not in known_raags:
            warnings.append(f'videos/{v["videoId"]}: raag “{v["raag"]}” isn’t in raags.json')
    for w in warnings:
        print(f'  note: {w}')
    if changed:
        INDEX.write_text(text, encoding='utf-8', newline='\n')
    n_c = sum(len(v['compositions']) for v in videos)
    print(f"\n{len(videos)} video(s), {n_c} composition(s); index {'written' if changed else 'unchanged'}; {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(main())
