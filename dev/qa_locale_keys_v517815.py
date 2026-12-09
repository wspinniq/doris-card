#!/usr/bin/env python3
"""V5.17.8.15 release gate: validate UI IDs, legacy aliases and 4-locale translations.

Run: python3 dev/qa_locale_keys_v517815.py
Non-zero exit on missing keys, missing UI references, blank translation, or token drift.
Use source-of-truth zh-TW ui_stable + legacy map; per-locale ui.json is an additional
coverage check (no accidental Chinese fallback via legacy calls).
"""
from __future__ import annotations
import pathlib,json,re,collections,sys,os
ROOT=pathlib.Path(__file__).resolve().parents[1]
LANGS=['en','ja','ko']
# Explicit intentional empty suffix: English English sentence templates already include the noun.
INTENTIONALLY_EMPTY={('en','ui.deck.006')}
REPORT=ROOT/'dev/qa_locale_keys_v517815.json'
issues=[];counts=collections.Counter();warnings=[]

def load(path):return json.loads((ROOT/path).read_text(encoding='utf-8'))
def fail(kind,ident,why):issues.append({'type':kind,'id':ident,'detail':why})
def keys(obj):return set(obj)
def placeholder(text):return collections.Counter(re.findall(r'\{(?:[A-Za-z_][\w]*|\d+)\}',text))

zh=load('locales/zh-TW/ui_stable.json')['entries']
legacy=load('locales/legacy_ui_map.json')['map']
local_stable={lang:load(f'locales/{lang}/ui_stable.json')['entries'] for lang in LANGS}
local_ui={lang:load(f'locales/{lang}/ui.json')['sections'] for lang in LANGS}
zh_sys=load('locales/zh-TW/system.json')['namespaces']
for lang in LANGS:
 target=local_stable[lang]
 for id in sorted(keys(zh)-keys(target)):fail('missing_ui_stable',f'{lang}:{id}','Missing stable ID; default Chinese could appear')
 for id in sorted(keys(target)-keys(zh)):fail('extra_ui_stable',f'{lang}:{id}','Not present in zh-TW stable registry')
 for id,value in zh.items():
  translated=target.get(id)
  if id not in target:continue
  if isinstance(value,list):
   if not isinstance(translated,list) or len(value)!=len(translated):fail('ui_type_or_length',f'{lang}:{id}','Array missing or different length');continue
   pairs=zip(value,translated)
  else:pairs=[(value,translated)]
  for old,new in pairs:
   if not isinstance(new,str) or (not new.strip() and (lang,id) not in INTENTIONALLY_EMPTY):fail('blank_ui',f'{lang}:{id}',repr(new));continue
   if isinstance(old,str) and placeholder(old)!=placeholder(new):fail('ui_placeholder',f'{lang}:{id}',f'{placeholder(old)} vs {placeholder(new)}')
  counts['ui_stable:'+lang]+=1

for section,items in legacy.items():
 for name,id in items.items():
  counts['mapped_ui_keys']+=1
  if id not in zh:fail('invalid_legacy_id',f'{section}/{name}',id)
  for lang in LANGS:
   val=local_ui[lang].get(section,{}).get(name)
   stable=local_stable[lang].get(id)
   if isinstance(stable,list):
    if not isinstance(val,list) or not val or any(not isinstance(z,str) or not z.strip() for z in val):fail('missing_legacy_ui',f'{lang}:{section}/{name}',f'Expected list {id}')
    elif val!=stable:fail('legacy_stable_conflict',f'{lang}:{section}/{name}',f'Array differs from stable ID {id}')
   elif not isinstance(val,str) or (not val.strip() and (lang,id) not in INTENTIONALLY_EMPTY):fail('missing_legacy_ui',f'{lang}:{section}/{name}',f'Expected {id}')
   elif isinstance(stable,str) and val!=stable:
    fail('legacy_stable_conflict',f'{lang}:{section}/{name}',f'legacy={val[:45]!r}; stable[{id}]={stable[:45]!r}')
# Every UI dictionary entry must have a corresponding alias; adding an untracked text key
# without the stable source registry is not allowed.
for lang in LANGS:
 for section,items in local_ui[lang].items():
  if section not in legacy:fail('unregistered_section',f'{lang}:{section}','Not in legacy_ui_map')
  for key in items:
   if key not in legacy.get(section,{}):fail('unregistered_ui_text',f'{lang}:{section}/{key}','Register it to a stable ID')

# Non-registered raw Chinese directly inside newly written game UI markup
# must be localized through common entries. Existing hidden 9527 developer-only
# phrases are explicitly grandfathered; their list cannot grow silently.
import html
allowed_literals=set(load('dev/locale_literal_allowlist_v517815.json')['knownDeveloperOnlyLiterals'])
common_zh=load('locales/zh-TW/common.json')['entries']
for source_file in [*sorted((ROOT/'src').glob('*.js')),ROOT/'pwa-install.js']:
 for matched in re.finditer(r'>\s*([^<>\n]{2,260}?)\s*<',source_file.read_text(encoding='utf-8')):
  literal=html.unescape(matched.group(1).strip())
  if not re.search(r'[\u3400-\u9fff]',literal) or '${' in literal or 't(' in literal or literal.startswith('!--'):continue
  permitted=source_file.name=='game.js' and literal in allowed_literals
  if literal not in common_zh and not permitted:
   fail('new_hardcoded_chinese_markup',source_file.relative_to(ROOT).as_posix()+':'+literal[:50],
    'New player-visible Chinese must be represented in common.json for every language')

# All literal call sites in source must point to an existing alias mapping.
source_calls=[]
pattern=re.compile(r'''\bui58(?:Pattern|Text|H)\s*\(\s*(["'])([^"'\r\n]*)\1\s*,\s*(["'])([^"'\r\n]*)\3''')
for file in sorted((ROOT/'src').rglob('*.js')):
 content=file.read_text(encoding='utf-8')
 for m in pattern.finditer(content):
  section,key=m.group(2),m.group(4)
  counts['literal_calls']+=1
  source_calls.append({'source':str(file.relative_to(ROOT)),'section':section,'key':key})
  if not legacy.get(section,{}).get(key):fail('unregistered_source_call',f'{file.name}:{section}/{key}','Add stable ID and translations')
# Explicit audit of dynamic variable-based menu entries. All need aliases and stable keys.
for key in ['星光紀念冊','星光碎片','星光碎片說明','心情罐頭','貓咪信箱','偏好設定']:
 if key not in legacy.get('功能選單',{}):fail('dynamic_menu_missing','功能選單/'+key,'Used in dynamic menu render')

# Full stable namespace coverage for system messages called through .t(...).
lang_system={lang:load(f'locales/{lang}/system.json')['namespaces'] for lang in LANGS}
for lang in LANGS:
 for ns,values in zh_sys.items():
  for key,base in values.items():
   if isinstance(base,dict):
    for child,old in base.items():
     val=lang_system[lang].get(ns,{}).get(key,{}).get(child)
     if isinstance(old,str) and (not isinstance(val,str) or not val.strip()):fail('missing_system',f'{lang}:{ns}.{key}.{child}','English/Japanese/Korean fallback possible')
   else:
    val=lang_system[lang].get(ns,{}).get(key)
    if isinstance(base,str) and (not isinstance(val,str) or not val.strip()):fail('missing_system',f'{lang}:{ns}.{key}','System string missing')
 counts['system_ns:'+lang]=len(lang_system[lang])

# Common fallback literals and mailbox UI stable keys have identical key sets.
for typ in ('common','mailbox_ui','install'):
 source=load(f'locales/zh-TW/{typ}.json')['entries']
 for lang in LANGS:
  values=load(f'locales/{lang}/{typ}.json')['entries']
  for key in keys(source)-keys(values):fail('missing_'+typ,f'{lang}:{key}','Translator dictionary key missing')
  for key,val in values.items():
   if key in source and (not isinstance(val,str) or not val.strip()):fail('blank_'+typ,f'{lang}:{key}','Blank translation')
  counts[typ+':'+lang]=len(values)

# Translation-content gate: English and Korean UI resources must not silently carry
# raw Han Chinese values. Japanese is audited by rendered source-phrase comparisons,
# since genuine Japanese text naturally uses Kanji.
for typ,part in [('ui_stable','entries'),('ui','sections'),('system','namespaces'),('common','entries'),('mailbox_ui','entries'),('install','entries')]:
 for lang in ('en','ko'):
  def inner_strings(o,where=''):
   if isinstance(o,dict):
    for k,v in o.items():yield from inner_strings(v,where+'/'+k)
   elif isinstance(o,list):
    for i,v in enumerate(o):yield from inner_strings(v,where+'/'+str(i))
   elif isinstance(o,str):yield where,o
  for where,text in inner_strings(load(f'locales/{lang}/{typ}.json')[part]):
   if re.search(r'[\u3400-\u9fff]',text):fail('han_residue_in_translation',f'{lang}:{typ}{where}',text[:110])

# Full card + mail lookup IDs must stay aligned across the languages.
for typ,field in [('cards','cards'),('mail','templates')]:
 source=load(f'locales/en/{typ}.json')[field]
 for lang in ('ja','ko'):
  values=load(f'locales/{lang}/{typ}.json')[field]
  if keys(source)!=keys(values):fail('incomplete_'+typ,lang,f'missing={len(keys(source)-keys(values))}; extra={len(keys(values)-keys(source))}')
  counts[typ+':'+lang]=len(values)

report={'version':'V5.17.8.15','result':'PASS' if not issues else 'FAIL','counts':dict(counts),'checkedLanguages':LANGS,'errors':issues,'warnings':warnings,'sourceLiteralCallSamples':source_calls[:5], 'rules':['Every zh-TW ui_stable ID must exist in en/ja/ko','Each legacy UI section/key maps to a stable ID and matching localized value','All static ui58 source calls must exist in legacy map','All system/common/mailbox/install keys and card/mail IDs are present']}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('KEY AUDIT',report['result'],'stable',len(zh),'legacy',counts['mapped_ui_keys'],'literal calls',counts['literal_calls'],'errors',len(issues))
for x in issues[:25]:print('FAIL',x['type'],x['id'],x['detail'][:140])
sys.exit(1 if issues else 0)
