#!/usr/bin/env python3
"""V5.17.8.16 one-command release gate: translations, performance and mobile flows.
Run: python dev/qa_mobile_suite_v517816.py
"""
import json,pathlib,subprocess,sys,datetime
ROOT=pathlib.Path(__file__).resolve().parents[1]
steps=[]
def run(name,cmd,timeout=135):
 try:
  proc=subprocess.run(cmd,cwd=ROOT,text=True,capture_output=True,timeout=timeout)
  output=(proc.stdout or '')+(proc.stderr or '')
  ok=proc.returncode==0
 except Exception as e:ok=False;output=str(e)
 steps.append({'check':name,'passed':ok,'command':' '.join(cmd),'logTail':output[-1500:]})
 print(('PASS' if ok else 'FAIL'),name,flush=True)
 if not ok:print(output[-1500:],flush=True)
for tool in [
 ('Localized IDs and Chinese markup guard',[sys.executable,'dev/qa_locale_keys_v517815.py'],30),
 ('Negative guard mutations (5 missing-translation scenarios)',[sys.executable,'dev/qa_locale_guard_selftest_v517815.py'],80),
 ('Case-sensitive real asset manifest',[sys.executable,'dev/qa_asset_map_v517816.py'],20),
 ('Original vs optimized startup resource budget',[sys.executable,'dev/qa_startup_budget_v517816.py'],20),
 ('Lazy i18n / language switches',['node','dev/qa_lazy_i18n_v517816.cjs'],30),
 ('Lazy selected-language reading / guide',['node','dev/qa_lazy_content_v517816.cjs'],30),
 ('Service Worker offline and failure scenarios',['node','dev/qa_sw_loading_v517816.cjs'],45),
 ('Player content preserved',['node','dev/qa_ko_full_v517813.cjs'],25),
 ('Reading restoration and per-context completeness',['node','dev/qa_ko_reading_v517812.cjs'],25),
 ('DOM translation and source text preservation',['node','dev/qa_ko_dom_v517816.cjs'],30),
 ('PWA language preference',['node','dev/qa_ko_pwa_lang_vm.cjs'],25),
 ('Install page language',['node','dev/qa_ko_install_vm.cjs'],25),
 ('Installed app prompt',['node','dev/qa_install_vm.cjs'],25),
]:run(*tool)
for file in [*sorted((ROOT/'src').glob('*.js')),*sorted((ROOT/'locales').glob('*.js')),ROOT/'sw.js',ROOT/'pwa-install.js']:
 run('JavaScript syntax '+file.relative_to(ROOT).as_posix(),['node','--check',str(file)],15)
if '--skip-browsers' not in sys.argv:
 run('English/Japanese/Korean actual UI + Chinese residue',[sys.executable,'dev/qa_locale_browser_v517816.py'],170)
 run('Four languages, on-demand draw, failure, emulated mobile',[sys.executable,'dev/qa_mobile_loading_v517816.py'],180)
status='PASS' if steps and all(s['passed'] for s in steps) else 'FAIL'
report={'version':'V5.17.8.16','status':status,'dateUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'passed':sum(s['passed'] for s in steps),'total':len(steps),'steps':steps,'subreports':{},'limitations':['PWA installation/cache-upgrade tests use a Service Worker mock (browser SW is disabled in sandbox)','Chromium is not physical iPhone Safari; needs manual device and GitHub Pages QA','Performance reduction derived from startup request graphs and uncompressed bytes, not measured mobile connection speed']}
for name in ['qa_asset_map_v517816.json','qa_mobile_loading_v517816.json','qa_locale_browser_v517816.json','qa_startup_budget_v517816.json']:
 p=ROOT/'dev'/name
 if p.exists():
  try:report['subreports'][name]=json.loads(p.read_text(encoding='utf8'))
  except Exception as e:report['subreports'][name]={'error':str(e)}
(ROOT/'dev/qa_mobile_suite_v517816.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('RELEASE GATE',status,report['passed'],'/',report['total'],flush=True)
sys.exit(0 if status=='PASS' else 1)
