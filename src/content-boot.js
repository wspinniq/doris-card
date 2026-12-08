/* V5.17.8 — content-first startup. Runtime stays classic-script global for legacy add-ons.
 * Authoritative text is in feature JSON, IDs/mechanics in data/cards.json.
 * A missing essential resource MUST NOT run an incomplete game. */
(()=>{
 'use strict';
 const files={mechanics:'data/cards.json',cards:'locales/zh-TW/cards.json',defaults:'locales/zh-TW/ui_defaults.json',reading:'locales/zh-TW/reading.json',labels:'locales/zh-TW/labels.json',enLabels:'locales/en/labels.json',backup:'locales/zh-TW/backup.json',mailboxZh:'locales/zh-TW/mailbox_ui.json',mailboxEn:'locales/en/mailbox_ui.json',mailboxJa:'locales/ja/mailbox_ui.json',jaReading:'locales/ja/reading.json',jaGuide:'locales/ja/guide_extras.json',jaGlue:'locales/ja/reading_glue.json',achievements:'achievements.json'};
 const root=document.getElementById('app');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function resource(path){
  const response=await fetch(new URL(path,document.baseURI),{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error(path+' HTTP '+response.status);
  return response.json();
 }
 function requireValue(test,label){if(!test)throw Error('Malformed content resource: '+label)}
 function bootErrorText(key){
  const fallback={title:'貓貓正在整理書架',message:'文字資料沒有完整載入。請確認網路後重新整理；離線使用時，請先連線開啟一次新版。',retry:'重新載入'};
  const locale=window.__catI18n?.current||document.documentElement.lang;
  const emergency={ja:{title:'にゃんこは本棚を整理中',message:'ゲームの文章を読み込めなかったよ。通信状況を確認して再読み込みしてね。',retry:'再読み込み'},en:{title:'The cat is tidying the bookshelf',message:'Game text could not be loaded. Check your connection and reload.',retry:'Reload'}};
  const base=(emergency[locale]||fallback)[key];
  return window.__catI18n?.has?.('startup',key)?window.__catI18n.t('startup',key,base):base;
 }
 function script(path){return new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=new URL(path,document.baseURI).href;el.async=false;
  el.onload=resolve;el.onerror=()=>reject(Error('Could not load '+path));document.body.appendChild(el);
 })}
 function validateCore(payload){
  const {mechanics,cards,defaults,reading,jaReading,jaGuide,jaGlue,labels,enLabels,backup,mailboxZh,mailboxEn,mailboxJa,achievements}=payload;
  requireValue(Array.isArray(mechanics?.cards)&&mechanics.cards.length===63,'data/cards.json');
  requireValue(cards?.locale==='zh-TW'&&cards.cards&&Object.keys(cards.cards).length===63,'zh-TW/cards.json');
  requireValue(defaults?.locale==='zh-TW'&&defaults.sections?.['首頁']&&defaults.sections?.['隨機文案'],'zh-TW/ui_defaults.json');
  requireValue(reading?.locale==='zh-TW'&&reading.banks&&Object.keys(reading.banks).length>=15,'zh-TW/reading.json');
  requireValue(jaReading?.locale==='ja'&&jaReading.banks&&typeof jaReading.banks==='object','ja/reading.json');
  requireValue(jaGuide?.locale==='ja'&&jaGuide.third&&Object.keys(jaGuide.third).length===10,'ja/guide_extras.json');
  requireValue(jaGlue?.locale==='ja'&&jaGlue.roles?.persona&&jaGlue.deep50,'ja/reading_glue.json');
  requireValue(labels?.locale==='zh-TW'&&labels.labels?.groups?.length===6,'zh-TW/labels.json');
  requireValue(enLabels?.locale==='en'&&enLabels.labels?.groupSubtitles,'en/labels.json');
  requireValue(backup?.locale==='zh-TW'&&backup.entries,'zh-TW/backup.json');
  requireValue(mailboxZh?.locale==='zh-TW'&&mailboxEn?.locale==='en'&&mailboxJa?.locale==='ja'&&Object.keys(mailboxZh.entries).length===Object.keys(mailboxEn.entries).length&&Object.keys(mailboxZh.entries).length===Object.keys(mailboxJa.entries).length,'mailbox_ui.json');
  requireValue(achievements?.schema==='norwegian-cat-achievements'&&Array.isArray(achievements.achievements),'achievements.json');
  const list=mechanics.cards.map((core,index)=>{
   const expected=index+1;
   requireValue(core.id===expected&&cards.cards[String(expected)]?.name,'card '+expected);
   return Object.assign({},core,cards.cards[String(expected)]);
  });
  return {cards:list,ui58Defaults:defaults.sections,reading:reading.banks,readingJa:jaReading.banks,guideJa:jaGuide,readingGlueJa:jaGlue,labels:labels.labels,englishGroupDescriptions:enLabels.labels.groupSubtitles,backup:backup.entries,mailboxUi:{'zh-TW':mailboxZh.entries,en:mailboxEn.entries,ja:mailboxJa.entries},achievements};
 }

 function attachReadingLocaleManager(){
  const live=window.__catContent.reading;
  const chinese=JSON.parse(JSON.stringify(live));
  const japanese=window.__catContent.readingJa;
  function assignLeaves(target,original,translated){
   for(const key of Object.keys(original)){
    const first=original[key];
    const jp=translated&&typeof translated==='object'?translated[key]:undefined;
    if(typeof first==='string')target[key]=typeof jp==='string'?jp:first;
    else if(first&&typeof first==='object'&&target[key]&&typeof target[key]==='object')assignLeaves(target[key],first,jp);
   }
  }
  window.__catReadingLocale={
   get completeness(){return {translated:6431,total:6431}},
   // Language switching does not change which cards were drawn.
   switchResult(previous,next){
    const state=window.__catOracleQA?.state;
    if(!state||state.stage!=='result'||!state.result?.length)return;
    const key=JSON.stringify({cards:state.result.map(card=>card.id),mode:state.mode,topic:state.topic,answers:state.answers,deep:!!state.deepMode});
    if(state.__readingLocaleKey!==key){state.__readingLocaleKey=key;state.__readingLocaleCache={}}
    if(state.reading)state.__readingLocaleCache[previous]=state.reading;
    state.reading=state.__readingLocaleCache[next]||null;
   },
   apply(locale){assignLeaves(live,chinese,locale==='ja'?japanese:null);return locale==='ja'?'ja':'zh-TW'}
  };
  window.__catReadingLocale.apply(window.__catI18n?.current||'zh-TW');
 }
 async function run(){
  try{
   const values=await Promise.all(Object.entries(files).map(async ([key,path])=>[key,await resource(path)]));
   window.__catContent=validateCore(Object.fromEntries(values));
   attachReadingLocaleManager();
   // Original source order is important: the mailbox and stars call shared game globals.
   for(const file of ['src/backup-panel.js','src/game.js','src/notify.js','src/mailbox.js','src/stars.js'])await script(file);
   document.documentElement.dataset.catContentReady='true';
   document.dispatchEvent(new CustomEvent('cat-content-ready',{detail:{version:window.CatRelease?.version||'V5.17.8.8'}}));
  }catch(error){
   console.error('[Cat Content] Startup failed:',error);
   if(root){root.textContent='';const message=document.createElement('div');message.className='cat-content-error';
    message.style.cssText='margin:clamp(40px,15vh,120px) auto;padding:24px;max-width:450px;text-align:center;line-height:1.9;color:#f5e8d3;background:#253044;border:1px solid #9d8764;border-radius:18px';
    const h=document.createElement('h2');h.textContent=bootErrorText('title');
    const p=document.createElement('p');p.textContent=bootErrorText('message');
    const small=document.createElement('small');small.textContent=String(error?.message||error);
    const button=document.createElement('button');button.type='button';button.textContent=bootErrorText('retry');button.style.cssText='padding:10px 20px;border-radius:9px;cursor:pointer';button.onclick=()=>location.reload();
    message.append(h,p,button,document.createElement('br'),small);root.append(message);
   }
  }
 }
 window.__catContentStartup=run();
})();
