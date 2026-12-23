# tools/build_admissions.py: makes data/admissions.json from Truten's content/admissions/programs.json (UHR's admission statistics).
# Usage: python3 tools/build_admissions.py <programs.json>. One row per programme with a BI figure last autumn:
# [name, school, town, the lowest merit rating that got in; 0 = every eligible applicant got in].
import json, os, sys
D = json.load(open(sys.argv[1])); T = D['latest']; out = []
for p in D['p']:
    v = (p['k'].get(T) or {}).get('BI')
    if v in ('AA', '*'): v = 0
    if isinstance(v, (int, float)): out.append([p['n'], p['s'], p['o'], v])
json.dump({'term': T, 'source': 'UHR, antagningsstatistik, urval 2', 'p': out}, open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data/admissions.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
n = [x[3] for x in out if x[3]]; print(len(out), 'programmes,', len(n), 'with a number', min(n), max(n))
