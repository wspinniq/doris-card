/* V5.17.7 | preserved original feature implementation. */

/* CatOracle V5.16.20 -- unified JSON mail catalog, rotating individual daily shuffle. */
(()=>{
'use strict';
if(window.__catMailReceiveCore)return;
window.__catMailReceiveCore=true;
const DB_NAME='NorwegianCat_Mailbox_v2', DB_VERSION=1;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const styles=`
#catmail-entry{position:relative;display:inline-grid;place-items:center;flex:0 0 auto;min-width:39px;height:39px;border-radius:12px;border:1px solid #897453;background:#222e44;color:#e7bf79;font-size:21px;padding:0 9px;line-height:1}
.catmail-unread{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;border-radius:10px;background:#eab3a5;color:#23192a;font:bold 10px/17px system-ui;text-align:center;padding:0 3px;box-shadow:0 0 0 2px #172035}
.catmail-anchor{position:relative!important}
.catmail-overlay{position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box;background:rgba(5,10,20,.79);backdrop-filter:blur(8px);font-family:ui-sans-serif,system-ui,-apple-system,"PingFang TC","Microsoft JhengHei",sans-serif;color:#f6eee2}
.catmail-shell{width:min(100%,510px);max-height:min(88dvh,850px);background:linear-gradient(160deg,#283651,#141d30);border:1px solid #715f49;border-radius:22px;display:flex;flex-direction:column;box-shadow:0 24px 90px #000b;overflow:hidden}
.catmail-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 19px 13px;border-bottom:1px solid #ffffff18}
.catmail-head h2{font-family:Georgia,"Noto Serif TC",serif;font-size:22px;margin:0;font-weight:600;letter-spacing:2px}
.catmail-sub{font-size:11px;color:#cfb483;letter-spacing:2px;margin-bottom:4px}
.catmail-close{border:1px solid #647188;color:#eee1ca;background:transparent;border-radius:50%;width:34px;height:34px;font-size:20px;line-height:1;flex-shrink:0}
.catmail-body{overflow:auto;padding:16px 18px 21px;overscroll-behavior:contain}
.catmail-tabs{display:flex;gap:8px;margin-bottom:17px}
.catmail-tab{flex:1;border-radius:11px;border:1px solid #5a6680;background:#202b41;color:#c3ccdb;padding:11px 6px;min-height:43px;font-size:13px}
.catmail-tab[aria-current="page"]{background:#dcc190;color:#152137;border-color:#dcc190;font-weight:750}
.catmail-row{display:block;width:100%;text-align:left;border:1px solid #46526a;border-radius:13px;padding:14px;background:#1d2a40;color:#f7ede1;margin:0 0 10px}
.catmail-row.unread{border-color:#d3ae70;background:linear-gradient(100deg,#303b55,#1f2c42)}
.catmail-row-top{display:flex;align-items:center;gap:8px;justify-content:space-between}
.catmail-title{font-size:15px;font-weight:700;line-height:1.5}
.catmail-time{color:#a7b4ca;font-size:11px;margin:6px 0 0}
.catmail-preview{font-size:12px;color:#bdc9d9;line-height:1.7;margin-top:6px}
.catmail-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#f3c88f;flex:none}
.catmail-letter{border:1px solid #6f6a6a;background:#f1e9da;color:#344052;border-radius:14px;padding:22px 20px;margin-bottom:16px;box-shadow:inset 0 0 0 2px #f7f1e8}
.catmail-letter h3{font-size:21px;letter-spacing:.5px;color:#313c50;line-height:1.4;margin:0 0 8px}
.catmail-letter .meta{font-size:11px;color:#827762;border-bottom:1px solid #c9bda8;padding-bottom:16px;margin-bottom:18px}
.catmail-letter p{white-space:pre-wrap;font-size:14px;line-height:2;overflow-wrap:anywhere;margin:0 0 12px}
.catmail-letter .sign{text-align:right;margin-top:24px;font-size:13px;color:#756347}
.catmail-button{width:100%;border:1px solid #927d59;border-radius:12px;background:#263650;color:#f1d09b;padding:12px;min-height:44px;margin:6px 0;font-size:13px}
.catmail-button.primary{background:linear-gradient(115deg,#edd09b,#c8a573);color:#1c2839;font-weight:750;border:0}
.catmail-tools{border-top:1px solid #56607866;margin-top:19px;padding-top:12px}
.catmail-tools summary{font-size:12px;color:#c3b596;cursor:pointer;list-style-position:inside;padding:10px 0}
.catmail-hint{font-size:11px;color:#b8c2d1;line-height:1.85;margin:9px 0}
.catmail-empty{background:#1b2941;border-radius:14px;border:1px dashed #526079;text-align:center;padding:29px 12px;line-height:2;color:#bdc7d7;font-size:13px}
.catmail-status{font-size:12px;line-height:1.7;color:#e0c69d;min-height:20px;white-space:pre-wrap}
.catmail-back{border:0;background:transparent;color:#e8c88f;font-size:13px;padding:0 0 14px}
.catmail-config{border:1px solid #505b74;border-radius:14px;padding:16px;background:#202d45;margin:4px 0 16px}
.catmail-config label{display:block;font-size:12px;color:#e9d6b8;margin:12px 0 7px;line-height:1.6}
.catmail-config select,.catmail-config input[type=number]{width:100%;border:1px solid #827999;border-radius:10px;background:#151d32;color:#f4e9e9;font-size:15px;padding:10px 12px;min-height:43px}
.catmail-config input[type=checkbox]{width:19px;height:19px;accent-color:#d5b888;vertical-align:middle;margin-right:7px}
.catmail-config .catmail-switch{display:flex;align-items:center;margin:7px 0 12px;font-weight:700;font-size:14px}
.catmail-config .catmail-switch input{flex-shrink:0}
.catmail-config-row{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.catmail-note{border-left:2px solid #c9ad80;padding:7px 11px;color:#c6c3d3;line-height:1.7;font-size:12px}
.catmail-pill{display:inline-block;border:1px solid #d1aa70;color:#d6b987;border-radius:7px;padding:2px 6px;font-size:10px;line-height:1.4;margin-left:6px}
@media(max-width:480px){
 .catmail-overlay{align-items:flex-start;justify-content:center;padding:max(18px,env(safe-area-inset-top,0px)) 12px max(14px,env(safe-area-inset-bottom,0px));overflow-y:auto;box-sizing:border-box}
 .catmail-shell{width:100%;max-height:calc(100dvh - 42px);border-radius:20px;min-height:0}
 .catmail-body{padding:15px 16px 26px;min-height:0;overflow-y:auto}
}
`;
if(!document.getElementById('catmail-css')){const el=document.createElement('style');el.id='catmail-css';el.textContent=styles;document.head.append(el)}
const allowedTypes=new Set(['日常','關心','紀念','禮物']);
// V5.16.19 | Clean mailbox catalog: one JSON, no legacy date periods or fallback snapshots.
let catalog=null,catalogStatus='信件資料庫載入中',catalogSource='';
const EMPTY_CATALOG={schema:'norwegian-cat-mail',version:2,rules:{daily:{enabled:false,intervalDays:3}},dailyTopics:[],anniversaries:[],holidays:[]};
const MAIL_ID=/^[A-Za-z0-9_-]{1,70}$/;
function validateCatalog(raw){
 if(!raw||raw.schema!=='norwegian-cat-mail'||raw.version!==2||!raw.rules||!raw.rules.daily||!Array.isArray(raw.dailyTopics)||!Array.isArray(raw.anniversaries)||!Array.isArray(raw.holidays)||raw.dailyTopics.length>2000||raw.anniversaries.length>100||raw.holidays.length>100)throw Error('信件資料庫版本或結構不正確');
 const r=raw.rules.daily;
 if(typeof r.enabled!=='boolean'||!Number.isInteger(r.intervalDays)||r.intervalDays<1||r.intervalDays>30||r.firstDelivery!=='first_visit'||r.noRepeat!==true||r.whenExhausted!=='reshuffle'||!Number.isInteger(r.avoidRecentTopics)||r.avoidRecentTopics<0||r.avoidRecentTopics>30||r.preferUnseenVariants!==true)throw Error('日常寄信規則無效');
 const unique=new Set(),bodySet=new Set();let total=0;
 function versions(item,kind){
  if(!item||!MAIL_ID.test(item.id)||unique.has(kind+':'+item.id)||typeof item.enabled!=='boolean'||typeof item.name!=='string'||!item.name.trim()||item.name.length>140||!Array.isArray(item.variants)||!item.variants.length||item.variants.length>10)throw Error('信件主題設定有誤：'+(item?.id||'未命名'));
  unique.add(kind+':'+item.id);
  const seen=new Set();return item.variants.map(v=>{
   if(!v||!/^[A-Z]$/.test(v.id)||seen.has(v.id)||typeof v.title!=='string'||!v.title.trim()||v.title.length>180||typeof v.body!=='string'||!v.body.trim()||v.body.length>9000||v.enabled!==undefined&&typeof v.enabled!=='boolean')throw Error('信件版本有誤：'+item.id);
   seen.add(v.id);total++;
   if(kind==='daily'&&bodySet.has(v.body.trim()))throw Error('日常信件出現完全相同的文案：'+item.id);
   if(kind==='daily')bodySet.add(v.body.trim());
   return {id:v.id,title:v.title,body:v.body,enabled:v.enabled!==false};
  });
 }
 const dailyTopics=raw.dailyTopics.map(t=>{
  const variants=versions(t,'daily');let months=null;
  if(t.months!==undefined){if(!Array.isArray(t.months)||t.months.length<1||t.months.length>12||new Set(t.months).size!==t.months.length||t.months.some(n=>!Number.isInteger(n)||n<1||n>12))throw Error('月份限制無效：'+t.id);months=[...t.months]}
  return {id:t.id,name:t.name,enabled:t.enabled,months,variants};
 });
 const anniversaries=raw.anniversaries.map(a=>{
  const variants=versions(a,'anniversary');
  if(!Number.isInteger(a.minDays)||!Number.isInteger(a.maxDays)||a.minDays<1||a.maxDays>365000||a.minDays>a.maxDays)throw Error('相識天數範圍無效：'+a.id);
  return {id:a.id,name:a.name,enabled:a.enabled,type:a.type||'紀念',tag:a.tag||'',minDays:a.minDays,maxDays:a.maxDays,variants};
 });
 const cal=raw.calendar;
 if(cal!==undefined){
  if(!cal||!Array.isArray(cal.sourceYears)||cal.sourceYears.length!==2||!cal.sourceYears.every(Number.isInteger)||cal.sourceYears[0]>cal.sourceYears[1]||typeof cal.sourceTimezone!=='string')throw Error('節日日曆資訊無效');
 }
 const holidays=raw.holidays.map(h=>{
  const variants=versions(h,'holiday'),rule=h.holiday;
  if(!rule||!['fixed_date','nth_weekday','year_map'].includes(rule.kind)||!Number.isInteger(h.daysBefore)||h.daysBefore<0||h.daysBefore>30||!Number.isInteger(h.daysAfter)||h.daysAfter<0||h.daysAfter>30)throw Error('節日規則無效：'+h.id);
  if(rule.kind==='fixed_date'&&(!Number.isInteger(rule.month)||rule.month<1||rule.month>12||!Number.isInteger(rule.day)||rule.day<1||rule.day>31))throw Error('固定節日日期無效：'+h.id);
  if(rule.kind==='nth_weekday'&&(!Number.isInteger(rule.month)||rule.month<1||rule.month>12||!Number.isInteger(rule.nth)||rule.nth<1||rule.nth>5||!Number.isInteger(rule.weekday)||rule.weekday<0||rule.weekday>6))throw Error('星期規則無效：'+h.id);
  if(rule.kind==='year_map'&&(!rule.yearDates||typeof rule.yearDates!=='object'||Array.isArray(rule.yearDates)||!Object.keys(rule.yearDates).length||Object.entries(rule.yearDates).some(([y,d])=>!/^(19|20|21)\d{2}$/.test(y)||typeof d!=='string'||d.slice(0,4)!==y||!/^\d{4}-\d{2}-\d{2}$/.test(d)||new Date(d+'T12:00:00Z').toISOString().slice(0,10)!==d)))throw Error('年度節日日期表無效：'+h.id);
  return {id:h.id,name:h.name,enabled:h.enabled,type:h.type||'紀念',tag:h.tag||'',daysBefore:h.daysBefore,daysAfter:h.daysAfter,region:h.region||'TW',holiday:rule,variants};
 });
 if(total>10000)throw Error('信件版本總數超過上限');
 const timeline=[...anniversaries].filter(a=>a.enabled).sort((a,b)=>a.minDays-b.minDays);
 for(let i=1;i<timeline.length;i++)if(timeline[i-1].maxDays>=timeline[i].minDays)throw Error('相識紀念時間區間重疊');
 return {schema:raw.schema,version:raw.version,calendar:cal||null,rules:{daily:{...r}},dailyTopics,anniversaries,holidays};
}
async function loadCatalog(){
 try{
  if(location.protocol==='file:')throw Error('file:// 無法讀取外部 JSON，請透過網站或本機 HTTP 伺服器測試');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);let response;
  try{response=await fetch(new URL('mail_content.json',document.baseURI),{cache:'no-store',credentials:'same-origin',signal:controller.signal})}finally{clearTimeout(timer)}
  if(!response.ok)throw Error('HTTP '+response.status);
  const data=await response.text();if(data.length>3000000)throw Error('信件 JSON 檔案過大');
  const value=validateCatalog(JSON.parse(data));catalogSource='mail_content.json';catalogStatus='';return value;
 }catch(e){catalogSource='無法載入';catalogStatus=bk('catalogFailed','信件資料庫未載入。請確認 mail_content.json 已和 index.html 一起部署。');return EMPTY_CATALOG}
}
const catalogReady=loadCatalog().then(x=>(catalog=x,x));
const nowISO=()=>new Date().toISOString();
const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays=(day,n)=>{const x=new Date(day+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const daysBetween=(from,to)=>Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000);
function holidayDate(occasion,year){
 const h=occasion.holiday;
 if(h.kind==='year_map')return h.yearDates[String(year)]||null;
 if(h.kind==='fixed_date'){
  const d=new Date(Date.UTC(year,h.month-1,h.day));
  return d.getUTCFullYear()===year&&d.getUTCMonth()===h.month-1&&d.getUTCDate()===h.day?d.toISOString().slice(0,10):null;
 }
 if(h.kind==='nth_weekday'){
  const first=new Date(Date.UTC(year,h.month-1,1));
  const day=1+(h.weekday-first.getUTCDay()+7)%7+7*(h.nth-1);
  const d=new Date(Date.UTC(year,h.month-1,day));
  return d.getUTCMonth()===h.month-1?d.toISOString().slice(0,10):null;
 }
 return null;
}
function matchingHolidayYear(occasion,today){
 const y=Number(today.slice(0,4));
 for(let year=y-1;year<=y+1;year++){
  const date=holidayDate(occasion,year);
  if(date&&addDays(date,-occasion.daysBefore)<=today&&today<=addDays(date,occasion.daysAfter))return year;
 }
 return null;
}
function hash(input){let h=2166136261;for(let i=0;i<input.length;i++){h^=input.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function randomSeed(){try{const a=new Uint32Array(4);crypto.getRandomValues(a);return Array.from(a,v=>v.toString(16).padStart(8,'0')).join('')}catch(e){return Math.random().toString(36).slice(2)+Date.now().toString(36)}}
function sanitize(s,max=10000){return typeof s==='string'?s.slice(0,max):''}
function validDay(s){return typeof s==='string'&&DAY.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}
function waitRequest(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('無法讀取信件'))})}
let dbPromise;
function db(){if(dbPromise)return dbPromise;dbPromise=new Promise((resolve,reject)=>{let req;try{req=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){reject(e);return}req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('letters'))d.createObjectStore('letters',{keyPath:'id'});if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta',{keyPath:'key'})};req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();dbPromise=null};resolve(d)};req.onerror=()=>reject(req.error||Error('信件資料庫無法開啟'));req.onblocked=()=>reject(Error('請先關閉其他舊版遊戲分頁再試'))}).catch(e=>{dbPromise=null;throw e});return dbPromise}
async function snapshot(){const d=await db();const tx=d.transaction(['letters','meta'],'readonly');const result=await Promise.all([waitRequest(tx.objectStore('letters').getAll()),waitRequest(tx.objectStore('meta').getAll())]);const m=Object.fromEntries(result[1].map(e=>[e.key,e.value]));return {letters:result[0].sort((a,b)=>b.sentDay.localeCompare(a.sentDay)||b.id.localeCompare(a.id)),meta:m}}
async function mutate(fn){const d=await db();return new Promise((resolve,reject)=>{let tx,letterStore,metaStore,fail=false,pending=2,letters,meta,output;try{tx=d.transaction(['letters','meta'],'readwrite');letterStore=tx.objectStore('letters');metaStore=tx.objectStore('meta')}catch(e){reject(e);return}tx.onerror=()=>{fail=true};tx.onabort=()=>reject(tx.error||Error('信件寫入未完成'));tx.oncomplete=()=>resolve(output);const apply=()=>{if(--pending)return;try{const obj={letters,meta:Object.fromEntries(meta.map(e=>[e.key,e.value]))};output=fn(obj)||obj;const newLetters=obj.letters, newMeta=obj.meta;for(const l of newLetters)letterStore.put(l);for(const [key,value] of Object.entries(newMeta))metaStore.put({key,value})}catch(e){fail=true;try{tx.abort()}catch(_){reject(e)}}};const l=letterStore.getAll();const m=metaStore.getAll();l.onsuccess=()=>{letters=l.result;apply()};m.onsuccess=()=>{meta=m.result;apply()};l.onerror=m.onerror=()=>{fail=true;try{tx.abort()}catch(_){}}})}
function makeLetter(id,template,day){return {id,type:template.type,title:template.title,body:template.body,translations:window.__catI18n?.snapshotMail(template.id,template.title,template.body)||{},sentDay:day,receivedAt:nowISO(),readAt:null,templateVersion:catalog?.version||2,templateKey:template.id,attachments:[]}}
const mailbox={letters:[],meta:{}};let currentView='list',openedId=null,statusText='',panel=null,lastIcon=null,unreadCount=0,triggerForSend=null,sendBypass=false,scheduledCheck=null,isChecking=false;
const bk=(key,zh,vars={})=>window.__catI18n?.t?.('backup',key,zh,vars)||zh;
const bkError=(e,type='backup')=>window.__catI18n?.error?.(e,type)||String(e?.message||e||'');
const maxString=(v,n)=>typeof v==='string'?v.slice(0,n):'';
function bodyKey(body){return String(body||'').trim().replace(/\s+/g,' ')}
// For a given calendar period or acquaintance window, send only ONE enabled variant, once.
// V5.16.21 | Annual holiday version rotation: try every A–E before repeats.
// Each year's letter is saved independently; holiday collisions remain independent.
function sendOccasion(o,kind,occasion,day,year=null){
 const id=kind==='holiday'?'holiday-'+occasion.id+'-'+year:'anniversary-'+occasion.id;
 if(o.letters.some(l=>l.id===id))return false;
 const enabled=occasion.variants.filter(v=>v.enabled);
 if(!enabled.length)return false;
 let choices=[];
 if(kind==='holiday'){
  const prefix='holiday:'+occasion.id+':';
  const history=o.letters.filter(l=>typeof l.templateKey==='string'&&l.templateKey.startsWith(prefix)&&validDay(l.sentDay));
  const lastSeen=new Map();
  for(const l of history){
   const variant=l.templateKey.slice(prefix.length);
   const prev=lastSeen.get(variant);
   if(!prev||l.sentDay>prev)lastSeen.set(variant,l.sentDay);
  }
  const unseen=enabled.filter(v=>!lastSeen.has(v.id));
  if(unseen.length){choices=unseen}
  else{
   // After five years, pick the least recently mailed version, with stable
   // player-specific tie-breaking. Never intentionally repeat last year's letter.
   const oldest=Math.min(...enabled.map(v=>Date.parse(lastSeen.get(v.id)+'T12:00:00Z')));
   choices=enabled.filter(v=>Date.parse(lastSeen.get(v.id)+'T12:00:00Z')===oldest);
  }
 }else{
  const used=new Set(o.letters.map(l=>bodyKey(l.body)));
  choices=enabled.filter(v=>!used.has(bodyKey(v.body)));
 }
 if(!choices.length)return false;
 const selected=choices[dailyRank(o.meta.seed+'|'+kind+'|'+occasion.id+'|'+(year||''))%choices.length];
 const record=makeLetter(id,{id:kind+':'+occasion.id+':'+selected.id,type:occasion.type,title:selected.title,body:selected.body},day);
 if(occasion.tag)record.eventTag=occasion.tag;
 o.letters.push(record);return true;
}
// V5.16.20 | Each completed round unlocks a fresh personalized shuffle.
// The round is encoded in the saved letter ID, and each chosen A/B/C/D is
// encoded in templateKey. No separate round counter can drift from backups.
function dailyRank(value){
 // FNV's sequential numeric IDs are correlated: avalanche the bits before ranking.
 let x=hash(value);x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);
 return (x^(x>>>16))>>>0;
}
function dailyHistory(letters){
 const found=[];
 for(const letter of letters){
  if(letter.type!=='日常')continue;
  const id=/^daily-r([1-9]\d*)-([A-Za-z0-9_-]+)$/.exec(letter.id);
  const template=/^daily:([A-Za-z0-9_-]+):([A-Z])$/.exec(letter.templateKey||'');
  if(!id||!template||id[2]!==template[1])continue;
  const round=Number(id[1]);if(!Number.isSafeInteger(round))continue;
  found.push({round,topicId:id[2],variantId:template[2],sentDay:letter.sentDay,receivedAt:letter.receivedAt||''});
 }
 return found;
}
function dailyRoundStatus(letters){
 const history=dailyHistory(letters);
 const round=Math.max(1,...history.map(e=>e.round));
 const current=history.filter(e=>e.round===round);
 return {history,round,current,used:new Set(current.map(e=>e.topicId))};
}
function sendNextDaily(o,day){
 const rules=catalog?.rules.daily;
 if(!rules?.enabled)return false;
 const recent=o.letters.filter(l=>l.type==='日常'&&validDay(l.sentDay)).reduce((max,l)=>l.sentDay>max?l.sentDay:max,'');
 if(recent&&daysBetween(recent,day)<rules.intervalDays)return false;
 const active=catalog.dailyTopics.filter(t=>t.enabled&&t.variants.some(v=>v.enabled));
 if(!active.length)return false;
 const status=dailyRoundStatus(o.letters);
 let round=status.round,used=status.used;
 // Start exactly one new round after every available topic was sent once.
 if(active.every(t=>used.has(t.id))){round++;used=new Set()}
 const month=Number(day.slice(5,7)),seed=o.meta.seed;
 const pool=active.filter(t=>!used.has(t.id)&&(!t.months||t.months.includes(month)));
 if(!pool.length)return false; // Seasonal topics must wait for their suitable months.
 // Prefer avoiding the last N topics of the preceding round, especially near the boundary.
 const previous=status.history.filter(e=>e.round===round-1)
  .sort((a,b)=>a.sentDay.localeCompare(b.sentDay)||a.receivedAt.localeCompare(b.receivedAt));
 const recentTopicIds=new Set((rules.avoidRecentTopics?previous.slice(-rules.avoidRecentTopics):[]).map(e=>e.topicId));
 const beginning=status.history.filter(e=>e.round===round).length<rules.avoidRecentTopics;
 pool.sort((a,b)=>{
  if(beginning){const ar=recentTopicIds.has(a.id)?1:0,br=recentTopicIds.has(b.id)?1:0;if(ar!==br)return ar-br}
  // Send eligible seasonal letters while the season is here, not months later.
  const am=a.months?0:1,bm=b.months?0:1;if(am!==bm)return am-bm;
  return dailyRank(seed+'|cat-daily-round|'+round+'|'+a.id)-dailyRank(seed+'|cat-daily-round|'+round+'|'+b.id)||a.id.localeCompare(b.id);
 });
 const topic=pool[0];
 const versions=topic.variants.filter(v=>v.enabled);
 const prior=status.history.filter(e=>e.topicId===topic.id);
 // Never-used versions first, then the version least recently used.
 // The per-round personal ranking handles ties without making everyone read alike.
 versions.sort((a,b)=>{
  const lastUsed=v=>prior.filter(e=>e.variantId===v.id).reduce((max,e)=>Math.max(max,e.round),0);
  const ar=lastUsed(a),br=lastUsed(b);
  if(rules.preferUnseenVariants&&ar!==br)return ar-br;
  return dailyRank(seed+'|cat-daily-variant|'+topic.id+'|'+round+'|'+a.id)-dailyRank(seed+'|cat-daily-variant|'+topic.id+'|'+round+'|'+b.id)||a.id.localeCompare(b.id);
 });
 const v=versions[0];
 o.letters.push(makeLetter('daily-r'+round+'-'+topic.id,
  {id:'daily:'+topic.id+':'+v.id,type:'日常',title:v.title,body:v.body},day));
 return true;
}
let boundaryTimer=null;
function scheduleNextBoundary(){
 if(boundaryTimer){clearTimeout(boundaryTimer);boundaryTimer=null}
 if(!catalog)return;
 const now=Date.now();
 const midnight=new Date();midnight.setHours(24,0,0,0);
 let next=midnight.getTime();
 const delay=Math.max(50,Math.min(86400000,next-now+60));
 boundaryTimer=setTimeout(()=>{boundaryTimer=null;deliver()},delay);
}
async function deliver(){if(isChecking)return;isChecking=true;try{
 await catalogReady;
 await window.__catI18n?.ready;
 const instant=new Date(),today=localDay(instant);
 await mutate(o=>{
  const m=o.meta;
  if(!m.seed)m.seed=randomSeed();
  if(!validDay(m.installedDay))m.installedDay=today;
  if(validDay(m.lastSeenDay)&&today<m.lastSeenDay)return; // Preserve previous rollback protection.
  // Give unique holiday/anniversary templates priority over daily content on shared dates.
  for(const h of catalog.holidays){
   if(!h.enabled)continue;
   const holidayYear=matchingHolidayYear(h,today);
   if(holidayYear!==null)sendOccasion(o,'holiday',h,today,holidayYear);
  }
  const acquaintanceDays=Math.max(0,daysBetween(m.installedDay,today));
  for(const a of catalog.anniversaries){
   if(a.enabled&&acquaintanceDays>=a.minDays&&acquaintanceDays<=a.maxDays)sendOccasion(o,'anniversary',a,today);
  }
  sendNextDaily(o,today);
  m.lastSeenDay=today;m.lastActiveDay=today;
 });
 await refresh(false);window.__catStars?.syncDerived(false);
}catch(e){statusText=bk('saveFailed','無法保存收信紀錄：{reason}',{reason:bkError(e,'storage')});if(panel)renderPanel();console.warn('[CatMail] delivery failed',e)}
finally{isChecking=false;scheduleNextBoundary()}
}
async function refresh(withUi=true){const s=await snapshot();mailbox.letters=s.letters;mailbox.meta=s.meta;unreadCount=s.letters.filter(x=>!x.readAt).length;syncIcon();if(withUi&&panel)renderPanel()}
function safe(text){return String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function dayLabel(s){return validDay(s)?s.replaceAll('-','/'):window.__catI18n?.tr('未知日期','Unknown date')}
function ml(zh,en){return window.__catI18n?.tr(zh,en)||zh}
function mlKey(key){const locale=['zh-TW','en','ja','ko'].includes(window.__catI18n?.current)?window.__catI18n.current:'zh-TW';return window.__catContent?.mailboxUi?.[locale]?.[key]||window.__catContent?.mailboxUi?.['zh-TW']?.[key]||key;}
function letterText(letter){return window.__catI18n?.letter(letter)||{title:letter.title,body:letter.body,fallback:false}}
function mailType(type){return ({'日常':mlKey('mailbox.ui.001'),'關心':mlKey('mailbox.ui.002'),'紀念':mlKey('mailbox.ui.003'),'禮物':mlKey('mailbox.ui.004')})[type]||type}
function isHome(){try{if(typeof state!=='undefined'&&state&&typeof state.stage==='string')return state.stage==='setup'}catch(e){}return !!document.querySelector('#app .hero-art')}
function clickTarget(e){return e.target.closest('button,a,[role="button"]')}
function isMailboxTrigger(el){return !!el&&(el.id==='catmail-entry'||(el.dataset.action==='function-feature'&&el.dataset.feature==='mailbox'));}
function existingTrigger(){return document.querySelector('#home-function-menu [data-feature="mailbox"]');}
function syncIcon(){
 // The home drawer is now the sole mailbox entry. Keep old injected buttons out of the DOM.
 document.getElementById('catmail-entry')?.remove();
 window.__catNotify?.setMail(unreadCount);
}
function scheduleSync(){if(scheduledCheck)return;scheduledCheck=setTimeout(()=>{scheduledCheck=null;syncIcon()},40)}
function closeInbox(){closeContact();if(panel){panel.remove();panel=null;openedId=null;statusText='';document.body.style.removeProperty('overflow')}}
function openInbox(){if(panel)return;try{if(typeof homeFunctionToggle==='function')homeFunctionToggle(false)}catch(_){}const old=document.querySelector('.modal-overlay');if(old){try{if(typeof closeModal==='function')closeModal()}catch(e){old.remove()}}panel=document.createElement('div');panel.className='catmail-overlay';panel.id='catmail-overlay';panel.innerHTML=`<section class="catmail-shell" role="dialog" aria-modal="true" aria-labelledby="catmail-head-title"><div class="catmail-head"><div><div class="catmail-sub">✦ LETTERS FROM A CAT ✦</div><h2 id="catmail-head-title">${mlKey('mailbox.ui.005')}</h2></div><button class="catmail-close" type="button" data-cm="close" aria-label="${mlKey('mailbox.ui.006')}">×</button></div><div class="catmail-body" id="catmail-body"></div></section>`;document.body.append(panel);document.body.style.overflow='hidden';currentView='list';renderPanel();refresh().catch(e=>{statusText=bk('readFailed','信箱暫時無法讀取：{reason}',{reason:bkError(e,'mail')});renderPanel()});panel.addEventListener('click',handlePanelClick);panel.querySelector('.catmail-close').focus();}
function renderPanel(){if(!panel)return;const root=panel.querySelector('#catmail-body');if(!root)return;const backupWasOpen=!!root.querySelector('.cat-backup-panel[open]');const viewChanged=panel.dataset.activeView!==currentView;panel.dataset.activeView=currentView;const all=mailbox.letters,unread=all.filter(e=>!e.readAt).length;let content='';
 if(currentView==='detail'){const l=all.find(x=>x.id===openedId);if(!l){currentView='list'}else{content=`<button class="catmail-back" data-cm="back">${mlKey('mailbox.ui.007')}</button><div class="catmail-letter"><h3>${safe(letterText(l).title)}</h3><div class="meta">${mlKey('mailbox.ui.008')}　・　${dayLabel(l.sentDay)}　・　${safe(mailType(l.type))}</div><p>${safe(letterText(l).body)}</p>${letterText(l).fallback?`<small class="catmail-translation-note">${mlKey('mailbox.ui.009')}</small>`:''}<div class="sign">${mlKey('mailbox.ui.010')} ฅ^•ﻌ•^ฅ</div></div>`}}
 if(currentView==='list'){content=`<div class="catmail-tabs"><button class="catmail-tab" aria-current="page" type="button">${mlKey('mailbox.ui.011')} ${unread?(' ('+unread+mlKey('mailbox.ui.012')+')'):''}</button><button class="catmail-tab" type="button" data-cm="send">${mlKey('mailbox.ui.013')}</button></div>${catalogStatus?`<p class="catmail-hint" role="status">${safe(catalogStatus)}</p>`:''}${all.length?all.map(l=>`<button class="catmail-row ${l.readAt?'':'unread'}" type="button" data-cm="read" data-id="${safe(l.id)}"><div class="catmail-row-top"><span class="catmail-title">${safe(letterText(l).title)}${!l.readAt?'<span class="catmail-pill">'+mlKey('mailbox.ui.014')+'</span>':''}</span>${!l.readAt?'<span class="catmail-dot" aria-hidden="true"></span>':''}</div><div class="catmail-time">${mlKey('mailbox.ui.008')}　・　${dayLabel(l.sentDay)}　・　${safe(mailType(l.type))}</div><div class="catmail-preview">${safe(letterText(l).body.replace(/\s+/g,' ').slice(0,54))}…</div></button>`).join(''):`<div class="catmail-empty">${mlKey('mailbox.ui.015')}<br>${mlKey('mailbox.ui.016')}</div>`}${window.__catBackupPanel.render('mail')}`}
 root.innerHTML=content+`<div class="catmail-status" role="status">${safe(statusText)}</div>`;
   if(backupWasOpen&&currentView==='list'){const d=root.querySelector('.cat-backup-panel');if(d)d.open=true}
   if(viewChanged)root.scrollTop=0}
async function markRead(id){try{await mutate(o=>{const l=o.letters.find(v=>v.id===id);if(l&&!l.readAt)l.readAt=nowISO()});await refresh(false);window.__catStars?.syncDerived(true);currentView='detail';openedId=id;renderPanel()}catch(e){statusText=bk('markReadFailed','拆信狀態未能儲存，請確認本機儲存權限。');renderPanel()}}
let contactOverlay=null,contactReturnFocus=null;
const DEV_CONTACT='14o.unm@gmail.com';
function closeContact(){
 if(!contactOverlay)return;
 contactOverlay.remove();contactOverlay=null;
 if(contactReturnFocus?.isConnected)contactReturnFocus.focus({preventScroll:true});
 contactReturnFocus=null;
}
function openContact(){
 if(contactOverlay)return;
 contactReturnFocus=document.activeElement;
 const overlay=document.createElement('div');overlay.className='catcontact-overlay';overlay.id='catcontact-overlay';
 overlay.innerHTML=`<section class="catcontact-dialog" role="dialog" aria-modal="true" aria-labelledby="catcontact-title"><button type="button" class="catcontact-x" data-contact="close" aria-label="${safe(mlKey('mailbox.ui.021'))}">×</button><h2 id="catcontact-title">${safe(mlKey('mailbox.ui.022'))}</h2><p>${safe(mlKey('mailbox.ui.023'))}</p><div class="catcontact-mail"><small>${safe(mlKey('mailbox.ui.024'))}</small><strong id="catcontact-address">${DEV_CONTACT}</strong></div><button class="catcontact-copy" type="button" data-contact="copy">${safe(mlKey('mailbox.ui.025'))}</button><a class="catcontact-feedback" href="https://forms.gle/p5v2CoPqrjF1qRa66" target="_blank" rel="noopener noreferrer">${safe(mlKey('mailbox.ui.026'))} <span aria-hidden="true"></span></a><a class="catcontact-link" href="mailto:${DEV_CONTACT}?subject=${encodeURIComponent(mlKey('mailbox.ui.017'))}">${safe(mlKey('mailbox.ui.027'))}</a><div class="catcontact-status" role="status" aria-live="polite" id="catcontact-status"></div><div class="catcontact-notice">${safe(mlKey('mailbox.ui.028'))}<br>${safe(mlKey('mailbox.ui.029'))}</div></section>`;
 document.body.append(overlay);contactOverlay=overlay;
 overlay.addEventListener('click',async e=>{
  if(e.target===overlay||e.target.closest('[data-contact="close"]')){closeContact();return}
  if(e.target.closest('[data-contact="copy"]')){
   let ok=false;
   try{await navigator.clipboard.writeText(DEV_CONTACT);ok=true}catch(_){
    const field=document.createElement('textarea');field.value=DEV_CONTACT;field.style.cssText='position:fixed;opacity:0;left:-9999px';document.body.append(field);field.select();try{ok=document.execCommand('copy')}catch(__){}field.remove();
   }
   const status=overlay.querySelector('#catcontact-status');if(status)status.textContent=ok?mlKey('mailbox.ui.018'):mlKey('mailbox.ui.019');
  }
 });
 overlay.addEventListener('keydown',e=>{
  if(e.key==='Tab'){
   const focusables=[...overlay.querySelectorAll('button,a[href]')].filter(el=>!el.disabled);
   const first=focusables[0],last=focusables.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
 });
 overlay.querySelector('.catcontact-x').focus({preventScroll:true});
}
function invokeSender(){openContact()}
async function moodSnapshot(){try{if(typeof moodRead==='function'){const s=await moodRead();return typeof moodBackup==='function'?moodBackup(s):{version:1,entries:s.entries||[],totalAdded:s.totalAdded||0}}}catch(e){throw Error('心情罐頭無法讀取：'+e.message)}return {version:1,entries:[],totalAdded:0}}
function preserveExtras(value){
 if(value==null)return {collectibles:[]};
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('紀念品資料格式不正確');
 const raw=JSON.stringify(value);
 if(typeof raw!=='string'||raw.length>200000)throw Error('紀念品資料超過大小上限');
 const copy=JSON.parse(raw);
 if(!Array.isArray(copy.collectibles)||copy.collectibles.length>1000)throw Error('紀念品清單格式不正確');
 const seen=new Set();
 for(const e of copy.collectibles){if(!e||typeof e!=='object'||Array.isArray(e)||typeof e.id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(e.id)||seen.has(e.id))throw Error('紀念品編號有誤或重複');seen.add(e.id)}
 return copy;
}
function downloadJSON(obj,name){const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
async function exportAll(){
 statusText=bk('preparing','正在整理備份…');renderPanel();
 try{
  let stars=null,starWarning='';
  try{await window.__catStars?.recordBackup();stars=await window.__catStars?.backupSnapshot()}
  catch(e){starWarning=bk('starWarning',' 注意：星光紀錄未能加入本次備份，請確認本機儲存權限。');console.warn('[CatStars] Backup',e)}
  const [m,s]=await Promise.all([moodSnapshot(),snapshot()]);
  const out={schema:'norwegian-cat-oracle-save',version:2,exportedAt:nowISO(),mood:m,mailbox:{version:1,meta:s.meta,letters:s.letters},extras:preserveExtras(s.meta.extras),uiPreferences:{theme:window.__catTheme?.get()||'moon',audio:window.__catAudio?.get()||{enabled:false,volume:35},language:window.__catI18n?.current||'zh-TW'},...(stars?{achievements:stars}:{})};
  downloadJSON(out,`NorwegianCat_FullSave_${localDay()}.json`);
  statusText=bk('ready','備份已準備下載：{letters} 封信、{moods} 個心情罐頭。',{letters:s.letters.length,moods:m.entries.length})+starWarning;
 }catch(e){console.warn('[Cat Backup] Export failed',e);statusText=bk('exportFailed','備份失敗：{reason}',{reason:bkError(e)})}
 renderPanel();
}
function validateMailbox(data){
 if(!data||data.version!==1||!Array.isArray(data.letters)||data.letters.length>10000||!data.meta||typeof data.meta!=='object'||Array.isArray(data.meta))throw Error('信箱備份格式不正確');
 const validated=[],ids=new Set();
 for(const x of data.letters){
  if(!x||typeof x.id!=='string'||x.id.length>140||!/^[\w-]+$/.test(x.id)||ids.has(x.id)||!allowedTypes.has(x.type)||!validDay(x.sentDay)||typeof x.title!=='string'||!x.title.trim()||x.title.length>200||typeof x.body!=='string'||!x.body.trim()||x.body.length>10000||x.readAt&&Number.isNaN(Date.parse(x.readAt)))throw Error('信件備份內含無法辨識的資料');
  const translations={};if(x.translations!=null){if(!x.translations||typeof x.translations!=='object'||Array.isArray(x.translations))throw Error('信件雙語快照格式不正確');for(const lang of ['zh-TW','en']){const t=x.translations[lang];if(t!==undefined){if(!t||typeof t.title!=='string'||!t.title.trim()||t.title.length>200||typeof t.body!=='string'||!t.body.trim()||t.body.length>10000)throw Error('信件翻譯快照格式不正確');translations[lang]={title:t.title,body:t.body}}}}
  ids.add(x.id);validated.push({id:x.id,type:x.type,title:x.title,body:x.body,translations,sentDay:x.sentDay,receivedAt:typeof x.receivedAt==='string'&&!Number.isNaN(Date.parse(x.receivedAt))?x.receivedAt:nowISO(),readAt:x.readAt||null,templateVersion:2,templateKey:maxString(x.templateKey,120),eventTag:maxString(x.eventTag,30),attachments:Array.isArray(x.attachments)?x.attachments.filter(y=>y&&typeof y.id==='string').slice(0,20):[]});
 }
 const meta={};for(const k of ['seed','installedDay','lastSeenDay','lastActiveDay'])if(Object.prototype.hasOwnProperty.call(data.meta,k))meta[k]=data.meta[k];
 if(meta.seed!=null&&(typeof meta.seed!=='string'||meta.seed.length>100))throw Error('玩家種子無效');
 for(const k of ['installedDay','lastSeenDay','lastActiveDay'])if(meta[k]!=null&&!validDay(meta[k]))throw Error('備份日期無效');
 return {letters:validated,meta};
}
async function importAll(json){if(json?.schema!=='norwegian-cat-oracle-save'||json.version!==2||!json.mailbox)throw Error('不是支援的完整備份格式');const b=validateMailbox(json.mailbox),incomingExtras=preserveExtras(json.extras);if(json.uiPreferences&&(!json.uiPreferences||typeof json.uiPreferences!=='object'||Array.isArray(json.uiPreferences)||!window.__catTheme?.valid(json.uiPreferences.theme)))throw Error('介面配色備份設定不正確');if(json.uiPreferences?.language!==undefined&&!window.__catI18n?.valid(json.uiPreferences.language))throw Error('語言備份設定不正確');if(json.uiPreferences?.audio!==undefined&&!window.__catAudio?.valid(json.uiPreferences.audio))throw Error('互動音效備份設定不正確');if(json.achievements)window.__catStars?.validateBackup(json.achievements);
 if(json.mood&&typeof moodValidate==='function')moodValidate(json.mood);
 await mutate(o=>{
  const map=new Map(o.letters.map(l=>[l.id,l]));
  for(const x of b.letters){const current=map.get(x.id);if(!current){map.set(x.id,x);continue}if(!current.readAt&&x.readAt)current.readAt=x.readAt;const own=current.translations||{},incoming=x.translations||{};current.translations={...incoming,...own}}
  o.letters=[...map.values()];const a=o.meta,z=b.meta;
  if(z.installedDay&&(!a.installedDay||z.installedDay<a.installedDay)){a.installedDay=z.installedDay;if(z.seed)a.seed=z.seed}
  else if(!a.seed&&z.seed)a.seed=z.seed;
  for(const key of ['lastSeenDay','lastActiveDay'])if(z[key]&&(!a[key]||z[key]>a[key]))a[key]=z[key];
  const own=preserveExtras(a.extras),inc=preserveExtras(incomingExtras);const gifts=new Map(own.collectibles.map(v=>[v.id,v]));
  for(const v of inc.collectibles)if(!gifts.has(v.id))gifts.set(v.id,v);
  a.extras={...inc,...own,collectibles:[...gifts.values()]};
 });
 let note=bk('mailMerged','信箱已合併 {count} 封備份信件。',{count:b.letters.length});
 if(json.achievements&&window.__catStars){
  try{await window.__catStars.importBackup(json.achievements);note+=bk('starMerged','星光紀錄也已合併。')}
  catch(e){console.warn('[Cat Backup] Starlight import failed',e);note+=bk('starMergeFailed','星光紀錄未能匯入：{reason}',{reason:bkError(e,'stars')})}
 }
 if(json.mood){
  if(typeof moodMerge==='function'){
   try{await moodMerge(json.mood);note+=bk('moodMerged','心情罐頭也已合併。')}
   catch(e){console.warn('[Cat Backup] Mood import failed',e);note+=bk('moodMergeFailed','但心情罐頭未能匯入：{reason}',{reason:bkError(e)})}
  }else note+=bk('moodUnavailable','目前版本無法處理心情罐頭，請使用原有收藏室匯入功能。');
 }
 if(json.uiPreferences?.theme){window.__catTheme?.set(json.uiPreferences.theme);note+=bk('themeRestored','介面配色已還原。')}
 if(json.uiPreferences?.audio){window.__catAudio?.apply(json.uiPreferences.audio);note+=bk('audioRestored','音效偏好已還原。')}
 if(json.uiPreferences?.language){window.__catI18n?.set(json.uiPreferences.language);note+=bk('languageRestored','語言偏好已還原。')}
 await window.__catStars?.syncDerived(false);return note;
}
async function importFile(f){if(!f||f.size>20*1024*1024)throw Error('備份檔案超過 20 MB');const raw=JSON.parse(await f.text());return importAll(raw)}
function handlePanelClick(e){if(e.target===panel){closeInbox();return}const b=e.target.closest('[data-cm]');if(!b)return;const cmd=b.dataset.cm;if(cmd==='close'){closeInbox();return}if(cmd==='back'){currentView='list';openedId=null;statusText='';renderPanel();return}if(cmd==='send'){invokeSender();return}if(cmd==='read'){markRead(b.dataset.id);return}if(cmd==='export'){exportAll();return}if(cmd==='import'){const input=panel.querySelector('#catmail-file');if(!input)return;input.addEventListener('change',async()=>{const f=input.files?.[0];input.value='';if(!f)return;statusText=bk('checking','正在檢查備份…');renderPanel();try{statusText=await importFile(f);await refresh(false)}catch(err){statusText=bk('importFailed','匯入失敗：{reason}',{reason:bkError(err)})}renderPanel()},{once:true});input.click()}}
document.addEventListener('click',e=>{if(sendBypass||panel||!isHome())return;const el=clickTarget(e);if(!el||!isMailboxTrigger(el))return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();triggerForSend=el;openInbox()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&contactOverlay){e.preventDefault();e.stopImmediatePropagation();closeContact();return}if(e.key==='Escape'&&panel){e.stopImmediatePropagation();closeInbox()}},true);
window.addEventListener('focus',()=>{deliver();scheduleSync()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){deliver();scheduleSync()}});
const observer=new MutationObserver(()=>scheduleSync());if(document.getElementById('app'))observer.observe(document.getElementById('app'),{childList:true,subtree:true});
// Tests / future integration hooks; not accessible via the player UI.
window.__catMailReceiveAPI={deliver,snapshot,openInbox,closeInbox,rerender:()=>{if(panel){statusText='';panel.querySelector('#catmail-head-title').textContent=mlKey('mailbox.ui.005');renderPanel()}},exportAll,importFile,validateMailbox,importAll,localDay,loadCatalog,validateCatalog,
 catalogInfo:()=>({source:catalogSource,warning:catalogStatus,version:catalog?.version||null,topics:catalog?.dailyTopics?.length||0,anniversaries:catalog?.anniversaries?.length||0,holidays:catalog?.holidays?.length||0,holidayVariants:catalog?.holidays?.reduce((n,h)=>n+h.variants.length,0)||0,calendarYears:catalog?.calendar?.sourceYears||null}),
 holidayInfo:()=>catalog?.holidays?.map(h=>({id:h.id,name:h.name,enabled:h.enabled,kind:h.holiday.kind,versions:h.variants.map(v=>v.id),mappedYears:h.holiday.kind==='year_map'?Object.keys(h.holiday.yearDates).length:null}))||[],
 dailyInfo:()=>{const s=dailyRoundStatus(mailbox.letters);return {source:catalogSource,warning:catalogStatus,topics:catalog?.dailyTopics?.length||0,readyVariants:catalog?.dailyTopics?.reduce((n,t)=>n+t.variants.filter(v=>v.enabled).length,0)||0,intervalDays:catalog?.rules?.daily?.intervalDays||null,round:s.round,usedTopicsThisRound:s.used.size,totalDailyLetters:s.history.length,whenExhausted:catalog?.rules?.daily?.whenExhausted||null,avoidRecentTopics:catalog?.rules?.daily?.avoidRecentTopics||0}},
 templateInfo:()=>catalog?{dailyTopics:catalog.dailyTopics,anniversaries:catalog.anniversaries,holidays:catalog.holidays}:null};
deliver().then(scheduleSync);
})();

