"""Checks the library and writes its index.

Usage (from the site folder):  python tools/build_library.py

The library (for Avartan 1.3 on) is one folder per video:

    library/v2/videos/<videoId>/video.json                    the video file
    library/v2/videos/<videoId>/compositions/video.json       the video's own composition
    library/v2/videos/<videoId>/compositions/<id>.json        other compositions

video.json ("avartan-video", version 2) is what's said about the video
(title, description, scale, laya, type, curator…), which you write by hand.
Each composition is an Avartan composition file ("avartan-notation",
version 2): its taal, tempo, sam, lanes, avartans (each with its line of
notes) and sanchay — what Avartan's ⚙️ › Composition › ⬇ Download writes.
Every video has its own composition, compositions/video.json (id "video"):
its avartans and sanchay, the recording as it is; other compositions are
bandishes, practice sets, light music… on the same recording.

This script then:
- checks every video and composition (formats, the video ids match their
  folder, every avartan in taal has the taal's matra count, notes parse
  roughly, every avartan is in a sanchay);
- keeps each video.json's "compositions" list in step with its folder;
- checks the reference lists library/raags.json and library/taals.json
  (see tools/make_raags_taals.py) and warns about raag names it doesn't know;
- writes library/v2/index.json, which the extension's Library browser and the
  site's pages read: every video, with its compositions, and a version for
  each (a hash of the file), so Avartan can tell what changed.

The library for Avartan 1.2 and before (library/index.json, library/videos/,
in the old formats) is kept as it was, for people who haven't updated yet;
only its raag and taal list versions follow the lists.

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
V2 = LIB / 'v2'
VIDEOS = V2 / 'videos'
INDEX = V2 / 'index.json'
OLD_INDEX = LIB / 'index.json'  # Avartan 1.2's library (frozen)
LEGACY = {'demo.json', 'examples.json'}  # playlist files 1.0 users load by link
REFS = {'raags.json': ('avartan-raags', 'raags'), 'taals.json': ('avartan-taals', 'taals')}  # reference lists
KINDS = {'bandish', 'practice', 'performance', 'dhun'}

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


def is_num(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and v >= 0


def check_composition(path, vid):
    """One composition file: its problems reported, its entry for the index returned."""
    rel = path.relative_to(V2).as_posix()
    try:
        c = json.loads(path.read_text(encoding='utf-8'))
    except Exception as e:  # noqa: BLE001
        problem(f'{rel}: not valid JSON ({e})')
        return None
    if c.get('format') != 'avartan-notation' or c.get('version') != 2:
        problem(f'{rel}: should be an Avartan composition file version 2 ("format": "avartan-notation", "version": 2)')
        return None
    if c.get('videoId') != vid:
        problem(f'{rel}: "videoId" should be "{vid}" (its folder)')
    cid = str(c.get('id') or '')
    if cid.startswith(f'{vid}.'):  # as Avartan keeps it: "<videoId>.<id>"
        cid = cid[len(vid) + 1:]
    if cid != path.stem:
        problem(f'{rel}: "id" should be "{path.stem}" (its file name)')
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', path.stem):
        problem(f'{rel}: name it in lower case, words joined by - (e.g. yaman-bandish.json)')
    for k in ('title', 'taal'):
        if not c.get(k):
            problem(f'{rel}: "{k}" is missing')
    for k in ('libraryVersion', 'libraryUrl'):
        if k in c:
            problem(f'{rel}: take out "{k}" (it says where a copy on someone’s machine came from)')
    if c.get('kind') not in KINDS:
        problem(f'{rel}: "kind" should be one of {", ".join(sorted(KINDS))}')
    taal = c.get('taal', '')
    n = TAALS.get(taal, (None, None))[1]
    if taal and taal not in TAALS:
        problem(f'{rel}: unknown taal "{taal}"')
    if taal == 'custom':
        try:
            n = sum(int(x) for x in str((c.get('custom') or {}).get('vibhags', '')).split('+'))
        except ValueError:
            problem(f'{rel}: a custom taal needs "custom": {{"vibhags": "4+4+4+4", …}}')
    if not is_num(c.get('bpm')) or not c['bpm']:
        problem(f'{rel}: "bpm" should be the recording\'s tempo (matras a minute)')
    if not is_num(c.get('offset', 0)):
        problem(f'{rel}: "offset" (where sam is, in seconds) should be a number')

    avartans = c.get('avartans') if isinstance(c.get('avartans'), list) else []
    sanchay = c.get('sanchay') if isinstance(c.get('sanchay'), list) else []
    if not avartans:
        problem(f'{rel}: no avartans')
    if not sanchay:
        problem(f'{rel}: no sanchay')
    if any(not isinstance(a, dict) or not is_num(a.get('time')) for a in avartans):
        problem(f'{rel}: every avartan needs a "time" (seconds)')
        return None
    if any(not isinstance(g, dict) or not is_num(g.get('startTime')) or not g.get('name') for g in sanchay):
        problem(f'{rel}: every sanchay needs a "name" and a "startTime" (seconds)')
        return None
    times = [a['time'] for a in avartans]
    if times != sorted(times):
        problem(f'{rel}: the avartans should be in order of time')
    starts = [g['startTime'] for g in sanchay]
    if starts != sorted(starts):
        problem(f'{rel}: the sanchay should be in order of time')
    if times and starts and times[0] < starts[0]:
        problem(f'{rel}: avartans before the first sanchay (every avartan must be in one)')

    def sanchay_of(t):
        cur = None
        for g in sanchay:
            if g['startTime'] <= t + 1e-6:
                cur = g
        return cur

    noted = 0
    for i, a in enumerate(avartans, 1):
        notes = a.get('notes')
        if not notes:
            continue
        noted += 1
        g = sanchay_of(a['time'])
        where = f'{g["name"] if g else "?"}, {a.get("label") or f"avartan {i}"}'
        toks = notes if isinstance(notes, list) else str(notes).split()
        if g and g.get('taal') is False:
            problem(f'{rel}: {where}: notes in a sanchay with no taal (they show only in taal)')
        elif n and len(toks) != n:
            problem(f'{rel}: {where}: {len(toks)} matras, {TAALS[taal][0] if taal != "custom" else "the taal"} has {n}')
        bad = [t for t in toks if not isinstance(t, list) and not NOTE.match(str(t))]
        if bad:
            problem(f'{rel}: {where}: can\'t read {", ".join(map(str, bad[:3]))}')
    angs = []
    for g in sanchay:
        if g.get('ang') and g['ang'] not in angs:
            angs.append(g['ang'])
    bpm = c.get('bpm')
    if isinstance(bpm, float) and bpm == int(bpm):
        bpm = int(bpm)
    return {
        'id': cid,
        'title': c.get('title', ''),
        'raag': c.get('raag', ''),
        # no taal anywhere (an alaap, a jod): listed without one
        'taal': '' if all(g.get('taal') is False for g in sanchay) else TAALS.get(taal, (taal, None))[0],
        'bpm': bpm,
        'kind': c.get('kind', ''),
        'author': c.get('author', ''),
        'laya': as_list(c.get('laya')),
        'tags': as_list(c.get('tags')),
        'angs': angs,
        'description': c.get('description', ''),
        'sanchay': len(sanchay),
        'avartans': len(avartans),
        'withNotes': noted,
        'file': rel,
        'version': version_of(c),
    } | ({'readOnly': True} if c.get('readOnly') is True else {})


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
        if v.get('format') != 'avartan-video' or v.get('version') != 2:
            problem(f'videos/{vid}/video.json: should be "format": "avartan-video", "version": 2')
        if 'track' in v:
            problem(f'videos/{vid}/video.json: no "track" in a version 2 video file — the recording is compositions/video.json')
        if v.get('videoId') != vid:
            problem(f'videos/{vid}/video.json: "videoId" should be "{vid}" (the folder name)')
        if not re.fullmatch(r'[\w-]{11}', vid):
            problem(f'videos/{vid}: the folder name should be the 11-character YouTube video id')
        for k in ('title', 'description', 'curator', 'added'):
            if not v.get(k):
                problem(f'videos/{vid}/video.json: "{k}" is missing')

        comps = []
        cdir = folder / 'compositions'
        for cf in sorted(cdir.glob('*.json')) if cdir.exists() else []:
            c = check_composition(cf, vid)
            if c:
                if c['raag'] and known_raags and raag_key(c['raag']) not in known_raags:
                    warnings.append(f'videos/{vid}: composition “{c["title"]}”: raag “{c["raag"]}” isn’t in raags.json')
                prev = old.get(vid, {})
                prev = prev if c['id'] == 'video' else next((x for x in prev.get('compositions', []) if x['id'] == c['id']), None)
                c['updated'] = prev['updated'] if prev and prev.get('version') == c['version'] else today
                comps.append(c)
                print(f'  ♪ {c["title"]} ({c["kind"]}: {c["sanchay"]} sanchay, {c["avartans"]} avartans, {c["withNotes"]} with notes)')
        own = next((c for c in comps if c['id'] == 'video'), None)
        if not own:
            problem(f'videos/{vid}: no compositions/video.json (the video’s own composition: its avartans and sanchay)')
            continue
        others = [c for c in comps if c['id'] != 'video']

        # the video file lists its compositions (written back, so it's always in step)
        listing = [{k: c[k] for k in ('id', 'title', 'raag', 'kind', 'author')} | {'file': f'compositions/{Path(c["file"]).name}'} for c in comps]
        if v.get('compositions') != listing:
            v['compositions'] = listing
            vf.write_text(json.dumps(v, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
            print('  (composition list in video.json updated)')

        entry = {
            'videoId': vid,
            **{k: v.get(k, '' if k not in ('laya', 'tags') else []) for k in VIDEO_WORDS},
            'kind': own['kind'],
            'taal': own['taal'],
            'bpm': own['bpm'],
            'avartans': own['avartans'],
            'sanchay': own['sanchay'],
            # its own composition's avartans with notes (the Library says it comes with notes)
            'withNotes': own['withNotes'],
            # importing the video = its own composition
            'file': own['file'],
            'version': own['version'],
            'updated': own['updated'],
            'compositions': [{k: c[k] for k in c if k not in ('taal', 'bpm')} | ({'taal': c['taal']} if c['taal'] != own['taal'] else {}) for c in others],
        }
        # read-only: its taal, tempo, sam and avartans can't be changed in Avartan
        if own.get('readOnly'):
            entry['readOnly'] = True
        entry['laya'] = as_list(entry['laya'])
        entry['tags'] = as_list(entry['tags'])
        videos.append(entry)
        print(f'  ✓ {own["taal"] or "no taal"}, {own["bpm"]} bpm, {own["avartans"]} avartans, {len(others)} other composition(s)')

    for f in sorted(LIB.glob('*.json')):
        if f.name not in LEGACY | set(REFS) | {'index.json'}:
            problem(f'library/{f.name}: files go in a video folder (library/v2/videos/<videoId>/…)')
    for f in sorted(V2.glob('*.json')) if V2.exists() else []:
        if f.name != 'index.json':
            problem(f'library/v2/{f.name}: files go in a video folder (library/v2/videos/<videoId>/…)')

    videos.sort(key=lambda e: e['title'])
    videos.sort(key=lambda e: e.get('added', ''), reverse=True)  # newest first, then by title
    # the reference lists are next to the old index, one folder up
    refs2 = {k: r | {'file': f'../{r["file"]}'} for k, r in refs.items()}
    index = {
        'format': 'avartan-library-index',
        'version': 2,
        'name': 'Avartan library',
        'generated': today,
        **refs2,
        'videos': videos,
    }
    prev_ix = json.loads(INDEX.read_text(encoding='utf-8')) if INDEX.exists() else {}
    changed = prev_ix.get('videos') != videos or any(prev_ix.get(k) != r for k, r in refs2.items())
    for v in videos:
        if v.get('raag') and known_raags and raag_key(v['raag']) not in known_raags:
            warnings.append(f'videos/{v["videoId"]}: raag “{v["raag"]}” isn’t in raags.json')
    for w in warnings:
        print(f'  note: {w}')
    if changed:
        V2.mkdir(exist_ok=True)
        INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')

    # Avartan 1.2's index: as it was, but with the raag and taal lists' versions
    if OLD_INDEX.exists():
        old_ix = json.loads(OLD_INDEX.read_text(encoding='utf-8'))
        if any(old_ix.get(k) != r for k, r in refs.items()):
            old_ix.update(refs)
            OLD_INDEX.write_text(json.dumps(old_ix, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
            print('library/index.json (for Avartan 1.2): raag and taal list versions updated')
    else:
        problem('library/index.json (the library for Avartan 1.2) is missing')

    n_c = sum(len(v['compositions']) for v in videos)
    print(f"\n{len(videos)} video(s), {n_c} other composition(s); index {'written' if changed else 'unchanged'}; {len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(main())
