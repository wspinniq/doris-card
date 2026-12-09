/* V5.17.8: shared language preference, separate install-page dictionaries. */
(()=>{
 'use strict';
 const KEY='NorwegianCat_Language_v5170';
 const valid=x=>['zh-TW','en','ja','ko'].includes(x);
 let requested='';try{requested=new URL(location.href).searchParams.get('lang')||''}catch(_){}
 let saved='';try{saved=localStorage.getItem(KEY)||''}catch(_){}
 let current=valid(requested)?requested:(valid(saved)?saved:(/^ja\b/i.test(navigator.language||'')?'ja':(/^ko\b/i.test(navigator.language||'')?'ko':(/^en\b/i.test(navigator.language||'')?'en':'zh-TW'))));
 let entries={},fallback={"brand":"挪威貓貓","language.label":"語言","hero.title":"挪威貓貓<br>直覺神諭卡","hero.lead":"有些問題，不一定需要答案。<br>讓挪威貓貓陪你，換個角度看看世界。","features.label":"APP 特色","feature.free":"免費使用","feature.account":"無需註冊","feature.light":"輕量安裝","install.action.default":"了解如何加入主畫面","install.note.default":"不強制安裝，想來的時候再來就好。","guide.title":"讓貓貓住進主畫面","guide.subtitle":"依手機系統，完成幾個簡單步驟","platform.label":"選擇手機系統","step.android1":"使用 <strong>Chrome</strong> 開啟這個頁面；若從 LINE 進入，請先在瀏覽器中開啟。","step.android2":"若上方按鈕顯示「安裝挪威貓貓」，可直接按下；若沒有顯示安裝提示，請先開啟遊戲首頁。","step.android3":"在 Chrome 的 <strong>⋮ 選單</strong> 選擇「安裝應用程式」或「加入主畫面」，依畫面確認即可。","step.ios1":"使用 <strong>Safari</strong> 開啟，點選上方的「前往遊戲並加入主畫面」進入真正的遊戲頁面。","step.ios2":"在<strong>遊戲頁面</strong>點 Safari 的<strong>分享</strong>選單，選擇「加入主畫面」。","step.ios3":"如有「作為網頁 App 開啟」選項，請開啟它，再按「新增」。桌面圖示就能直接進入遊戲。","alert.title":"你目前可能在 LINE 等 App 內建瀏覽器","alert.body":"為了順利安裝，請用右上角選單改成「以 Safari／Chrome 開啟」。若找不到選項，可以複製遊戲網址到瀏覽器。","alert.copyGame":"複製遊戲網址","guide.platform.ios":"iPhone／iPad・Safari 操作指引","guide.platform.android":"Android・Chrome 操作指引","guide.note.ios":"iPhone 無法由網頁直接按鈕啟動安裝。請在遊戲頁面使用 Safari 的「加入主畫面」，確保桌面圖示通往遊戲。","guide.note.android":"Android 的安裝提示須由瀏覽器提供。如果未出現，仍可透過本頁最下方的「進入遊戲」按鈕前往遊戲，並在遊戲選單手動安裝。","install.action.installed":"已加入主畫面 · 進入遊戲","install.note.installed":"貓貓已經在主畫面，不需要重複安裝。","install.action.ios":"前往遊戲並加入主畫面","install.note.ios":"請在 Safari 的遊戲頁面操作「加入主畫面」。","install.action.android":"安裝挪威貓貓","install.note.android":"透過系統安裝提示，將挪威貓貓加入桌面。","install.action.manual":"查看加入主畫面的方法","install.note.manual":"沒有安裝提示也沒關係，可以從瀏覽器選單加入。","install.note.declined":"這次先不安裝也沒關係，隨時都可以回來。","install.note.failed":"瀏覽器暫時沒有提供安裝提示，請從 Chrome 選單選擇安裝。","qr.title":"換手機開啟更方便","qr.description":"用手機掃描 QR Code，就能打開這個安裝頁面。","qr.shareLabel":"分享網址：","disclaimer":"貓貓信件與心情罐頭保存在使用者裝置上。安裝桌面 APP 後，資料不一定會自動從原瀏覽器轉移；已有收藏時，建議先在原瀏覽器匯出「完整收藏備份」，再於桌面版匯入。","footer.copyright":"© 挪威貓貓直覺神諭卡","footer.share":"分享給朋友","footer.enter":"進入遊戲","copy.success":"✓ 已複製","copy.prompt":"請複製以下網址：","share.title":"挪威貓貓直覺神諭卡","share.text":"有些問題，不一定需要答案。把挪威貓貓帶回桌面。","page.title":"挪威貓貓直覺神諭卡｜安裝到手機主畫面","page.description":"把挪威貓貓放進手機主畫面。免費、不需註冊，一個輕量的陪伴入口。","page.brandAria":"開啟挪威貓貓直覺神諭卡","page.iconAlt":"挪威貓貓灰階幾何圖示","qr.aria":"掃描安裝頁面 QR Code"},ready=false;
 function updateManifest(){const link=document.querySelector('link[rel="manifest"]');if(!link)return;const inInstall=/(?:\/install\/)(?:index\.html)?$/.test(location.pathname);link.href=(inInstall?'../':'./')+(current==='ko'?'manifest.ko.webmanifest':current==='ja'?'manifest.ja.webmanifest':'manifest.webmanifest')}
 const htmlEscape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const rich=s=>htmlEscape(s).replace(/&lt;(\/?strong|br)&gt;/g,'<$1>');
 const t=key=>typeof entries[key]==='string'?entries[key]:typeof fallback[key]==='string'?fallback[key]:key;
 function apply(){
  document.documentElement.lang=current;updateManifest();
  document.querySelector('#cat-install-language')?.setAttribute('aria-label','Language / 語言 / 表示言語 / 언어');
  for(const el of document.querySelectorAll('[data-i18n]'))el.textContent=t(el.dataset.i18n);
  for(const el of document.querySelectorAll('[data-i18n-rich]'))el.innerHTML=rich(t(el.dataset.i18nRich));
  for(const el of document.querySelectorAll('[data-i18n-aria]'))el.setAttribute('aria-label',t(el.dataset.i18nAria));
  for(const el of document.querySelectorAll('[data-i18n-alt]'))el.setAttribute('alt',t(el.dataset.i18nAlt));
  document.title=t('page.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content',t('page.description'));
  const picker=document.querySelector('#cat-install-language');if(picker)picker.value=current;
  document.dispatchEvent(new CustomEvent('cat-install-language-changed',{detail:{language:current,ready}}));
 }
 async function load(){
  const paths=['locales/zh-TW/install.json','locales/en/install.json','locales/ja/install.json','locales/ko/install.json'];
  let raw;
  try{raw=await Promise.all(paths.map(async p=>{const r=await fetch(new URL(p,document.baseURI),{cache:'no-store'});if(!r.ok)throw Error(p+' HTTP '+r.status);return r.json()}));}
  catch(e){console.warn('[Cat install i18n] Cannot load a dictionary',e);ready=true;apply();return;}
  if(raw[0]?.locale==='zh-TW'&&raw[0]?.entries&&typeof raw[0].entries==='object')fallback=raw[0].entries;
  const english=raw[1]?.locale==='en'&&raw[1]?.entries&&typeof raw[1].entries==='object'?raw[1].entries:{};
  englishEntries=english;japaneseEntries=raw[2]?.locale==='ja'&&raw[2].entries?raw[2].entries:{};koreanEntries=raw[3]?.locale==='ko'&&raw[3].entries?raw[3].entries:{};entries=current==='ko'?koreanEntries:current==='ja'?japaneseEntries:current==='en'?englishEntries:fallback;ready=true;apply();
 }
 function set(next){
  if(!valid(next))return false;
  current=next;entries=current==='ko'?koreanEntries:current==='ja'?japaneseEntries:current==='en'?englishEntries:fallback;
  try{localStorage.setItem(KEY,current)}catch(_){}
  apply();return true;
 }
 let englishEntries={},japaneseEntries={},koreanEntries={};
 const done=load();
 // More robust deterministic switching: when the resources arrive, keep English available.
 document.addEventListener('change',e=>{if(e.target?.id==='cat-install-language')set(e.target.value)});
 if(valid(requested)){try{localStorage.setItem(KEY,current)}catch(_){}
  // Keep user changes in Preferences authoritative after the initial link handoff.
  try{const url=new URL(location.href);url.searchParams.delete('lang');history.replaceState(history.state,'',url.pathname+url.search+url.hash)}catch(_){}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply();
 window.CatInstallI18n={get current(){return current},get ready(){return ready},t,set,apply,done};
})();
