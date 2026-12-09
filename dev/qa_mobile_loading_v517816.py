#!/usr/bin/env python3
"""Browser UI, selective locale, reading, offline and progress QA for 5.17.8.16."""
import sys,json,subprocess,time,collections,re,os,mimetypes
from urllib.parse import urlparse,unquote
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
REPORT=ROOT/'dev/qa_mobile_loading_v517816.json'
STEPS=[]
def check(name,result,detail=''):
 ok=bool(result);STEPS.append({'name':name,'passed':ok,'detail':str(detail)[:500]});print(('PASS' if ok else 'FAIL'),name,detail,flush=True)
URL='https://cat.local/'
HTML=(ROOT/'index.html').read_text(encoding='utf8').replace('<head>','<head><base href="https://cat.local/">',1)

def serve(route):
 pathname=unquote(urlparse(route.request.url).path).lstrip('/')
 f=ROOT/pathname
 if f.is_dir():f=f/'index.html'
 if not f.is_file():return route.fulfill(status=404,body='Not found',headers={'Access-Control-Allow-Origin':'*'})
 return route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f.name)[0] or 'application/octet-stream',headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})

with sync_playwright() as pw:
  kwargs={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
  if Path('/usr/bin/chromium').exists():kwargs['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kwargs)
  for language in ('zh-TW','en','ja','ko'):
   context=browser.new_context(viewport={'width':390,'height':844},locale={'zh-TW':'zh-TW','en':'en-US','ja':'ja-JP','ko':'ko-KR'}[language],service_workers='block',reduced_motion='reduce')
   page=context.new_page();page.route('https://cat.local/**',serve);paths=[];errors=[];failures=[]
   page.on('request',lambda r:paths.append(r.url.split('?')[0].split('/')[-3:]))
   page.on('pageerror',lambda err:errors.append(str(err)))
   page.on('response',lambda resp:failures.append((resp.status,resp.url)) if resp.status>=400 else None)
   try:
    page.set_content(HTML,wait_until='domcontentloaded',timeout=35000)
    page.wait_for_function("document.documentElement.dataset.catContentReady==='true'",timeout=30000)
    page.wait_for_function('window.__catOracleQA && window.__catI18n.info().loaded',timeout=20000)
    try:page.wait_for_function('!document.querySelector(".welcome14-layer")',timeout=8500)
    except Exception:pass
    info=page.evaluate('''() => ({locale:__catI18n.current,resources:__catI18n.info().resources,content:__catReadingLocale.info(),loading:CatLoading.state(),card:__catOracleQA.state.stage})''')
    check(language+' startup ready',info['locale']==language and info['card']=='setup',info['card'])
    check(language+' correct reading overlay',info['content']['active']==(language if language in ('ja','ko') else 'zh-TW'),info['content'])
    check(language+' selected locale only initially', all('/locales/'+c+'/' not in '/'.join(parts) for parts in paths for c in ('en','ja','ko') if c!=language),len(paths))
    check(language+' progress finished',info['loading']['startup']['total']>=8 and info['loading']['startup']['failed']==0 and not info['loading']['startup']['active'],info['loading']['startup'])
    check(language+' no JavaScript errors',not errors,errors[:3])
    check(language+' no critical 404',not any(x[0]>=400 and '/locales/' in x[1] for x in failures),failures[:3])
    check(language+' no unsolicited sound download',not any('assets/sounds' in '/'.join(x) for x in paths))
    # Localized settings page after actual render.
    page.locator('#home-function-toggle').click(timeout=7500)
    page.locator('.function-menu-item[data-feature="settings"]').click(timeout=7500)
    check(language+' settings offline button',page.locator('#cat-offline-resources .cat-offline-button').count()==1)
    page.locator('.aux-home').click(timeout=7500)
    # Actual game one-card draw with case sensitive known art.
    page.evaluate('''() => {__catOracleQA.state.mode=1;__catOracleQA.state.topic='general';window.render()}''')
    page.locator('button[data-action="start"]').first.click(timeout=8000)
    page.wait_for_function('__catOracleQA.state.stage==="pick" && !__catOracleQA.dreamTransitionBusy()',timeout=15000)
    page.locator('[data-action="pick"]').first.click(timeout=7500)
    page.wait_for_function('__catOracleQA.selectedCount()===1',timeout=7500)
    page.locator('[data-action="reveal"]').first.click(timeout=8000)
    page.wait_for_function("['result','deep-invite'].includes(__catOracleQA.state.stage)",timeout=19000)
    if page.evaluate('__catOracleQA.state.stage')=='deep-invite':page.evaluate('__catOracleQA.deep50Decline()')
    check(language+' one-card result',page.evaluate('''() => __catOracleQA.state.stage==='result' && !!document.querySelector('.read-block')'''))
    ids=page.evaluate('__catOracleQA.state.result.map(c=>c.id).join(",")')
    target='en' if language!='en' else 'ko'
    ok=page.evaluate('''async lang => await __catI18n.set(lang)''',target)
    check(language+' lazy language switch',ok and page.evaluate('__catI18n.current')==target)
    check(language+' card IDs survive locale switch',page.evaluate('__catOracleQA.state.result.map(c=>c.id).join(",")')==ids)
    newResource=page.evaluate('__catI18n.loadedLocales')
    check(language+' newly selected loaded on demand',target in newResource,newResource)
    check(language+' still no runtime errors after switching',not errors,errors[:3])
   except Exception as e:
    check(language+' browser scenario completed',False,str(e)[:500])
   finally:
    context.close()
  # Mobile-UA regression, not merely a mobile-sized desktop viewport.
  mobile=browser.new_context(viewport={'width':390,'height':844},locale='zh-TW',service_workers='block',is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1')
  mobilepage=mobile.new_page();mobilepage.route('https://cat.local/**',serve)
  mobilepage.set_content(HTML,wait_until='domcontentloaded')
  mobilepage.wait_for_function("document.documentElement.dataset.catContentReady==='true'",timeout=23000)
  mobilepage.wait_for_timeout(4200)
  preload=mobilepage.evaluate('() => __catCardPreloader.info()')
  check('mobile emulation does not automatically prefetch all 63 card images',preload['backgroundStarted'] is False,preload)
  check('mobile image queue stays empty before drawing',preload['queued']==0,preload)
  mobile.close()
  # Failure injection: missing Korean system must retain previous language and not silently mix Chinese.
  ctx=browser.new_context(viewport={'width':390,'height':844},locale='zh-TW',service_workers='block',reduced_motion='reduce')
  pg=ctx.new_page();pg.route('https://cat.local/**',serve);pg.set_content(HTML,wait_until='domcontentloaded');pg.wait_for_function("document.documentElement.dataset.catContentReady==='true'",timeout=20000)
  pg.route('**/locales/ko/system.json',lambda r:r.fulfill(status=404,content_type='application/json',body='{}'))
  result=pg.evaluate('''async () => {const before=__catI18n.current;const ok=await __catI18n.set('ko');return {before,after:__catI18n.current,ok}}''')
  check('failed language resource retains existing locale',result=={'before':'zh-TW','after':'zh-TW','ok':False},result)
  ctx.close()
  browser.close()
report={'version':'V5.17.8.16','checks':STEPS,'passed':sum(x['passed'] for x in STEPS),'total':len(STEPS),'status':'PASS' if all(x['passed'] for x in STEPS) else 'FAIL','limits':['Chromium local HTTP and blocked service-workers; no native iOS Safari testing','Run dedicated Service Worker test for offline pack and update flow']}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('FINAL',report['status'],report['passed'],'/',report['total']);sys.exit(0 if report['status']=='PASS' else 1)
