/* V5.17.8.16 | verified minimal shell, cache-first versioned assets, opt-in offline pack.
 * Never caches player records: those remain in IndexedDB/localStorage.
 * The browser controls native PWA installation; our counters count verified files only. */
'use strict';
const CACHE='cat-oracle-offline-v5.17.8.16';
const PREFIX='cat-oracle-offline-';
const SCOPE=new URL(self.registration.scope);
const ESSENTIAL=[
 './','./index.html','./install.html','./manifest.webmanifest','./manifest.ja.webmanifest','./manifest.ko.webmanifest',
 './pwa-install.js','./pwa-install.css','./locales/i18n.js','./locales/en/reading.js','./locales/legacy_ui_map.json',
 './src/loading-manager.js','./src/asset-map.js','./src/content-boot.js','./src/backup-panel.js','./src/game.js','./src/notify.js','./src/mailbox.js','./src/stars.js',
 './data/cards.json','./achievements.json','./mail_content.json','./ui_text.json',
 './locales/zh-TW/system.json','./locales/zh-TW/ui_stable.json','./locales/zh-TW/ui_defaults.json','./locales/zh-TW/cards.json',
 './locales/zh-TW/reading.json','./locales/zh-TW/labels.json','./locales/zh-TW/backup.json','./locales/zh-TW/mailbox_ui.json',
 './assets/offline-assets.json','./cardmain01.PNG','./cardsign.png'
];
const LANG_FILES={
 en:['ui','cards','mail','system','ui_stable','common','labels','mailbox_ui'],
 ja:['ui','cards','mail','system','ui_stable','common','labels','mail_titles','mailbox_ui','reading','guide_extras','reading_glue'],
 ko:['ui','cards','mail','system','ui_stable','common','labels','mail_titles','mailbox_ui','reading','guide_extras','reading_glue']
};
const canonical=url=>{const u=new URL(url);u.hash='';u.search='';return u.href};
const staticURL=path=>new URL(path,SCOPE).href;
function allowed(request){const u=new URL(request.url);return request.method==='GET'&&u.origin===SCOPE.origin&&u.pathname.startsWith(SCOPE.pathname)}
async function cacheFile(cache,path,force=false){
 const key=staticURL(path);
 if(!force&&await cache.match(key))return true;
 const response=await fetch(key,{cache:force?'reload':'default'});
 if(!response.ok||response.type==='opaque')throw Error('Offline resource HTTP '+response.status+': '+path);
 await cache.put(key,response.clone());return true;
}
function progress(client,stage,done,total,failed,finished=false){
 if(!client?.postMessage)return;
 try{client.postMessage({type:'CAT_OFFLINE_PROGRESS',stage,done,total,failed,finished,version:CACHE})}catch(_){}
}
async function precacheShell(){
 const cache=await caches.open(CACHE);const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 let cursor=0,done=0,failed=0;
 async function worker(){while(cursor<ESSENTIAL.length){const p=ESSENTIAL[cursor++];try{await cacheFile(cache,p,true)}catch(error){failed++;console.warn('[Cat SW] shell:',p,error);throw error}finally{done++;clients.forEach(c=>progress(c,'shell',done,ESSENTIAL.length,failed,done===ESSENTIAL.length))}}}
 // The install is accepted only if every essential asset has completed successfully.
 await Promise.all([worker(),worker(),worker()]);
 await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(precacheShell()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
// On-demand cache: HTML network first (bounded), immutable-by-release JSON, scripts
// and images cache first. Media are NOT precached automatically.
self.addEventListener('fetch',event=>{
 const r=event.request;if(!allowed(r))return;
 const u=new URL(r.url);const ext=u.pathname.toLowerCase();
 if(ext.includes('/assets/sounds/'))return;
 const navigation=r.mode==='navigate';
 const staticFile=/\.(?:js|css|json|webmanifest|png|jpe?g|webp|svg|gif)$/i.test(u.pathname);
 if(!navigation&&!staticFile)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);const key=canonical(r.url);
  if(!navigation){
   const hit=await cache.match(key);if(hit)return hit;
   const response=await fetch(r);if(response.ok&&response.type!=='opaque'){
    try{await cache.put(key,response.clone())}catch(e){console.warn('[Cat SW] storage quota',e)}
   }
   return response;
  }
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2100);
  try{
   const live=await fetch(r,{signal:controller.signal});
   if(live.ok&&live.type!=='opaque')try{await cache.put(key,live.clone())}catch(_){}
   return live;
  }catch(e){
   const hit=await cache.match(key)||await cache.match(staticURL('./index.html'));
   if(hit)return hit;
   throw e;
  }finally{clearTimeout(timer)}
 })());
});
// Small background language pack after the active PWA installs. This preserves
// offline startup for the player's CURRENT language without prefetching all four.
async function prepareLanguage(client,language){
 const names=LANG_FILES[language];if(!names?.length)return;
 const cache=await caches.open(CACHE);const files=names.map(n=>'./locales/'+language+'/'+n+'.json');
 let done=0,failed=0,cursor=0;
 progress(client,'language',0,files.length,0,false);
 async function worker(){while(cursor<files.length){const p=files[cursor++];try{await cacheFile(cache,p)}catch(e){failed++;console.warn('[Cat SW] language cache',p,e)}finally{done++;progress(client,'language',done,files.length,failed,done===files.length)}}}
 await Promise.all([worker(),worker()]);
}
let ongoing=null;
async function prepareOffline(client,language){
 if(ongoing){progress(client,'offline',ongoing.done,ongoing.total,ongoing.failed,false);return ongoing.promise}
 const cache=await caches.open(CACHE);
 const assetResponse=await fetch(staticURL('./assets/offline-assets.json'),{cache:'default'});
 if(!assetResponse.ok)throw Error('Offline image manifest unavailable');
 const assets=await assetResponse.json();
 const paths=[...ESSENTIAL,...(LANG_FILES[language]||[]).map(n=>'./locales/'+language+'/'+n+'.json'),...(assets.cards||[]),...(assets.covers||[]),...(assets.extra||[])];
 const all=[...new Set(paths)];
 const job={done:0,total:all.length,failed:0,promise:null};ongoing=job;
 progress(client,'offline',0,job.total,0,false);
 let index=0;
 async function worker(){while(index<all.length){const path=all[index++];try{await cacheFile(cache,path)}catch(e){job.failed++;console.warn('[Cat SW] offline pack',path,e)}finally{job.done++;progress(client,'offline',job.done,job.total,job.failed,job.done===job.total)}}}
 job.promise=Promise.all([worker(),worker()]).finally(()=>{ongoing=null});
 return job.promise;
}
self.addEventListener('message',event=>{
 const data=event.data||{};
 if(data.type==='CAT_PREPARE_LANGUAGE'){
  const lang=['en','ja','ko'].includes(data.language)?data.language:'zh-TW';
  if(lang!=='zh-TW')event.waitUntil(prepareLanguage(event.source,lang).catch(e=>console.warn('[Cat SW] language',e)));
  return;
 }
 if(data.type!=='CAT_PREPARE_OFFLINE')return;
 const lang=['en','ja','ko','zh-TW'].includes(data.language)?data.language:'zh-TW';
 event.waitUntil(prepareOffline(event.source,lang).catch(error=>{
  console.error('[Cat SW] Could not prepare offline resources',error);
  progress(event.source,'offline',0,0,1,true);
 }));
});
