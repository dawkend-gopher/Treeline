"""Build Treeline's bundled temperature normals from NOAA's 1991-2020 U.S. Climate Normals
(public domain, NOAA NCEI). Runs on GitHub Actions (see .github/workflows/normals.yml).
Output: data/normals/<lat>_<lon>.json tiles (2-degree squares). Each tile is a list of
[lat, lon, [12 monthly normal high temperatures, °F]] for stations that report them."""
import csv, io, json, os, re, sys, tarfile, urllib.request, collections
BASE = 'https://www.ncei.noaa.gov/data/normals-monthly/1991-2020/archive/'
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'Treeline normals build (github.com/dawkend-gopher/Treeline)'}), timeout=600)
listing = get(BASE).read().decode('utf-8', 'replace')
names = sorted(set(re.findall(r'href="([^"]+\.tar\.gz)"', listing)))
print('archive files:', names)
pick = [n for n in names if 'multivariate' in n and 'station' in n] or [n for n in names if 'station' in n]
if not pick: sys.exit('No by-station archive found')
url = BASE + pick[-1]; print('downloading', url)
tmp = '/tmp/normals.tar.gz'
with get(url) as r, open(tmp, 'wb') as f:
    while True:
        b = r.read(1 << 20)
        if not b: break
        f.write(b)
print('size MB', os.path.getsize(tmp) // 1e6)
tiles = collections.defaultdict(list); shown = False; n_ok = 0; n_all = 0
with tarfile.open(tmp) as tf:
    for m in tf:
        if not m.isfile() or not m.name.endswith('.csv'): continue
        n_all += 1
        rows = list(csv.DictReader(io.TextIOWrapper(tf.extractfile(m), encoding='utf-8', errors='replace')))
        if not rows: continue
        if not shown: print('columns:', list(rows[0].keys())[:40]); shown = True
        col = next((k for k in rows[0] if k.strip().upper() == 'MLY-TMAX-NORMAL'), None)
        if not col: continue
        vals = {}
        for r in rows:
            mo = r.get('month') or r.get('MONTH') or (r.get('DATE') or '')[-2:]
            try: vals[int(mo)] = float(r[col])
            except (ValueError, TypeError): pass
        if len(vals) != 12 or any(v < -60 or v > 130 for v in vals.values()): continue
        try: lat = float(rows[0].get('LATITUDE')); lon = float(rows[0].get('LONGITUDE'))
        except (ValueError, TypeError): continue
        tiles[(int(lat // 2) * 2, int(lon // 2) * 2)].append([round(lat, 3), round(lon, 3), [round(vals[i], 1) for i in range(1, 13)]])
        n_ok += 1
print(f'stations with normal highs: {n_ok} of {n_all} files; tiles: {len(tiles)}')
if n_ok < 1000: sys.exit('Too few stations; check the column names above')
os.makedirs('data/normals', exist_ok=True)
for (a, o), st in tiles.items():
    with open(f'data/normals/{a}_{o}.json', 'w') as f: json.dump(st, f, separators=(',', ':'))
with open('data/normals/README.md', 'w') as f:
    f.write('Monthly normal daily-high temperatures (°F), 1991-2020 U.S. Climate Normals, NOAA National Centers for Environmental Information. Public domain. Built by tools/build_normals.py from ' + url + '\n')
