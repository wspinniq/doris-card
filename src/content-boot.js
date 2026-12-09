/* V5.17.8.16 | Essential Chinese core + one active locale; lazy future locales.
 * Retains the same data objects, IDs, gameplay runtime and IndexedDB schema. */
(()=>{
 'use strict';
 const VERSION='V5.17.8.16';
 const files={mechanics:'data/cards.json',cards:'locales/zh-TW/cards.json',defaults:'locales/zh-TW/ui_defaults.json',reading:'locales/zh-TW/reading.json',labels:'locales/zh-TW/labels.json',backup:'locales/zh-TW/backup.json',mailboxZh:'locales/zh-TW/mailbox_ui.json',achievements:'achievements.json'};
 const root=document.getElementById('app');
 function requireValue(test,label){if(!test)throw Error('Invalid required resource: '+label)}
 async function fetchJSON(path){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),12000);
  try{const response=await fetch(new URL(path,document.baseURI),{cache:'default',credentials:'same-origin',signal:ctl.signal});if(!response.ok)throw Error(path+' HTTP '+response.status);return await response.json()}
  finally{clearTimeout(tm)}
 }
 function task(path){const p=fetchJSON(path);return window.CatLoading?.track?window.CatLoading.track(p,path):p}
 function script(path){return new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=new URL(path,document.baseURI).href;el.async=false;el.onload=resolve;el.onerror=()=>reject(Error('Could not load '+path));document.body.appendChild(el);
 })}
 function validateCore(d){
  const {mechanics,cards,defaults,reading,labels,backup,mailboxZh,achievements}=d;
  requireValue(Array.isArray(mechanics?.cards)&&mechanics.cards.length===63,'data/cards.json');
  requireValue(cards?.locale==='zh-TW'&&Object.keys(cards.cards||{}).length===63,'zh-TW/cards.json');
  requireValue(defaults?.locale==='zh-TW'&&defaults.sections?.['首頁']&&defaults.sections?.['隨機文案'],'zh-TW/ui_defaults.json');
  requireValue(reading?.locale==='zh-TW'&&reading.banks&&Object.keys(reading.banks).length>=15,'zh-TW/reading.json');
  requireValue(labels?.locale==='zh-TW'&&labels.labels?.groups?.length===6,'zh-TW/labels.json');
  requireValue(backup?.locale==='zh-TW'&&backup.entries,'zh-TW/backup.json');
  requireValue(mailboxZh?.locale==='zh-TW'&&mailboxZh.entries,'zh-TW/mailbox_ui.json');
  requireValue(achievements?.schema==='norwegian-cat-achievements'&&Array.isArray(achievements.achievements),'achievements.json');
  const list=mechanics.cards.map((core,i)=>{requireValue(core.id===i+1&&cards.cards[String(i+1)]?.name,'card '+(i+1));return Object.assign({},core,cards.cards[String(i+1)])});
  return {cards:list,ui58Defaults:defaults.sections,reading:reading.banks,
   readingJa:null,guideJa:null,readingGlueJa:null,readingKo:null,guideKo:null,readingGlueKo:null,
   labels:labels.labels,englishGroupDescriptions:{},backup:backup.entries,
   mailboxUi:{'zh-TW':mailboxZh.entries,en:null,ja:null,ko:null},achievements};
 }
 function attachReadingLocaleManager(){
  const live=window.__catContent.reading,original=JSON.parse(JSON.stringify(live));
  const tasks=new Map();let active='zh-TW';
  function applyLeaves(target,baseline,translated){
   for(const key of Object.keys(baseline)){
    const first=baseline[key];const t=translated&&typeof translated==='object'?translated[key]:undefined;
    if(typeof first==='string')target[key]=typeof t==='string'?t:first;
    else if(first&&typeof first==='object'&&target[key]&&typeof target[key]==='object')applyLeaves(target[key],first,t);
   }
  }
  async function ensure(lang){
   if(!['zh-TW','en','ja','ko'].includes(lang))throw Error('Invalid language '+lang);
   if(lang==='zh-TW')return true;
   const content=window.__catContent;
   if(lang==='en'){
    if(!content.mailboxUi.en){const result=await task('locales/en/mailbox_ui.json');requireValue(result?.locale==='en'&&result.entries,'en mailbox');content.mailboxUi.en=result.entries}
    return true;
   }
   const key=lang==='ja'?'Ja':'Ko';
   if(content['reading'+key]&&content['guide'+key]&&content['readingGlue'+key]&&content.mailboxUi[lang])return true;
   if(tasks.has(lang))return tasks.get(lang);
   const job=(async()=>{
    const names=['reading','guide_extras','reading_glue','mailbox_ui'];
    const [r,g,gl,m]=await Promise.all(names.map(x=>task('locales/'+lang+'/'+x+'.json')));
    requireValue(r?.locale===lang&&r.banks&&Object.keys(r.banks).length>15,lang+' reading');
    requireValue(g?.locale===lang&&g.third,lang+' guide');
    requireValue(gl?.locale===lang&&gl.roles&&gl.deep50,lang+' glue');
    requireValue(m?.locale===lang&&m.entries,lang+' mailbox');
    content['reading'+key]=r.banks;content['guide'+key]=g;content['readingGlue'+key]=gl;content.mailboxUi[lang]=m.entries;
    return true;
   })().finally(()=>tasks.delete(lang));tasks.set(lang,job);return job;
  }
  const mgr={
   get completeness(){return {ja:{translated:6431,total:6431},ko:{translated:6431,total:6431}}},
   get active(){return active},
   ensure,
   switchResult(previous,next){
    const state=window.__catOracleQA?.state;
    if(!state||state.stage!=='result'||!state.result?.length)return;
    const key=JSON.stringify({cards:state.result.map(c=>c.id),mode:state.mode,topic:state.topic,answers:state.answers,deep:!!state.deepMode});
    if(state.__readingLocaleKey!==key){state.__readingLocaleKey=key;state.__readingLocaleCache={}}
    if(state.reading)state.__readingLocaleCache[previous]=state.reading;
    state.reading=state.__readingLocaleCache[next]||null;
   },
   apply(lang){
    if(['ja','ko'].includes(lang)&&!window.__catContent['reading'+(lang==='ja'?'Ja':'Ko')])throw Error('Language content must be loaded before applying: '+lang);
    const translation=lang==='ja'?window.__catContent.readingJa:lang==='ko'?window.__catContent.readingKo:null;
    applyLeaves(live,original,translation);active=['ja','ko'].includes(lang)?lang:'zh-TW';return active;
   },
   info:()=>({active,loaded:{ja:!!window.__catContent.readingJa,ko:!!window.__catContent.readingKo},pending:[...tasks.keys()]})
  };
  window.__catReadingLocale=mgr;
  return mgr;
 }
 function localizedError(key){
  const l=window.__catI18n?.current||document.documentElement.lang;
  const dictionary={
   'zh-TW':{title:'貓貓正在整理書架',message:'必要資源沒有完整載入，請檢查網路後重新整理。離線使用前請先連線開啟新版。',retry:'重新載入'},
   en:{title:'The cat is tidying the bookshelf',message:'Required files could not be loaded. Please reconnect and try again.',retry:'Reload'},
   ja:{title:'にゃんこは本棚を整理中',message:'必要なデータを読み込めなかったよ。通信を確認して、もう一度試してね。',retry:'再読み込み'},
   ko:{title:'고양이가 책장을 정리하고 있어요',message:'필요한 자료를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',retry:'다시 불러오기'}
  };
  return (dictionary[l]||dictionary['zh-TW'])[key];
 }
 function displayError(error){
  if(!root)return;root.textContent='';
  const panel=document.createElement('div');panel.className='cat-content-error';panel.style.cssText='margin:clamp(40px,15vh,120px) auto;padding:24px;max-width:450px;text-align:center;line-height:1.9;color:#f5e8d3;background:#253044;border:1px solid #9d8764;border-radius:18px';
  const h=document.createElement('h2');h.textContent=localizedError('title');
  const p=document.createElement('p');p.textContent=localizedError('message');
  const small=document.createElement('small');small.textContent=String(error?.message||error);
  const retry=document.createElement('button');retry.type='button';retry.textContent=localizedError('retry');retry.onclick=()=>location.reload();
  retry.style.cssText='margin:12px;padding:10px 20px;border-radius:10px';panel.append(h,p,retry,document.createElement('br'),small);root.append(panel);
 }
 async function run(){
  try{
   const values=await Promise.all(Object.entries(files).map(async ([key,path])=>[key,await task(path)]));
   window.__catContent=validateCore(Object.fromEntries(values));
   const manager=attachReadingLocaleManager();
   // Initial language JSON and its reading extras are the only selected locale dependencies.
   const selected=window.__catI18n?.current||'zh-TW';
   await Promise.all([window.__catI18n?.ready,manager.ensure(selected)]);
   manager.apply(selected);
   for(const path of ['src/backup-panel.js','src/game.js','src/notify.js','src/mailbox.js','src/stars.js'])await script(path);
   document.documentElement.dataset.catContentReady='true';
   document.dispatchEvent(new CustomEvent('cat-content-ready',{detail:{version:VERSION}}));
   window.CatLoading?.interactive?.();
  }catch(error){console.error('[Cat Content] Startup failed:',error);displayError(error)}
 }
 window.__catContentStartup=run();
})();
