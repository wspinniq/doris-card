#!/usr/bin/env python3
"""Single-command release gate for V5.17.8.15: Python+Node+Chromium QA.

Run `python3 dev/qa_locale_suite_v517815.py` before every GitHub upload.
All failed checks cause exit code 1 and a machine-readable JSON report.
"""
import json,sys,pathlib,subprocess,shutil,datetime
ROOT=pathlib.Path(__file__).resolve().parents[1]
REPORT=ROOT/'dev/qa_locale_suite_v517815.json'
STEPS=[]

def execute(label,cmd,timeout=130):
 try:
  result=subprocess.run(cmd,cwd=ROOT,capture_output=True,text=True,timeout=timeout)
  passed=result.returncode==0
  output=(result.stdout or '')+(result.stderr or '')
 except (Exception) as exc:
  passed=False;output=str(exc)
 STEPS.append({'name':label,'passed':passed,'command':' '.join(cmd),'outputTail':output[-2500:]})
 print(('PASS' if passed else 'FAIL'),label,flush=True)
 if not passed:print(output[-1200:],flush=True)
 return passed

execute('UI stable IDs, legacy aliases and Chinese-in-translation static audit',[sys.executable,'dev/qa_locale_keys_v517815.py'],25)
execute('Negative tests: broken translations must be rejected',[sys.executable,'dev/qa_locale_guard_selftest_v517815.py'],50)
for test in ['qa_i18n_vm.cjs','qa_ko_boot_vm.cjs','qa_ko_dom_v517814.cjs','qa_ko_install_vm.cjs','qa_ko_pwa_lang_vm.cjs','qa_sw_vm.cjs','qa_ko_full_v517813.cjs','qa_ko_reading_v517812.cjs']:
 execute('Node '+test,['node','dev/'+test],25)
for f in [*sorted((ROOT/'src').glob('*.js')),*sorted((ROOT/'locales').glob('*.js')),ROOT/'sw.js',ROOT/'pwa-install.js']:
 execute('JS syntax '+f.relative_to(ROOT).as_posix(),['node','--check',str(f)],15)
execute('Browser real-click and visible-residue scenarios for en/ja/ko',[sys.executable,'dev/qa_locale_browser_v517815.py'],130)

checks=[]
for rel in ['dev/qa_locale_keys_v517815.json','dev/qa_locale_browser_v517815.json']:
 p=ROOT/rel
 if not p.exists():continue
 try:checks.append({'file':rel,'summary':json.loads(p.read_text(encoding='utf-8'))})
 except Exception as exc:checks.append({'file':rel,'parseError':str(exc)})
status='PASS' if STEPS and all(s['passed'] for s in STEPS) else 'FAIL'
report={'version':'V5.17.8.15','status':status,'executedAtUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'stepCount':len(STEPS),'passedSteps':sum(s['passed'] for s in STEPS),'steps':STEPS,'subReports':checks,'limits':['Chromium test uses real UI clicks with local source simulation and blocks external services; IndexedDB success and actual deployed iPhone/PWA upgrades need a separate test','Japanese CJK inspection compares Chinese source phrases instead of banning valid Japanese Kanji','Untested hidden screens and rare branches may still require additional UI coverage']}
REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('TOTAL',status,report['passedSteps'],'/',report['stepCount'],flush=True)
sys.exit(0 if status=='PASS' else 1)
