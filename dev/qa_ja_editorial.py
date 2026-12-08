#!/usr/bin/env python3
"""V5.17.8.8 Japanese proofreading regression QA. Run from project root.
Checks integrity, punctuation, repeated UI source sync and editorial change log.
A PASS is NOT a native-speaker language review.
"""
import json,re,collections,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
loc=ROOT/'locales/ja'
load=lambda f:json.loads((loc/f).read_text(encoding='utf-8'))
status=[]
def check(name,flag,detail=''):
 status.append({'name':name,'pass':bool(flag),'detail':detail})
 print(('PASS' if flag else 'FAIL'),name,detail)
js={p.name:load(p.name) for p in loc.glob('*.json')}
logs=[json.loads(t) for t in (ROOT/'dev/qa_ja_editorial_changes.jsonl').read_text(encoding='utf-8').splitlines()]
check('修訂紀錄結構',len(logs)>=150 and all(set(x)>={'id','file','before','after','category'} for x in logs),str(len(logs)))
check('日本語資源版號一致',all(v.get('version')=='5.17.8.8' for v in js.values() if isinstance(v,dict) and 'version' in v))
parameter=lambda t:collections.Counter(re.findall(r'\{[0-9A-Za-z_]+\}',t))
check('修訂前後動態變數一致',all(parameter(x['before'])==parameter(x['after']) for x in logs))
check('修訂資料不包含替代符號',all('\ufffd' not in x['after'] for x in logs))
check('日文信件修訂未改變段落與換行位置',all(x['before'].count('\n\n')==x['after'].count('\n\n') and x['before'].endswith('\n')==x['after'].endswith('\n') for x in logs if x['file']=='mail.json'))
check('日文信件內容完整',len(js['mail.json']['templates'])==766 and all(d['body'].strip() and d['title'].strip() for d in js['mail.json']['templates'].values()))
check('日文信件標題與獨立標題檔一致',all(d['title']==js['mail_titles.json']['titles'].get(k) for k,d in js['mail.json']['templates'].items()))
check('日文占卜標準辭庫完整',len(js['reading.json']['banks']['contextual48Titles'])==22)
check('日文卡牌與重要欄位完整',len(js['cards.json']['cards'])==63 and all(d.get('scene') and d.get('positive') and d.get('caution') for d in js['cards.json']['cards'].values()))

def all_text(o):
 if isinstance(o,str):yield o
 elif isinstance(o,dict):
  for v in o.values():yield from all_text(v)
 elif isinstance(o,list):
  for v in o:yield from all_text(v)

# UI sources are parallel views of the same 480 translation items, differing only by their JSON keys.
ui_values=[collections.Counter(v for v in all_text(js[f]) if v not in ('ja','5.17.8.8')) for f in ['ui_stable.json','ui.json','ui_defaults.json']]
check('三份 UI 文字資源同步',ui_values[0]==ui_values[1]==ui_values[2])
check('網頁標題不含過時日本語預覽字樣',all('V5.17.8.1 日本語プレビュー' not in str(js[f]) for f in ['ui_stable.json','ui.json','ui_defaults.json']))
check('正式品牌與功能用語保留',all('きもち缶詰' not in t for v in js.values() for t in all_text(v)))
# Generated prose can contain quoted terms, so require only obvious bracket balance per string, excluding file paths.
def unbalanced(s):
 return any(s.count(a)!=s.count(b) for a,b in [('「','」'),('『','』'),('（','）')])
bad=[]
for f in ['mail.json','cards.json','reading.json','ui_stable.json','system.json']:
 for t in all_text(js[f]):
  if unbalanced(t):bad.append((f,t[:60]))
check('日文引號／括弧成對',not bad,str(bad[:4]))
# Full prose was already generated in standard JP punctuation. No accidental ASCII double punctuation.
bad2=[]
for f in ['mail.json','reading.json','cards.json']:
 for t in all_text(js[f]):
  if '。。' in t or '、、' in t or '！！' in t or '？？' in t or '\ufffd' in t:bad2.append((f,t[:80]))
check('無重複日文標點與破字',not bad2,str(bad2[:3]))
# Every edited target must exist in the new file, and the latest value must match the log.
latest={}
for row in logs: latest[(row['file'],row['id'])]=row['after']
fail=[]
for (f,path),value in latest.items():
 v=js[f]
 try:
  for part in path.strip('/').split('/'):
   if isinstance(v,list):v=v[int(part)]
   else:v=v[part]
  if v!=value:fail.append((f,path))
 except (KeyError,ValueError,IndexError):
  # Chinese editable-UI keys can literally contain '/' and are not JSON Pointers.
  if value not in all_text(js[f]):fail.append((f,path))
check('修訂紀錄與實際輸出一致',not fail,str(fail[:5]))
report={'release':'V5.17.8.8','checks':status,'passed':sum(x['pass'] for x in status),'total':len(status),'edited_records':len(logs),'editorial_categories':dict(collections.Counter(x['category'] for x in logs)),'limitations':['全量 ID/佔位符/標點自動掃描不等於逐句日文母語者審稿','Chromium 合成來源測試不等於 iPhone Safari 實機 PWA 驗收']}
(ROOT/'dev/qa_ja_editorial_results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('EDITORIAL QA',report['passed'],'/',report['total'])
sys.exit(0 if report['passed']==report['total'] else 1)
