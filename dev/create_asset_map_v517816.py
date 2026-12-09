#!/usr/bin/env python3
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
files={p.stem.lower():p.name for p in sorted(ROOT.iterdir()) if p.is_file() and p.suffix.lower() in ['.png','.jpg','.jpeg','.webp']}
cards={str(i):files.get(f'card{i:02}') for i in range(1,64)}
assert all(cards.values()),'missing card image'
covers={str(i):files.get(f'cardmain{i:02}') for i in range(1,11)}
assert all(covers.values()),'missing cover'
other={stem:files[stem] for stem in ['cardsign','icon','cans'] if stem in files}
other['function']=next((p.name for p in ROOT.glob('function.*') if p.suffix.lower() in ('.png','.jpg','.webp')),None)
sounds={}
for f in sorted((ROOT/'assets/sounds').iterdir()):
 if f.suffix.lower() in ('.mp3','.wav','.m4a','.ogg','.flac'):
  sounds.setdefault(f.stem,[]).append('assets/sounds/'+f.name)
mp={'version':'5.17.8.16','cards':cards,'covers':covers,'other':other,'sounds':sounds}
(ROOT/'src/asset-map.js').write_text('/* Generated from real image/sound files. Do not hand-edit; use dev/create_asset_map_v517816.py. */\nwindow.__catAssetMap='+json.dumps(mp,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print('asset map',len(cards),'cards',len(covers),'covers',len(sounds),'sound stems')
