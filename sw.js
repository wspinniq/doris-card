/* Norwegian Cat Oracle V5.17.8.14 | offline shell, network-first updates.
 * Cache ONLY public app source and translations, not user records or API responses.
 * Optional art/sound files retain their browser-defined behavior; no bulk downloads.
 */
'use strict';
const CACHE='cat-oracle-offline-v5.17.8.14';
const PREFIX='cat-oracle-offline-';
const CORE=[
 './','./index.html','./install.html','./install/','./manifest.webmanifest','./manifest.ja.webmanifest','./manifest.ko.webmanifest',
 './pwa-install.js','./pwa-install.css','./ui_text.json','./mail_content.json',
 './locales/i18n.js','./locales/install-i18n.js','./locales/legacy_ui_map.json',
 './locales/zh-TW/ui_stable.json','./locales/zh-TW/system.json','./locales/zh-TW/install.json',
 './data/cards.json','./achievements.json',
 './src/content-boot.js','./src/backup-panel.js','./src/game.js','./src/notify.js','./src/mailbox.js','./src/stars.js',
 './locales/zh-TW/ui_defaults.json','./locales/zh-TW/cards.json','./locales/zh-TW/reading.json','./locales/zh-TW/labels.json','./locales/zh-TW/backup.json','./locales/zh-TW/common.json',
 './locales/en/common.json','./locales/en/labels.json','./locales/en/mailbox_ui.json','./locales/zh-TW/mailbox_ui.json',
 './locales/en/ui_stable.json','./locales/en/ui.json','./locales/en/system.json',
 './locales/en/install.json','./locales/en/cards.json','./locales/en/mail.json','./locales/en/reading.js',
 './locales/ja/ui_stable.json','./locales/ja/ui.json','./locales/ja/system.json',
 './locales/ja/common.json','./locales/ja/labels.json','./locales/ja/cards.json',
 './locales/ja/mail.json','./locales/ja/mail_titles.json','./locales/ja/mailbox_ui.json','./locales/ja/install.json',
 './locales/ja/backup.json','./locales/ja/reading.json','./locales/ja/guide_extras.json','./locales/ja/reading_glue.json',
 './locales/ko/ui_stable.json','./locales/ko/ui.json','./locales/ko/ui_defaults.json','./locales/ko/system.json','./locales/ko/common.json',
 './locales/ko/labels.json','./locales/ko/cards.json','./locales/ko/mail.json','./locales/ko/mail_titles.json','./locales/ko/mailbox_ui.json','./locales/ko/install.json','./locales/ko/backup.json','./locales/ko/reading.json','./locales/ko/guide_extras.json','./locales/ko/reading_glue.json'
];
function canonical(url){const u=new URL(url);u.search='';u.hash='';return u.href}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Upgrade atomically: keep the previous complete cache if any required file is missing.
  await Promise.all(CORE.map(async path=>{
   const url=new URL(path,self.registration.scope);
   const response=await fetch(url,{cache:'reload'});
   if(!response.ok||response.type==='opaque')throw Error('Required offline resource failed: '+path);
   await cache.put(url.href,response);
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
