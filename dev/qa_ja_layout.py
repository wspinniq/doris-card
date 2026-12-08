"""No-network Japanese narrow-layout smoke test using the production CSS and long Japanese samples.
This does NOT exercise the full game or real Safari/IndexedDB.
"""
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re,json
r=Path(__file__).resolve().parents[1]
html=(r/'index.html').read_text()
styles='\n'.join(tag.get_text() for tag in BeautifulSoup(html,'html.parser').find_all('style'))
i18n=(r/'locales/i18n.js').read_text()
a=re.search(r'jaLayout\.textContent=`([^`]+)`;',i18n)
assert a
styles+='\n'+a.group(1)
long='（猫さんのお手紙）'+('今日は急がず、自分の気持ちを大切にしてね。約束の言葉を選び直してもいいんだよ。'*8)
page=f'<html lang="ja"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{{box-sizing:border-box}}body{{margin:0;overflow-x:hidden;padding:8px}}{styles}</style></head><body><div style="max-width:760px;margin:auto"><div class="catmail-shell" style="width:100%;padding:10px"><div class="catmail-body"><div class="catmail-letter" style="padding:10px">{long}</div></div><div class="catmail-row" style="width:100%;padding:6px">{long[:120]}</div></div><div class="mailbox-page" style="width:100%"><div class="mailbox-categories"><button class="mailbox-kind"><span class="mailbox-kind-text"><strong>開発者へのお手紙と遊んだ感想を伝える</strong><small>{long[:75]}</small></span></button></div></div><div class="guide-panel" style="width:100%;padding:10px">{long[:200]}</div><div class="reading-card" style="width:100%;padding:10px">{long}</div></div></body></html>'
res=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'])
 for width in (320,375,390,768):
  t=b.new_page(viewport={'width':width,'height':750},device_scale_factor=1)
  t.set_content(page,wait_until='load')
  check=t.evaluate('''() => ({viewport:innerWidth,root:document.documentElement.scrollWidth,body:document.body.scrollWidth,letter:document.querySelector('.catmail-letter').scrollWidth,container:document.querySelector('.catmail-letter').clientWidth})''')
  ok=check['root']<=width+1 and check['body']<=width+1 and check['letter']<=check['container']+1
  print('PASS' if ok else 'FAIL',check);res.append(dict(check,pass_=ok));t.close()
 b.close()
(r/'dev/qa_ja_layout_results.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
assert all(x['pass_'] for x in res)
