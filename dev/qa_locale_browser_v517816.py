#!/usr/bin/env python3
"""V5.17.8.16 multilingual real-click QA; built-in CJK text-node scan.

Prerequisites: python -m pip install playwright; python -m playwright install chromium
Run: python3 dev/qa_locale_browser_v517815.py
The test uses an offline local URL interceptor; never submits mail or modifies a real user save.
"""
import json,re,sys,mimetypes,os,time
from pathlib import Path
from urllib.parse import urlparse,unquote
from collections import Counter
try:
 from playwright.sync_api import sync_playwright
except ImportError:
 print('Missing playwright: python -m pip install playwright && python -m playwright install chromium',file=sys.stderr)
 raise
ROOT=Path(__file__).resolve().parents[1]
REPORT=ROOT/'dev/qa_locale_browser_v517816.json'
SRC=ROOT/'index.html'
# In the sandbox Chromium navigation is blocked; DOM is loaded from the real
# index.html and its assets are served from local files under the original URL.
HTML=SRC.read_text(encoding='utf-8').replace('<head>','<head><base href="https://cat.local/">',1)
LANGS={'en':'en-US','ja':'ja-JP','ko':'ko-KR'}
LEGACY=json.loads((ROOT/'locales/legacy_ui_map.json').read_text(encoding='utf-8'))['map']
SRC_STABLE=json.loads((ROOT/'locales/zh-TW/ui_stable.json').read_text(encoding='utf-8'))['entries']
SRC_COMMON=json.loads((ROOT/'locales/zh-TW/common.json').read_text(encoding='utf-8'))['entries']
SRC_SYSTEM=json.loads((ROOT/'locales/zh-TW/system.json').read_text(encoding='utf-8'))['namespaces']

def flatten(obj):
 if isinstance(obj,dict):
  for v in obj.values():yield from flatten(v)
 elif isinstance(obj,list):
  for v in obj:yield from flatten(v)
 elif isinstance(obj,str):yield obj

# Japanese uses Kanji naturally: forbid *untranslated source phrases*, not all Han glyphs.
source_phrases={v.strip() for v in flatten(SRC_STABLE) if len(v.strip())>=3 and re.search('[\u3400-\u9fff]',v)}
source_phrases|={v.strip() for v in SRC_COMMON if len(v.strip())>=3 and re.search('[\u3400-\u9fff]',v)}
source_phrases|={v.strip() for items in LEGACY.values() for v in items if len(v.strip())>=3 and re.search('[\u3400-\u9fff]',v)}
source_phrases|={v.strip() for v in flatten(SRC_SYSTEM) if len(v.strip())>=3 and re.search('[\u3400-\u9fff]',v)}
source_phrases|={'星光紀念冊'}
ja_catalog=set()
for name in ('common.json','ui_stable.json','ui.json','system.json','mailbox_ui.json','labels.json','cards.json','reading.json'):
 p=ROOT/'locales/ja'/name
 if p.is_file():
  obj=json.loads(p.read_text(encoding='utf-8'))
  # translations are values, not keys
  if name=='ui.json':ja_catalog.update(flatten(obj.get('sections',{})))
  elif name in ('common.json','ui_stable.json','mailbox_ui.json'):ja_catalog.update(flatten(obj.get('entries',{})))
  elif name=='system.json':ja_catalog.update(flatten(obj.get('namespaces',{})))
  elif name=='labels.json':ja_catalog.update(flatten(obj.get('labels',{})))
  elif name=='reading.json':ja_catalog.update(flatten(obj.get('banks',{})))
  elif name=='cards.json':ja_catalog.update(flatten(obj.get('cards',{})))

results=[];console_errors=[];nonblocking=[]
def test(lang,screen,name,condition,details=''):
 record={'lang':lang,'screen':screen,'name':name,'pass':bool(condition),'details':str(details)[:500]}
 results.append(record)
 print(('PASS' if condition else 'FAIL'),lang,screen,name,str(details)[:70],flush=True)

def visible_texts(page):
 # Read ONLY painted text from the current page, not offscreen hidden templates,
 # input values, source code, stored user letters or inactive dropdown options.
 return page.evaluate(r'''() => {
  const root=document.querySelector('#app')||document.body;
  const skip='script,style,noscript,option,[hidden],[aria-hidden="true"],.mood-content,[data-user-content],[contenteditable],.catmail-letter p,.catmail-preview';
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;const rows=[];
  while(node=walk.nextNode()){
   const v=(node.nodeValue||'').trim();if(!v)continue;
   const el=node.parentElement;if(!el||el.closest(skip))continue;
   if(!el.closest('#app,.catmail-overlay,.catcontact-overlay,.modal-overlay,.catbackup-overlay,.cat-backup-panel,#star-root'))continue;
   let e=el,hidden=false;while(e&&e!==document.body){const cs=getComputedStyle(e);if(e.hidden||cs.display==='none'||cs.visibility==='hidden'){hidden=true;break;}e=e.parentElement;}
   if(hidden||!el.getClientRects().length)continue;
   rows.push({text:v.slice(0,420),tag:el.tagName.toLowerCase(),className:typeof el.className==='string'?el.className.slice(0,80):''});
  }
  return rows;
 }''')

def residual(lang,texts):
 hits=[]
 for item in texts:
  s=item['text']
  if lang!='ja':
   if re.search('[\u3400-\u9fff]',s):hits.append(item)
   continue
  # Japanese often uses the same Kanji as Chinese; only flag Chinese original phrases
  # whose entire phrase has no valid translation with identical target text.
  if s in source_phrases and s not in ja_catalog:hits.append(item)
  else:
   for fragment in source_phrases:
    if len(fragment)>=5 and fragment not in ja_catalog and fragment in s:
     hits.append(item);break
 return hits

def wait(page,fn,timeout=14000):page.wait_for_function(fn,timeout=timeout)

def set_language(page,lang):
 page.evaluate('(lang)=>__catI18n.set(lang)',lang)
 wait(page,'(lang)=>document.documentElement.lang===lang',timeout=5000) if False else None
 assert page.evaluate('window.__catI18n.current')==lang

def snapshot(page,lang,screen):
 texts=visible_texts(page);bad=residual(lang,texts)
 test(lang,screen,'visible Chinese residue scan',not bad,[x['text'] for x in bad[:5]])
 # Explicit runtime fallback tripwire, installed after every page is ready.
 miss=page.evaluate('window.__localeQA_misses||[]')
 test(lang,screen,'missing localized UI key at runtime',not miss,miss[:4])
 return texts

with sync_playwright() as play:
 executable='/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None
 launch={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 if executable:launch['executable_path']=executable
 browser=play.chromium.launch(**launch)
 for lang,browser_locale in LANGS.items():
  context=browser.new_context(viewport={'width':390,'height':844},locale=browser_locale,service_workers='block',reduced_motion='reduce')
  page=context.new_page()
  js_errors=[];missing_assets=[]
  page.on('pageerror',lambda e:js_errors.append(str(e)))
  def serve(route):
   path=unquote(urlparse(route.request.url).path).lstrip('/')
   f=ROOT/path
   if f.is_dir():f=f/'index.html'
   if not f.is_file():
    missing_assets.append(path)
    return route.fulfill(status=404,body='missing',headers={'Access-Control-Allow-Origin':'*'})
   return route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
  page.route('https://cat.local/**',serve)
  screen='startup'
  try:
   page.set_content(HTML,wait_until='domcontentloaded',timeout=30000)
   wait(page,"document.documentElement.dataset.catContentReady==='true' && !!window.__catOracleQA")
   
   page.wait_for_function('window.__catI18n.info().loaded',timeout=20000)
   set_language(page,lang)
   # Hook the public localization API, so UI lookups returning null are CI failures.
   page.evaluate('''() => {
    window.__localeQA_misses=[];const a=window.__catI18n,orig=a.uiValue.bind(a);
    a.uiValue=(section,key)=>{const v=orig(section,key);if((v===null||v===undefined) && a.current!=='zh-TW')window.__localeQA_misses.push(section+'/'+key);return v};
   }''')
   page.evaluate('window.render()')
   test(lang,'startup','correct active language',page.evaluate('window.__catI18n.current')==lang)
   test(lang,'startup','version V5.17.8.16',page.evaluate('window.CatRelease.version')=='V5.17.8.16')
   screen='home'; snapshot(page,lang,screen)

   screen='menu';page.locator('#home-function-toggle').click();page.locator('#home-function-menu').wait_for(state='visible',timeout=7000)
   star_name=page.locator('#home-function-menu .function-menu-item[data-feature="stars"]').inner_text().strip()
   exact={'en':'Starlight Keepsakes','ja':'星明かりの記念アルバム','ko':'별빛 기념첩'}[lang]
   test(lang,screen,'starlight menu title localized',exact in star_name,repr(star_name))
   snapshot(page,lang,screen)

   screen='settings';page.locator('#home-function-menu .function-menu-item[data-feature="settings"]').click();
   wait(page,"window.__catOracleQA.state.stage==='settings'")
   test(lang,screen,'settings visible',page.locator('.catprefs').count()==1)
   snapshot(page,lang,screen)

   screen='mailbox'
   page.locator('.aux-home').click();page.locator('#home-function-toggle').click()
   page.locator('#home-function-menu .function-menu-item[data-feature="mailbox"]').click()
   # mailbox.js intentionally captures the menu click to open inbox overlay.
   page.locator('.catmail-overlay').wait_for(state='visible',timeout=12000)
   test(lang,screen,'mailbox opened by real menu click',page.locator('#catmail-overlay').count()==1)
   snapshot(page,lang,'mailbox overlay')
   page.locator('[data-cm="close"]').first.click()
   page.locator('.catmail-overlay').wait_for(state='detached',timeout=5000)
   test(lang,screen,'mailbox closes safely',page.evaluate("window.__catOracleQA.state.stage==='setup'"))
   # Test secondary mailbox landing through available feature API without sending mail.
   page.evaluate("window.__catOracleQA.homeFunctionFeature('mailbox')")
   test(lang,screen,'mailbox page opens',page.evaluate("window.__catOracleQA.state.stage==='mailbox'"))
   snapshot(page,lang,'mailbox page')

   screen='starlight';page.locator('.aux-home').click();page.locator('#home-function-toggle').click();page.locator('#home-function-menu .function-menu-item[data-feature="stars"]').click()
   wait(page,"window.__catOracleQA.state.stage==='stars'")
   page.wait_for_timeout(350)
   heading=page.locator('#star-root h1').first.inner_text()
   test(lang,screen,'starlight room h1 localized',heading==exact,heading)
   snapshot(page,lang,screen)

   screen='reading';page.locator('.aux-home').click()
   page.locator('button[data-action="mode"][data-mode="1"]').click()
   page.locator('button[data-action="start"]').first.click()
   wait(page,"window.__catOracleQA.state.stage==='pick'")
   wait(page,'!window.__catOracleQA.dreamTransitionBusy()',timeout=13000)
   page.locator('[data-action="pick"]').first.click()
   wait(page,'window.__catOracleQA.selectedCount()===1')
   page.locator('[data-action="reveal"]').first.click()
   wait(page,"['result','deep-invite'].includes(window.__catOracleQA.state.stage)",timeout=17000)
   if page.evaluate('window.__catOracleQA.state.stage')=='deep-invite':page.evaluate('window.__catOracleQA.deep50Decline()')
   wait(page,"window.__catOracleQA.state.stage==='result'",timeout=5000)
   test(lang,screen,'card result visible',page.locator('.read-block').count()>0)
   snapshot(page,lang,screen)
   for width in [320,390]:
    page.set_viewport_size({'width':width,'height':800})
    overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
    test(lang,screen,f'no horizontal overflow {width}px',overflow<=2,overflow)
   test(lang,'all','no javascript errors',not js_errors,js_errors[:2])
   if missing_assets:
    nonblocking.append({'lang':lang,'optionalRequests404':sorted(set(missing_assets))[:30]})
  except Exception as e:
   test(lang,screen,'browser automation completed',False,repr(e))
   console_errors.extend([{'lang':lang,'error':str(x)} for x in js_errors])
  finally:context.close()
 browser.close()

report={'version':'V5.17.8.16','status':'PASS' if all(x['pass'] for x in results) else 'FAIL','passed':sum(x['pass'] for x in results),'total':len(results),'testedLanguages':list(LANGS),'scenarios':['home','menu','settings','mailbox','mailbox overlay','starlight','reading'],'results':results,'javascriptErrors':console_errors,'nonBlockingAssets':nonblocking,'limits':['Chromium tests render real UI from local resources (about:blank origin); IndexedDB success and real GitHub Pages/iPhone Safari PWA upgrade still require separate validation','Letter sending is never performed','User-authored fields, hidden UI, and legitimate Japanese Kanji excluded from false-positive source phrase detection']}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('BROWSER QA',report['status'],report['passed'],'/',report['total'],flush=True)
sys.exit(1 if report['status']=='FAIL' else 0)
