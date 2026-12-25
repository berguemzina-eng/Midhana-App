"""Adds to the squares of tools/mosques.py the mosques that only Overture Maps knows (places, open licences).

OpenStreetMap goes first: what it already has is only given a name if it had none. Can be run again over its own result.
"""
import collections, glob, math, os, re, sys, unicodedata, urllib.request
import duckdb
B = 'overturemaps-us-west-2'
x = urllib.request.urlopen(f'https://{B}.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/', timeout=60).read().decode()
R = sorted(re.findall(r'<Prefix>release/(\d{4}-\d\d-\d\d\.\d+)/</Prefix>', x))[-1]; print('release', R, flush=True)
db = duckdb.connect(); db.execute("install httpfs; load httpfs; set s3_region='us-west-2'; set http_retries=8; set http_timeout=600000; set enable_progress_bar=false")
SAYS = 'mezquita|mosque|mosquée|moschee|moskee|moschea|moské|moske|mesquita|masjid|masyid|musall|musoll|mushol|surau|camii|xhamia|džamija|dzamija|мечеть|джамия|مسجد|جامع|مصلى|মসজিদ|मस्जिद|islamic cent|centro (cultural )?isl[aá]m|comunidad isl[aá]m|comunidad musulm|centre islamique|islamisches|islamitisch'
db.execute(f"""create table t as select names.primary as name, names.common as common, taxonomy.primary as kind, taxonomy.hierarchy as tree, confidence as sure, (bbox.xmin + bbox.xmax) / 2 as lng, (bbox.ymin + bbox.ymax) / 2 as lat,
  addresses[1].freeform as street, addresses[1].locality as town, coalesce(operating_status, '') as status
  from read_parquet('s3://{B}/release/{R}/theme=places/type=place/*') where (taxonomy.primary ilike '%mosque%' or (regexp_matches(lower(names.primary), '{SAYS}') and array_to_string(taxonomy.hierarchy, ' ') similar to '.*(relig|worship).*'))""")
print(db.execute('select kind, tree, status, count(*), avg(sure) from t group by all order by 4 desc limit 25').fetchall(), flush=True)
rows = db.execute("select name, common, sure, lat, lng, street, town, kind from t where name is not null and sure >= 0.5 and status not like '%closed%' order by sure desc").fetchall()
print(len(rows), 'to look at', flush=True)

tidy = lambda s: re.sub(r'\s+', ' ', re.sub('[\u200e\u200f\u202a-\u202e\u2066-\u2069]', '', s or '')).strip()[:80]
arab = lambda s: bool(re.search('[\u0600-\u06ff]', s))
def bare(s): return re.sub(r'[\W_]+', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c)))
NOT = re.compile(r'restaurant|hotel|hostel|apartament|parking|catedral|cathedral|church|iglesia|synagog|sinagoga|temple|gurdwara|school|academy|colegio|shop|store|tienda|hall[aā]l (meat|food)|carnicer|m[eo][zs]quita de c[oó]rdoba', re.I)
G = 300  # hundred-thousandths of a degree: some 300 m
cells, near = collections.defaultdict(list), collections.defaultdict(list)
def put(m): cells[math.floor(m[0] / 1e5), math.floor(m[1] / 1e5)].append(m); near[m[0] // G, m[1] // G].append(m)
for f in glob.glob('mosques/*.txt'):
    for l in open(f):
        a, o, *r = l.rstrip('\n').split('\t'); put([int(a), int(o), *r])
before = sum(map(len, cells.values())); named = extra = 0
for name, common, sure, lat, lng, street, town, kind in rows:
    name = tidy(name)
    if len(bare(name)) < 3 or NOT.search(name): continue
    ar = tidy(next((v for k, v in (common or {}).items() if k.startswith('ar')), '')) if common else ''
    if ar == name or not arab(ar): ar = ''
    a, o = round(lat * 1e5), round(lng * 1e5); w = max(0.2, math.cos(math.radians(lat))); s = math.ceil(1 / w); b = bare(name)
    L = [(math.hypot(m[0] - a, (m[1] - o) * w) * 1.11, m) for i in (-1, 0, 1) for j in range(-s, s + 1) for m in near[a // G + i, o // G + j]]
    # The same place, or the same name a little further: people put the point by hand.
    if any(d < 300 and b in (bare(m[2]), bare(m[3])) for d, m in L): continue
    twin = min((x for x in L if x[0] < 90), key=lambda x: x[0], default=None)
    if twin:
        if not twin[1][2]: twin[1][2], twin[1][3] = name, ar; named += 1
        continue
    put([a, o, name, ar, '، '.join(x for x in (tidy(street), tidy(town)) if x)[:80]]); extra += 1
total = sum(map(len, cells.values())); print(before, 'before,', named, 'got a name,', extra, 'new,', total, 'now', flush=True)
if extra + named > 3 * before: sys.exit('too many to be true')
def script(m):
    """Both scripts in one name: each goes to its place."""
    if not m[3] and arab(m[2]) and re.search('[A-Za-z]{3}', m[2]):
        ar = ' '.join(re.findall('[\u0600-\u06ff]+', m[2])); la = tidy(re.sub(r'[\u0600-\u06ff\s]+', ' ', m[2])).strip(' -–|/,،()')
        if len(ar) > 4 and len(la) > 4: m[2], m[3] = la, ar
    return m
cells = {k: [script(m) for m in l if not re.search('m[eo][zs]quita de c[oó]rdoba', m[2], re.I)] for k, l in cells.items()}
for (a, o), l in cells.items(): open(f'mosques/{a}_{o}.txt', 'w').write(''.join('%d\t%d\t%s\t%s\t%s\n' % tuple(m) for m in sorted(l)))
S = [os.path.getsize(f) for f in glob.glob('mosques/*.txt')]; print(len(S), 'squares', sum(S) // 1000, 'kB, the largest', max(S))
t = open('mosques/README.md').read(); old = re.search(r'Plus (\d+)', t); extra += int(old[1]) if old else 0; t = t.split('\nPlus ')[0]
open('mosques/README.md', 'w').write(t.rstrip('\n') + f'\n\nPlus {extra} that only [Overture Maps](https://overturemaps.org) knows (places, release {R}: Meta, Microsoft, Foursquare and others; CDLA Permissive 2.0 and Apache 2.0), added by `tools/more_mosques.py`.\n')
