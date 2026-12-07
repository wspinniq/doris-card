/* V5.17.7 — content-first startup. Runtime stays classic-script global for legacy add-ons.
 * Authoritative text is in feature JSON, IDs/mechanics in data/cards.json.
 * A missing essential resource MUST NOT run an incomplete game. */
(()=>{
 'use strict';
 const files={mechanics:'data/cards.json',cards:'locales/zh-TW/cards.json',defaults:'locales/zh-TW/ui_defaults.json',reading:'locales/zh-TW/reading.json',labels:'locales/zh-TW/labels.json',enLabels:'locales/en/labels.json',backup:'locales/zh-TW/backup.json',mailboxZh:'locales/zh-TW/mailbox_ui.json',mailboxEn:'locales/en/mailbox_ui.json',achievements:'achievements.json'};
 const root=document.getElementById('app');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function resource(path){
  const response=await fetch(new URL(path,document.baseURI),{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error(path+' HTTP '+response.status);
  return response.json();
 }
 function requireValue(test,label){if(!test)throw Error('Malformed content resource: '+label)}
 function script(path){return new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=new URL(path,document.baseURI).href;el.async=false;
  el.onload=resolve;el.onerror=()=>reject(Error('Could not load '+path));document.body.appendChild(el);
 })}
 function validateCore(payload){
  const {mechanics,cards,defaults,reading,labels,enLabels,backup,mailboxZh,mailboxEn,achievements}=payload;
  requireValue(Array.isArray(mechanics?.cards)&&mechanics.cards.length===63,'data/cards.json');
  requireValue(cards?.locale==='zh-TW'&&cards.cards&&Object.keys(cards.cards).length===63,'zh-TW/cards.json');
  requireValue(defaults?.locale==='zh-TW'&&defaults.sections?.['首頁']&&defaults.sections?.['隨機文案'],'zh-TW/ui_defaults.json');
  requireValue(reading?.locale==='zh-TW'&&reading.banks&&Object.keys(reading.banks).length>=15,'zh-TW/reading.json');
  requireValue(labels?.locale==='zh-TW'&&labels.labels?.groups?.length===6,'zh-TW/labels.json');
  requireValue(enLabels?.locale==='en'&&enLabels.labels?.groupSubtitles,'en/labels.json');
  requireValue(backup?.locale==='zh-TW'&&backup.entries,'zh-TW/backup.json');
  requireValue(mailboxZh?.locale==='zh-TW'&&mailboxEn?.locale==='en'&&Object.keys(mailboxZh.entries).length===Object.keys(mailboxEn.entries).length,'mailbox_ui.json');
  requireValue(achievements?.schema==='norwegian-cat-achievements'&&Array.isArray(achievements.achievements),'achievements.json');
  const list=mechanics.cards.map((core,index)=>{
   const expected=index+1;
   requireValue(core.id===expected&&cards.cards[String(expected)]?.name,'card '+expected);
   return Object.assign({},core,cards.cards[String(expected)]);
  });
  return {cards:list,ui58Defaults:defaults.sections,reading:reading.banks,labels:labels.labels,englishGroupDescriptions:enLabels.labels.groupSubtitles,backup:backup.entries,mailboxUi:{'zh-TW':mailboxZh.entries,en:mailboxEn.entries},achievements};
 }
 async function run(){
  try{
   const values=await Promise.all(Object.entries(files).map(async ([key,path])=>[key,await resource(path)]));
   window.__catContent=validateCore(Object.fromEntries(values));
   // Original source order is important: the mailbox and stars call shared game globals.
   for(const file of ['src/backup-panel.js','src/game.js','src/notify.js','src/mailbox.js','src/stars.js'])await script(file);
   document.documentElement.dataset.catContentReady='true';
   document.dispatchEvent(new CustomEvent('cat-content-ready',{detail:{version:window.CatRelease?.version||'V5.17.7'}}));
  }catch(error){
   console.error('[Cat Content] Startup failed:',error);
   if(root){root.textContent='';const message=document.createElement('div');message.className='cat-content-error';
    message.style.cssText='margin:clamp(40px,15vh,120px) auto;padding:24px;max-width:450px;text-align:center;line-height:1.9;color:#f5e8d3;background:#253044;border:1px solid #9d8764;border-radius:18px';
    const h=document.createElement('h2');h.textContent='貓貓正在整理書架';
    const p=document.createElement('p');p.textContent='文字資料沒有完整載入。請確認網路後重新整理，離線使用時請先在網路正常時開啟新版。';
    const small=document.createElement('small');small.textContent=String(error?.message||error);
    const button=document.createElement('button');button.type='button';button.textContent='重新載入';button.style.cssText='padding:10px 20px;border-radius:9px;cursor:pointer';button.onclick=()=>location.reload();
    message.append(h,p,button,document.createElement('br'),small);root.append(message);
   }
  }
 }
 window.__catContentStartup=run();
})();
