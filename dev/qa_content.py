#!/usr/bin/env python3
"""V5.17.8.8 static integrity test. Run from project root: python dev/qa_content.py"""
from pathlib import Path
import json,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
errors=[]

def check(ok,message):
 print(('PASS' if ok else 'FAIL')+'  '+message)
 if not ok:errors.append(message)

def load(relative):return json.loads((ROOT/relative).read_text(encoding='utf-8'))
for file in ROOT.rglob('*.json'):
 try:json.loads(file.read_text(encoding='utf-8'))
 except Exception as exc:errors.append(f'{file.relative_to(ROOT)} JSON: {exc}')
check(not errors,'All project JSON parses')
html=(ROOT/'index.html').read_text(encoding='utf-8')
check('content-boot.js?v=5.17.8.8' in html and 'cat-app-version" content="V5.17.8.8"' in html,'Main entry and release version')
check('const cards = [' not in html and 'ui58Defaults={' not in html,'INDEX has no embedded deck or main UI catalog')
check('cat-oracle-offline-v5.17.8.8' in (ROOT/'sw.js').read_text(),'PWA cache version')
for file in ROOT.rglob('*.js'):
 result=subprocess.run(['node','--check',str(file)],capture_output=True,text=True)
 if result.returncode:errors.append(f'JS syntax: {file.relative_to(ROOT)}: {result.stderr[:250]}')
check(not any('JS syntax' in item for item in errors),'JavaScript syntax (node --check)')
core=load('data/cards.json')['cards'];zh=load('locales/zh-TW/cards.json')['cards'];en=load('locales/en/cards.json')['cards']
check([x['id'] for x in core]==list(range(1,64)),'Canonical 63 card IDs remain ordered')
check(set(map(str,range(1,64)))==set(zh)==set(en),'Cards have matching locale IDs')
for number in range(1,64):
 entry=zh[str(number)]
 check_ok=all(k in entry for k in ['name','scene','core','positive','caution','synthesis','keys','focus','step'])
 if not check_ok:errors.append('Chinese card fields: '+str(number))
check(not any('Chinese card fields' in x for x in errors),'Chinese cards retain all editorial fields')
read=load('locales/zh-TW/reading.json')['banks']
check(len(read)>=20 and all(bool(v) for v in read.values()),'Reading dictionaries externalized and nonempty')
check(all(len(read[k])==22 for k in ['contextual46Arc','contextual45Body','contextual48Titles','contextual48Openings']), 'All 22 scenario-specific reading scopes present')
labels=load('locales/zh-TW/labels.json')['labels']
check(len(labels['groups'])==6 and len(labels['topics'])==5,'Canonical topic and card groups maintained')
ui=load('ui_text.json');default=load('locales/zh-TW/ui_defaults.json')['sections'];en_ui=load('locales/en/ui.json')['sections']
check(set(ui)==set(default),'Editable UI has all default sections')
check(all(set(v)==set(default[k]) for k,v in ui.items()),'Editable UI has same keys as fallback defaults')
check(all(set(v)<=set(en_ui.get(k,{})) for k,v in ui.items()),'English legacy UI covers editable entries')
placeholder=lambda s:set(re.findall(r'\{(?:[A-Za-z_][A-Za-z0-9_]*|[0-9]+)\}',str(s)))
for section,fields in default.items():
 for key,v in fields.items():
  a=v if isinstance(v,list) else [v]
  b=ui.get(section,{}).get(key)
  b=b if isinstance(b,list) else [b]
  if not b or placeholder(a[0])!=placeholder(b[0]):errors.append('UI placeholders: '+section+' / '+key)
check(not any('UI placeholders:' in x for x in errors),'Chinese UI parameter sets maintained')
for relative in ['locales/zh-TW/common.json','locales/en/common.json','locales/zh-TW/mailbox_ui.json','locales/en/mailbox_ui.json']:
 check(bool(load(relative)['entries']),relative+' loaded')
mail_zh=load('locales/zh-TW/mailbox_ui.json')['entries'];mail_en=load('locales/en/mailbox_ui.json')['entries'];check(set(mail_zh)==set(mail_en),'Mailbox labels use matching stable IDs')
with (ROOT/'sw.js').open(encoding='utf-8') as f:sw=f.read()
for required in ['data/cards.json','locales/zh-TW/cards.json','locales/zh-TW/reading.json','locales/zh-TW/ui_defaults.json','locales/zh-TW/mailbox_ui.json','locales/en/mailbox_ui.json','src/game.js','src/content-boot.js','src/stars.js','src/mailbox.js','achievements.json']:
 if not (ROOT/required).is_file():errors.append('Missing core file '+required)
 if './'+required not in sw:errors.append('Missing PWA precache '+required)
check(not any('Missing core file' in x or 'Missing PWA precache' in x for x in errors),'All required content and scripts precached for PWA')
for locale in ['zh-TW','en','ja']:
 d=load('locales/'+locale+'/ui_stable.json')['entries']
 check(len(d)==363,locale+' stable UI contains 363 translation keys')
check(len(load('locales/en/mail.json')['templates'])==766,'English letters preserve 766 template translations')
check(len(load('locales/ja/cards.json')['cards'])==63 and all(all(isinstance(x.get(k),str) and x[k] for k in ['scene','positive','caution','synthesis','focus','step']) for x in load('locales/ja/cards.json')['cards'].values()),'Japanese 63 full card readings are present')
check(len(load('locales/ja/mail_titles.json')['titles'])==766,'Japanese titles preserve 766 letter IDs')
check(len(load('locales/ja/mail.json')['templates'])==766,'Japanese 766 complete letters are present')
check(len(load('locales/ja/mailbox_ui.json')['entries'])==len(mail_zh),'Japanese mailbox labels preserve IDs')
check(all(len(load('locales/'+l+'/install.json')['entries'])==52 for l in ['zh-TW','en','ja']),'Install page three-language keys')
check('ja' in (ROOT/'locales/i18n.js').read_text(),'Japanese language option is wired')
check('manifest.ja.webmanifest' in sw,'Japanese PWA manifest is precached')
check(len(load('achievements.json')['achievements'])==24,'Achievements preserve 24 IDs')
print('\n'+('QA PASS' if not errors else 'QA FAIL: '+str(len(errors))+' error(s)'))
for error in errors:print('  - '+error)
sys.exit(1 if errors else 0)
