# tools/build_programs.py: makes pages/programs.json, the figures behind the programme pages (/juristprogrammet ...), from Truten's data.
# Usage: python3 tools/build_programs.py <syv/content/admissions>. Which pages there are, and the words on them, is in pages/programs-text.json.
# rows: [programme, school, town, merit rating last autumn, the autumn before, högskoleprovet]; 0 = every eligible applicant got in, null = no figure.
import collections, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = json.load(open(os.path.join(sys.argv[1], 'programs.json'))); R = json.load(open(os.path.join(sys.argv[1], 'req.json')))['p']
T, B = D['terms'][-1], D['terms'][-2]; out = {}
val = lambda p, t, g: (lambda v: 0 if v in ('AA', '*') else v)((p['k'].get(t) or {}).get(g))
for x in json.load(open(os.path.join(ROOT, 'pages/programs-text.json'))):
    P = [p for p in D['p'] if re.search(x['match'], p['n'], re.I) and val(p, T, 'BI') is not None]
    rows = sorted(([p['n'], p['s'], p['o'], val(p, T, 'BI'), val(p, B, 'BI'), val(p, T, 'HP')] for p in P), key=lambda r: (-r[3], r[1]))
    hist = {t[2:]: [min(v), max(v)] for t in D['terms'] for v in [[val(p, t, 'BI') for p in D['p'] if re.search(x['match'], p['n'], re.I) and val(p, t, 'BI') is not None]] if v}
    req = collections.Counter(q for p in P for q in (R.get(p['c']) or {}).get('q', [])[:1] if 'nivå' not in q and 'ntingen' not in q)
    out[x['address']] = {'rows': rows, 'hist': hist, 'req': req.most_common(1)[0][0] if req else '', 'same': len(req) == 1}
    print(x['address'], len(rows), rows[-1][3], rows[0][3], '|', out[x['address']]['req'], '|', len(req))
json.dump({'term': T, 'source': 'UHR, antagningsstatistik, urval 2; behörighet: Skolverket, Susa-navet', 'p': out}, open(os.path.join(ROOT, 'pages/programs.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
