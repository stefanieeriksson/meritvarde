# tools/build_admissions.py: makes data/admissions.json from Truten's content/admissions/programs.json (UHR's admission statistics).
# and req.json (the entry requirements, Skolverket). Usage: python3 tools/build_admissions.py <Truten's content/admissions>. One row per programme with a BI figure last autumn:
# [name, school, town, the lowest merit rating that got in (0 = every eligible applicant got in), its place in "need"]. need: the requirements as codes, see tools/requirements.py.
import json, os, sys
from requirements import codes
D, R = (json.load(open(os.path.join(sys.argv[1], f))) for f in ('programs.json', 'req.json')); T = D['latest']; out, need, new = [], {}, set()
for p in D['p']:
    v = (p['k'].get(T) or {}).get('BI')
    if v in ('AA', '*'): v = 0
    if not isinstance(v, (int, float)): continue
    r = R['p'].get(p['c']) or {}; q = r.get('q'); c = codes(q, R['t'][r['x']] if r.get('x') is not None else '')
    if c is None: new.add(q[0]); continue
    out.append([p['n'], p['s'], p['o'], v, need.setdefault(c, len(need))])
if new: sys.exit('Read these by hand and put them in BY_HAND in tools/requirements.py:\n' + '\n'.join(sorted(new)))
json.dump({'term': T, 'source': 'UHR, antagningsstatistik, urval 2; behörighet: Skolverket, Susa-navet', 'need': list(need), 'p': out}, open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data/admissions.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
n = [x[3] for x in out if x[3]]; print(len(need), 'kinds of requirements,', len(out), 'programmes,', len(n), 'with a number', min(n), max(n))
