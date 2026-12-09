#!/usr/bin/env python3
"""Negative regression tests: ensure localization gate fails on deliberately broken fixtures.
Creates a temporary *partial* copy; never changes the actual release source.
"""
import pathlib,tempfile,shutil,json,subprocess,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
SCRIPT='dev/qa_locale_keys_v517815.py'
required=[SCRIPT,'src/game.js','pwa-install.js','locales/legacy_ui_map.json','dev/locale_literal_allowlist_v517815.json']
for lang in ['zh-TW','en','ja','ko']:
 for name in ['ui_stable.json','system.json','common.json','mailbox_ui.json','install.json']:
  if (ROOT/'locales'/lang/name).exists():required.append(f'locales/{lang}/{name}')
for lang in ['en','ja','ko']:
 for name in ['ui.json','cards.json','mail.json']:required.append(f'locales/{lang}/{name}')
with tempfile.TemporaryDirectory(prefix='cat_locale_guard_') as folder:
 r=pathlib.Path(folder)
 for rel in required:
  src=ROOT/rel;dst=r/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
 def run():return subprocess.run([sys.executable,str(r/SCRIPT)],cwd=r,capture_output=True,text=True,timeout=30)
 def mutate(rel,action):
  f=r/rel;original=f.read_text(encoding='utf-8')
  try:
   obj=json.loads(original); action(obj);f.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding='utf-8')
   test=run();return test.returncode,test.stdout+test.stderr
  finally:f.write_text(original,encoding='utf-8')
 result=run(); assert result.returncode==0, result.stdout+result.stderr
 scenarios=[]
 def verify(name,callback,reason):
  code,detail=callback()
  success=code!=0 and reason in detail
  scenarios.append((name,success,detail[:300]))
  print(('PASS' if success else 'FAIL'),name,flush=True)
  if not success:print(detail[:1100])
 verify('missing KO UI stable ID is rejected',lambda:mutate('locales/ko/ui_stable.json',lambda x:x['entries'].pop('ui.menu.006')),'missing_ui_stable')
 verify('missing JA alias translation is rejected',lambda:mutate('locales/ja/ui.json',lambda x:x['sections']['功能選單'].pop('星光紀念冊')),'missing_legacy_ui')
 verify('KO raw Chinese sentence is rejected',lambda:mutate('locales/ko/system.json',lambda x:x['namespaces']['settings'].__setitem__('languageNotice','這段中文不應出現在韓文版')),'han_residue_in_translation')
 # A newly added untranslated UI call must be registered and translated in all three languages.
 f=r/'src/game.js';old=f.read_text(encoding='utf-8')
 try:
  f.write_text(old+'\nvoid ui58H("功能選單","新增介面文字尚未翻譯");\n',encoding='utf-8')
  result=run()
  verify('new unregistered source UI text is rejected',lambda:(result.returncode,result.stdout+result.stderr),'unregistered_source_call')
 finally:f.write_text(old,encoding='utf-8')
 try:
  f.write_text(old+'\nconst badNewUI=`<h2>新的中文玩家介面</h2>`;\n',encoding='utf-8')
  result=run()
  verify('new hardcoded Chinese HTML text is rejected',lambda:(result.returncode,result.stdout+result.stderr),'new_hardcoded_chinese_markup')
 finally:f.write_text(old,encoding='utf-8')
 assert all(item[1] for item in scenarios),scenarios
 print(f'NEGATIVE-GATE TEST PASS {len(scenarios)}/{len(scenarios)}')
