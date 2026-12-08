"""Synthetic-origin full JavaScript/browser smoke test. Uses Playwright routes, no outside network.
Does not validate Service Worker, iPhone Safari, or persistent IDB production upgrades.
"""
from pathlib import Path
from urllib.parse import urlparse,unquote
from playwright.sync_api import sync_playwright
import mimetypes,json,time
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'index.html').read_text(encoding='utf-8').replace('<head>','<head><base href="https://cat.local/">',1)
logs=[]; results=[]; missing_asset_paths=set()
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 context=browser.new_context(locale='ja-JP',viewport={'width':390,'height':844},service_workers='block')
 page=context.new_page()
 page.on('pageerror',lambda e:logs.append('JSERROR '+str(e)))
 page.on('console',lambda m:logs.append('CONSOLE '+str(m.text)) if m.type=='error' else None)
 def local_route(route):
  path=unquote(urlparse(route.request.url).path).lstrip('/')
  local=ROOT/path
  if local.is_dir():local=local/'index.html'
  if not local.is_file():
   missing_asset_paths.add(path)
   return route.fulfill(status=404,body='Not found',headers={'Access-Control-Allow-Origin':'*'})
  typ=mimetypes.guess_type(local.name)[0] or 'application/octet-stream'
  return route.fulfill(status=200,body=local.read_bytes(),content_type=typ,headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'})
 page.route('https://cat.local/**',local_route)
 try:
  page.set_content(source,wait_until='domcontentloaded',timeout=20000)
  page.wait_for_function("document.documentElement.dataset.catContentReady==='true'",timeout=16000)
  page.wait_for_function("!!window.__catOracleQA && document.querySelector('.panel')",timeout=10000)
  print('STARTUP',page.evaluate("({lang:__catI18n.current,version:CatRelease.version,stage:__catOracleQA.state.stage,app:document.getElementById('app').innerText.slice(0,260)})"))
  results.append(('APP starts in ja',page.evaluate("__catI18n.current==='ja' && __catOracleQA.state.stage==='setup'")))
  # Main interactions: switch to and from Japanese, set up draw and inspect result.
  page.evaluate("__catI18n.set('zh-TW');__catI18n.set('ja')")
  results.append(('roundtrip returns to ja',page.evaluate("__catI18n.current==='ja'")))
  page.evaluate("__catOracleQA.state.mode=1;__catOracleQA.state.topic='general';window.render()")
  page.locator('button[data-action="start"]').first.click(timeout=4000)
  page.wait_for_function("__catOracleQA.state.stage==='pick'",timeout=10000)
  page.wait_for_function('!window.__catOracleQA.dreamTransitionBusy()',timeout=5500)
  print('PICK',page.locator('body').inner_text()[:270])
  # UI: use DOM to locate the scatter card buttons; skip clicks if animation intercepts.
  print('CANDIDATES',page.locator('[data-action]').evaluate_all('(els)=>[...new Set(els.map(x=>x.dataset.action))]'))
  results.append(('pick stage opens',page.evaluate("__catOracleQA.state.stage==='pick'")))
  # Simulate selected card via exposed QA hook, then reveal through real game logic.
  try:
   page.locator('[data-action="pick"]').first.click(timeout=6000)
  except Exception as e:logs.append('PICK_CLICK '+str(e)[:200])
  page.wait_for_function('window.__catOracleQA.selectedCount()===1',timeout=6000)
  print('selected',page.evaluate("({n:__catOracleQA.selectedCount(),stage:__catOracleQA.state.stage})"))
  # Direct UI click to reveal if selecting worked
  if page.evaluate('__catOracleQA.selectedCount()')==1:
   page.locator('[data-action="reveal"]').first.click(timeout=6500)
   page.wait_for_function("['result','deep-invite'].includes(__catOracleQA.state.stage)",timeout=12000)
   if page.evaluate('__catOracleQA.state.stage')=='deep-invite':
    page.evaluate('__catOracleQA.deep50Decline()')
   print('READING',page.evaluate("({stage:__catOracleQA.state.stage,heading:document.querySelector('.story-head h2')?.textContent||'',prefix:document.querySelector('.read-block')?.innerText.slice(0,220)})"))
   results.append(('Japanese reading result is shown',page.evaluate("__catOracleQA.state.stage==='result' && !!document.querySelector('.read-block')")))
  else: results.append(('Japanese reading result is shown',False))
  # Verify locale switch does not trigger new card selection
  if page.evaluate("__catOracleQA.state.stage==='result'"):
   initial=page.evaluate("__catOracleQA.state.result.map(c=>c.id).join(',')")
   page.evaluate("__catI18n.set('en');__catI18n.set('ja')")
   results.append(('card identity preserved',page.evaluate("__catOracleQA.state.result.map(c=>c.id).join(',')")==initial))
  for width in [320,390]:
   page.set_viewport_size({'width':width,'height':780});time.sleep(.1)
   m=page.evaluate('({inner:innerWidth,root:document.documentElement.scrollWidth})')
   results.append((f'full APP horizontal fit {width}px',m['root']<=width+1))
   print('WIDTH',m)
  # UI changes stage without writing player records, check Japanese settings.
  page.evaluate("__catOracleQA.state.stage='settings';window.render()")
  txt=page.locator('body').inner_text()[:2000]
  print('SETTINGS',txt[:400])
  results.append(('Japanese settings and language selection',('お好み設定' in txt) and ('日本語訳は一通りそろった' in txt) and page.locator('select[data-cat-language]').count()>0))
  # Cover multi-card generated reading, not only fixed UI/card names.
  page.evaluate('''() => {
   const q=window.__catOracleQA,s=q.state;
   s.mode=3;s.topic='general';s.stage='pick';s.selected=[];s.selectedSlots=[];
   q.initScatterDeck();window.render();
   const ids=s.tableCards.filter(Number.isInteger).slice(0,3);
   ids.forEach(id=>q.pick(id,null));q.reveal();
  }''')
  multis=page.evaluate("({stage:__catOracleQA.state.stage,selected:__catOracleQA.state.result.length,read:document.querySelector('.read-block')?.innerText.slice(0,150)})")
  print('MULTI3',multis)
  results.append(('three-card Japanese reading generated',multis['stage']=='result' and multis['selected']==3 and len(multis['read'] or '')>35))
  # Five-card guide Q1/Q2/Q3 constructed at runtime; verify no Chinese glue survives.
  guide=page.evaluate('''() => {
   const q=window.__catOracleQA,s=q.state;
   s.mode=5;s.topic='money';s.result=q.cards.slice(0,5);s.focus='';
   const q1=q.guide38First(s.result,s.topic);
   const q2=q.guide38Second(s.result,s.topic,q1.options[0]);
   s.guideQuestions=[q1,q2];s.answers=['0','0',null];
   const q3=q.guide38Third({cards:s.result});
   const all=q.guide38ThirdPool('money',q1.options[0],q2.options[0],q2);
   return {q1,q2:{text:q2.text,options:q2.options},q3,all:all.map(v=>({id:v.id,text:v.text,opts:v.opts}))};
  }''')
  print('GUIDE_EXAMPLE',guide['q1']['options'][0]['label'], guide['q3']['text'])
  chinese_chars='這與關讓請會來對記當應還發貓'
  guide_text=' '.join([guide['q1']['options'][0]['label'],guide['q2']['text'],guide['q3']['text']]+[x['text']+' '.join(z[0]+' '+z[1] for z in x['opts']) for x in guide['all']])
  print('GUIDE_FORBIDDEN',[(c,guide_text[max(0,guide_text.find(c)-25):guide_text.find(c)+50]) for c in chinese_chars if c in guide_text])
  results.append(('five-card guide Japanese Q1/Q2/Q3',len(guide['all'])>=5 and not any(c in guide_text for c in chinese_chars)))
  more=page.evaluate('''() => {
   const q=window.__catOracleQA,s=q.state;
   s.mode=5;s.topic='self';s.result=q.cards.slice(8,13);
   const r=q.feline40Reading(s.result);
   const ids=[...q.len50ById.keys()].slice(0,2);
   s.topic='general';const l=q.deep50Reading(ids.map(id=>q.cards.find(c=>c.id===id)));
   return {five:(r.opening||'')+' '+(r.why||'')+' '+(r.supports||'')+' '+(r.arc?.text||''),len:(l.why||'')};
  }''')
  print('FIVE_RESULT',more['five'][:125], 'LEN', more['len'][:135])
  results.append(('five-card narrative connective phrases Japanese',len(more['five'])>150 and not any(c in more['five'] for c in '這與說還請個來貓會對')))
  results.append(('Lenormand two-card narrative Japanese',len(more['len'])>55 and not any(c in more['len'] for c in '這與說還請個來貓會對')))
  cross=page.evaluate('''() => {
   const q=window.__catOracleQA,s=q.state;
   s.stage='guide';s.mode=3;s.topic='general';s.focus=null;s.result=q.cards.slice(0,3);s.answers=['0',null,null];s.guideIndex=0;
   __catI18n.set('zh-TW');s.guideQuestions=[q.guide38First(s.result,s.topic),q.guide38Second(s.result,s.topic,null,false)];
   const old=s.guideQuestions[0].bankId;
   __catI18n.set('ja');
   const text=s.guideQuestions[0].options[0].label;
   return {old,newId:s.guideQuestions[0].bankId,selected:s.answers[0],text};
  }''')
  print('GUIDE_SWITCH',cross)
  results.append(('guide language switch preserves IDs and translates choices',cross['old']==cross['newId'] and cross['selected']=='0' and '想' not in cross['text']))
  # Mailbox is a two-step UI: open inbox, then creator contact popup. No mail sent.
  page.evaluate("__catOracleQA.state.stage='mailbox';window.render()")
  mailtext=page.locator('body').inner_text()[:1400]
  results.append(('Japanese mailbox entry',('にゃんこポスト' in mailtext) and ('受信箱を開く' in mailtext)))
  page.locator('[data-action="mailbox-open"]').click(timeout=6000)
  page.locator('[data-cm="send"]').wait_for(timeout=6000)
  page.locator('[data-cm="send"]').click(timeout=6000)
  page.locator('#catcontact-overlay').wait_for(timeout=6000)
  mailtext=page.locator('#catcontact-overlay').inner_text()[:1400]
  print('CONTACT_DIALOG',mailtext[:330])
  results.append(('Japanese developer contact page',('開発者にお手紙を書く' in mailtext) and ('ご意見・ご感想フォーム' in mailtext) and ('開発者のメールアドレス' in mailtext)))

 except Exception as e:
  print('BROWSER_EXCEPTION',type(e).__name__,str(e)[:800]);logs.append('EXCEPTION '+type(e).__name__+': '+str(e)[:800])
 browser.close()
print('RESULTS',results)
print('MISSING_PATHS', sorted(missing_asset_paths)[:60], 'count',len(missing_asset_paths))
print('ERRORS',logs[:20])
(ROOT/'dev/qa_ja_browser_results.json').write_text(json.dumps({'checks':[{'name':n,'passed':v} for n,v in results],'errors':logs[:30], 'missing_paths':sorted(missing_asset_paths)},ensure_ascii=False,indent=2)+'\n')
assert results and all(v for _,v in results),results
assert not any('JSERROR ' in x for x in logs),logs[:4]
