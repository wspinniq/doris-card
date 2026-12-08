#!/usr/bin/env python3
"""V5.17.8.8 Japanese full-site integration QA (static reproducible checks).
Usage: python dev/qa_ja_localization.py from any directory.
This cannot substitute for native Japanese editorial review or device/PWA acceptance tests.
"""
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser
import json, re, subprocess, zipfile, sys
ROOT=Path(__file__).resolve().parents[1]
issues=[]; results=[]; stats={}
def ck(condition,name,info=None):
 results.append({'test':name,'status':'PASS' if condition else 'FAIL','detail':info})
 if not condition:issues.append(name+((': '+str(info)) if info is not None else ''))
 print(('PASS' if condition else 'FAIL'),name,info or '')
def load(rel):return json.loads((ROOT/rel).read_text(encoding='utf-8'))
def flat(obj,path=''):
 if isinstance(obj,dict):
  for k,v in obj.items():yield from flat(v,path+'/'+str(k))
 elif isinstance(obj,list):
  for i,v in enumerate(obj):yield from flat(v,path+'/'+str(i))
 else:yield path,obj
param=lambda s: Counter(re.findall(r'\{[A-Za-z0-9_]+\}',str(s)))
# Core asset and syntax checks
bad_json=[]
for f in ROOT.rglob('*.json'):
 try:json.loads(f.read_text(encoding='utf-8'))
 except Exception as e:bad_json.append(str(f.relative_to(ROOT))+': '+str(e))
for f in ROOT.rglob('*.webmanifest'):
 try:json.loads(f.read_text(encoding='utf-8'))
 except Exception as e:bad_json.append(str(f.relative_to(ROOT))+': '+str(e))
ck(not bad_json,'JSON / webmanifest 全部可解析',bad_json[:3])
bad_js=[]
for f in ROOT.rglob('*.js'):
 r=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
 if r.returncode:bad_js.append(str(f.relative_to(ROOT))+': '+r.stderr[:120])
ck(not bad_js,'所有 JS 語法可解析',bad_js[:5])
html=(ROOT/'index.html').read_text(encoding='utf-8');sw=(ROOT/'sw.js').read_text(encoding='utf-8');boot=(ROOT/'src/content-boot.js').read_text(encoding='utf-8')
ck(all(q in html for q in ['V5.17.8.8','locales/i18n.js?v=5.17.8.8','src/content-boot.js?v=5.17.8.8']),'入口與執行版號已更新')
ck('cat-oracle-offline-v5.17.8.8' in sw,'PWA 快取版號已更新')
ck('Promise.all(CORE.map' in sw and 'if(!response.ok||response.type' in sw,'PWA 新版安裝必須包含全部必要檔案')
# Confirm all pre-cache paths point to actual source files. Root URLs require special handling.
core=re.search(r'const CORE=\[(.*?)\];',sw,re.S)
paths=re.findall(r"'([^']+)'",core.group(1)) if core else []
missing_assets=[]
for rel in paths:
 p=rel.removeprefix('./');p=p or 'index.html'
 if p.endswith('/'):p+='index.html'
 if not (ROOT/p).is_file():missing_assets.append(rel)
ck(bool(paths) and not missing_assets,'PWA 全部離線清單實體檔案存在',f'{len(paths)} assets; missing {missing_assets[:3]}')
ck('manifest.ja.webmanifest' in sw and load('manifest.ja.webmanifest')['lang']=='ja','日文 PWA manifest 正確')
# Programmatic counts: all translatable Japanese paths are present, not merely same total count.
zhcard=load('locales/zh-TW/cards.json')['cards'];jacard=load('locales/ja/cards.json')['cards']
ck(set(zhcard)==set(jacard)=={str(i) for i in range(1,64)},'63 張卡牌 ID 不變')
fields=['name','scene','core','positive','caution','synthesis','keys','focus','step']
card_err=[]
for key,v in zhcard.items():
 j=jacard.get(key,{})
 for f in fields:
  if f not in j or type(v.get(f)) is not type(j[f]) or (isinstance(j[f],str) and not j[f].strip()):card_err.append((key,f))
ck(not card_err,'63 張日文卡牌欄位完整且型別相同',card_err[:5])
zhbank=dict(flat(load('locales/zh-TW/reading.json')['banks']))
jabank=dict(flat(load('locales/ja/reading.json')['banks']))
miss=[]; dif=[];same=[]
for k,v in zhbank.items():
 if not isinstance(v,str):continue
 if k not in jabank:
  parts=k.split('/')
  tech=parts[-1] in {'tags','mode','id','tone','key','guide','dimension'} or (('options' in parts or 'opts' in parts) and parts[-1]=='0')
  if not tech:miss.append((k,v[:65]))
 elif not isinstance(jabank[k],str) or not jabank[k].strip() or param(v)!=param(jabank[k]):dif.append(k)
 else:
  if v==jabank[k]:same.append(k)
stat_reading_count=len([x for x in jabank.values() if isinstance(x,str)])
stats['reading_localized_leaves']=stat_reading_count
stats['reading_unchanged_japanese_valid_names']=len(same)
ck(stat_reading_count==6431 and not miss and not dif,'6,431 筆日文解讀及參數完整',f'count={stat_reading_count}, untranslated_nontech={miss[:4]}, format={dif[:4]}')
# Mail IDs and body/title, compare authoritative mail_content.json generated IDs.
mail_source=load('mail_content.json')
mail_keys=set()
for section,prefix in [('dailyTopics','daily'),('anniversaries','anniversary'),('holidays','holiday')]:
 for topic in mail_source[section]:
  for variant in topic['variants']:
   mail_keys.add(f"{prefix}:{topic['id']}:{variant['id']}")
ja_mail=load('locales/ja/mail.json')['templates'];ja_titles=load('locales/ja/mail_titles.json')['titles'];en_mail=load('locales/en/mail.json')['templates']
ck(len(mail_keys)==766 and set(ja_mail)==mail_keys==set(en_mail)==set(ja_titles),'766 封三語信件 ID 與中文原始 DB 完全一致')
mail_err=[];pass_params=0
for section,prefix in [('dailyTopics','daily'),('anniversaries','anniversary'),('holidays','holiday')]:
 for topic in mail_source[section]:
  for variant in topic['variants']:
   k=f"{prefix}:{topic['id']}:{variant['id']}";j=ja_mail.get(k,{})
   if not isinstance(j.get('title'),str) or not j.get('title','').strip() or not isinstance(j.get('body'),str) or not j.get('body','').strip():mail_err.append((k,'empty'))
   elif (param(variant['title'])!=param(j['title']) or param(variant['body'])!=param(j['body'])):mail_err.append((k,'placeholder'))
   else:pass_params+=1
   if j.get('title')!=ja_titles.get(k):mail_err.append((k,'title mismatch'))
ck(not mail_err,'766 封正文、標題及動態參數完整',f'pass={pass_params}, errors={mail_err[:5]}')
stats['mail_templates']=len(ja_mail)
# UI and installer
for f,inner in [('ui_stable.json','entries'),('ui.json','sections'),('system.json','namespaces'),('mailbox_ui.json','entries'),('install.json','entries'),('backup.json','entries')]:
 zh=(load('ui_text.json') if f=='ui.json' else load('locales/zh-TW/'+f)[inner]);ja=load('locales/ja/'+f)[inner]
 a=dict(flat(zh));b=dict(flat(ja))
 missing=set(a)-set(b)
 changed=[k for k,v in a.items() if k in b and isinstance(v,str) and (not isinstance(b[k],str) or param(v)!=param(b[k]))]
 ck(not missing and not changed,f'語系欄位/佔位符一致 {f}',f'zh={len(a)}, ja={len(b)}, missing={list(missing)[:2]}, format={changed[:2]}')
# All UI titles and Japanese styles
ck('const output=translation!==null?' in (ROOT/'locales/i18n.js').read_text(),'未命中譯文時能還原原始 DOM，避免殘留前一語言')
ck('cat-ja-layout-v51787' in (ROOT/'locales/i18n.js').read_text(),'日文長文字折行/狹窄螢幕專屬樣式已載入')
ck(all('startup' in load('locales/'+l+'/system.json')['namespaces'] for l in ['zh-TW','en','ja']),'啟動異常訊息提供三語系')
ck('bootErrorText(' in boot,'啟動失敗頁面使用在地化提示')
# Runtime-generated prose and modal content must also be translated (not counted in 6,431 reading leaves).
guide=load('locales/ja/guide_extras.json')
ck(set(guide['third'])=={'outcome','review','privacy','limit','setback','record','precedent','effort','ownership','financeOwnership'},'日文第三題與財務補充引導十組完整')
ck(all(len(guide['third'][key].get('options',[]))==3 for key in ['review','privacy','setback','record','precedent','effort','ownership','financeOwnership']),'日文第三題每組三個選項')
ck('guide_extras.json' in boot and 'guide_extras.json' in sw and 'reading_glue.json' in boot and 'reading_glue.json' in sw,'新增的日文引導與組句 JSON 納入啟動及離線快取')
game=(ROOT/'src/game.js').read_text(encoding='utf-8')
ck(all(x in game for x in ['contextual45JapaneseLine','catRefreshGuideLanguagePresentation','readingGlueJa.deep50']),'動態多牌／雷諾曼組句與切換引導已日文化')
ck(all('mailbox.ui.029' in load(f'locales/{l}/mailbox_ui.json')['entries'] for l in ['zh-TW','en','ja']),'開發者聯絡視窗全文由三語 JSON 管理')
# Review metadata and vocab
versions={p.name:load('locales/ja/'+p.name).get('version') for p in (ROOT/'locales/ja').glob('*.json')}
ck(all(x=='5.17.8.8' for x in versions.values()),'日文翻譯資源 metadata 版號一致',versions)
changed=[]
for p in (ROOT/'locales/ja').glob('*.json'):
 obj=load('locales/ja/'+p.name)
 # common.json keys are source text and not localized, exclude literal keys by taking only values
 vals=[v for k,v in flat(obj) if isinstance(v,str) and not k.endswith('/locale') and not k.endswith('/version')]
 if any('きもち缶詰' in v for v in vals):changed.append(p.name)
ck(not changed,'日文顯示用語「きもちの缶づめ」一致',changed)
# Stale japanese README must be fixed.
ck('766種類すべて' in (ROOT/'locales/ja/README.md').read_text(),'日文進度說明已同步修正')
report={'release':'V5.17.8.8','overall':'PASS' if not issues else 'FAIL','checks':results,'stats':stats,'failures':issues,'limitations':['已使用合成站點網址進行 Chromium 實際操作模擬；不等同正式 GitHub Pages 部署測試','日文母語者全文編輯審校尚未執行','iPhone Safari / PWA 既有用戶升級 / IndexedDB 實機驗收尚未執行']}
(ROOT/'dev/qa_ja_results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'QA {report["overall"]} ({len(results)-len(issues)}/{len(results)}), stats {stats}')
sys.exit(0 if not issues else 1)
