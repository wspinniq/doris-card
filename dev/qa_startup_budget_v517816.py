#!/usr/bin/env python3
"""Compare 5.17.8.15 and 5.17.8.16 source-defined startup JSON budgets.
Does not claim network bytes saved by cache or exact mobile time."""
import json,re,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE=ROOT/'dev/BASELINE_STARTUP_V517815.json'
if not BASE.exists():
 print('Missing committed source-grounded baseline');sys.exit(1)
old=json.loads(BASE.read_text(encoding='utf8'))
boot=['data/cards.json','locales/zh-TW/cards.json','locales/zh-TW/ui_defaults.json','locales/zh-TW/reading.json','locales/zh-TW/labels.json','locales/zh-TW/backup.json','locales/zh-TW/mailbox_ui.json','achievements.json']
shared=['locales/zh-TW/system.json','locales/zh-TW/ui_stable.json','locales/legacy_ui_map.json']
other=['ui','cards','mail','system','ui_stable','common','labels']
def selected(lang):
 result=boot+shared
 if lang in ('en','ja','ko'):
  result+=['locales/'+lang+'/'+n+'.json' for n in other]
  if lang in ('ja','ko'):
   result+=['locales/'+lang+'/mail_titles.json']
   result+=['locales/'+lang+'/'+n+'.json' for n in ('reading','guide_extras','reading_glue','mailbox_ui')]
  else:result+=['locales/en/mailbox_ui.json']
 return result
out={'version':'V5.17.8.16','baselineVersion':old['version'],'baselineJSONRequests':old['jsonCount'],'baselineRawJSONBytes':old['rawBytes'],'selectedStartup':{},'notes':['File-size sums are uncompressed original JSON, not bandwidth or measured timing','Network caching and HTTP compression may change actual transfers']}
for lang in ('zh-TW','en','ja','ko'):
 paths=selected(lang);bad=[x for x in paths if not (ROOT/x).is_file()]
 if bad:raise ValueError(bad)
 count=len(paths);total=sum((ROOT/x).stat().st_size for x in paths)
 out['selectedStartup'][lang]={'jsonRequests':count,'rawBytes':total,'savedRequestCount':old['jsonCount']-count,'rawBytesDelta':old['rawBytes']-total}
assert out['selectedStartup']['zh-TW']['jsonRequests']==11
assert out['selectedStartup']['en']['jsonRequests']==19
assert out['selectedStartup']['ja']['jsonRequests']==23
assert out['selectedStartup']['ko']['jsonRequests']==23
(ROOT/'dev/qa_startup_budget_v517816.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('PASS theoretical startup JSON requests:',old['jsonCount'],'baseline →',[(k,v['jsonRequests']) for k,v in out['selectedStartup'].items()]);print('Uncompressed JSON approx MiB:',{k:round(v['rawBytes']/1048576,2) for k,v in out['selectedStartup'].items()})
