/* V5.17.7 | preserved original feature implementation. */

/* CatOracle V5.16.3 -- Quiet starlight keepsake journal. 100% local, no tracking endpoint. */
(()=>{
'use strict';
if(window.__catStars)return;
const DB_NAME='NorwegianCat_StarAchievements',STORE='state',DB_VERSION=1;
const SCHEMA='norwegian-cat-achievements';
const EXPECTED_TYPES=new Set(['stat','wind_faces','unique_cards','same_card','all_spreads','mood_total','mood_days','mail_unique','mail_read','mail_categories','mail_christmas','days_since_install','backup_exports','achievement_total']);
const STAT_KEYS=new Set(['completedReadings','windUses']);
const LABELS=['全部','神諭與直覺','心情罐頭','貓咪信箱','陪伴與時光','收藏與秘密'];
const starT=(key,zh,params={})=>window.__catI18n?.t?.('stars',key,zh,params)||zh;
const starEnglish=()=>window.__catI18n?.current!=='zh-TW';
const starCategory={"全部":"all","神諭與直覺":"oracle","心情罐頭":"mood","貓咪信箱":"mail","陪伴與時光":"time","收藏與秘密":"memory"};
const starCat=zh=>starT('category.'+(starCategory[zh]||'all'),zh);
const starName=a=>window.__catI18n?.achievement?.(a)||{title:a.title,description:a.description};
function starDate(value){
 const iso=String(value||'').slice(0,10);
 if(!starEnglish())return iso;
 const d=new Date(iso+'T12:00:00Z');
 return Number.isNaN(d.getTime())?iso:new Intl.DateTimeFormat(window.__catI18n?.current==='ko'?'ko-KR':window.__catI18n?.current==='ja'?'ja-JP':'en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(d);
}
const starWarning=()=>starEnglish()?starT('genericWarning','星光紀錄暫時無法讀取，請稍後再試。'):warning;

const MAX_INT=10000000;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const validDate=s=>typeof s==='string'&&s.length<50&&Number.isFinite(Date.parse(s));
const difference=(from,to)=>validDay(from)&&validDay(to)?Math.max(0,Math.round((Date.parse(to+'T12:00:00Z')-Date.parse(from+'T12:00:00Z'))/86400000)):0;
const num=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_INT?x:0;
const clone=x=>JSON.parse(JSON.stringify(x));
const dateNow=()=>new Date().toISOString();
const unique=items=>[...new Set(items)];
let catalog=null,source='已載入成就 JSON 備援',warning='',loading=true,dbPromise=null;
let cached=emptyState(),currentFilter='全部',currentRound=null,writeChain=Promise.resolve(),loaded=false;
function emptyState(){return {version:1,firstSeenDay:today(),stats:{windUses:0,completedReadings:0,maxFaceUpUnique:0,backupExports:0},seenCards:[],cardCounts:{},playedModes:[],derived:{moodTotal:0,moodDays:0,mailUnique:0,mailRead:0,mailCategories:0,mailChristmas:0,daysTogether:0},unlocked:{},unseen:[]}}
function validateCatalog(raw){
 if(!raw||raw.schema!==SCHEMA||raw.version!==1||!Array.isArray(raw.achievements)||raw.achievements.length>150)throw Error('星光成就資料庫格式錯誤');
 const ids=new Set();
 const items=raw.achievements.map(a=>{
  if(!a||typeof a.id!=='string'||!/^[a-z0-9_-]{1,90}$/.test(a.id)||ids.has(a.id)||typeof a.title!=='string'||!a.title.trim()||a.title.length>70||typeof a.description!=='string'||a.description.length>380||typeof a.category!=='string'||!LABELS.includes(a.category)||a.category==='全部'||typeof a.hidden!=='boolean'||typeof a.enabled!=='boolean'||typeof a.symbol!=='string'||a.symbol.length>12||!a.condition||!EXPECTED_TYPES.has(a.condition.type)||!Number.isInteger(a.condition.target)||a.condition.target<1||a.condition.target>100000)throw Error('成就條件或內容不正確：'+(a?.id||'未知'));
  if(a.presentation!==undefined){
   const p=a.presentation;
   if(!p||typeof p!=='object'||Array.isArray(p)||!['glimmer','unlock_only'].includes(p.mode)||typeof p.hint!=='string'||p.hint.length>160)throw Error('成就顯示設定不正確：'+a.id);
  }
  if(a.condition.type==='stat'&&!STAT_KEYS.has(a.condition.key))throw Error('未知的統計項目：'+a.id);
  ids.add(a.id);return {...a,condition:{...a.condition}};
 });
 return {schema:SCHEMA,version:1,achievements:items};
}
async function loadCatalog(){
 let base;
 try{base=validateCatalog(window.__catContent.achievements)}catch(e){throw Error('外部成就資料有誤：'+e.message)}
 if(location.protocol==='file:'){source='achievements.json 已載入';return base}
 try{
  const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),3500);
  let response;
  try{response=await fetch(new URL('achievements.json',document.baseURI),{cache:'no-store',credentials:'same-origin',signal:ctrl.signal})}finally{clearTimeout(t)}
  if(!response.ok)throw Error('HTTP '+response.status);
  const txt=await response.text();if(txt.length>300000)throw Error('檔案過大');
  const remote=validateCatalog(JSON.parse(txt));source='achievements.json';return remote;
 }catch(e){source='已載入成就 JSON 備援';warning='暫時讀取內建成就資料；請確認 achievements.json 已部署。';return base}
}
const ready=loadCatalog().then(v=>{catalog=v;loading=false;return v}).catch(e=>{warning=e.message;loading=false;console.warn('[CatStars]',e);return null});
function normalize(raw){
 const s=emptyState();if(!raw||typeof raw!=='object')return s;
 s.firstSeenDay=validDay(raw.firstSeenDay)?raw.firstSeenDay:s.firstSeenDay;
 for(const k of Object.keys(s.stats))s.stats[k]=num(raw.stats?.[k]);
 s.seenCards=unique((Array.isArray(raw.seenCards)?raw.seenCards:[]).filter(id=>Number.isInteger(id)&&id>=1&&id<=63)).slice(0,63);
 s.playedModes=unique((Array.isArray(raw.playedModes)?raw.playedModes:[]).filter(x=>[1,3,5].includes(x))).slice(0,3);
 if(raw.cardCounts&&typeof raw.cardCounts==='object')for(const [k,v] of Object.entries(raw.cardCounts))if(/^(?:[1-9]|[1-5][0-9]|6[0-3])$/.test(k))s.cardCounts[k]=num(v);
 for(const k of Object.keys(s.derived))s.derived[k]=num(raw.derived?.[k]);
 if(raw.unlocked&&typeof raw.unlocked==='object'&&!Array.isArray(raw.unlocked))for(const [k,v] of Object.entries(raw.unlocked).slice(0,180)){
  if(/^[a-z0-9_-]{1,90}$/.test(k)&&validDate(v?.unlockedAt))s.unlocked[k]={unlockedAt:v.unlockedAt};
 }
 s.unseen=unique((Array.isArray(raw.unseen)?raw.unseen:[]).filter(id=>typeof id==='string'&&Object.prototype.hasOwnProperty.call(s.unlocked,id))).slice(0,150);
 return s;
}
function validateBackup(raw){
 if(!raw||raw.version!==1||typeof raw!=='object'||Array.isArray(raw)||!raw.stats||typeof raw.stats!=='object'||Array.isArray(raw.stats)||!Array.isArray(raw.seenCards)||!Array.isArray(raw.playedModes)||!raw.unlocked||typeof raw.unlocked!=='object'||Array.isArray(raw.unlocked)||!raw.derived||typeof raw.derived!=='object'||Array.isArray(raw.derived))throw Error('不支援的星光備份格式');
 const txt=JSON.stringify(raw);if(txt.length>130000)throw Error('星光紀錄太大');
 const n=normalize(raw);
 if(raw.seenCards.length>63||raw.playedModes.length>3||Object.keys(raw.cardCounts||{}).length>63||Object.keys(raw.unlocked).length>180)throw Error('星光備份內容超出限制');
 if(raw.unseen!==undefined&&(!Array.isArray(raw.unseen)||raw.unseen.length>150||raw.unseen.some(id=>typeof id!=='string'||!Object.prototype.hasOwnProperty.call(raw.unlocked,id))||new Set(raw.unseen).size!==raw.unseen.length))throw Error('星光未讀提示資料無效');
 for(const k of Object.keys(n.stats))if(!Number.isSafeInteger(raw.stats[k])||raw.stats[k]<0||raw.stats[k]>MAX_INT)throw Error('星光計數值無效');
 for(const k of Object.keys(n.derived))if(!Number.isSafeInteger(raw.derived[k])||raw.derived[k]<0||raw.derived[k]>MAX_INT)throw Error('星光推導值無效');
 if(!n.firstSeenDay||!validDay(raw.firstSeenDay)||Object.keys(n.unlocked).length!==Object.keys(raw.unlocked).length)throw Error('星光解鎖紀錄無效');
 if(n.seenCards.length!==raw.seenCards.length||n.playedModes.length!==raw.playedModes.length)throw Error('星光收藏清單無效');
 for(const [k,v] of Object.entries(raw.cardCounts||{}))if(!/^(?:[1-9]|[1-5][0-9]|6[0-3])$/.test(k)||!Number.isSafeInteger(v)||v<0||v>MAX_INT)throw Error('卡牌統計值無效');
 return n;
}
function openDB(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
  let req;
  try{req=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){reject(e);return}
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
  req.onerror=()=>reject(req.error||Error('星光資料庫無法開啟'));
  req.onblocked=()=>reject(Error('另一個遊戲分頁正在占用星光資料庫'));
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();dbPromise=null};resolve(db)};
 }).catch(e=>{dbPromise=null;throw e});
 return dbPromise;
}
async function read(){const db=await openDB();return new Promise((resolve,reject)=>{
 const tx=db.transaction(STORE,'readonly'),req=tx.objectStore(STORE).get('snapshot');req.onsuccess=()=>resolve(normalize(req.result));req.onerror=()=>reject(req.error||Error('無法讀取星光紀錄'));
})}
function valueFor(s,a){
 const c=a.condition,d=s.derived;
 switch(c.type){
 case 'stat':return s.stats[c.key]||0;
 case 'wind_faces':return s.stats.maxFaceUpUnique;
 case 'unique_cards':return s.seenCards.length;
 case 'same_card':return Math.max(0,...Object.values(s.cardCounts));
 case 'all_spreads':return s.playedModes.length;
 case 'mood_total':return d.moodTotal;
 case 'mood_days':return d.moodDays;
 case 'mail_unique':return d.mailUnique;
 case 'mail_read':return d.mailRead;
 case 'mail_categories':return d.mailCategories;
 case 'mail_christmas':return d.mailChristmas;
 case 'days_since_install':return d.daysTogether;
 case 'backup_exports':return s.stats.backupExports;
 case 'achievement_total':return Object.keys(s.unlocked).filter(id=>!['star_collector_5','star_collector_15'].includes(id)).length;
 default:return 0;
 }
}
function evaluate(s){
 if(!catalog)return [];
 const unlocked=[];
 const list=catalog.achievements.filter(a=>a.enabled);
 for(const a of list.filter(a=>a.condition.type!=='achievement_total')){
  if(!s.unlocked[a.id]&&valueFor(s,a)>=a.condition.target){s.unlocked[a.id]={unlockedAt:dateNow()};unlocked.push(a)}
 }
 for(const a of list.filter(a=>a.condition.type==='achievement_total')){
  if(!s.unlocked[a.id]&&valueFor(s,a)>=a.condition.target){s.unlocked[a.id]={unlockedAt:dateNow()};unlocked.push(a)}
 }
 s.unseen=[]; // The new keepsake journal does not create unread achievement alerts.
 return unlocked;
}
async function transact(change){const db=await openDB();return new Promise((resolve,reject)=>{
 const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE);
 let result=null,error=null;
 tx.oncomplete=()=>resolve(result);
 tx.onabort=()=>reject(error||tx.error||Error('星光紀錄寫入中斷'));
 const req=store.get('snapshot');req.onerror=()=>{error=req.error};
 req.onsuccess=()=>{try{
  const s=normalize(req.result);change(s);const newAwards=evaluate(s);store.put(s,'snapshot');result={state:s,awards:newAwards};
 }catch(e){error=e;try{tx.abort()}catch(_){} }};
})}
function afterRender(){
 const b=document.querySelector('#home-function-menu [data-feature="stars"]');
 // Do not disclose the total number of achievements in the feature menu.
 if(b){const oldBadge=b.querySelector('.star-menu-progress');if(oldBadge)oldBadge.remove()}
 window.__catNotify?.setStars(0);
}
function updateUI(){
 if(typeof state!=='undefined'&&state.stage==='stars'){
  const root=document.getElementById('star-root');if(root)root.outerHTML=view();
 }
 afterRender();
}
function queue(change,notify=false){
 const job=writeChain.catch(()=>{}).then(async()=>{
  await ready;if(!catalog)throw Error('成就資料未能載入');
  const output=await transact(change);cached=output.state;loaded=true;updateUI();
  return output.state;
 });
 writeChain=job.catch(e=>{console.warn('[CatStars] 保存失敗',e)});
 return job;
}
function beginRound(){currentRound={seen:new Set(),recorded:false}}
function recordWind(){return queue(s=>{s.stats.windUses=Math.min(MAX_INT,s.stats.windUses+1)},true)}
function windFaces(list){if(!currentRound)beginRound();for(const v of Array.isArray(list)?list:[])if(Number.isInteger(v)&&v>=1&&v<=63)currentRound.seen.add(v);
 const n=currentRound.seen.size;if(n<=cached.stats.maxFaceUpUnique)return Promise.resolve();
 return queue(s=>{s.stats.maxFaceUpUnique=Math.max(s.stats.maxFaceUpUnique,n)},true);
}
function recordResult({mode,cardIds}={}){
 if(!currentRound)beginRound();if(currentRound.recorded)return Promise.resolve();
 if(![1,3,5].includes(mode)||!Array.isArray(cardIds)||!cardIds.length||cardIds.some(v=>!Number.isInteger(v)||v<1||v>63))return Promise.resolve();
 currentRound.recorded=true;const ids=unique(cardIds);
 return queue(s=>{
  s.stats.completedReadings=Math.min(MAX_INT,s.stats.completedReadings+1);
  s.playedModes=unique([...s.playedModes,mode]);
  s.seenCards=unique([...s.seenCards,...ids]);
  for(const id of ids)s.cardCounts[id]=Math.min(MAX_INT,(s.cardCounts[id]||0)+1);
 },true);
}
async function gatherDerived(){
 const [m,mail]=await Promise.allSettled([
  typeof moodRead==='function'?moodRead():Promise.resolve(null),
  window.__catMailReceiveAPI?.snapshot?.()||Promise.resolve(null)
 ]);
 const mood=m.status==='fulfilled'?m.value:null;
 const box=mail.status==='fulfilled'?mail.value:null;
 const letters=Array.isArray(box?.letters)?box.letters:[];
 const uniqueIDs=unique(letters.map(l=>l.templateKey||l.id).filter(Boolean));
 const readIDs=unique(letters.filter(l=>l.readAt).map(l=>l.templateKey||l.id).filter(Boolean));
 const mailTypes=new Set(letters.map(l=>l.type).filter(v=>['日常','關心','紀念'].includes(v)));
 const christmas=letters.some(l=>l.eventTag==='christmas'||/^christmas-\d{4}-12-25$/.test(l.id)||/^ex-christmas-/.test(l.templateKey||''));
 const originalDay=validDay(box?.meta?.installedDay)?box.meta.installedDay:null;
 return {moodOk:!!mood,mailOk:!!box,
   moodTotal:Math.max(num(mood?.totalAdded),Array.isArray(mood?.entries)?mood.entries.length:0),
   moodDays:unique((mood?.entries||[]).map(e=>String(e.createdAt||'').slice(0,10)).filter(validDay)).length,
   mailUnique:uniqueIDs.length,mailRead:readIDs.length,mailCategories:mailTypes.size,mailChristmas:christmas?1:0,originalDay};
}
async function syncDerived(notify=false){
 const values=await gatherDerived();return queue(s=>{
  if(values.moodOk){s.derived.moodTotal=values.moodTotal;s.derived.moodDays=values.moodDays}
  if(values.mailOk){
   s.derived.mailUnique=values.mailUnique;s.derived.mailRead=values.mailRead;s.derived.mailCategories=values.mailCategories;s.derived.mailChristmas=values.mailChristmas;
  }
  if(values.originalDay&&values.originalDay<s.firstSeenDay)s.firstSeenDay=values.originalDay;
  s.derived.daysTogether=difference(s.firstSeenDay,today());
 },notify);
}
function markViewed(){return queue(s=>{s.unseen=[]},false)}
async function enterRoom(){try{await syncDerived(false);await markViewed()}catch(e){console.warn('[CatStars] 無法確認已查看狀態',e)}}
function recordBackup(){return queue(s=>{s.stats.backupExports=Math.min(MAX_INT,s.stats.backupExports+1)},true)}
async function backupSnapshot(){await writeChain;const s=await read();return clone(s)}
function importBackup(raw){const incoming=validateBackup(raw);return queue(s=>{
 for(const k of Object.keys(s.stats))s.stats[k]=Math.max(s.stats[k],incoming.stats[k]);
 s.firstSeenDay=incoming.firstSeenDay<s.firstSeenDay?incoming.firstSeenDay:s.firstSeenDay;
 s.seenCards=unique([...s.seenCards,...incoming.seenCards]);
 s.playedModes=unique([...s.playedModes,...incoming.playedModes]);
 for(const [k,n] of Object.entries(incoming.cardCounts))s.cardCounts[k]=Math.max(s.cardCounts[k]||0,n);
 for(const k of Object.keys(s.derived))s.derived[k]=Math.max(s.derived[k],incoming.derived[k]);
 for(const [id,data] of Object.entries(incoming.unlocked)){
  if(!s.unlocked[id]||Date.parse(data.unlockedAt)<Date.parse(s.unlocked[id].unlockedAt))s.unlocked[id]=data;
 }
 s.unseen=unique([...s.unseen,...incoming.unseen]).filter(id=>s.unlocked[id]).slice(0,150);
 },false)}
// In this edition the room displays only stories that have actually happened.
function phase(s,a){return s.unlocked[a.id]?'unlocked':'invisible'}
function achievementReason(a){
 const c=a.condition,n=c.target;
 switch(c.type){
 case 'stat':return c.key==='windUses'?`風之呢喃累計使用 ${n} 次`:`完成 ${n} 次占卜`;
 case 'wind_faces':return `單次牌局曾看見 ${n} 張不同的正面牌`;
 case 'unique_cards':return `在不同牌局中遇見 ${n} 張不同的牌`;
 case 'same_card':return `同一張牌在不同牌局出現 ${n} 次`;
 case 'all_spreads':return `探索過 ${n} 種牌陣`;
 case 'mood_total':return `收藏 ${n} 個心情罐頭`;
 case 'mood_days':return `曾在 ${n} 個不同日期留下心情`;
 case 'mail_unique':return `收到 ${n} 封不同的貓咪信件`;
 case 'mail_read':return `拆開 ${n} 封貓咪來信`;
 case 'mail_categories':return `收到 ${n} 種不同類型的貓咪來信`;
 case 'mail_christmas':return '收到貓咪的聖誕特別來信';
 case 'days_since_install':return `與貓咪相識滿 ${n} 天`;
 case 'backup_exports':return '成功匯出完整收藏備份';
 case 'achievement_total':return `收藏其他 ${n} 項星光成就`;
 default:return '留下了一段值得紀念的足跡';
 }
}
function view(){
 if(!catalog)return `<section class="star-room" id="star-root"><div class="star-hero"><div class="star-header-symbol">✦</div><h1>${escape(starT('title','星光紀念冊'))}</h1><p>${escape(loading?starT('loading','貓咪正在整理收藏的星光…'):(warning?starWarning():starT('unavailable','星光資料暫時無法載入')))}</p></div></section>`;
 const discovered=catalog.achievements.filter(a=>a.enabled&&cached.unlocked[a.id]);
 const categories=LABELS.filter(label=>label==='全部'||discovered.some(a=>a.category===label));
 if(!categories.includes(currentFilter))currentFilter='全部';
 const cards=discovered.filter(a=>currentFilter==='全部'||a.category===currentFilter);
 const notices=warning?`<p class="star-notice" role="status">${escape(starWarning())}</p>`:'';
 return `<section class="star-room" id="star-root">
  <div class="star-hero"><div class="star-hero-star">✦</div><p class="star-eyebrow">✦ LITTLE PIECES OF STARLIGHT ✦</p><h1 class="heading-sm serif">${escape(starT('title','星光紀念冊'))}</h1><p class="star-hero-copy">${escape(starT('intro','有些日子，本喵替你記得。\n想起來的時候，再翻翻就好。'))}</p></div>${notices}
  ${discovered.length>0?`<nav class="star-filters" aria-label="${escape(starT('categoriesLabel','已收藏的星光分類'))}">${categories.map(l=>`<button type="button" class="star-filter ${currentFilter===l?'is-active':''}" data-star-filter="${escape(l)}" aria-pressed="${currentFilter===l}">${escape(starCat(l))}</button>`).join('')}</nav>`:''}
  ${cards.length?`<div class="star-grid">${cards.map(a=>{
    const copy=starName(a);
    return `<article class="star-achievement is-unlocked" aria-label="${escape(copy.title)}">
     <div class="star-card-top"><span class="star-medallion glow" aria-hidden="true">${escape(a.symbol)}</span><span class="star-state">✦ ${escape(starT('collected','已收藏'))}</span></div>
     <h2 class="star-name">${escape(copy.title)}</h2>
     <p class="star-description">${escape(copy.description)}</p>
     <p class="star-awarded">${escape(starT('collectedOn','收藏於 {date}',{date:starDate(cached.unlocked[a.id].unlockedAt)}))}</p>
    </article>`;
   }).join('')}</div>`:`<div class="star-empty" role="status"><span aria-hidden="true">✧</span><h2>${escape(starT('emptyTitle','現在的窗台很安靜'))}</h2><p>${escape(starT('emptyText','還沒有需要特別收藏的故事。\n想休息、占卜，或只是來坐坐，都很好。'))}</p></div>`}
  <p class="star-footnote">${escape(starT('footnote','這些紀念保存在你的裝置中，完整備份也會保留它們。沒有留下的故事，不必特地去追。'))}</p>
 </section>`;
}
function setFilter(label){if(!LABELS.includes(label))return;currentFilter=label;updateUI()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-star-filter]');if(!b)return;setFilter(b.dataset.starFilter)});
const sheet=document.createElement('style');sheet.id='catstars-styles';sheet.textContent=`
.star-room{max-width:1050px;margin:0 auto;padding-bottom:40px;color:#f5ede3}
.star-hero{position:relative;overflow:hidden;text-align:center;background:radial-gradient(ellipse at 50% -20%,#48517b85 0%,transparent 62%),linear-gradient(155deg,#26344d,#161f32 85%);border:1px solid #a391754d;border-radius:23px;padding:28px 20px 25px;box-shadow:0 22px 65px #090e1b52}
.star-hero:before{content:'✦   ·     ✧       ·     ✦';position:absolute;left:0;right:0;top:12px;font-size:12px;color:#dabf8580;letter-spacing:3em;white-space:nowrap;pointer-events:none}
.star-hero-star{font-size:35px;color:#efcc8e;text-shadow:0 0 27px #ffe2a88c;margin-bottom:4px}
.star-eyebrow{font-size:10px;letter-spacing:2px;color:#b9b6cc;margin:6px 0 12px}
.star-hero h1{font-size:clamp(25px,5vw,33px);letter-spacing:.13em;color:#f6e3be;margin:8px 0}
.star-hero-copy{white-space:pre-line;font-size:14px;line-height:1.9;color:#d4d0d8;margin:9px auto 15px;max-width:580px}
.star-discovery-tally{display:flex;justify-content:center;align-items:baseline;gap:8px;color:#d7c5a9;margin:12px 0 6px}
.star-discovery-tally strong{font-family:Georgia,serif;font-weight:500;font-size:45px;line-height:1.2;color:#f0d99e}
.star-discovery-tally span:last-child{font-size:14px}
.star-tally-symbol{font-size:20px;color:#dfc894}
.star-glimmer-tally{font-size:12px;color:#b9bdd0;margin:9px 0}
.star-achievement.is-glimmer{border:1px solid #566078aa;background:radial-gradient(circle at 14% 12%,#9486aa12,transparent 60%),linear-gradient(155deg,#242d40,#1c2435);box-shadow:inset 0 0 15px #a499a108}
.star-achievement.is-glimmer .star-name{color:#c3c5d4;font-size:15px}
.star-achievement.is-glimmer .star-description{color:#a8b1c2}
.star-achievement.is-glimmer .star-medallion{border-color:#88839b75;color:#b6a9c7;box-shadow:0 0 15px #cdb2f02a}
.star-unlock-reason{font-size:11px;line-height:1.7;color:#d1bc9c;padding-top:9px;margin:0 0 9px;border-top:1px solid #f1e0b52b}
.star-whisper{margin-top:auto;font-size:11px;color:#858fa6;line-height:1.7}
.star-empty{border:1px dashed #71809a70;border-radius:18px;text-align:center;padding:43px 20px;background:linear-gradient(135deg,#25314977,#1c253980);color:#bcc4d5}
.star-empty>span{font-size:30px;color:#d1c0a7}
.star-empty h2{font-family:Georgia,'Noto Serif TC',serif;font-size:17px;color:#e5d8c4;margin:10px 0}
.star-empty p{white-space:pre-line;font-size:12px;line-height:1.8}

.star-main-score{display:flex;justify-content:center;align-items:baseline;gap:7px;color:#d4bf9b;margin:9px 0 12px}
.star-main-score strong{font-family:Georgia,serif;font-size:46px;font-weight:500;color:#f0d99e;line-height:1.2}
.star-main-score span{font-size:14px}
.star-main-meter{width:min(350px,85%);height:7px;background:#111a2e;border:1px solid #786d6f78;border-radius:40px;overflow:hidden;margin:0 auto}
.star-main-meter span{display:block;height:100%;background:linear-gradient(90deg,#a894c4,#e5ce93);border-radius:40px;transition:width .35s ease}
.star-small{color:#adb7cd;font-size:11px;line-height:1.8;margin:16px 0 0}
.star-notice{padding:9px 13px;color:#edce99;background:#4d383542;border-left:2px solid #cda76e;font-size:12px;border-radius:6px}
.star-filters{display:flex;gap:7px;overflow-x:auto;padding:20px 1px 14px;scrollbar-width:thin}
.star-filter{border:1px solid #68728d;border-radius:100px;padding:9px 14px;min-height:37px;white-space:nowrap;font-size:12px;color:#cbd4e4;background:#202c42;cursor:pointer;flex-shrink:0}
.star-filter.is-active{background:#e3cba2;border-color:#e3cba2;color:#202a3e;font-weight:700}
.star-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.star-achievement{display:flex;flex-direction:column;min-width:0;min-height:214px;padding:18px 17px 16px;border:1px solid #586880;background:linear-gradient(150deg,#29354c,#1d283d);border-radius:18px;position:relative}
.star-achievement.is-unlocked{border-color:#b9a174;background:radial-gradient(ellipse at top right,#544e6880,transparent 57%),linear-gradient(155deg,#33415a,#202c42)}
.star-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:13px}
.star-medallion{display:grid;place-items:center;width:46px;height:46px;border:1px solid #748099;border-radius:50%;background:#202d43;color:#8995b2;font-size:23px;flex:none}
.star-medallion.glow{color:#ebcd8e;border-color:#c6a772;background:radial-gradient(circle,#53445a 0%,#2e354c 80%);box-shadow:0 0 20px #c6a77233,inset 0 0 7px #d9b47036}
.star-state{font-size:10px;color:#9dacbf;text-align:right}
.star-achievement.is-unlocked .star-state{color:#e6cb95}
.star-name{font-family:Georgia,'Noto Serif TC',serif;font-size:17px;letter-spacing:.03em;color:#efe7dc;margin:0 0 8px;line-height:1.5}
.star-description{font-size:12px;line-height:1.8;color:#bac4d1;margin:0 0 16px;flex:1}
.star-awarded{font-size:11px;color:#d9bf90;margin:0;padding-top:10px;border-top:1px solid #f1e0b52b}
.star-condition{font-size:11px;color:#8c98b1;letter-spacing:1px;margin:0}
.star-card-progress{margin-top:auto}
.star-card-progress-label{display:flex;justify-content:space-between;gap:10px;font-size:10px;color:#aab7cb;margin-bottom:6px}
.star-card-meter{height:5px;background:#0f192a;border-radius:30px;overflow:hidden}
.star-card-meter i{display:block;height:100%;background:#bca5bc;border-radius:30px}
.star-footnote{color:#abb5ca;line-height:1.9;font-size:11px;text-align:center;margin:22px 0}
.star-menu-progress{margin-left:auto;font-size:10px;color:#e8c78d;border:1px solid #897b70;border-radius:20px;padding:1px 6px;white-space:nowrap}
@media(max-width:750px){.star-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.star-achievement{padding:15px 13px;min-height:214px}}
@media(max-width:370px){.star-achievement{padding:13px 10px}.star-name{font-size:15px}.star-description{font-size:11px}.star-medallion{width:39px;height:39px;font-size:20px}}
@media(prefers-reduced-motion:reduce){.star-main-meter span{transition:none}}
`;document.head.append(sheet);
window.__catStars={beginRound,recordWind,windFaces,recordResult,syncDerived,enterRoom,markViewed,recordBackup,backupSnapshot,validateBackup,importBackup,view,setFilter,afterRender,refreshView:updateUI,refresh:()=>syncDerived(false),info:()=>({loaded,source,warning,catalogCount:catalog?.achievements.length||0,unlocked:Object.keys(cached.unlocked).length,stats:clone(cached.stats),derived:clone(cached.derived)}),snapshot:async()=>{await writeChain;return read()}};
ready.then(async()=>{try{cached=await read();loaded=true;updateUI();await syncDerived(false)}catch(e){warning='星光紀錄無法保存；請確認瀏覽器允許本機儲存。';console.warn('[CatStars]',e);updateUI()}});
})();

