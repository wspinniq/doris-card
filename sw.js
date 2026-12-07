/* Norwegian Cat Oracle V5.17.7 | offline shell, network-first updates.
 * Cache ONLY public app source and translations, not user records or API responses.
 * Optional art/sound files retain their browser-defined behavior; no bulk downloads.
 */
'use strict';
const CACHE='cat-oracle-offline-v5.17.7';
const PREFIX='cat-oracle-offline-';
const CORE=[
 './','./index.html','./install.html','./install/','./manifest.webmanifest',
 './pwa-install.js','./pwa-install.css','./ui_text.json','./mail_content.json',
 './locales/i18n.js','./locales/install-i18n.js','./locales/legacy_ui_map.json',
 './locales/zh-TW/ui_stable.json','./locales/zh-TW/system.json','./locales/zh-TW/install.json',
 './data/cards.json','./achievements.json',
 './src/content-boot.js','./src/backup-panel.js','./src/game.js','./src/notify.js','./src/mailbox.js','./src/stars.js',
 './locales/zh-TW/ui_defaults.json','./locales/zh-TW/cards.json','./locales/zh-TW/reading.json','./locales/zh-TW/labels.json','./locales/zh-TW/backup.json','./locales/zh-TW/common.json',
 './locales/en/common.json','./locales/en/labels.json','./locales/en/mailbox_ui.json','./locales/zh-TW/mailbox_ui.json',
 './locales/en/ui_stable.json','./locales/en/ui.json','./locales/en/system.json',
 './locales/en/install.json','./locales/en/cards.json','./locales/en/mail.json','./locales/en/reading.js'
];
function canonical(url){const u=new URL(url);u.search='';u.hash='';return u.href}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // An optional page may be absent in an older GitHub repo; do not abort install.
  await Promise.allSettled(CORE.map(async path=>{
   const url=new URL(path,self.registration.scope);
   const response=await fetch(url,{cache:'reload'});
   if(response.ok&&response.type!=='opaque')await cache.put(url.href,response);
  }));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin!==self.location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
 const path=u.pathname.toLowerCase();
 // No private, remote, or sound payload caching; keep the cache size predictable.
 if(path.includes('/assets/sounds/'))return;
 const isStatic=r.mode==='navigate'||/\.(?:html|js|css|json|webmanifest)$/i.test(path)||u.pathname===new URL(self.registration.scope).pathname;
 if(!isStatic)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=canonical(r.url);
  try{
   const fresh=await fetch(r);
   if(fresh.ok&&fresh.type!=='opaque')await cache.put(key,fresh.clone());
   return fresh;
  }catch(err){
   const hit=await cache.match(key)||((r.mode==='navigate')?await cache.match(new URL('./index.html',self.registration.scope).href):null);
   if(hit)return hit;
   throw err;
  }
 })());
});
