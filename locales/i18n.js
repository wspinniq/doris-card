/* Norwegian Cat Oracle V5.17.8.14 | Korean localization editorial QA
 * Stable IDs; no translation of user-authored content; no external translation API.
 * English translations are explicitly curated JSON files. Missing templates fall back to zh-TW.
 */
(()=>{
 'use strict';
 const KEY='NorwegianCat_Language_v5170'; // Shared with the standalone install page.
 const valid=lang=>['zh-TW','en','ja','ko'].includes(lang);
 let saved=''; try{saved=localStorage.getItem(KEY)||''}catch(_){}
 let launchLanguage='';
 try{launchLanguage=new URL(location.href).searchParams.get('lang')||''}catch(_){}
 const standalone=window.matchMedia?.('(display-mode: standalone)')?.matches===true||navigator.standalone===true;
 let current=(standalone&&valid(saved))?saved:(valid(launchLanguage)?launchLanguage:(valid(saved)?saved:(/^ja\b/i.test(navigator.language||'')?'ja':(/^ko\b/i.test(navigator.language||'')?'ko':(/^en\b/i.test(navigator.language||'')?'en':'zh-TW')))));
 if(valid(launchLanguage)&&!(standalone&&valid(saved))){try{localStorage.setItem(KEY,current)}catch(_){}}
 // Keep the language in the install handoff URL for iOS homescreen installation;
 // a Preferences change keeps the query up to date so it never pins a stale language.
 let ui={},cards={},mail={},files={},systemEn={},systemZh={},stableEn={},stableZh={},legacyMap={},enLabels={},readyResolved=false,languageRefresh=false;
 let common={},jaCommon={},jaCards={},jaMail={},jaMailTitles={},jaSystem={},jaStable={},jaLabels={},jaUI={};
 let koCommon={},koCards={},koMail={},koMailTitles={},koSystem={},koStable={},koLabels={},koUI={};
 const originalText=new WeakMap(),originalAttrs=new WeakMap();
 const translateLiteral=(v)=>{const dict=current==='ko'?koCommon:current==='ja'?jaCommon:common;return Object.prototype.hasOwnProperty.call(dict,v)?dict[v]:null};
 function updateManifest(){const link=document.querySelector('link[rel="manifest"]');if(!link)return;const inInstall=/(?:\/install\/)(?:index\.html)?$/.test(location.pathname);link.href=(inInstall?'../':'./')+(current==='ko'?'manifest.ko.webmanifest':current==='ja'?'manifest.ja.webmanifest':'manifest.webmanifest')}
 const esc=str=>String(str??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const sanitizeText=v=>typeof v==='string'&&v.length<=12000?v:null;
 async function getJSON(rel){
  try{
   if(location.protocol==='file:')return null;
   const ctr=new AbortController(),id=setTimeout(()=>ctr.abort(),9000);
   let result;
   try{result=await fetch(new URL(rel,document.baseURI),{credentials:'same-origin',cache:'no-store',signal:ctr.signal});}finally{clearTimeout(id)}
   if(!result.ok)throw Error('HTTP '+result.status);
   return await result.json();
  }catch(e){console.warn('[Cat i18n] Could not load '+rel,e?.message||e);return null}
 }
 const api={
  get current(){return current},get renderingLanguage(){return languageRefresh},valid,
  get ready(){return ready},get completeness(){return current==='ko'?'initial-translation-complete; QA pending':current==='ja'?'initial-translation-complete; QA pending':'existing'},
  get supported(){return ['zh-TW','en','ja','ko']},
  has(namespace,key,locale=current){return typeof ({en:systemEn,ja:jaSystem,ko:koSystem,'zh-TW':systemZh}[locale]||systemZh)[namespace]?.[key]==='string'},
  stableKey(section,legacyKey){return legacyMap[section]?.[legacyKey]||null},
  info(){return {language:current,loaded:readyResolved,uiFields:Object.values(ui).reduce((n,s)=>n+Object.keys(s).length,0),cards:Object.keys(cards).length,mailTemplates:Object.keys(mail).length,resources:files,stableUI:{zh:Object.keys(stableZh).length,en:Object.keys(stableEn).length,ja:Object.keys(jaStable).length,ko:Object.keys(koStable).length}}},
  uiValue(section,key){
   if(current==='zh-TW')return null;
   const stableId=legacyMap[section]?.[key];
   const dict=current==='ko'?koStable:current==='ja'?jaStable:stableEn;const sec=current==='ko'?koUI:current==='ja'?jaUI:ui;
   const val=(stableId&&Object.prototype.hasOwnProperty.call(dict,stableId))?dict[stableId]:sec[section]?.[key];
   return typeof val==='string'?val:Array.isArray(val)&&val.length?val:null;
  },
  uiText(stableId,zh='',params={}){
   const dict=current==='en'?stableEn:current==='ja'?jaStable:current==='ko'?koStable:stableZh;
   const template=Object.prototype.hasOwnProperty.call(dict,stableId)?dict[stableId]:
    (Object.prototype.hasOwnProperty.call(stableZh,stableId)?stableZh[stableId]:zh);
   if(typeof template!=='string')return zh;
   return template.replace(/\{([A-Za-z0-9_]+)\}/g,(match,name)=>Object.prototype.hasOwnProperty.call(params,name)?String(params[name]):match);
  },
  card(id,field){
   if(current==='zh-TW')return null;
   const dictionary=current==='ko'?koCards:current==='ja'?jaCards:cards;
   if(field==='keys'){
    const keys=dictionary[String(id)]?.keys;
    if(Array.isArray(keys)&&keys.length)return keys;
    const core=dictionary[String(id)]?.core;
    return typeof core==='string'?core.split(',').map(x=>x.trim()).filter(Boolean):null;
   }
   return sanitizeText(dictionary[String(id)]?.[field]);
  },
  groupName(zh){return current==='ko'?koLabels.groupNames?.[zh]||zh:current==='ja'?jaLabels.groupNames?.[zh]||zh:current==='en'?enLabels.groupNames?.[zh]||zh:zh},
  groupSubtitle(zh){return current==='ko'?koLabels.groupSubtitles?.[zh]||zh:current==='ja'?jaLabels.groupSubtitles?.[zh]||zh:current==='en'?enLabels.groupSubtitles?.[zh]||zh:zh},
  // Shared, stable display keys. Player records and IDs are never translated.
  t(namespace,key,zh='',params={}){
   const dictionary=(current==='en'?systemEn:current==='ja'?jaSystem:current==='ko'?koSystem:systemZh)[namespace]||{};
   const value=dictionary[key];
   const backup=systemZh[namespace]?.[key];
   const template=typeof value==='string'?value:typeof backup==='string'?backup:String(zh??'');
   return template.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g,(whole,name)=>Object.prototype.hasOwnProperty.call(params,name)?String(params[name]):whole);
  },
  achievement(item){
   const fallback={title:item?.title||'',description:item?.description||''};
   const localized=(current==='en'?systemEn:current==='ja'?jaSystem:current==='ko'?koSystem:systemZh).achievements?.[item?.id];
   return localized&&typeof localized.title==='string'&&typeof localized.description==='string'?localized:fallback;
  },
  error(error,kind='generic'){
   const reason=String(error?.message||error||'');
   if(current==='zh-TW')return reason;
   const type=/儲存|資料庫|quota|storage|indexeddb/i.test(reason)?'storage':kind;
   const dict=current==='ko'?koSystem:current==='ja'?jaSystem:systemEn;return dict.errors?.[type]||dict.errors?.generic||reason;
  },
  lookupMail(templateKey,locale=current){const dict=locale==='ko'?koMail:locale==='ja'?jaMail:mail;const val=dict[templateKey];return val&&sanitizeText(val.title)&&sanitizeText(val.body)?{title:val.title,body:val.body}:null},
  snapshotMail(templateKey,title,body){
   const item={'zh-TW':{title:String(title),body:String(body)}};
   const en=api.lookupMail(templateKey,'en');if(en)item.en={title:en.title,body:en.body};
   const japanese=api.lookupMail(templateKey,'ja');if(japanese)item.ja={title:japanese.title,body:japanese.body};
   const korean=api.lookupMail(templateKey,'ko');if(korean)item.ko={title:korean.title,body:korean.body};
   return item;
  },
  letter(record){
   const zh=record?.translations?.['zh-TW']||{title:record.title,body:record.body};
   if(current==='zh-TW')return {...zh,fallback:false};
   const localized=record?.translations?.[current]||api.lookupMail(record.templateKey,current);
   return localized?{...localized,fallback:false}:(current==='ja'||current==='ko')?{...zh,title:(current==='ko'?koMailTitles:jaMailTitles)[record?.templateKey]||zh.title,fallback:true}:{...zh,fallback:true};
  },
  tr(zh,en){return current==='en'?en:current==='ja'?(jaCommon[zh]||zh):current==='ko'?(koCommon[zh]||zh):zh},
  // Single entry: Home menu > Preferences > Language. No picker in the top bar.
  control(){return `<div class="catprefs-language-control"><label for="cat-language-select">${current==='ko'?'표시 언어':current==='ja'?'表示言語':current==='en'?'Display language':'顯示語言'}</label><select id="cat-language-select" data-cat-language name="language" aria-label="Language / 語言 / 表示言語 / 언어"><option value="zh-TW" ${current==='zh-TW'?'selected':''}>繁體中文</option><option value="en" ${current==='en'?'selected':''}>English</option><option value="ja" ${current==='ja'?'selected':''}>日本語</option><option value="ko" ${current==='ko'?'selected':''}>한국어 (미리보기)</option></select>${current==='ko'?'<p class="cat-i18n-note" style="flex-basis:100%">한국어 콘텐츠는 전체 초벌 번역이 완료되었어요. 문장 감수와 휴대전화·PWA 실기기 테스트는 아직 남아 있어요.</p>':''}</div>`},
  translateDOM(root){
   if(!root)return;
   // Nodes in the player's journal, letters and inputs are data, not UI strings.
   const excluded='.mood-content,[data-user-content],[contenteditable],textarea,input,select,option,.catmail-letter p,.catmail-preview';
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
   let n;while((n=walker.nextNode())){
    const parent=n.parentElement;
    if(!parent||parent.closest(excluded))continue;
    const original=originalText.has(n)?originalText.get(n):n.nodeValue;
    if(!originalText.has(n))originalText.set(n,original);
    if(current==='zh-TW'){
     if(n.nodeValue!==original)n.nodeValue=original;
     continue;
    }
    const match=/^(\s*)(.*?)(\s*)$/s.exec(original||'');
    if(!match)continue;
    const translation=translateLiteral(match[2]);
    // Restore the original when the new language has no mapping; never leave stale text from a previous locale.
    const output=translation!==null?match[1]+translation+match[3]:original;
    if(n.nodeValue!==output)n.nodeValue=output;
   }
   const candidates=root.querySelectorAll?root.querySelectorAll('[aria-label],[placeholder],[title]'):[];
   for(const el of candidates){
    if(el.matches('textarea,input')&&el.value)continue;
    let original=originalAttrs.get(el);if(!original){original={};originalAttrs.set(el,original)}
    for(const attr of ['aria-label','placeholder','title']){
     if(!el.hasAttribute(attr))continue;
     if(!Object.prototype.hasOwnProperty.call(original,attr))original[attr]=el.getAttribute(attr);
     const source=original[attr];const tr=translateLiteral(source);
     el.setAttribute(attr,current!=='zh-TW'&&tr!==null?tr:source);
    }
   }
  },
  afterRender(){api.translateDOM(document.getElementById('app'))},
  set(next){
   if(!valid(next)||next===current)return false;
   const previous=current;
   current=next;
   try{window.__catReadingLocale?.switchResult(previous,next);window.__catReadingLocale?.apply(current)}catch(e){console.warn('[Cat i18n] Reading locale refresh failed',e)}
   try{window.catRefreshGuideLanguagePresentation?.()}catch(e){console.warn('[Cat i18n] Guide translation refresh failed',e)}
   try{localStorage.setItem(KEY,current)}catch(_){}
   try{const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',current);history.replaceState(history.state,'',url.pathname+url.search+url.hash)}}catch(_){}
   document.documentElement.lang=current;updateManifest();
   try{window.ui56NewRound?.()}catch(_){}
   try{window.ui58ApplyPageInfo?.()}catch(_){}
   // Never reprocess user-written text. The mood journal persists and is not translated.
   const pickerHadFocus=!!document.activeElement?.matches?.('[data-cat-language]');
   try{languageRefresh=true;window.render?.()}catch(e){console.warn('[Cat i18n] Rerender failed',e)}finally{languageRefresh=false}
   // Rendering replaces the select node; restore keyboard focus inside Preferences.
   if(pickerHadFocus){try{document.querySelector('[data-cat-language]')?.focus({preventScroll:true})}catch(_){}}
   try{window.__catMailReceiveAPI?.rerender?.()}catch(_){}
   try{window.__catStars?.refreshView?.()}catch(_){}
   try{window.__catAudio?.refreshStatus?.()}catch(_){}
   for(const overlay of (document.querySelectorAll?.('.catcontact-overlay,.modal-overlay,.catmail-overlay,.catbackup-overlay,.cat-backup-panel')||[]))api.translateDOM(overlay);
   document.dispatchEvent(new CustomEvent('cat-language-changed',{detail:{language:current}}));
   return true;
  }
 };
 document.documentElement.lang=current;updateManifest();
 window.__catI18n=api;
 document.addEventListener('change',e=>{
  const select=e.target?.closest?.('[data-cat-language]');if(select)api.set(select.value);
 });
 // Parallel loading: failed translations never interrupt the canonical Chinese game.
 const ready=Promise.all([
  getJSON('locales/en/ui.json'),getJSON('locales/en/cards.json'),getJSON('locales/en/mail.json'),
  getJSON('locales/en/system.json'),getJSON('locales/zh-TW/system.json'),
  getJSON('locales/en/ui_stable.json'),getJSON('locales/zh-TW/ui_stable.json'),getJSON('locales/legacy_ui_map.json'),
  getJSON('locales/en/common.json'),getJSON('locales/en/labels.json'),
  getJSON('locales/ja/ui.json'),getJSON('locales/ja/cards.json'),getJSON('locales/ja/mail.json'),
  getJSON('locales/ja/system.json'),getJSON('locales/ja/ui_stable.json'),getJSON('locales/ja/common.json'),getJSON('locales/ja/labels.json'),getJSON('locales/ja/mail_titles.json'),
  getJSON('locales/ko/ui.json'),getJSON('locales/ko/cards.json'),getJSON('locales/ko/mail.json'),getJSON('locales/ko/system.json'),getJSON('locales/ko/ui_stable.json'),getJSON('locales/ko/common.json'),getJSON('locales/ko/labels.json'),getJSON('locales/ko/mail_titles.json')
 ]).then(([a,b,c,d,e,f,g,h,commonData,labelData,jaUiData,jaCardData,jaMailData,jaSystemData,jaStableData,jaCommonData,jaLabelData,jaMailTitleData,koUiData,koCardData,koMailData,koSystemData,koStableData,koCommonData,koLabelData,koMailTitleData])=>{
  if(a?.locale==='en'&&a.sections&&typeof a.sections==='object')ui=a.sections;
  if(b?.locale==='en'&&b.cards&&typeof b.cards==='object')cards=b.cards;
  if(c?.locale==='en'&&c.templates&&typeof c.templates==='object')mail=c.templates;
  if(d?.locale==='en'&&d.namespaces&&typeof d.namespaces==='object')systemEn=d.namespaces;
  if(e?.locale==='zh-TW'&&e.namespaces&&typeof e.namespaces==='object')systemZh=e.namespaces;
  if(f?.locale==='en'&&f.entries&&typeof f.entries==='object')stableEn=f.entries;
  if(g?.locale==='zh-TW'&&g.entries&&typeof g.entries==='object')stableZh=g.entries;
  if(h?.map&&typeof h.map==='object')legacyMap=h.map;
  if(commonData?.locale==='en'&&commonData.entries&&typeof commonData.entries==='object')common=commonData.entries;
  if(labelData?.locale==='en'&&labelData.labels&&typeof labelData.labels==='object')enLabels=labelData.labels;
  if(jaUiData?.locale==='ja'&&jaUiData.sections)jaUI=jaUiData.sections;
  if(jaCardData?.locale==='ja'&&jaCardData.cards)jaCards=jaCardData.cards;
  if(jaMailData?.locale==='ja'&&jaMailData.templates)jaMail=jaMailData.templates;
  if(jaMailTitleData?.locale==='ja'&&jaMailTitleData.titles)jaMailTitles=jaMailTitleData.titles;
  if(jaSystemData?.locale==='ja'&&jaSystemData.namespaces)jaSystem=jaSystemData.namespaces;
  if(jaStableData?.locale==='ja'&&jaStableData.entries)jaStable=jaStableData.entries;
  if(jaCommonData?.locale==='ja'&&jaCommonData.entries)jaCommon=jaCommonData.entries;
  if(jaLabelData?.locale==='ja'&&jaLabelData.labels)jaLabels=jaLabelData.labels;
  if(koUiData?.locale==='ko'&&koUiData.sections)koUI=koUiData.sections;
  if(koCardData?.locale==='ko'&&koCardData.cards)koCards=koCardData.cards;
  if(koMailData?.locale==='ko'&&koMailData.templates)koMail=koMailData.templates;
  if(koSystemData?.locale==='ko'&&koSystemData.namespaces)koSystem=koSystemData.namespaces;
  if(koStableData?.locale==='ko'&&koStableData.entries)koStable=koStableData.entries;
  if(koCommonData?.locale==='ko'&&koCommonData.entries)koCommon=koCommonData.entries;
  if(koLabelData?.locale==='ko'&&koLabelData.labels)koLabels=koLabelData.labels;
  if(koMailTitleData?.locale==='ko'&&koMailTitleData.titles)koMailTitles=koMailTitleData.titles;
  files={ui:!!a,cards:!!b,mail:!!c,systemEn:!!d,systemZh:!!e,stableEn:!!f,stableZh:!!g,legacyMap:!!h,common:!!commonData,enLabels:!!labelData,jaUI:!!jaUiData,jaCards:!!jaCardData,jaMail:!!jaMailData,jaSystem:!!jaSystemData,jaStable:!!jaStableData,jaCommon:!!jaCommonData,jaLabels:!!jaLabelData,jaMailTitles:!!jaMailTitleData,koUI:!!koUiData,koCards:!!koCardData,koMail:!!koMailData,koSystem:!!koSystemData,koStable:!!koStableData,koCommon:!!koCommonData,koLabels:!!koLabelData,koMailTitles:!!koMailTitleData};readyResolved=true;
  if(current!=='zh-TW'){
   try{languageRefresh=true;window.ui56NewRound?.();window.ui58ApplyPageInfo?.();window.render?.();window.__catMailReceiveAPI?.rerender?.();window.__catStars?.refreshView?.()}catch(e){console.warn('[Cat i18n] Could not refresh localized view',e)}finally{languageRefresh=false}
  }
  document.dispatchEvent(new CustomEvent('cat-i18n-resources-ready',{detail:{language:current}}));
 }).catch(e=>{console.warn('[Cat i18n] Language resources unavailable',e);readyResolved=true});
 const css=document.createElement('style');
 css.id='cat-language-style';
 css.textContent=`.cat-i18n-note{max-width:690px;margin:0 auto 14px;padding:10px 13px;border:1px solid #927b60;border-radius:10px;color:#e7d2b1;font:12px/1.65 system-ui;background:#302d32}.catprefs-language-control{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:4px 0 14px}.catprefs-language-control label{font-size:13px;color:var(--text,#ddd);font-weight:600;flex:0 0 105px}.catprefs-language-control select{color:var(--text,#eee);background:var(--surface,#242a35);border:1px solid var(--gold,#9d8764);border-radius:10px;padding:12px 36px 12px 14px;min-width:0;max-width:100%;flex:1 1 230px;font:inherit;font-size:14px;cursor:pointer;min-height:44px}.catprefs-language-control select:focus-visible{outline:2px solid var(--gold,#c2aa84);outline-offset:3px}.catprefs-language-control select option{color:#1c2631;background:#f1eada}html:is([lang=en],[lang=ja],[lang=ko]) .topbar .brand{min-width:0;flex:1}html:is([lang=en],[lang=ja],[lang=ko]) .brand-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(10px,2.6vw,15px)}@media(max-width:450px){.catprefs-language-control{flex-direction:column;align-items:stretch;gap:7px}.catprefs-language-control label{flex:none}.catprefs-language-control select{width:100%;flex:none}}.catmail-translation-note{display:block;font-size:11px;color:#845c30;margin:0 0 12px}.catmail-translation-label{font-size:11px;color:#b5a894;margin:6px 0 8px}`;
 document.head.append(css);
 const jaLayout=document.createElement('style');
 jaLayout.id='cat-ja-layout-v51787';
 jaLayout.textContent=`html:is([lang=ja],[lang=ko]) :is(.catmail-shell,.catmail-row,.catmail-letter,.catmail-body,.mailbox-page,.mailbox-kind,.catprefs-grid,.guide-panel,.reading-card,.journal-panel,.read-block,.modal-overlay,.catcontact-dialog,.catbackup-overlay){min-width:0}html:is([lang=ja],[lang=ko]) :is(.catmail-letter,.catmail-preview,.catmail-body,.mailbox-kind-text,.mailbox-intro,.mailbox-thanks,.read-block,.reading-card,.journal-panel,.catprefs-choice,.catcontact-dialog,.note){overflow-wrap:anywhere;word-break:normal;line-break:strict}html:is([lang=ja],[lang=ko]) :is(.catmail-letter,.catmail-body,.mailbox-intro,.mailbox-thanks,.read-block,.reading-card,.journal-panel){line-height:1.85}html:is([lang=ja],[lang=ko]) :is(.catmail-row,.mailbox-kind,.catprefs-choice,.mode,.chip,.primary){white-space:normal}html:is([lang=ja],[lang=ko]) :is(input,textarea,select){max-width:100%;box-sizing:border-box}@media(max-width:420px){html:is([lang=ja],[lang=ko]) :is(.catmail-shell,.catmail-body,.mailbox-page,.guide-panel,.reading-card,.journal-panel){max-width:100%}html:is([lang=ja],[lang=ko]) .catprefs-language-control select{font-size:16px}html:is([lang=ja],[lang=ko]) .catmail-row{padding-inline:10px}html:is([lang=ja],[lang=ko]) .mailbox-kind{gap:7px}}`;
 document.head.append(jaLayout);
 const koLayout=document.createElement('style');
 koLayout.id='cat-ko-layout-v51789';
 koLayout.textContent=`html[lang=ko]{font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif}html[lang=ko] :is(.catmail-letter,.catmail-preview,.catmail-body,.mailbox-kind-text,.read-block,.reading-card,.journal-panel,.catcontact-dialog){word-break:keep-all;overflow-wrap:anywhere;line-break:auto}html[lang=ko] :is(.catprefs-language-control select,.catmail-row,.mailbox-kind){min-width:0;max-width:100%}`;
 document.head.append(koLayout);
 // Modals and async panels are often inserted after the main app renders.
 // Watch only added elements (not text edits) to avoid recursively retriggering the observer.
 if(typeof MutationObserver!=='undefined'){
  const observer=new MutationObserver(records=>{
   if(current==='zh-TW')return;
   for(const record of records){for(const node of record.addedNodes){
    if(node.nodeType===1&&(node.matches('.modal-overlay,.catcontact-overlay,.catmail-overlay,.cat-backup-panel,.mood-list')||node.querySelector('.modal-overlay,.catcontact-overlay,.catmail-overlay,.cat-backup-panel,.mood-list'))){
      api.translateDOM(node);
    }else if(node.nodeType===1&&node.closest?.('.modal-overlay,.catcontact-overlay,.catmail-overlay,.mood-list'))api.translateDOM(node);
   }}
  });
  const init=()=>{if(document.body)observer.observe(document.body,{childList:true,subtree:true})};
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
 }

})();
