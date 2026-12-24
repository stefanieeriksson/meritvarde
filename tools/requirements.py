# tools/requirements.py: turns the schools' texts about entry requirements (Truten's content/admissions/req.json, from Skolverket's Susa-navet) into short codes
# that js/rules.js can compare with a student's courses. Used by tools/build_admissions.py. The codes, with a space between what is needed:
#   En6 Sh1 Ma2 Fy2 ...  subject and level, as in Gy11. Ma3 = 3b or 3c, Ma3c = only 3c. Sh.5, Fy.5 = the first half (1a1, 1b1) is enough
#   Sv3C                 at least C in Svenska 3.     Sp3 Fr3 Ty3 = that language at step 3
#   Nk2|Fy1+Ke1          either Naturkunskap 2, or Fysik 1 and Kemi 1. (Biologi 1 + Fysik 1 + Kemi 1 always replaces Naturkunskap: that rule is in js/rules.js)
#   *                    something that is not a course too: a test, work experience ...
# '' = gymnasieexamen is enough. '?' = we don't know. A text that can't be read for certain has to be in BY_HAND, or the build stops.
import re

SUBJ = [('maf', r'matematik\s*[-–]?\s*fortsättning'), ('ma', r'matematik|mathematics'), ('sh', r'samhällskunskap'), ('nk', r'naturkunskap'), ('hi', r'historia'), ('fy', r'fysik'), ('ke', r'kemi'), ('bi', r'biologi'),
        ('en', r'engelska'), ('sv', r'svenska(?: som andra ?språk)?'), ('id', r'idrott och hälsa'), ('sp', r'spanska'), ('fr', r'franska'), ('ty', r'tyska')]
RX = re.compile('|'.join(f'(?P<{k}>{r})' for k, r in SUBJ))
NAME = dict(ma='Ma', sh='Sh', nk='Nk', hi='Hi', fy='Fy', ke='Ke', bi='Bi', en='En', sv='Sv', id='Id', sp='Sp', fr='Fr', ty='Ty')
ORDER = ['En', 'Ma', 'Sh', 'Hi', 'Nk', 'Bi', 'Fy', 'Ke', 'Id', 'Sp', 'Fr', 'Ty', 'Sv']
FILL = re.compile(r'\b(eller|och|samt|alternativt|antingen|lägst|minst|med|betyget|betyg|i|nivå|gy11|gy25|äldre kurs|motsvarande kunskaper|motsvarande|förutom grundläggande behörighet krävs även|andra behörighetskrav kan gälla för valfria kurser( inom programmet)?|för valfria kurser inom ramen för programmet kan andra behörighetskrav gälla|med undantag för kravet på svenska( för dig med utländska betyg)?|i vart och ett av ämnena krävs lägst betyget e eller godkänd)\b')

def tidy(t):
    t = t.lower().replace('\\', ' ').replace('–', '-').replace('\u00a0', ' ')
    t = re.sub(r'\blal\b', '1a1', t); t = re.sub(r'\blb\b', '1b', t); t = re.sub(r'(naturkunskap|samhällskunskap)(\d)', r'\1 \2', t); t = re.sub(r'\b([123]) ([abc])\b', r'\1\2', t)
    return re.sub(r'\s+', ' ', t).strip()

def level(k, ls):
    n = {l[0] for l in ls}
    if k == 'maf': return 'Ma4' if n == {'2'} else ('Ma3c' if set(ls) == {'1c'} else 'Ma3') if n == {'1'} else None
    if len(n) != 1: return None
    n = n.pop()
    if k == 'ma' and set(ls) == {'3c'}: return 'Ma3c'
    if k in ('sh', 'fy') and n == '1' and ('1a1' in ls or '1b1' in ls) and not {'1a2', '1b2'} & set(ls): return NAME[k] + '.5'
    return NAME[k] + n

def parse(text): # the codes, or None when it is not certain
    t = tidy(text); star = ''
    g = re.search(r'(lägst (?:betyget|betyg) ([cd]) i svenska 3|svenska 3 med lägst betyg ([cd]))( eller svenska som andra ?språk 3)?', t); grade = ''
    if g: grade = 'Sv3' + (g.group(2) or g.group(3)).upper(); t = t.replace(g.group(0), ' ')
    t = re.sub(r'\(med undantag för kravet på svenska[^)]*\) \+|\(eller motsvarande kunskaper\)', ' ', t)
    p = re.search(r'[.,]? ?(dessutom krävs )?(behörighetsprov|godkän[td]a? (antagningsprov|färdighetsprov|arbetsprov\w*)[^,]*)$', t)
    if p: star = ' *'; t = t[:p.start()]
    if 'ersätt' in t or 'poäng' in t: return None
    ms = list(RX.finditer(t)); old, new, rest = {}, {}, t[:ms[0].start()] if ms else t; seq = []
    for i, m in enumerate(ms):
        k = m.lastgroup; part = t[m.end():ms[i + 1].start() if i + 1 < len(ms) else len(t)]
        ls = re.findall(r'\b\d(?:[abc]\d?)?\b', part); rest += ' ' + re.sub(r'\b\d(?:[abc]\d?)?\b|(?<=eller )[a-e]\b', ' ', part)
        c = level(k, ls) if ls else None
        if not c:
            nx = ms[i + 1].lastgroup if i + 1 < len(ms) else ''
            if ls or nx != k: return None
            continue
        is25 = 'nivå' in part or k == 'maf'
        if k == 'en' and is25: c = {'En1': 'En5', 'En2': 'En6', 'En3': 'En7'}[c]
        side = new if is25 else old; s = c[:2]
        if s in side and side[s] != c:
            a, b = side[s], c # "nivå 1b eller Samhällskunskap nivå 1a1 + 1a2", "3b eller Matematik 3c"
            if {a, b} == {s + '1', s + '.5'}: c = s + '1'
            elif {a, b} == {'Ma3', 'Ma3c'}: c = 'Ma3'
            else: return None
        side[s] = c; seq.append((s, is25, 'eller' in re.sub(r'\([^)]*\)', '', part)[-9:]))
    for a, b in zip(seq, seq[1:]): # "Naturkunskap 2 eller Kemi 1" is a choice; "... Engelska 6 eller Matematik nivå 2" is the same thing in Gy25's words
        if a[2] and a[0] != b[0] and a[1] == b[1]: return None
    if old and new:
        for s in new:
            if s in old and old[s] != new[s] and {old[s], new[s]} not in ({s + '1', s + '.5'}, {'Ma3', 'Ma3c'}): return None
        if set(old) != set(new): return None
    got = dict(new); got.update(old)
    left = re.sub(r'[\s.,;:+()\-/]', '', FILL.sub(' ', rest))
    if left or (not got and not grade and not star): return None
    if grade: got['Sv'] = grade
    return ' '.join(sorted(got.values(), key=lambda c: ORDER.index(c[:2]))) + star

# Read by hand on 24 Dec 2026: how the text starts, and the codes. When the texts change, the build says which ones are new.
BY_HAND = {
    '(eller motsvarande kunskaper)': '', 'För vissa valfria eller valbara': '', 'Skogskandidatprogrammet har möjlighet': '',
    'För vidare information': '?', 'Utbildningsbevis för Fartygsbefäl': '?', 'Högskolestudier om sammanlagt 90': '?', '400 poäng i ämnet specialidrott': '?', 'A) särskild behörighet': '?', 'Kvalificerade och relevanta': '?',
    'Engelska 6, Samhällskunskap 1, lägst betyget C i Svenska 3, kurser beroende': '?', 'Fysik nivå 2, Kemi nivå 1, Matematik fortsättning nivå 1c eller Fysik 2, Kemi 1, Matematik 3c. 120 hp': '?', '(med undantag för kravet på svenska) + Engelska 6, Matematik 2, Naturkunskap 2, Samhällskunskap 1, 20 credits': '?',
    'Matematik 2, Naturkunskap 2\\, Samhällskunskap 1b eller 1a1. ': 'Ma2 Sh.5 Nk2', 'Matematik 2, Naturkunskap 2\\, Samhällskunskap 1b eller 1a1 ': 'Ma2 Sh.5 Nk2 *', 'Matematik 3b eller 3c, Naturkunskap 2\\, Samhällskunskap 1': 'Ma3 Sh1 Nk2',
    'Matematik 3b eller 3c, Naturkunskap 2, Samhällskunskap 1, Engelska 6. Naturkunskap 2 kan ersättas av Kemi 1 och Fysik 1': 'En6 Ma3 Sh1 Nk2|Fy1+Ke1', 'Matematik fortsättning nivå 1b eller Matematik fortsättning nivå 1c, Samhällskunskap nivå 1b eller Samhällskunskap nivå 1a2, Naturkunskap nivå 2. ': 'Ma3 Sh1 Nk2|Fy1+Ke1',
    'Matematik fortsättning nivå 1c, Fysik nivå 1b eller Fysik nivå 1a2, Kemi nivå 1, ': 'Ma3c Nk2|Fy1+Ke1', 'Matematik 3b (eller Matematik 3c) och Naturkunskap 2. ': 'Ma3 Nk2|Fy1+Ke1', 'Engelska 6, Matematik 3b eller 3c, Samhällskunskap 1, Naturkunskap 2 eller Fysik 1': 'En6 Ma3 Sh1 Nk2|Fy1+Ke1',
    'Engelska 6, Samhällskunskap 1, Matematik 3b eller 3c, Naturkunskap 2 eller Fysik 1': 'En6 Ma3 Sh1 Nk2|Fy1+Ke1 Sv3C', 'Engelska 6, Idrott och hälsa 1, Matematik 2, Naturkunskap 1b eller Fysik 1a': 'En6 Ma2 Sh1 Nk1|Fy1+Ke1 Id1',
    'Engelska 6, Samhällskunskap 1, lägst betyget C i Svenska 3, Idrott och hälsa 1, Matematik 2, Naturkunskap 1 eller Bi 1': 'En6 Ma2 Sh1 Nk1 Id1 Sv3C', 'Idrott och hälsa 1, Matematik 2, Naturkunskap 2, Samhällskunskap 1': 'Ma2 Sh1 Nk2 Id1',
    'Matematik 2 och Naturkunskap 2. Naturkunskap 2 kan ersättas av Biologi 1': 'Ma2 Nk2', 'Grundläggande och särskild behörighet kan uppnås': 'Ma2 Sh1 Nk2', '(med undantag från kravet på svenska för dig med utländska betyg) och - Matematik 2a': 'En6 Ma2 Sh1 Nk2',
    'Matematik 2, Naturkunskap 2 eller Biologi 1 och Kemi 1 (eller': 'Ma2 Nk2|Bi1+Ke1', 'Matematik 2, Naturkunskap 2 eller Biologi 1 och Kemi 1, Engelska 6': 'En6 Ma2 Nk2|Bi1+Ke1', 'Matematik 3b eller 3c, Naturkunskap 2 eller Biologi 1 och Kemi 1, Engelska 6': 'En6 Ma3 Nk2|Bi1+Ke1',
    'Matematik 3b eller 3c, Naturkunskap 2 eller Kemi 1': 'Ma3 Nk2|Ke1', 'Kemi 1 eller Naturkunskap 1, Matematik 2': 'Ma2 Ke1|Nk1', 'Fysik 2, Kemi 1 eller Naturkunskap 2, Matematik 3c': 'Ma3c Fy2 Ke1|Nk2',
    'Matematik 2, Samhällskunskap 1, Naturkunskap 2 eller Kemi 1, Biologi 1, Fysik 1a eller Fysik 1b1': 'Ma2 Sh1 Nk2|Bi1+Fy.5+Ke1', 'Biologi 1, Fysik 1, Kemi 1, Matematik 4, eller Biologi 2': 'Ma4 Bi1+Fy1+Ke1|Bi2+Fy2|Bi2+Ke2|Fy2+Ke2',
    'Matematik 2 och Fysik 1a eller Fysik 1b1. ': 'Ma2 Fy.5|Nk2', 'Fysik 1a eller Fysik 1b1 och Matematik 2. ': 'Ma2 Fy.5|Nk2', 'Matematik 3b eller 3c, Fysik 1a eller Fysik 1b1 eller Energiteknik 1': 'En6 Ma3 Fy.5', 'Matematik 3b eller 3c, Fysik 1a eller Fysik 1b1 eller Naturkunskap 2': 'En6 Ma3 Fy.5|Nk2',
    'Matematik 4 eller E, Fysik 2 och Kemi 1 eller Matematik - fortsättning': 'Ma4 Fy2 Ke1', 'Fysik 2, Matematik 4 och Kemi 1, och. ': 'Ma4 Fy2 Ke1', 'Biologi 2 eller nivå 2, Kemi 2 eller nivå 2, Matematik 4': 'Ma4 Bi2 Ke2', 'Biologi 2, Fysik 2, Kemi 2, Matematik 4 eller Biologi nivå 2': 'Ma4 Bi2 Fy2 Ke2',
    'Franska 3 eller Franska': 'Fr3', 'Spanska 3 eller Spanska': 'Sp3', 'Tyska 3 eller Tyska': 'Ty3', 'Engelska 6 eller Engelska nivå 2 + Samhällskunskap 1': 'En6 Sh1', 'Engelska 6 eller nivå 2, Matematik 2 eller nivå 2a': 'En6 Ma2 Sh1',
    'Matematik 2 och Samhällskunskap 1 och Engelska 6. De studenter': 'En6 Ma2 Sh1', 'Matematik 2 eller nivå 2a eller 2b eller 2c, Samhällskunskap 1 eller nivå 1b eller 1a1+1a2. Dessutom krävs ett års': 'Ma2 Sh1 *', 'Naturkunskap 1, Samhällskunskap 1, 3 års dokumenterad': 'Sh1 Nk1 *',
    'Lägst C i matematik 3b eller 3c, svenska 3': 'En6 Ma3 Sh1 Hi1 La3 Sv3C *', 'Mathematics 3b or 3c, Motivation letter': 'Ma3 *', 'Mycket god förmåga att uttrycka sig i skrift': '*', 'Engelska B. Dessutom krävs mycket god förmåga': 'En6 *',
    'Engelska 6, Samhällskunskap 1, lägst betyget C i Svenska 3. Godkänt': 'En6 Sh1 Sv3C *', 'Engelska 6, Samhällskunskap 1, lägst betyget C i Svenska 3, Matematik 2, Samhällskunskap 2': 'En6 Ma2 Sh2 Sv3C', 'Matematik nivå 2a eller nivå 2b eller nivå 2c, Samhällskunskap nivå 1b eller nivå 1a2, Svenska nivå 3': 'En6 Ma2 Sh1 Sv3C',
    'För att antas till programmet krävs': 'Sh1 Hi1', 'För att antas till kandidatprogrammet krävs': 'Sh1 Hi1', 'Engelska, nivå 2, Matematik - fortsättning, nivå 1b eller Matematik - fortsättning, nivå 1c, Naturkunskap 2': 'En6 Ma3 Sh1 Nk2',
    'Engelska, nivå 2, Historia, nivå 1b eller Historia, nivå 1a1 + 1a2, Samhällskunskap, nivå 1b eller Samhällskunskap, nivå 1a1 + Samhällskunskap 1a2 Eller Engelska 6, Historia 1': 'En6 Sh1 Hi1', 'Engelska, nivå 2, Historia, nivå 1b eller Historia, nivå 1a1 + 1a2, Samhällskunskap, nivå 1b eller Samhällskunskap, nivå 1a1 + Samhällskunskap 1a2 eller Engelska 6, Samhällskunskap 1b': 'En6 Sh1',
}
# What the short text leaves out: [in the school's own text, the code, what it becomes]
ALSO = [('uppfylls även med: Kemi 1, Fysik 1a', 'Nk1', 'Nk1|Fy1+Ke1'), ('Naturkunskap kan ersättas av Biologi 1/nivå 1 och Kemi 1', 'Nk2', 'Nk2|Bi1+Ke1'), ('Fysik kan ersättas med ett av alternativen Fartygsbefäl', 'Fy1', 'Fy.5|Nk2')]
def codes(q, raw=''): # q: the short text in a list, raw: the school's own
    if q is None: return '?'
    if not q: return ''
    c = parse(q[0])
    if c is None: # the longest beginning that fits
        k = max((k for k in BY_HAND if q[0].startswith(k)), key=len, default=None); c = BY_HAND[k] if k else None
    for has, a, b in ALSO:
        if c and has.lower() in raw.lower(): c = ' '.join(b if x == a else x for x in c.split(' '))
    return c
