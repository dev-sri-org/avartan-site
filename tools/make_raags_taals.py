"""Writes library/raags.json and library/taals.json: reference data for the
Avartan extension (raag and taal cards on the main pane, the composition
editor and the Library).

Notes use the Avartan composition grammar, so the extension shows them in
English or Hindi: S r R g G M M# P d D n N (lowercase komal, M# tivra),
S' taar, N, mandra. " | " separates phrases in a pakad or chalan.

Raag details follow the common Bhatkhande-style descriptions; gharanas and
teachers differ (vadi / samvadi, nyas, pakad especially), so "reviewed"
stays false until a guru has been through them.

    python tools/make_raags_taals.py
"""
import json
from pathlib import Path

LIB = Path(__file__).resolve().parent.parent / 'library'
NIGHT1 = 'First prahar of the night (about 6–9 pm)'
NIGHT2 = 'Second prahar of the night (about 9 pm–midnight)'
NIGHT3 = 'Third prahar of the night (about midnight–3 am)'
DAWN = 'Dawn (sandhi prakash, about 4–7 am)'
DAY1 = 'First prahar of the day (about 6–9 am)'
DAY2 = 'Second prahar of the day (about 9 am–noon)'
NOON = 'Midday'
DAY3 = 'Third prahar of the day (about noon–3 pm)'
DAY4 = 'Fourth prahar of the day (about 3–6 pm)'
DUSK = 'Dusk (sandhi prakash, about 6–7 pm)'


def raag(id, name, nameHi, thaat, jati, aroh, avroh, vadi, samvadi, time, pakad, nyas=(), varjit=(), chalan='', notes='', similar=(), aliases=()):
    out = {
        'id': id, 'name': name, 'nameHi': nameHi, 'thaat': thaat, 'jati': jati,
        'aroh': aroh, 'avroh': avroh, 'vadi': vadi, 'samvadi': samvadi,
        'nyas': list(nyas), 'varjit': list(varjit), 'pakad': pakad,
    }
    if chalan:
        out['chalan'] = chalan
    out['time'] = time
    if notes:
        out['notes'] = notes
    if similar:
        out['similar'] = list(similar)
    if aliases:
        out['aliases'] = list(aliases)
    return out


RAAGS = [
    raag('yaman', 'Yaman', 'यमन', 'Kalyan', 'Sampurna–Sampurna', "N, R G M# P D N S'", "S' N D P M# G R S", 'G', 'N', NIGHT1,
         'N, R G R | N, R S | P M# G R S', nyas=['G', 'P', 'N'],
         chalan="N, R G | M# P | M# D N S' | N D P | M# G R | N, R S",
         notes='Tivra Ma, all other notes shuddha. Phrases often begin from mandra Ni; Sa and Pa are lightly touched in aroh.',
         similar=['yaman-kalyan', 'shuddh-kalyan'], aliases=['Kalyan', 'Iman']),
    raag('bhupali', 'Bhupali', 'भूपाली', 'Kalyan', 'Audav–Audav', "S R G P D S'", "S' D P G R S", 'G', 'D', NIGHT1,
         'G R S D, | S R G | P G | D P G | R S', nyas=['G', 'P', 'S'], varjit=['M', 'N'],
         notes='Pentatonic; the same notes as Deshkar, but with the weight in the lower half (Ga).', similar=['deshkar', 'shuddh-kalyan'],
         aliases=['Bhoop']),
    raag('durga', 'Durga', 'दुर्गा', 'Bilawal', 'Audav–Audav', "S R M P D S'", "S' D P M R S", 'M', 'S', NIGHT2,
         'M P D | M R | P, D, S', nyas=['M', 'D'], varjit=['G', 'N']),
    raag('bilawal', 'Alhaiya Bilawal', 'अल्हैया बिलावल', 'Bilawal', 'Shadav–Sampurna', "S R G P D N S'", "S' N D P D n D P M G M R S", 'D', 'G', DAY1,
         "G R G P | D N S' | D n D P | M G M R S", nyas=['G', 'P', 'D'],
         notes='All shuddha notes; komal Ni appears only in the descent (D n D P). Ma is weak in the ascent.', aliases=['Bilawal']),
    raag('bhairav', 'Bhairav', 'भैरव', 'Bhairav', 'Sampurna–Sampurna', "S r G M P d N S'", "S' N d P M G r S", 'd', 'r', DAWN,
         'S G M P d P | G M r S', nyas=['S', 'M', 'P'],
         notes='Komal Re and komal Dha are sung with a slow oscillation (andolan).', similar=['ahir-bhairav', 'kalingada']),
    raag('ahir-bhairav', 'Ahir Bhairav', 'अहीर भैरव', 'Bhairav', 'Sampurna–Sampurna', "S r G M P D n S'", "S' n D P M G r S", 'M', 'S', DAWN,
         'G M r S | n, D, n, r S', nyas=['M', 'S'],
         notes='Bhairav below (komal Re) and Kafi above (shuddha Dha, komal Ni).'),
    raag('bhairavi', 'Bhairavi', 'भैरवी', 'Bhairavi', 'Sampurna–Sampurna', "S r g M P d n S'", "S' n d P M g r S", 'M', 'S', DAY1,
         'M g S r S | d, n, S', nyas=['M', 'S', 'P'],
         notes='Traditionally sung at the end of a concert; light forms freely add other notes.'),
    raag('todi', 'Miyan ki Todi', 'मियाँ की तोड़ी', 'Todi', 'Sampurna–Sampurna', "S r g M# P d N S'", "S' N d P M# g r S", 'd', 'g', DAY2,
         'd, N, S r g r S | M# g r g r S', nyas=['g', 'd'],
         notes='Pa is weak and often skipped in the ascent (M# d N S\').', similar=['gujari-todi', 'multani'], aliases=['Todi']),
    raag('khamaj', 'Khamaj', 'खमाज', 'Khamaj', 'Shadav–Sampurna', "S G M P D N S'", "S' n D P M G R S", 'G', 'N', NIGHT2,
         'n D M P D | M G | R S', nyas=['G', 'P'], varjit=['R (aroh)'],
         notes='Shuddha Ni in the ascent, komal Ni in the descent. A favourite for thumri.'),
    raag('desh', 'Desh', 'देस', 'Khamaj', 'Audav–Sampurna', "S R M P N S'", "S' n D P M G R S", 'R', 'P', NIGHT2,
         'R M P | n D P | D M G R | G N, S', nyas=['R', 'P'], varjit=['G (aroh)', 'D (aroh)'],
         notes='Shuddha Ni going up, komal Ni coming down; R–P and M–R movements give it its character.', aliases=['Des']),
    raag('kafi', 'Kafi', 'काफ़ी', 'Kafi', 'Sampurna–Sampurna', "S R g M P D n S'", "S' n D P M g R S", 'P', 'S', NIGHT2,
         'S S R R g g M M P', nyas=['P', 'S'], notes='Komal Ga and komal Ni; used widely in hori, thumri and folk.'),
    raag('bageshri', 'Bageshri', 'बागेश्री', 'Kafi', 'Audav–Sampurna', "S g M D n S'", "S' n D M P D M g R S", 'M', 'S', NIGHT2,
         'D, n, S M | M g | M D n D | M g R S', nyas=['M', 'D'], varjit=['R (aroh)', 'P (aroh)'],
         notes='Pa is used sparingly, mostly as D M P D in the descent.'),
    raag('bhimpalasi', 'Bhimpalasi', 'भीमपलासी', 'Kafi', 'Audav–Sampurna', "n, S g M P n S'", "S' n D P M g R S", 'M', 'S', DAY3,
         'n, S M | M g | P M | g M g R S', nyas=['M', 'P', 'S'], varjit=['R (aroh)', 'D (aroh)']),
    raag('patdeep', 'Patdeep', 'पटदीप', 'Kafi', 'Audav–Sampurna', "N, S g M P N S'", "S' N D P M g R S", 'P', 'S', DAY3,
         "g M P N S' | N D P | M g R S", nyas=['P', 'S'], varjit=['R (aroh)', 'D (aroh)'],
         notes='Like Bhimpalasi but with shuddha Ni.'),
    raag('brindavani-sarang', 'Brindavani Sarang', 'वृंदावनी सारंग', 'Kafi', 'Audav–Audav', "N, S R M P N S'", "S' n P M R S", 'R', 'P', NOON,
         'N, S R | M R | P M R | n, S', nyas=['R', 'P'], varjit=['G', 'D'],
         notes='Shuddha Ni going up, komal Ni coming down.', aliases=['Vrindavani Sarang']),
    raag('malkauns', 'Malkauns', 'मालकौंस', 'Bhairavi', 'Audav–Audav', "S g M d n S'", "S' n d M g S", 'M', 'S', NIGHT3,
         'M g M d n d M | g M g S', nyas=['M', 'S'], varjit=['R', 'P'],
         notes='A deep, slow late-night raag; Ma is its centre.', aliases=['Malkosh']),
    raag('darbari', 'Darbari Kanada', 'दरबारी कान्हड़ा', 'Asavari', 'Sampurna–Shadav', "S R g M P d n S'", "S' d n P M P g M R S", 'R', 'P', NIGHT3,
         'g R R S | d, n, P, | M, P, n, S | R S', nyas=['R', 'P', 'S'],
         notes='Komal Ga and komal Dha are sung with a slow, heavy andolan; mostly in the lower and middle octaves.', aliases=['Darbari']),
    raag('jaunpuri', 'Jaunpuri', 'जौनपुरी', 'Asavari', 'Shadav–Sampurna', "S R M P d n S'", "S' n d P M g R S", 'd', 'g', DAY2,
         'M P n d P | d M P g R M P', nyas=['P', 'd'], varjit=['g (aroh)']),
    raag('asavari', 'Asavari', 'आसावरी', 'Asavari', 'Audav–Sampurna', "S R M P d S'", "S' n d P M g R S", 'd', 'g', DAY2,
         'R M P | n d P | M P g R S', nyas=['P', 'd'], varjit=['g (aroh)', 'n (aroh)']),
    raag('bihag', 'Bihag', 'बिहाग', 'Bilawal', 'Audav–Sampurna', "N, S G M P N S'", "S' N D P M# P G M G R S", 'G', 'N', NIGHT2,
         'N S G M P | G M G | R S', nyas=['G', 'P', 'S'], varjit=['R (aroh)', 'D (aroh)'],
         notes='Tivra Ma appears in passing in the descent (P M# P G M G).'),
    raag('kedar', 'Kedar', 'केदार', 'Kalyan', 'Audav–Shadav', "S M P D N S'", "S' N D P M# P D P M R S", 'M', 'S', NIGHT1,
         'S M | M P | D P M | P M | R S', nyas=['M', 'P'], varjit=['R (aroh)', 'G (aroh)'],
         notes='Both Ma; the leap S–M opens it. Komal Ni is touched in some phrases (D n D P).'),
    raag('hameer', 'Hameer', 'हमीर', 'Kalyan', 'Sampurna–Sampurna', "S R G M D N S'", "S' N D P M# P D P G M R S", 'D', 'G', NIGHT1,
         'S R S | G M D | N D P', nyas=['D', 'P'], notes='Both Ma; Dha is held and approached from Ma (G M D).', aliases=['Hamir']),
    raag('marwa', 'Marwa', 'मारवा', 'Marwa', 'Shadav–Shadav', "N, r G M# D N r' S'", "r' N D M# G r S", 'r', 'D', DUSK,
         'D M# G r | G M# G | r S', nyas=['r', 'D'], varjit=['P'],
         notes='Sa is kept in the background; the phrases rest on komal Re and Dha.', similar=['puriya', 'sohni']),
    raag('puriya-dhanashri', 'Puriya Dhanashri', 'पूरिया धनाश्री', 'Purvi', 'Sampurna–Sampurna', "N, r G M# P d N S'", "r' N d P M# G M# r G r S", 'P', 'r', DUSK,
         'N, r G M# P | M# G M# r G | r S', nyas=['P', 'G']),
    raag('multani', 'Multani', 'मुलतानी', 'Todi', 'Audav–Sampurna', "N, S g M# P N S'", "S' N d P M# g r S", 'P', 'S', DAY4,
         'N, S M# g | M# P | M# g r S', nyas=['P', 'S'], varjit=['r (aroh)', 'd (aroh)']),
    raag('lalit', 'Lalit', 'ललित', 'Marwa', 'Shadav–Shadav', "N, r G M M# M d N S'", "r' N d M# M G r S", 'M', 'S', DAWN,
         'N r G M | M# M G | M d M# M G | r S', nyas=['M', 'S'], varjit=['P'],
         notes='Both Ma, often next to each other (M M# M).'),
    raag('hansadhwani', 'Hansadhwani', 'हंसध्वनि', 'Bilawal', 'Audav–Audav', "S R G P N S'", "S' N P G R S", 'G', 'N', NIGHT1,
         'N, R G P | G R | N, R S', nyas=['G', 'P', 'S'], varjit=['M', 'D'], notes='From the Karnatak tradition (Hamsadhwani).'),
    raag('kaushik-dhwani', 'Kaushik Dhwani', 'कौशिक ध्वनि', 'Bilawal', 'Audav–Audav', "S G M D N S'", "S' N D M G S", 'M', 'S', NIGHT3,
         'G M D M G S | N, D, N, S', nyas=['M', 'S', 'G'], varjit=['R', 'P'],
         notes='All shuddha notes without Re and Pa: Malkauns’s shape with shuddha notes.', aliases=['Bhinna Shadja']),
    raag('rageshri', 'Rageshri', 'रागेश्री', 'Khamaj', 'Audav–Shadav', "S G M D n S'", "S' n D M G R S", 'G', 'n', NIGHT2,
         'n D M G | M G R S', nyas=['G', 'M'], varjit=['P', 'R (aroh)']),
    raag('jog', 'Jog', 'जोग', 'Khamaj', 'Audav–Audav', "S G M P n S'", "S' n P M G M g S", 'M', 'S', NIGHT2,
         'g M G | n, S', nyas=['M', 'S'], varjit=['R', 'D'], notes='Both Ga: shuddha Ga going up, komal Ga coming down (G M g S).'),
    raag('tilak-kamod', 'Tilak Kamod', 'तिलक कामोद', 'Khamaj', 'Audav–Sampurna', "P, N, S R G S | R M P D M P S'", "S' P D M G | S R G S N, P,", 'R', 'P', NIGHT2,
         'P, N, S R G S | R P M G | S N,', nyas=['G', 'S', 'P'],
         notes='Vakra (zigzag) phrases; komal Ni appears only in passing.'),
    raag('pahadi', 'Pahadi', 'पहाड़ी', 'Bilawal', 'Audav–Sampurna', "S R G P D S'", "S' N D P M G R S", 'S', 'P', NIGHT1,
         "G R S D, | P, D, S | G P D P G | R S", nyas=['S', 'P', 'G'], varjit=['M (aroh)', 'N (aroh)'],
         chalan="S R G | P G R S | D, P, D, S | G P D S' | N D P | M G R S | D, S",
         notes='A light (kshudra) raag from the folk songs of the hills, sung and played freely in dhuns, '
               'thumri and film music. Like Bhupali going up, but it rests on Sa and dwells in the lower octave '
               '(D, P, D, S); Ma and Ni come in coming down. Mishra Pahadi mixes in other notes '
               '(komal Ga, Dha and Ni, tivra Ma) as the melody needs.',
         similar=['bhupali'], aliases=['Pahari', 'Mishra Pahadi', 'Mishra Pahari']),
]

TAALS = [
    dict(id='teentaal', name='Teentaal', nameHi='तीनताल', matras=16, vibhags=[4, 4, 4, 4], marks='X 2 0 3',
         theka='Dha Dhin Dhin Dha | Dha Dhin Dhin Dha | Dha Tin Tin Ta | Ta Dhin Dhin Dha', instrument='Tabla',
         laya=['Vilambit', 'Madhya', 'Drut'], usedFor=['Khayal (madhya and drut)', 'Instrumental gats', 'Kathak', 'Tarana'],
         description='The most common taal of Hindustani music: four equal vibhags, khali on the 9th matra.', aliases=['Tintal', 'Trital']),
    dict(id='tilwada', name='Tilwada', nameHi='तिलवाड़ा', matras=16, vibhags=[4, 4, 4, 4], marks='X 2 0 3',
         theka='Dha TiRaKiTa Dhin Dhin | Dha Dha Tin Tin | Ta TiRaKiTa Dhin Dhin | Dha Dha Dhin Dhin', instrument='Tabla',
         laya=['Vilambit'], usedFor=['Bada khayal'], description='A 16-matra taal for slow khayal, heavier than Teentaal.', similar=['teentaal']),
    dict(id='ektaal', name='Ektaal', nameHi='एकताल', matras=12, vibhags=[2, 2, 2, 2, 2, 2], marks='X 0 2 0 3 4',
         theka='Dhin Dhin | DhaGe TiRaKiTa | Tu Na | Kat Ta | DhaGe TiRaKiTa | Dhi Na', instrument='Tabla',
         laya=['Vilambit', 'Madhya', 'Drut'], usedFor=['Bada khayal', 'Chhota khayal'],
         description='Six vibhags of two matras; khali on the 3rd and 7th.', similar=['vilambitektaal', 'chautaal']),
    dict(id='vilambitektaal', name='Vilambit Ektaal', nameHi='विलंबित एकताल', matras=12, vibhags=[2, 2, 2, 2, 2, 2], marks='X 0 2 0 3 4',
         theka='Dhin-TiRaKiTa Dhin-TiRaKiTa | DhaGe TiRaKiTa | Tu Na | Kat Ta | DhaGe TiRaKiTa | Dhi Na', instrument='Tabla',
         laya=['Ati-vilambit', 'Vilambit'], usedFor=['Bada khayal'],
         description='Ektaal at a very slow tempo, each matra filled out with subdivisions (Dhin-TiRaKiTa).', similar=['ektaal']),
    dict(id='chautaal', name='Chautaal', nameHi='चौताल', matras=12, vibhags=[2, 2, 2, 2, 2, 2], marks='X 0 2 0 3 4',
         theka='Dha Dha | Din Ta | KiTa Dha | Din Ta | TiTa KaTa | GaDi GaNa', instrument='Pakhawaj',
         laya=['Madhya', 'Drut'], usedFor=['Dhrupad'], description='The main taal of dhrupad, played on the pakhawaj.', aliases=['Chautal'], similar=['ektaal']),
    dict(id='jhaptaal', name='Jhaptaal', nameHi='झपताल', matras=10, vibhags=[2, 3, 2, 3], marks='X 2 0 3',
         theka='Dhi Na | Dhi Dhi Na | Ti Na | Dhi Dhi Na', instrument='Tabla',
         laya=['Vilambit', 'Madhya'], usedFor=['Khayal', 'Sadra (dhrupad style)', 'Instrumental'],
         description='Vibhags of 2 and 3 matras, khali on the 6th.', aliases=['Jhaptal'], similar=['sooltaal']),
    dict(id='sooltaal', name='Sooltaal', nameHi='सूलताल', matras=10, vibhags=[2, 2, 2, 2, 2], marks='X 0 2 3 0',
         theka='Dha Dha | Din Ta | KiTa Dha | TiTa KaTa | GaDi GaNa', instrument='Pakhawaj',
         laya=['Madhya', 'Drut'], usedFor=['Dhrupad'], description='A 10-matra dhrupad taal in five vibhags of two.', aliases=['Sultal'], similar=['jhaptaal']),
    dict(id='rupak', name='Rupak', nameHi='रूपक', matras=7, vibhags=[3, 2, 2], marks='0 1 2',
         theka='Tin Tin Na | Dhi Na | Dhi Na', instrument='Tabla',
         laya=['Madhya'], usedFor=['Khayal', 'Bhajan', 'Light classical', 'Instrumental'],
         description='Seven matras, 3+2+2. Its sam is khali: the cycle starts on an empty beat (Tin).', aliases=['Rupaktal']),
    dict(id='jhoomra', name='Jhoomra', nameHi='झूमरा', matras=14, vibhags=[3, 4, 3, 4], marks='X 2 0 3',
         theka='Dhin -Dha TiRaKiTa | Dhin Dhin DhaGe TiRaKiTa | Tin -Ta TiRaKiTa | Dhin Dhin DhaGe TiRaKiTa', instrument='Tabla',
         laya=['Vilambit'], usedFor=['Bada khayal'], description='A 14-matra taal for slow khayal.', aliases=['Jhumra'], similar=['deepchandi', 'adachautaal']),
    dict(id='deepchandi', name='Deepchandi', nameHi='दीपचंदी', matras=14, vibhags=[3, 4, 3, 4], marks='X 2 0 3',
         theka='Dha Dhin - | Dha Dha Tin - | Ta Tin - | Dha Dha Dhin -', instrument='Tabla',
         laya=['Madhya'], usedFor=['Thumri', 'Hori', 'Light classical'], description='A lilting 14-matra taal of thumri and hori.', aliases=['Chanchar'], similar=['jhoomra']),
    dict(id='adachautaal', name='Ada Chautaal', nameHi='आड़ा चौताल', matras=14, vibhags=[2, 2, 2, 2, 2, 2, 2], marks='X 2 0 3 0 4 0',
         theka='Dhin TiRaKiTa | Dhi Na | Tu Na | Kat Ta | TiRaKiTa Dhi | Na Dhi | Dhi Na', instrument='Tabla',
         laya=['Vilambit', 'Madhya'], usedFor=['Khayal'], description='Seven vibhags of two matras, with three khali.', aliases=['Ada Chautal'], similar=['jhoomra']),
    dict(id='dhamar', name='Dhamar', nameHi='धमार', matras=14, vibhags=[5, 2, 3, 4], marks='X 2 0 3',
         theka='Ka Dhi Ta Dhi Ta | Dha - | Ga Ti Ta | Ti Ta Ta -', instrument='Pakhawaj',
         laya=['Madhya'], usedFor=['Dhamar (Hori in dhrupad style)'], description='The pakhawaj taal of the dhamar, songs of Holi in dhrupad style; uneven vibhags 5+2+3+4.'),
    dict(id='dadra', name='Dadra', nameHi='दादरा', matras=6, vibhags=[3, 3], marks='X 0',
         theka='Dha Dhi Na | Dha Ti Na', instrument='Tabla',
         laya=['Madhya', 'Drut'], usedFor=['Dadra', 'Ghazal', 'Bhajan', 'Folk', 'Light music'], description='Six matras in two halves: tali, then khali.'),
    dict(id='keherwa', name='Keherwa', nameHi='कहरवा', matras=8, vibhags=[4, 4], marks='X 0',
         theka='Dha Ge Na Ti | Na Ka Dhi Na', instrument='Tabla',
         laya=['Madhya', 'Drut'], usedFor=['Bhajan', 'Ghazal', 'Qawwali', 'Folk', 'Film music'], description='The common eight-matra taal of light and folk music.', aliases=['Kaharwa']),
]

common = {'version': 1, 'reviewed': False, 'source': 'Avartan library — corrections welcome (github.com/dev-sri-org/avartan-site/issues)'}
raags = {'format': 'avartan-raags', **common,
         'about': 'Raags with their thaat, jati, aroh, avroh, vadi, samvadi, nyas, pakad and time. Notes: S r R g G M M# P d D n N (lowercase komal, M# tivra), S\' taar, N, mandra; " | " separates phrases.',
         'raags': RAAGS}
taals = {'format': 'avartan-taals', **common,
         'about': 'Taals with their matras, vibhags, tali (numbers) and khali (0), theka and uses. "id" matches the taal ids of Avartan track files.',
         'taals': TAALS}
for name, data in (('raags.json', raags), ('taals.json', taals)):
    (LIB / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'library/{name}: {len(data["raags" if "raags" in data else "taals"])} entries')
