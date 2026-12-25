"""Takes the mosques of the world from OpenStreetMap, once, and leaves them in small squares of one degree.

The app reads only the square it is in, from this page, and never troubles the servers of the map.
Each line: latitude and longitude in hundred-thousandths of a degree, name, Arabic name if different, street or town.
"""
import collections, math, os, re, shutil, sys, time, urllib.parse, urllib.request

SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
AGENT = 'Midhana mosque app, one-off extract (https://github.com/berguemzina-eng/Midhana-App)'
# South, west, north, east.
BOXES = [(-60, -180, 85, -30), (-60, -30, 20, 30), (20, -30, 32, 30), (32, -30, 37.5, 30), (37.5, -30, 85, 25), (37.5, 25, 85, 33), (20, 30, 37.5, 45), (37.5, 33, 85, 60),
         (-60, 30, 20, 60), (20, 45, 37.5, 60), (-60, 60, 20, 95), (20, 60, 85, 80), (20, 80, 85, 180), (-60, 95, 20, 107), (-60, 107, 20, 110.5), (-60, 110.5, 20, 180)]
Q = '''[out:csv(::type,::id,::lat,::lon,name,"name:ar","name:en","addr:street","addr:city";false;"\t")][timeout:600][maxsize:1073741824][bbox:%s];
nwr[amenity=place_of_worship][religion=muslim];out center;'''

def ask(box):
    data = urllib.parse.urlencode({'data': Q % ','.join(map(str, box))}).encode()
    for n in range(8):
        try:
            r = urllib.request.Request(SERVERS[n % 2], data, {'User-Agent': AGENT})
            t = urllib.request.urlopen(r, timeout=700).read().decode()
            if '<html' in t[:300] or 'runtime error' in t[-600:]: raise OSError(t[-300:])
            return t
        except OSError as e:
            print('  again:', SERVERS[n % 2], str(e)[:200], flush=True); time.sleep(30 * (n + 1))
    sys.exit('the map does not answer')

tidy = lambda s: re.sub(r'\s+', ' ', re.sub('[\u200e\u200f\u202a-\u202e\u2066-\u2069]', '', s)).strip()[:80]
arab = lambda s: bool(re.search('[\u0600-\u06ff]', s))
seen, cells = set(), collections.defaultdict(list)
for b in BOXES:
    t = ask(b); k = 0
    for line in t.splitlines():
        f = line.split('\t')
        if len(f) != 9 or not f[2] or (f[0], f[1]) in seen: continue
        seen.add((f[0], f[1])); k += 1
        lat, lng = float(f[2]), float(f[3]); name, ar, en, street, town = map(tidy, f[4:])
        name = name or ar or en
        if ar == name: ar = ''
        cells[math.floor(lat), math.floor(lng)].append((round(lat * 1e5), round(lng * 1e5), name, ar, '، '.join(x for x in (street, town) if x)[:80]))
    print(b, k, flush=True); time.sleep(20)

total = named = 0
shutil.rmtree('mosques', ignore_errors=True); os.mkdir('mosques')
for (a, o), l in cells.items():
    out = []; near = collections.defaultdict(list)
    # Those with a name first: the same mosque is often there twice, as a point and as a building.
    for m in sorted(l, key=lambda m: (not m[2], m)):
        g = (m[0] // 60, m[1] // 60)
        twin = any(abs(x[0] - m[0]) < 60 and abs(x[1] - m[1]) < 60 and (not m[2] or x[2] == m[2]) for i in (-1, 0, 1) for j in (-1, 0, 1) for x in near[g[0] + i, g[1] + j])
        if twin: continue
        near[g].append(m); out.append(m)
    total += len(out); named += sum(1 for m in out if m[2])
    open(f'mosques/{a}_{o}.txt', 'w').write(''.join('%d\t%d\t%s\t%s\t%s\n' % m for m in sorted(out)))
if total < 150000: sys.exit(f'only {total}')
S = sorted((os.path.getsize('mosques/' + f), f) for f in os.listdir('mosques'))
print(total, 'mosques,', named, 'with a name,', len(S), 'squares,', sum(s for s, _ in S) // 1000, 'kB, the largest', S[-5:])
open('mosques/README.md', 'w').write(f'''# مساجد العالم

{total} mosques, taken from [OpenStreetMap](https://www.openstreetmap.org/copyright) on {time.strftime('%Y-%m-%d')}.
© OpenStreetMap contributors. This data is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
Made by `tools/mosques.py`. Each file is a square of one degree, named by the latitude and longitude of its corner.
''')
