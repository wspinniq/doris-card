from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import mimetypes,json,time
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'index.html').read_text(encoding='utf-8').replace('<head>','<head><base href="https://cat.local/">',1)
checks=[];errors=[];missing=[]
def chk(n,b):
 checks.append({'name':n,'passed':bool(b)});print('PASS' if b else 'FAIL',n)
with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 context=browser.new_context(locale='ko-KR',viewport={'width':390,'height':844},service_workers='block')
 page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  k=unquote(urlparse(route.request.url).path).lstrip('/');f=ROOT/k
  if not f.is_file():
   missing.append(k);return route.fulfill(status=404,body='not found',headers={'Access-Control-Allow-Origin':'*'})
  return route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*'})
 page.route('https://cat.local/**',serve)
 try:
  page.set_content(source,wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function("document.documentElement.dataset.catContentReady==='true' && !!window.__catOracleQA",timeout=22000)
  page.evaluate("__catI18n.set('ko')")
  chk('Korean locale setup',page.evaluate("__catI18n.current==='ko' && __catOracleQA.state.stage==='setup'"))
  chk('localized Korean site title',page.evaluate("document.title.startsWith('노르웨이')"))
  chk('V5.17.8.14 runtime version',page.evaluate("CatRelease.version==='V5.17.8.14'"))
  page.evaluate("__catI18n.set('zh-TW');__catI18n.set('ja');__catI18n.set('en');__catI18n.set('ko')")
  chk('four-language roundtrip',page.evaluate("__catI18n.current==='ko' && !!document.querySelector('.panel')"))
  page.evaluate("__catOracleQA.state.mode=1;__catOracleQA.state.topic='general';window.render()")
  page.locator('button[data-action="start"]').first.click(timeout=6000)
  page.wait_for_function("__catOracleQA.state.stage==='pick'",timeout=12000)
  page.wait_for_function('!window.__catOracleQA.dreamTransitionBusy()',timeout=7000)
  chk('draw starts',page.evaluate("__catOracleQA.state.stage==='pick'"))
  page.locator('[data-action="pick"]').first.click(timeout=6000)
  page.wait_for_function('__catOracleQA.selectedCount()===1',timeout=5000)
  page.locator('[data-action="reveal"]').first.click(timeout=6000)
  page.wait_for_function("['result','deep-invite'].includes(__catOracleQA.state.stage)",timeout=12000)
  if page.evaluate("__catOracleQA.state.stage==='deep-invite'"):page.evaluate('__catOracleQA.deep50Decline()')
  chk('one-card reading rendered',page.evaluate("__catOracleQA.state.stage==='result' && !!document.querySelector('.read-block')"))
  ids=page.evaluate("__catOracleQA.state.result.map(c=>c.id).join(',')")
  page.evaluate("__catI18n.set('ja');__catI18n.set('ko')")
  chk('card IDs preserved after switching',page.evaluate("__catOracleQA.state.result.map(c=>c.id).join(',')")==ids)
  res=page.evaluate('''() => {const q=__catOracleQA,s=q.state;s.mode=3;s.topic='general';s.stage='pick';s.selected=[];s.selectedSlots=[];q.initScatterDeck();window.render();s.tableCards.filter(Number.isInteger).slice(0,3).forEach(i=>q.pick(i,null));q.reveal();return [s.stage,s.result.length,document.querySelector('.read-block')?.innerText.length||0];}''')
  chk('three-card reading',res[0]=='result' and res[1]==3 and res[2]>50)
  for w in [320,390]:
   page.set_viewport_size({'width':w,'height':780});time.sleep(.12)
   chk(f'no horizontal overflow {w}px',page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  page.evaluate("__catOracleQA.state.stage='mailbox';window.render()")
  chk('mailbox text Korean','편지' in page.locator('body').inner_text())
  page.locator('[data-action="mailbox-open"]').click(timeout=6000)
  page.locator('[data-cm="send"]').click(timeout=6000)
  page.locator('#catcontact-overlay').wait_for(timeout=6000)
  dialog=page.locator('#catcontact-overlay').inner_text()
  chk('localized contact popup','개발자에게 편지 쓰기' in dialog and '의견 보내기' in dialog)
 except Exception as exc:errors.append(type(exc).__name__+': '+str(exc)[:600]);print('EXCEPTION',errors[-1]);chk('browser action sequence',False)
 finally:browser.close()
report={'version':'5.17.8.14','environment':'Chromium via local route, ko-KR, 320/390px, no external network, SW disabled','checks':checks,'passed':sum(int(x['passed']) for x in checks),'total':len(checks),'javascriptErrors':errors,'optionalMissingAssets':sorted(set(missing))[:50]}
(ROOT/'dev/qa_ko_browser_v517814.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('RESULT',report['passed'],'/',report['total'],'errors',len(errors),'optional missing assets',len(set(missing)))
assert checks and all(x['passed'] for x in checks) and not errors
