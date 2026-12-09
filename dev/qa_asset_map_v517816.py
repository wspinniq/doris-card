#!/usr/bin/env python3
"""Prevent broken case-sensitive image paths and accidental fallback-404 loops."""
import json,re,sys,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
s=(ROOT/'src/asset-map.js').read_text(encoding='utf8')
m=json.loads(s[s.index('window.__catAssetMap=')+len('window.__catAssetMap='):].strip().rstrip(';'))
check=[]
def t(name,v):check.append((name,bool(v)));print(('PASS' if v else 'FAIL'),name)
t('all 63 case-sensitive cards exist',all((ROOT/m['cards'][str(i)]).is_file() for i in range(1,64)))
t('ten main covers exist',all((ROOT/m['covers'][str(i)]).is_file() for i in range(1,11)))
t('all cataloged sound sources exist',all((ROOT/v).is_file() for vv in m['sounds'].values() for v in vv))
t('all card stems exactly mapped',all((pathlib.Path(m['cards'][str(i)]).stem.lower()==f'card{i:02}') for i in range(1,64)))
t('all offline asset paths exist',all((ROOT/p[2:]).is_file() for group in ('cards','covers','extra') for p in json.loads((ROOT/'assets/offline-assets.json').read_text())[group]))
t('image map and offline pack cover identical images',set('./'+v for v in m['cards'].values())==set(json.loads((ROOT/'assets/offline-assets.json').read_text())['cards']))
sw=(ROOT/'sw.js').read_text(encoding='utf8')
core=sw.split('const ESSENTIAL=')[1].split('];')[0];paths=re.findall(r"'\./[^']+'",core)
t('all essential service-worker cache URLs exist',all((ROOT/x[3:-1]).exists() or x=="'./'" for x in paths))
t('SW does not eagerly cache every card image',len(paths)<45 and 'card63' not in core)
t('all 31 sound stems registered',len(m['sounds'])==31)
t('known optional missing function icon never probes',m['other'].get('function') is None)
print('RESULT',sum(ok for _,ok in check),'/',len(check))
sys.exit(0 if all(ok for _,ok in check) else 1)
