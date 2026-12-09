/* V5.17.8 | original game runtime; authored text banks are loaded from JSON before execution. */


'use strict';
const cards = window.__catContent.cards;
/* V5.17.0: Localized display getters only; card IDs, tags, weights and draw rules stay canonical. */
for(const card of cards){
 const source=Object.fromEntries(['name','scene','core','positive','caution','synthesis','keys'].map(k=>[k,card[k]]));
 for(const key of Object.keys(source)){
  Object.defineProperty(card,key,{enumerable:true,configurable:true,get(){return window.__catI18n?.card(card.id,key)||source[key]},set(value){source[key]=value}});
 }
}


const groups = window.__catContent.labels.groups;
/* English labels are presentation-only; never modify canonical group ids. */
for(const group of groups){
 const original=group.name;
 Object.defineProperty(group,'name',{enumerable:true,configurable:true,get(){return window.__catI18n?.groupName(original)||original}});
}

/* All 63 cards are assembled from data/cards.json and locales/zh-TW/cards.json before startup. */
/* All cards already use the same display-only translation getters. */
groups.push({id:"secret",name:"秘境系列",subtitle:"九個藏在星夜裡的祕密"});
/* English group subtitles and appended Secret Realm label are display-only. */
const englishGroupDescriptions=window.__catContent.englishGroupDescriptions;
for(const group of groups){
 const zhSubtitle=group.subtitle;
 Object.defineProperty(group,'subtitle',{enumerable:true,configurable:true,
 get(){return window.__catI18n?.groupSubtitle?.(zhSubtitle)||(window.__catI18n?.current==='en'?(englishGroupDescriptions[zhSubtitle]||zhSubtitle):zhSubtitle)}});
 if(group.id==='secret'){
  const zhName=group.name;
  Object.defineProperty(group,'name',{enumerable:true,configurable:true,
   get(){return window.__catI18n?.groupName(zhName)||zhName}});
 }
}
const len50Cards=window.__catContent.reading.len50Cards;
const len50ById=new Map(len50Cards.map(c=>[c.id,c]));
const secret50=window.__catContent.reading.secret50;

const topics=window.__catContent.labels.topics;
/* 選填的探索方向僅作敘事語境，不參與洗牌、不更動固定牌義與原本的語意關係權重。 */
const focusOptions=window.__catContent.labels.focusOptions;
function focusFor(topic=state.topic){
 if(topic!==state.topic)return null;
 return (focusOptions[topic]||[]).find(option=>option.id===state.focus)||null;
}
/* V4.17: 狀況專屬問法。只修改提問及選項文字；保留每個選項的語意標籤與牌義關係。 */

function focusPickerHtml(){
 const list=focusOptions[state.topic];
 if(!list)return '';
 return `<div class="focus-section" role="group" aria-label="${ui58H("首頁","探索方向，可選填")}"><div class="focus-section-title"><span>${ui58H("首頁","✧ 探索方向")}</span><small>${ui58H("首頁","選填・協助聚焦")}</small></div><div class="focus-grid">${[{id:'',label:ui58Text("首頁","不指定・自由探索")},...list].map(v=>`<button type="button" class="focus-chip ${state.focus===v.id?'active':''}" data-action="focus" data-focus="${v.id}" aria-pressed="${state.focus===v.id}">${escapeHtml(v.id?ui58Text("細分情境",v.id):v.label)}</button>`).join('')}</div></div>`;
}

const modes=window.__catContent.labels.modes;
const state={stage:'setup',mode:3,topic:'general',focus:'',question:'',deck:[],selected:[],selectedSlots:[],result:[],answers:[null,null,null],guideIndex:0,guideQuestions:[],reading:null,variant:0,tableCards:[],reserveCards:[],scatterLayout:[],windRevealed:[],windGusts:0,windLine:"",windBusy:false,windStopped:false,windStopLine:"",windAttempts:0,journalIndex:0,journalUnlocked:false};
const getCard=id=>cards[+id-1];
const deck50=()=>cards.filter(c=>state.mode===1||c.id<=54).map(c=>c.id);
const readingRoles=()=>state.deepMode?["主題牌","啟示牌"]:modes[state.mode][1];
const num=id=>String(id).padStart(2,'0');
const topicName=topic=>(topics.find(x=>x[0]===topic)||topics[0])[1];
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function randomInt(n){if(window.crypto&&crypto.getRandomValues){const a=new Uint32Array(1);const max=Math.floor(4294967296/n)*n;let v;do{crypto.getRandomValues(a);v=a[0]}while(v>=max);return v%n}return Math.floor(Math.random()*n)}
/* V5.6: UI-only phrase rotation. One stable variant per reading; transitions' breathing note rotates on each visible transition. */
/* V5.8：JSON 介面文案。只讀取一次；預設文案留作離線與欄位備援。 */
const ui58Defaults=window.__catContent.ui58Defaults;
const ui58PoolNames=window.__catContent.labels.ui58PoolNames;
const ui58Active=Object.create(null);
const ui56Bank=Object.fromEntries(Object.entries(ui58PoolNames).map(([k,n])=>[k,ui58Defaults['隨機文案'][n].slice()]));
let ui58Status={source:'builtin',accepted:0,ignored:0};
const ui58Previous=new Map(),ui58Round=new Map();
function ui58Own(obj,k){return obj!==null&&typeof obj==='object'&&Object.prototype.hasOwnProperty.call(obj,k)}
function ui58Tokens(text){return [...text.matchAll(/\{(\d+)\}/g)].map(x=>x[1]).sort().join(',')}
function ui58Validate(value,defaults,paired=false){
 const arr=Array.isArray(value)?value:[value];const base=Array.isArray(defaults)?defaults[0]:defaults;const tokenKey=ui58Tokens(base);
 const usable=[...new Set(arr.filter(x=>typeof x==='string'&&x.trim().length>0&&x.length<=4000&&ui58Tokens(x)===tokenKey&&(!paired||(x.split(' ／ ').length===2&&x.split(' ／ ').every(t=>t.trim())))))];
 return usable.length?usable:null;
}
function ui58Choose(pool,key){if(pool.length===1)return pool[0];const fresh=pool.filter(x=>x!==ui58Previous.get(key));const chosen=fresh[randomInt(fresh.length)];ui58Previous.set(key,chosen);return chosen}
function ui58Pattern(section,key){
 const localized=window.__catI18n?.uiValue(section,key);
 if(localized!==null&&localized!==undefined){const items=Array.isArray(localized)?localized:[localized],cache='en|'+section+'|'+key; if(items.length===1)return items[0];if(!ui58Round.has(cache))ui58Round.set(cache,items[randomInt(items.length)]);return ui58Round.get(cache)}
 const fallback=ui58Defaults[section]?.[key];if(fallback===undefined)return String(key);
 const list=ui58Active[section]?.[key]||(Array.isArray(fallback)?fallback:[fallback]);const cache=section+'\u0000'+key;
 if(list.length===1)return list[0];if(!ui58Round.has(cache))ui58Round.set(cache,ui58Choose(list,cache));return ui58Round.get(cache);
}
function ui58Text(section,key,args=[]){return ui58Pattern(section,key).replace(/\{(\d+)\}/g,(_,i)=>String(args[+i-1]??''))}
// Escape editable text; existing HTML expressions retain their original escaping and structure.
function ui58H(section,key,args=[]){let pattern=ui58Pattern(section,key);if(window.__catI18n?.current==='en'&&section==='首頁'&&key==='〔變數〕 張牌'&&Number(args[0])===1)pattern='{1} card';return escapeHtml(pattern).replace(/\{(\d+)\}/g,(_,i)=>String(args[+i-1]??''))}
function ui58Role(role){
 // A translated role (especially a Japanese card-position name) must not be
 // translated again as a legacy Chinese key. Canonical Chinese roles still
 // flow through the stable-ID registry; unfamiliar text remains visible to QA.
 return Object.prototype.hasOwnProperty.call(ui58Defaults['牌位名稱'],role)
  ? ui58Text('牌位名稱',role) : role;
}

/* V5.13: local-device-time-only greetings. No remote requests or location access. */
const greet12State={clock:new Date()};
const greet12PeriodNames=window.__catContent.labels.greet12PeriodNames;
function greet12Period(d){const h=d.getHours();return h<5?'深夜':h<9?'清晨':h<12?'上午':h<14?'中午':h<18?'下午':h<22?'晚上':'夜晚'}
function greet12NewRound(){greet12State.clock=new Date()}
function greet12CheckTime(){
 const now=new Date(),prev=greet12State.clock;
 if(greet12Period(now)!==greet12Period(prev)||now.toDateString()!==prev.toDateString()){
   ui58Round.delete('動態問候・時段\u0000'+greet12Period(prev));
   greet12State.clock=now;
   if(state.stage==='setup')render();
 }
}
function greet12TimeText(){
 const d=greet12State.clock;
 return ui58Text('動態問候・時段',greet12Period(d))
   .replace(/\{hour\}/g,String(d.getHours()))
   .replace(/\{minute\}/g,String(d.getMinutes()).padStart(2,'0'));
}
function greet12HomeHtml(){
 return `<section class="greet12" aria-label="貓咪問候"><div class="greet12-time">${escapeHtml(greet12TimeText())}</div></section>`;
}

/* V5.9: validation and application are separate; a failed refresh never erases current text. */
const ui59Total=Object.values(ui58Defaults).reduce((n,x)=>n+Object.keys(x).length,0);
let ui59LastCheck=null;
function ui59Analyze(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('JSON 最外層必須是物件 {…}。');
 const active=Object.create(null),issues=[];let accepted=0,ignored=0,missing=0,unknown=0;
 for(const [section,fields] of Object.entries(ui58Defaults)){
  active[section]=Object.create(null);
  const exists=ui58Own(data,section),sectionOK=exists&&data[section]&&typeof data[section]==='object'&&!Array.isArray(data[section]);
  if(exists&&!sectionOK)issues.push({type:'格式',path:section,reason:'分類必須是物件。'});
  for(const [key,def] of Object.entries(fields)){
   const path=section+' / '+key;
   if(!sectionOK||!ui58Own(data[section],key)){missing++;issues.push({type:'缺漏',path,reason:'使用內建預設值。'});continue}
   const value=data[section][key],paired=section==='隨機文案'&&key===ui58PoolNames.homeLabels;
   const validated=ui58Validate(value,def,paired);
   const tokens=ui58Tokens(Array.isArray(def)?def[0]:def);
   const hint=paired?'成對標籤須以「 ／ 」分隔。':tokens?'保留變數 '+tokens.split(',').map(n=>'{'+n+'}').join('、')+'。':'須為非空白字串或字串陣列。';
   if(!validated){ignored++;issues.push({type:'格式',path,reason:hint+' 此欄使用預設值。'});continue}
   const input=Array.isArray(value)?value:[value];
   if(validated.length!==input.length)issues.push({type:'候選',path,reason:'已排除 '+(input.length-validated.length)+' 則無效或重複候選。'+hint});
   active[section][key]=validated;accepted++;
  }
  if(sectionOK)for(const key of Object.keys(data[section]))if(!ui58Own(fields,key)){unknown++;issues.push({type:'未知',path:section+' / '+key,reason:'非支援欄位，未使用。'})}
 }
 for(const section of Object.keys(data))if(!ui58Own(ui58Defaults,section)){unknown++;issues.push({type:'未知',path:section,reason:'非支援分類，未使用。'})}
 return {active,accepted,ignored,missing,unknown,issues};
}
function ui59Parse(raw){if(raw.length>500000)throw Error('JSON 超過 500,000 字元上限。');return ui59Analyze(JSON.parse(raw.replace(/^\uFEFF/,'')))}
function ui59Apply(report,source){
 for(const k of Object.keys(ui58Active))delete ui58Active[k];
 Object.assign(ui58Active,report.active);
 for(const [key,name] of Object.entries(ui58PoolNames))ui56Bank[key]=(ui58Active['隨機文案']?.[name]||ui58Defaults['隨機文案'][name]).slice();
 ui58Previous.clear();for(const k of Object.keys(ui56Last))delete ui56Last[k];ui56NewRound();
 ui58Status={source:report.accepted?source:'builtin',accepted:report.accepted,ignored:report.ignored,missing:report.missing,unknown:report.unknown,reason:report.accepted?'':'未提供有效自訂欄位'};
 ui59LastCheck=report;
}
async function ui59Fetch(){
 if(!['http:','https:'].includes(location.protocol))throw Error('本機 file:// 不支援自動讀取；請使用「匯入本機 JSON」。');
 const controller=new AbortController();let timer;
 try{return await Promise.race([(async()=>{const response=await fetch(new URL('ui_text.json',location.href),{cache:'default',credentials:'same-origin',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status+'：無法讀取 ui_text.json');return ui59Parse(await response.text())})(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('讀取逾時（1.8 秒）'))},1800)})])}finally{clearTimeout(timer)}
}
async function ui58Load(){
 try{ui59Apply(await ui59Fetch(),'json')}
 catch(e){ui58Status={source:'builtin',accepted:0,ignored:0,missing:ui59Total,unknown:0,reason:e?.message||'無法讀取 JSON'}}
}
function ui59Effective(){
 const output=Object.create(null);
 for(const [section,fields] of Object.entries(ui58Defaults)){
  output[section]=Object.create(null);
  for(const [key,def] of Object.entries(fields)){
   const active=ui58Active[section]?.[key];
   output[section][key]=active?(Array.isArray(def)||active.length>1?active.slice():active[0]):(Array.isArray(def)?def.slice():def);
  }
 }
 return output;
}
function ui58ApplyPageInfo(){
 // Version comes from the release manifest, never editable UI text.
 document.title=(window.__catI18n?.current==='ko'?'노르웨이 고양이 직관 오라클 카드 | ':window.__catI18n?.current==='ja'?'ノルウェージャンにゃんこ直感オラクルカード｜':window.__catI18n?.current==='en'?'Norwegian Cat Oracle | ':'挪威貓貓直覺神諭卡｜')+(window.CatRelease?.version||'V5.17.8.16');
 document.querySelector('meta[name="description"]')?.setAttribute('content',ui58Text('網頁資訊','網頁描述'));
}

const ui56Last=Object.create(null);
let ui56Round=Object.create(null);
function ui56Draw(key){
 const pool=ui56Bank[key];
 const available=pool.length===1?pool:pool.filter((_,i)=>i!==ui56Last[key]);
 const chosen=available[randomInt(available.length)];
 ui56Last[key]=pool.indexOf(chosen);
 return chosen;
}
function ui56Text(key){
 if(window.__catI18n?.uiValue('隨機文案',ui58PoolNames[key]))return ui58Pattern('隨機文案',ui58PoolNames[key]);
 if(key==='transitionNote')return ui56Draw(key);
 if(!Object.prototype.hasOwnProperty.call(ui56Round,key))ui56Round[key]=ui56Draw(key);
 return ui56Round[key];
}
function ui56NewRound(){ui56Round=Object.create(null);ui58Round.clear();greet12NewRound()}
function ui56Label(index){return ui56Text('homeLabels').split(' ／ ')[index]}
function shuffle(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function hasTag(c,t){return c.tags.includes(t)}
function isAny(c,...tags){return tags.some(t=>hasTag(c,t))}
function pairKey(a,b){return [a.id,b.id].sort((x,y)=>x-y).join('-')}
function relation(a,b){
 const matches=(p,q)=>(hasTag(a,p)&&hasTag(b,q))||(hasTag(a,q)&&hasTag(b,p));
 let type='complement',topic='不同視角',score=2;
 if(matches('scarcity','support')||matches('scarcity','opportunity')||matches('scarcity','resources')){type='transition';topic='資源缺口與補充';score=10}
 else if(matches('ending','opportunity')||matches('ending','explore')||matches('change','ending')){type='transition';topic='告別與新方向';score=9}
 else if(matches('prepare','action')||matches('prepare','opportunity')){type='transition';topic='準備與推進';score=9}
 else if(matches('confusion','clarity')||matches('ideal','clarity')||matches('caution','clarity')){type='adjustment';topic='想像與現實的核對';score=9}
 else if(matches('pressure','rest')||matches('disrupt','order')){type='adjustment';topic='負荷與休整';score=9}
 else if(matches('connect','boundary')||matches('support','boundary')){type='balance';topic='靠近與界線';score=9}
 else if(matches('risk','opportunity')||matches('risk','action')){type='balance';topic='機會與風險';score=9}
 else if(matches('conflict','support')||matches('conflict','connect')){type='balance';topic='競爭與協調';score=9}
 else if(matches('decision','time')||matches('decision','caution')){type='balance';topic='選擇與時機';score=9}
 else if((a.pace>=1&&b.pace<=-2)||(b.pace>=1&&a.pace<=-2)){type='contrast';topic='行動與暫停';score=10}
 else if(matches('change','security')){type='balance';topic='改變與安定';score=8}
 else if(a.tags.some(t=>b.tags.includes(t))){type='support';topic='相互強化的訊息';score=6}
 else if(b.pace>a.pace+1){type='transition';topic='節奏漸進';score=5}
 else if(b.pace<a.pace-1){type='adjustment';topic='放緩與調整';score=5}
 return {a,b,type,topic,score,key:pairKey(a,b)};
}
function analyzeThree(picks,topic){
 const edges=[relation(picks[0],picks[1]),relation(picks[1],picks[2]),relation(picks[0],picks[2])];
 const bonuses=[1.18,1.20,.82];
 const topicWords={love:['connect','boundary','support','security'],work:['action','prepare','resources','decision'],money:['resources','scarcity','risk','opportunity'],self:['reflect','emotion','care','change'],general:[]}[topic]||[];
 edges.forEach((r,i)=>{r.weight=r.score*bonuses[i]+(r.a.tags.concat(r.b.tags).some(t=>topicWords.includes(t))?.7:0)});
 edges.sort((x,y)=>y.weight-x.weight);
 return {primary:edges[0],secondary:edges[1],all:edges};
}

/* V4.20 - Situational guidance: card-derived semantic lanes, concrete choices,
   contextual follow-up; symbols, draw order, and answer tags stay unchanged. */
/* Focused first-stage questions keep the card relationship, but avoid assuming that
   money is romance or that a friendship is necessarily a couple relationship. */

let makeGuides;

function getAnswers(){return state.guideQuestions.map((q,i)=>state.answers[i]===null?null:q.options.find(o=>o.id===state.answers[i])||null)}

/* V4.21: scenario-based guidance + context-safe concise reading. Original 54 card meanings and relation scoring are unchanged. */

/* V4.20 — topic-aware rendering. The 54 original meanings and draw/relationship rules remain untouched.
   Use a small editorially reviewed bridge for cross-domain cards, not a prediction about financial facts. */

/* V4.30 — symbolic trajectory analysis. Separate from the canonical deck and dealing. */
const arcEnergyNames=window.__catContent.reading.arcEnergyNames;
// id, primary, secondary, symbolic steadiness (-2..2).
// Tempo is retained from the canonical card's existing pace field, not a prediction or measurement.
const arcEnergyRows=[[1,0,5,0],[2,5,3,1],[3,5,0,0],[4,3,1,2],[5,0,3,0],[6,0,4,1],[7,3,1,2],[8,0,4,1],[9,3,5,1],[10,1,3,2],[11,2,5,-2],[12,2,3,-2],[13,0,3,0],[14,1,3,1],[15,2,0,-1],[16,5,1,0],[17,2,3,-2],[18,5,2,0],[19,1,3,2],[20,1,3,1],[21,1,2,1],[22,3,2,0],[23,2,0,-2],[24,1,0,1],[25,5,2,0],[26,1,3,2],[27,2,1,-1],[28,1,0,2],[29,2,1,-2],[30,4,2,-2],[31,1,0,2],[32,2,5,-2],[33,0,4,1],[34,1,4,1],[35,3,1,1],[36,4,3,0],[37,5,4,1],[38,5,2,-1],[39,5,2,-1],[40,2,0,-1],[41,5,3,0],[42,4,5,0],[43,5,2,-1],[44,3,4,1],[45,4,0,0],[46,0,3,1],[47,5,3,-1],[48,4,2,-1],[49,0,1,1],[50,4,5,0],[51,3,5,1],[52,1,3,2],[53,4,3,0],[54,3,0,0]];
arcEnergyRows.push(...[[55,4,4,0],[56,2,2,0],[57,1,1,0],[58,5,5,0],[59,5,5,0],[60,0,0,0],[61,5,5,0],[62,3,3,0],[63,2,2,0]]);
const arcEnergy=Object.freeze(Object.fromEntries(arcEnergyRows.map(([id,primary,secondary,steadiness])=>[id,Object.freeze({primary,secondary,steadiness,tempo:cards.find(c=>c.id===id).pace})])));
// V4.46 — 48 classification identities only. The classification remains topic-independent.
const arc46Names=window.__catContent.reading.arc46Names;
const arc46SpecialIndex={"020":42,"121":43,"212":44,"303":45,"545":46,"120":47};
// Each scope owns all 48 short overall observations. No cross-scope fallback or duplicated old summary bank.
const contextual46Arc=window.__catContent.reading.contextual46Arc;
function arcClassify(a,b,c){const key=`${a}${b}${c}`;const sp=arc46SpecialIndex[key];const type=sp!==undefined?'special':a===c&&a!==b?'loop':'base';const index=sp!==undefined?sp:type==='loop'?36+a:a*6+c;return {key,title:arc46Names[index],type,index};}
function contextual46ArcText(scope,index){const t=contextual46Arc[scope]?.[index];if(!t)throw Error('Missing V4.46 arc: '+scope+'/'+index);return t;}
// Contextual lenses affect only the rendered narrative; the symbolic pattern is topic-independent.
function analyzeArc(picks,topic='general',focus=''){
 if(!Array.isArray(picks)||![3,5].includes(picks.length)||new Set(picks.map(c=>c.id)).size!==picks.length||picks.some(c=>!arcEnergy[c.id]))return null;
 const five=picks.length===5;
 const path=five?[picks[3],picks[0],picks[4]]:picks.slice();
 const [a,b,c]=path.map(k=>arcEnergy[k.id]);
 const pattern=arcClassify(a.primary,b.primary,c.primary);
 const changes=Number(a.primary!==b.primary)+Number(b.primary!==c.primary);
 const spread=key=>Math.max(a[key],b[key],c[key])-Math.min(a[key],b[key],c[key]);
 const sharedSecondary=Number(a.secondary===b.primary||b.secondary===a.primary)+Number(b.secondary===c.primary||c.secondary===b.primary);
 // Distinct symbols alone do not guarantee a meaningful turn. Secondary affinity and pace/steadiness provide corroboration.
 const score=changes*2+spread('steadiness')*.75+spread('tempo')*.5+sharedSecondary*.5+(pattern.type==='special'?1:0);
 const visible=changes>0&&score>=5.5 || changes===0&&spread('steadiness')<=2&&spread('tempo')<=2;
 // Only visible arcs need a contextual observation. The spread/score and card roles above remain unchanged.
 const scope=(focusOptions[topic]||[]).some(x=>x.id===focus)?focus:topic;
 const summary=visible?contextual46ArcText(scope,pattern.index):'';
 let vertical=null;
 if(five){
  const u=arcEnergy[picks[1].id],d=arcEnergy[picks[2].id];
  // The upper position is an available lens; lower is risk, not an inevitable negative event.
  const tension=u.primary===2||d.primary===2||d.steadiness<=-1;
  const contrast=u.primary!==d.primary&&(Math.abs(u.steadiness-d.steadiness)>=2||Math.abs(u.tempo-d.tempo)>=3||u.secondary===d.primary||d.secondary===u.primary);
  vertical={up:picks[1].id,down:picks[2].id,contrast,tension,primary:[u.primary,d.primary]};
 }
 return {...pattern,visible,score,path:path.map(x=>x.id),primary:[a.primary,b.primary,c.primary],secondary:[a.secondary,b.secondary,c.secondary],scope,summary,vertical};
}

/* V4.31 — language realization layer. No card, arc, question or storage mutation.
   Symbol fragments are nominal phrases; sentence pools only accept matching grammatical slots.
   Recent-history only stores template indexes in this tab; no diary or question text. */

const langEnd=s=>String(s??'').trim().replace(/[。！？；、，：\s]+$/u,'');
const langSentence=s=>{const t=String(s??'').trim();return !t?'':/[。！？]$/u.test(t)?t:langEnd(t)+'。'};
const langName=c=>`「${c.name}」`;

// Alternate complete relation sentences for all 15 generic relations, rather than arbitrary synonym replacement.
// Context-specific relationship text from the existing engine is always kept as-is.

// Relationship-specific alternatives remain appropriate for family, friendship, ambiguous or partner contexts.

function currentReading(){
 // Screen + copy + journal rerender share one finalized object, including one-card results.
 return guardCommit(state.reading||(state.reading=state.mode===1?oneCardReading(state.result[0]):state.mode===3?makeStory():fiveStory()));
}

/* V4.32 — persona + narrative realization. Symbolic analysis, answers and deck are read-only. */
const catVoices=window.__catContent.reading.catVoices;
const catKeys=Object.keys(catVoices);
const catNarratives=window.__catContent.reading.catNarratives;
const catTopicWeights={general:[25,15,10,15,10,15,5,5],love:[10,20,20,5,10,5,5,25],work:[10,10,20,20,5,10,20,5],money:[10,10,16,13,9,9,24,9],self:[20,15,10,15,20,5,5,10]};
const catRecents=new Map(),catPlans=new WeakMap();


/* V4.33 semantic QA. Authored context dictionaries + deterministic, bounded rule-based realization.
   Never change the deck, canonical meanings, arc classification, selected cards, answers or mood database. */
const guardHistoryKey='CatOracle.LanguageHistory.v433';
const guardHistoryCaps={opening:10,closing:10,question:15,sentence:36,persona:3,skeleton:4,mood:5};
function guardHash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,'0');}
function guardLoad(){try{const x=JSON.parse(localStorage.getItem(guardHistoryKey)||'{}');return Object.fromEntries(Object.entries(guardHistoryCaps).map(([k,n])=>[k,Array.isArray(x?.[k])?x[k].filter(v=>typeof v==='string'&&/^[0-9a-f]{8}$/.test(v)).slice(-n):[]]));}catch(e){return Object.fromEntries(Object.keys(guardHistoryCaps).map(k=>[k,[]]));}}
const guardHistory=guardLoad(),guardLocalRecent=new Map(),guardCommitted=new WeakSet();
function guardClean(s){return String(s??'').trim().replace(/先先/g,'先').replace(/再再/g,'再').replace(/([。！？；，：])\1+/gu,'$1').replace(/([：，；])。/gu,'。').replace(/要先先/g,'要先').replace(/可以先先/g,'可以先').replace(/\s+([，。！？；：])/gu,'$1');}
function guardNorm(t){return guardClean(t).replace(/「[^」]+」/gu,'').replace(/(?:喵嗚|呼嚕|嘿嘿|哼哼|貓貓|提醒你|給你一個|值得留意|可以先|不妨先|試著|不妨|可以|也可以|先|再|呢|唷|呀|嘛|一下|一點|的|了)/gu,'').replace(/[^\p{L}\p{N}]/gu,'');}
function guardBigrams(s){const a=Array.from(guardNorm(s));return new Set(a.slice(0,-1).map((c,i)=>c+a[i+1]));}
function guardSimilarity(a,b){const x=guardNorm(a),y=guardNorm(b);if(!x||!y)return 0;if(x===y)return 1;if(Math.min(x.length,y.length)>=7&&(x.includes(y)||y.includes(x)))return .96;const p=guardBigrams(a),q=guardBigrams(b);if(!p.size||!q.size)return 0;let n=0;for(const k of p)if(q.has(k))n++;return 2*n/(p.size+q.size);}
function guardSentences(text){return (String(text||'').match(/[^。！？；]+[。！？；]?/gu)||[]).map(s=>s.trim()).filter(Boolean);}
function guardNear(a,text,limit=.78){if(!a||!text)return false;return guardSentences(text).some(b=>guardSimilarity(a,b)>=limit);}
function guardRemember(group,value){if(!value)return;const hash=guardHash(value);const a=guardHistory[group]||[];guardHistory[group]=[...a.filter(x=>x!==hash),hash].slice(-guardHistoryCaps[group]);}
function guardCommit(r){if(!r||guardCommitted.has(r))return r;guardCommitted.add(r);whisper44Remember(r.whisperIntent);guardRemember('opening',r.opening);guardRemember('closing',r.guardClosing);if(r.guardClosing?.endsWith('？'))guardRemember('question',r.guardClosing);if(r.opening?.endsWith('？'))guardRemember('question',r.opening);guardRemember('persona',r.persona);guardRemember('skeleton',r.skeleton);if(r.persona&&r.mood)guardRemember('mood',r.persona+':'+r.mood);
 for(const line of [r.opening,r.guardClosing])for(const s of guardSentences(line))guardRemember('sentence',s);
 try{localStorage.setItem(guardHistoryKey,JSON.stringify(guardHistory));}catch(e){}return r;
}
function guardPick(key,arr,group=''){const pool=[...new Set(arr)];if(!pool.length)return '';const last=guardLocalRecent.get(key)||[],history=group?(guardHistory[group]||[]):[];
 const rated=pool.map(value=>{const h=guardHash(value),l=last.lastIndexOf(h),p=history.lastIndexOf(h),sentenceHit=group?guardHistory.sentence.lastIndexOf(h):-1;return {value,h,score:(l<0?0:2+l)+(p<0?0:3+p)+(sentenceHit<0?0:1+sentenceHit/12)}});const min=Math.min(...rated.map(x=>x.score));const available=rated.filter(x=>x.score===min);const choice=available[randomInt(available.length)];guardLocalRecent.set(key,[...last.filter(x=>x!==choice.h),choice.h].slice(-Math.min(12,Math.max(1,pool.length-1))));return choice.value;}
const guardPauseIds=new Set([4,7,17,22,35,47,51,54]),guardCheckIds=new Set([2,11,16,18,25,32,39,40,42,43,50]);
function guardDirection(c){return guardPauseIds.has(c.id)?'pause':guardCheckIds.has(c.id)?'check':arcEnergy[c.id].primary===0||[3,24,33,45,49].includes(c.id)?'action':'other';}
function guardPrior(p,relationTopic=''){if(p.length===5){const [center,,risk]=p;if([4,7,17,22,35,47,51,54].includes(center.id))return 'pause';if(guardCheckIds.has(center.id)||[11,15,23,29,30,39,40,43,47,48].includes(risk.id))return 'check';return guardDirection(center)}if(p.length===3){if(['負荷與休整','放緩與調整'].includes(relationTopic))return 'pause';if(['想像與現實的核對','機會與風險','選擇與時機','行動與暫停','資源缺口與補充'].includes(relationTopic))return 'check';if(['準備與推進','節奏漸進'].includes(relationTopic))return 'action';}return 'other';}
const guardTagType=t=>['smallstep','explore','adapt','phase-active','phase-blocked','closure','communication','support'].includes(t)?'action':['rest','energy'].includes(t)?'pause':['information','facts','options','constraint','prepare','resource','phase-explore','boundary'].includes(t)?'check':'other';

/* V4.34: personality-specific emotional variation, without inferring the player's mood. */
const catMoodBank=window.__catContent.reading.catMoodBank;

/* V4.35: card-specific feline imagery, semantic wording stays scoped. No user mood inference. */

// Select once; the immutable reading plan caches voice and does not rerandomize on copy or Q3.


// Context-sensitive hooks stay intact; figurative clauses are grounded in the actual card.

/* V4.36: a cat is the narrator even when caution is needed. The card-specific voice
   is presentation, never a claim about the player's real life or a new decision rule. */

// Hooks are complete clauses, not noun phrases. These paths fit any topic's original hook.

// Extra feline-only openers and endings. Do not invent a real-world mood, diagnosis, or outcome.


// Short context handoff: the dedicated feline action replaces the generic action wrapper,
// then the original scoped action remains verbatim, rather than forcing the player to infer it.

function catMoodSelect(id,p,energy,safe){
 const profiles=catMoodBank[id],hard=p.filter(c=>[11,12,15,17,23,29,32,36,38,40].includes(c.id)).length;
 const tags=getAnswers().slice(0,2).filter(Boolean).map(x=>x.tag);
 const a=p.length>1?analyzeArc(p,state.topic,state.focus):null;
 const caution=hard>0||p.some(c=>[30,39,43,47,48].includes(c.id))||energy===2||tags.some(t=>['risk','scarcity','constraint','boundary'].includes(t));
 let w=[[6,3,1],[5,4,1],[0,3,8],[2,6,3],[4,5,2],[3,6,2]][energy].slice();
 if(caution){w[0]*=.3;w[2]*=2.4;}
 if(a?.visible&&a.primary[0]===2&&a.primary[2]===1){w[0]*=.45;w[2]*=1.4;}
 if(safe){w[0]=0;if(state.topic!=='money'||caution||!['lazy','moon','steward','companion'].includes(id))w[1]=0;}
 const recent=guardHistory.mood||[];profiles.forEach((m,i)=>{if(recent.includes(guardHash(id+':'+m.id)))w[i]*=.55;});
 return profiles[catWeighted(w)];
}


function catWeighted(weights){const sum=weights.reduce((a,b)=>a+b,0);if(!(sum>0))return 0;let x=randomInt(Math.ceil(sum*100))/100;for(let i=0;i<weights.length;i++){x-=weights[i];if(x<0)return i}for(let i=weights.length-1;i>=0;i--)if(weights[i]>0)return i;return 0}

function catSensitive(p){const focus=focusFor(state.topic)?.id||'';const hard=new Set([11,12,15,17,23,29,32,36,38,40]);const count=p.filter(c=>hard.has(c.id)).length;
 return state.topic==='money' || p.some(c=>[56,63].includes(c.id)) || count>=2 || (count>0&&p.some(c=>[30,48].includes(c.id))) || hard.has(p[0]?.id) || hard.has(p[p.length-1]?.id) || p.some(c=>c.id===36) || (state.topic==='love'&&count>0) || (focus==='emotion'&&count>0);
}

function catReadingBlocks(r){
 const arc=r.arc?.visible?{kind:'arc',label:r.arc.title,text:r.arc.text}:null;
 const reason={kind:'reason',text:r.why},support=r.supports?{kind:'support',text:r.supports}:null;
 const opening={kind:'opening',text:r.opening||''},next={kind:'next',text:r.next};
 const sequences=[ [opening,arc,reason,support,next], [opening,reason,arc,support,next], [opening,reason,support,arc,next], [opening,support,reason,arc,next], [opening,arc,reason,support,next], [opening,reason,arc,support,next] ];
 return (sequences[r.skeletonIndex]||sequences[0]).filter(b=>b&&b.text);
}

let makeStory;
let oneCardReading;

/* V4: five-card dynamic reading.  No prediction; source of facts is the player's own choices. */
const fiveLenses=window.__catContent.reading.fiveLenses;
const fiveTopicBias={general:{},love:{relation:2.4,clarity:.7,stability:.7},work:{pace:1.1,resources:1.4,change:1.1,risk:.7},money:{resources:1.9,risk:1.9,clarity:1.1},self:{clarity:1.8,stability:1.1,change:1.2}};
function analyzeFive(picks,topic){
 if(!Array.isArray(picks)||picks.length!==5||new Set(picks.map(c=>c.id)).size!==5)throw Error('five-card selection requires five unique cards');
 const roleWeights=[2.3,1.35,1.45,1.05,1.35], lensScores=[];
 const edges=[];
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){
  const r=relation(picks[i],picks[j]);
  const positionBonus=i===0?1.30:(i===1&&j===2)?1.24:(i===3&&j===4)?1.17:.78;
  edges.push({...r,i,j,weight:r.score*positionBonus});
 }
 edges.sort((a,b)=>b.weight-a.weight || a.i-b.i || a.j-b.j);
 for(const lens of fiveLenses){
  let score=(fiveTopicBias[topic]||{})[lens.key]||0;
  for(let i=0;i<5;i++)for(const tag of picks[i].tags)score+=(lens.tags[tag]||0)*roleWeights[i];
  const hits=edges.filter(e=>[...e.a.tags,...e.b.tags].some(tag=>lens.tags[tag]>=1.7));
  score+=hits.slice(0,2).reduce((sum,e)=>sum+e.weight*.18,0);
  lensScores.push({...lens,score:Math.round(score*100)/100});
 }
 lensScores.sort((a,b)=>b.score-a.score || fiveLenses.indexOf(a)-fiveLenses.indexOf(b));
 return {lenses:lensScores,edges,primary:lensScores[0],cards:picks,topic};
}
function selectedFiveLens(analysis,index){
 const answer=index===undefined?state.answers[0]:index;
 const q=state.guideQuestions[0];
 const option=answer===null?null:q?.options?.find(o=>o.id===answer);
 return analysis.lenses.find(x=>x.key===option?.tag)||analysis.lenses[0];
}

let makeGuidesFive;
/* V4.29: optional contextual Q3, independent of card identity and meaning. */

let fiveClosingCache=null;

let fiveQuestionThree;

function fiveClosingAdvice(){
 const q=state.guideQuestions[2];
 return q?.kind==='five-closing'?(q.options.find(o=>o.id===state.answers[2])?.advice||''):'';
}
function fiveChooseEdge(analysis,lens){
 return analysis.edges.slice().sort((a,b)=>{
  const sx=e=>(e.a.tags.concat(e.b.tags)).reduce((n,t)=>n+(lens.tags[t]||0),0)+e.weight*.40;
  return sx(b)-sx(a);
 })[0];
}
let fiveStory;


/* Card art: render an already-prepared image in its first paint (no LOADING flash).
   The existing card names and all localized labels are deliberately unchanged. */
function cardArt(c){
 const cached=cardImageCache.get(c.id);
 const src=cached?.status==='found'?cached.src:'';
 const missing=cached?.status==='missing';
 const flags=src?' has-external':(missing?' is-missing':'');
 return `<div class="art${flags}" data-card-id="${c.id}" aria-label="${ui58H("牌圖與品牌","〔變數〕 的卡圖", [escapeHtml(c.name)])}"><span class="art-loading">${missing?'?':ui58H("牌圖與品牌","牌圖載入中")}</span><img class="external-card-image" alt="${ui58H("牌圖與品牌","〔變數〕 的正式卡圖", [escapeHtml(c.name)])}"${src?` src="${escapeHtml(src)}"`:''} loading="${state.stage==='atlas'?'lazy':'eager'}" decoding="${src?'sync':'async'}"></div>`;
}
// V5.16.15 smooth card rendering, merged into the user's latest text-edited INDEX.
// Keep the original extension fallback and local cardXX filenames unchanged.
const imageExtensions=['png','jpg','jpeg','PNG','JPG','JPEG'];
const cardImageCache=new Map();
const cardImageQueue=[];
const cardImagePinned=new Map();
const CARD_IMAGE_PARALLEL=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)?2:3;
const CARD_IMAGE_PIN_LIMIT=12;
let activeCardImageLoads=0,cardImageBackgroundStarted=false,cardImagePreferredExt=null;
const realAssetMap=window.__catAssetMap||{};
const cardImageLowData=!!(navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType));
function keepDecodedCard(id,image){
 cardImagePinned.delete(id);
 cardImagePinned.set(id,image);
 while(cardImagePinned.size>CARD_IMAGE_PIN_LIMIT)cardImagePinned.delete(cardImagePinned.keys().next().value);
}
function lookupCardImage(id,done=()=>{},urgent=false){
 id=Number(id);
 if(!Number.isInteger(id)||id<1||id>cards.length){done(null);return}
 let item=cardImageCache.get(id);
 if(item){
  if(urgent)item.urgent=true;
  if(item.status==='found'||item.status==='missing'){done(item.src);return}
  item.callbacks.push(done);
  if(urgent&&item.status==='queued'){
   const pos=cardImageQueue.indexOf(item);
   if(pos>0){cardImageQueue.splice(pos,1);cardImageQueue.unshift(item)}
  }
  pumpCardImageQueue();return;
 }
 item={id,status:'queued',src:null,callbacks:[done],urgent:!!urgent};
 cardImageCache.set(id,item);
 if(urgent)cardImageQueue.unshift(item);else cardImageQueue.push(item);
 pumpCardImageQueue();
}
function pumpCardImageQueue(){
 while(activeCardImageLoads<CARD_IMAGE_PARALLEL&&cardImageQueue.length){
  const item=cardImageQueue.shift();
  if(item.status!=='queued')continue;
  activeCardImageLoads++;item.status='loading';
  const exts=cardImagePreferredExt?[cardImagePreferredExt,...imageExtensions.filter(e=>e!==cardImagePreferredExt)]:imageExtensions;
  let index=0,complete=false;
  const finish=(src,image)=>{
   if(complete)return;
   complete=true;item.src=src;item.status=src?'found':'missing';
   if(image&&item.urgent)keepDecodedCard(item.id,image);
   for(const callback of item.callbacks.splice(0))try{callback(src)}catch(err){console.warn('[CardPreload] callback',err)}
   activeCardImageLoads--;
   pumpCardImageQueue();
  };
  const next=()=>{
   if(index>=exts.length){finish(null,null);return}
   const known=realAssetMap.cards?.[String(item.id)];
   const ext=exts[index++],src=known||`card${num(item.id)}.${ext}`;
   if(known)index=exts.length; // A verified path should never trigger 404 extension probes.
   const image=new Image();
   image.decoding='async';
   image.onload=async()=>{
    cardImagePreferredExt=ext;
    // Decode before allowing a selected card to be displayed. Background probes
    // are also decoded, but only a small number of Image objects are retained.
    if(item.urgent&&typeof image.decode==='function'){
     try{await Promise.race([image.decode(),new Promise(resolve=>setTimeout(resolve,750))])}catch(_){}
    }
    finish(src,image);
   };
   image.onerror=next;
   image.src=src;
  };
  next();
 }
}
function preloadEveryCardImage(){
 if(cardImageBackgroundStarted||cardImageLowData)return;
 cardImageBackgroundStarted=true;
 cards.forEach(c=>lookupCardImage(c.id,()=>{},false));
}
function waitForChosenCardImages(ids){
 return Promise.all([...new Set(ids||[])].map(id=>new Promise(resolve=>lookupCardImage(id,resolve,true))));
}
// Don't delay opening the game; load 3 card images at a time after the first UI paint.
function scheduleCardImageWarmup(){
 // Never compete with the first cover or the active-language payload on a phone.
 const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
 if(mobile||cardImageLowData||document.hidden)return;
 const work=()=>{if(!document.hidden&&window.__catContent)preloadEveryCardImage()};
 if(window.requestIdleCallback)requestIdleCallback(work,{timeout:10000});
 else setTimeout(work,7500);
}
document.addEventListener('cat-content-ready',()=>setTimeout(scheduleCardImageWarmup,3800),{once:true});
window.__catCardPreloader={
 info:()=>({total:cards.length,ready:[...cardImageCache.values()].filter(x=>x.status==='found').length,
  missing:[...cardImageCache.values()].filter(x=>x.status==='missing').length,
  pending:[...cardImageCache.values()].filter(x=>x.status==='queued'||x.status==='loading').length,
  active:activeCardImageLoads,queued:cardImageQueue.length,maxConcurrent:CARD_IMAGE_PARALLEL,
  decodedRetained:cardImagePinned.size,backgroundStarted:cardImageBackgroundStarted,dataSaver:cardImageLowData}),
 prewarm:preloadEveryCardImage,
 ready:(ids)=>waitForChosenCardImages(ids)
};
function makeCoverLookup(name,extensions=imageExtensions){const known=realAssetMap.covers?.[String(Number(name.replace('cardmain','')))]||realAssetMap.other?.[name];if(name==='function'&&!known)return done=>done(null);if(known)extensions=[known];const it={status:'idle',src:null,callbacks:[]};return done=>{if(it.status==='found'||it.status==='missing'){done(it.src);return}it.callbacks.push(done);if(it.status==='loading')return;it.status='loading';let idx=0;const finish=src=>{it.src=src;it.status=src?'found':'missing';it.callbacks.splice(0).forEach(cb=>cb(src))};const next=()=>{if(idx>=extensions.length){finish(null);return}const ext=extensions[idx++],src=ext.includes('.')&&ext.startsWith(name)?ext:`${name}.${ext}`;const probe=new Image();probe.onload=()=>finish(src);probe.onerror=next;probe.src=src};next()}}
const mainCoverNames=Array.from({length:10},(_,i)=>`cardmain${num(i+1)}`);
/* V5.16.21.1: support mobile-friendly homepage images without altering cardXX logic. */
const mainCoverExtensions=[...imageExtensions,'webp','WEBP'];
const mainCoverLookups=new Map(mainCoverNames.map(name=>[name,makeCoverLookup(name,mainCoverExtensions)]));
const lookupCardSign=makeCoverLookup('cardsign');
/* V5.7: optional local decorative images; original illustrations remain the fallback. */
const custom57Extensions=[...imageExtensions,'webp','svg','gif','WEBP','SVG','GIF'];
const custom57Lookups={icon:makeCoverLookup('icon',custom57Extensions),cans:makeCoverLookup('cans',custom57Extensions),function:makeCoverLookup('function',custom57Extensions)};
function hydrateCustom57(root=document){
 root.querySelectorAll('[data-custom57]').forEach(el=>{
  if(el.dataset.custom57Bound==='1')return;
  el.dataset.custom57Bound='1';const img=el.querySelector('.custom57-image');const lookup=custom57Lookups[el.dataset.custom57];
  if(!img||!lookup)return;
  lookup(src=>{if(!src||!el.isConnected)return;
   const show=()=>{if(el.isConnected&&img.naturalWidth>0)el.classList.add('custom57-loaded')};
   img.addEventListener('load',show,{once:true});img.addEventListener('error',()=>el.classList.remove('custom57-loaded'),{once:true});img.src=src;if(img.complete)show();
  });
 });
}
/* V5.16.21.1: Mobile home-cover reliability.
 * Only the ten cardmain images are touched; cardXX image loading stays unchanged.
 * Never wait for Image.decode(): some Android browsers leave that promise pending
 * although the image has already loaded and is paintable.
 */
let homeCoverOrder=[],welcome14CoverPromise=Promise.resolve(null),welcome14CoverVersion=0,welcome14CoverSrc=null;
let homeCoverStatus='idle',homeCoverLastError='';
function resetHomeCover(){
 const order=shuffle(mainCoverNames),version=++welcome14CoverVersion;
 homeCoverOrder=order;welcome14CoverSrc=null;homeCoverStatus='loading';homeCoverLastError='';
 /* Probe at most two candidate covers in parallel. A missing first candidate
    must not delay the entire mobile home screen behind dozens of 404 requests. */
 welcome14CoverPromise=new Promise(resolve=>{
  let cursor=0,active=0,settled=false;
  const next=()=>{
   while(!settled&&active<2&&cursor<order.length){
    const name=order[cursor++];active++;
    mainCoverLookups.get(name)(src=>{
     active--;
     if(settled)return;
     if(src){settled=true;resolve(src);return}
     if(cursor>=order.length&&active===0){settled=true;resolve(null);return}
     next();
    });
   }
  };
  next();
 }).then(src=>{
  if(version===welcome14CoverVersion){
   welcome14CoverSrc=src;
   homeCoverStatus=src?'ready':'missing';
   if(!src)homeCoverLastError='cardmain01～cardmain10 均無法載入（請檢查根目錄圖片檔名與格式）';
  }
  return src;
 }).catch(err=>{
  if(version===welcome14CoverVersion){homeCoverStatus='error';homeCoverLastError=String(err)}
  return null;
 });
 return welcome14CoverPromise;
}
function retryHomeCover(){
 /* Clear only cover-image failures; do not touch mail, backups or card assets. */
 for(const name of mainCoverNames)mainCoverLookups.set(name,makeCoverLookup(name,mainCoverExtensions));
 resetHomeCover();
 if(document.getElementById('hero-main-cover'))hydrateMainCover();
 return welcome14CoverPromise;
}
let welcome14HomePrewarmed=false;
function welcome14PrewarmNextHome(){resetHomeCover();welcome14HomePrewarmed=true}
function welcome14UsePrewarmedCover(){if(!welcome14HomePrewarmed)resetHomeCover();welcome14HomePrewarmed=false}
function hydrateMainCover(){
 const hero=document.getElementById('hero-main-cover'),sign=document.getElementById('hero-card-sign');
 if(hero)welcome14CoverPromise.then(src=>{
  if(!src||!hero.isConnected||hero!==document.getElementById('hero-main-cover'))return;
  const img=hero.querySelector('.hero-main-image');if(!img)return;
  let shown=false;
  const show=()=>{
   if(shown||!hero.isConnected||hero!==document.getElementById('hero-main-cover')||!img.naturalWidth)return;
   shown=true;hero.classList.add('has-main-image');homeCoverStatus='visible';homeCoverLastError='';
  };
  img.onload=show;  // Show immediately; don't block on decode().
  img.onerror=()=>{
   if(!hero.isConnected||hero!==document.getElementById('hero-main-cover'))return;
   hero.classList.remove('has-main-image');homeCoverStatus='display-error';
   homeCoverLastError=`圖片可以預先找到，但顯示失敗：${src}`;
  };
  img.decoding='async';
  img.src=src;
  if(img.complete&&img.naturalWidth)show();
 });
 if(sign)lookupCardSign(src=>{if(!src||!sign.isConnected||sign!==document.getElementById('hero-card-sign'))return;
  sign.onload=()=>sign.isConnected&&sign.classList.add('is-visible');
  sign.onerror=()=>sign.isConnected&&sign.classList.remove('is-visible');
  sign.src=src;if(sign.complete&&sign.naturalWidth)sign.classList.add('is-visible');
 });
}
/* Read-only status and a manual retry for debugging on devices. */
window.__catHomeCoverQA={
 info:()=>({status:homeCoverStatus,selected:welcome14CoverSrc,
  tried:homeCoverOrder.slice(),error:homeCoverLastError,
  loaded:!!document.getElementById('hero-main-cover')?.classList.contains('has-main-image'),
  online:navigator.onLine}),
 retry:retryHomeCover
};
window.addEventListener('online',()=>{
 if(homeCoverStatus==='missing'||homeCoverStatus==='error'||homeCoverStatus==='display-error')retryHomeCover();
});
function hydrateCardImages(root=document){
 root.querySelectorAll('.art[data-card-id]').forEach(el=>{
  if(el.dataset.imageBound==='1')return;
  el.dataset.imageBound='1';const img=el.querySelector('img.external-card-image');
  const id=Number(el.dataset.cardId);if(!img)return;
  const show=()=>{if(img.isConnected&&img.naturalWidth){el.classList.remove('is-missing');el.classList.add('has-external')}};
  const fail=()=>{if(!el.isConnected)return;el.classList.remove('has-external');el.classList.add('is-missing');const t=el.querySelector('.art-loading');if(t)t.textContent='?'};
  img.addEventListener('load',show,{once:true});img.addEventListener('error',fail,{once:true});
  if(img.complete&&img.naturalWidth)show();
  lookupCardImage(id,url=>{
   if(!el.isConnected)return;
   if(!url){fail();return}
   if(img.getAttribute('src')!==url)img.src=url;
   if(img.complete&&img.naturalWidth)show();
  },state.stage!=='atlas');
 });
}
/* V5.15.5: independent drawer; no new storage or card-reading side effects. */
function homeFunctionDrawer(){
 const icon=`<span class="custom57-fallback" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/></svg></span><img class="custom57-image" alt="" aria-hidden="true" decoding="async">`;
 const row=(action,label,symbol,feature='')=>`<button class="function-menu-item" type="button" data-action="${action}"${feature?` data-feature="${feature}"`:''}><span class="function-menu-symbol" aria-hidden="true">${symbol}</span><span>${ui58H('功能選單',label)}</span></button>`;
 return `<div class="function-drawer" id="home-function-wrap"><button class="function-toggle" id="home-function-toggle" type="button" data-action="function-toggle" data-custom57="function" aria-expanded="false" aria-controls="home-function-menu" aria-label="${ui58H('功能選單','開啟功能選單')}">${icon}</button><nav class="function-menu" id="home-function-menu" aria-label="${ui58H('功能選單','功能抽屜')}" hidden><div class="function-menu-title">✦ ${ui58H('功能選單','功能抽屜')}</div>${row('mood-open','心情罐頭','♡')}${row('function-feature','貓咪信箱','✉','mailbox')}${row('function-feature','星光紀念冊','✧','stars')}${row('function-feature','偏好設定','⚙','settings')}</nav></div>`;
}
function homeFunctionToggle(open){
 const btn=document.getElementById('home-function-toggle'),menu=document.getElementById('home-function-menu');
 if(state.stage!=='setup'||!btn||!menu)return;
 const visible=typeof open==='boolean'?open:menu.hidden;
 menu.hidden=!visible;btn.setAttribute('aria-expanded',String(visible));
 btn.setAttribute('aria-label',ui58Text('功能選單',visible?'收合功能選單':'開啟功能選單'));
 if(visible)menu.querySelector('button')?.focus({preventScroll:true});
}
function homeFunctionFeature(feature){
 if(state.stage!=='setup'||!['mailbox','stars','settings'].includes(feature))return;
 // V5.17.5.1: never leave the app state stuck if a localized module fails to render.
 const previousStage=state.stage;
 homeFunctionToggle(false);
 state.stage=feature;
 try{
  render();
  topScroll();
  if(feature==='stars')window.__catStars?.enterRoom();
 }catch(error){
  console.error('[Cat menu] Could not open '+feature+'. Restoring home view.',error);
  state.stage=previousStage;
  try{render();}catch(recoveryError){console.error('[Cat menu] Home view recovery failed',recoveryError);}
 }
}
function auxReturnHome(){
 if(!['mood','mailbox','stars','settings'].includes(state.stage)||mailboxSending)return;
 state.stage='setup';render();topScroll();
}
function settingsView(){
 const current=window.__catTheme?.get()||'moon';
 const options=[['moon','月夜煙紫','☾'],['cream','奶油米白','☼'],['black','純黑靜夜','✦'],['forest','森林墨綠','♣'],['sea','大海微藍','≈']];
 const audio=window.__catAudio?.get()||{enabled:false,volume:35};
 return `<section class="catprefs"><p class="eyebrow">✦ A WINDOW OF YOUR OWN ✦</p><h1 class="heading-sm serif">偏好設定</h1><p class="catprefs-intro">窗台可以換顏色，也可以有一點聲音。<br>喜歡安靜的時候，本喵也懂。</p>
 <div class="panel catprefs-language-panel"><h2 class="catprefs-title">${window.__catI18n?.t?.('settings','languageTitle','語言 / Language')||'語言 / Language'}</h2>${window.__catI18n?.control?.()||''}<p class="catprefs-note">${escapeHtml(window.__catI18n?.t?.('settings','languageNotice','繁體中文、英文與日文皆可閱讀卡牌與信件；你親自寫下的文字不會被翻譯。')||'')}</p><p class="catprefs-note">${escapeHtml(window.__catI18n?.t?.('settings','languageRecordNotice','切換語言不會重新抽牌、寄信或更動收信日期。')||'')}</p></div><div class="panel"><h2 class="catprefs-title">介面配色</h2><div class="catprefs-grid" role="group" aria-label="介面配色">${options.map(([key,name,symbol])=>`<button type="button" class="catprefs-choice" data-action="theme-select" data-theme="${key}" aria-pressed="${current===key}"><span class="catprefs-swatch ${key}" aria-hidden="true"><span>${symbol}</span></span><b>${name}</b><span class="catprefs-check">${current===key?'✓ 目前使用':'選擇主題'}</span></button>`).join('')}</div><p class="catprefs-note">切換配色約需 1 秒柔和過渡，期間會暫停操作避免閃爍。</p></div>
 <div class="panel catsound-panel"><div class="catsound-top"><h2 class="catprefs-title">互動音效</h2><button class="catsound-switch" type="button" data-action="sound-toggle" role="switch" aria-label="互動音效" aria-checked="${audio.enabled}"><span class="catsound-indicator" aria-hidden="true"></span><span>${audio.enabled?'已開啟':'已關閉'}</span></button></div>
 <p class="catsound-description">輕輕點選、洗牌、翻牌、風之呢喃...時，會聽到柔和的聲音。預設關閉，不會播放音樂。</p>
 <label class="catsound-volume-head" for="cat-sound-volume"><span>音量大小</span><output id="cat-sound-volume-value" for="cat-sound-volume">${audio.volume}%</output></label>
 <input class="catsound-range" id="cat-sound-volume" type="range" min="0" max="100" step="5" value="${audio.volume}" aria-label="互動音效音量" />
 <div class="catsound-actions"><button type="button" class="catsound-preview" data-action="sound-preview" ${audio.enabled&&audio.volume>0?'':'disabled'}>♫ 試聽一陣微風</button><button type="button" class="catsound-preview" data-action="sound-test-click-01" ${audio.enabled&&audio.volume>0?'':'disabled'}>試聽按鈕 01</button></div>
 <p id="cat-sound-preload-status" class="catsound-foot" role="status" aria-live="polite">音效準備狀態會在開啟後顯示。</p>
 <p class="catsound-foot">音效只在你主動操作時播放，設定保存在本機。</p></div></section>`;
}

function auxPlaceholderView(which){
 const item=which==='stars'?['星光紀念冊','星光碎片說明','✧']:['偏好設定','偏好設定說明','⚙'];
 return `<section class="aux-placeholder panel"><div class="soon-symbol" aria-hidden="true">${item[2]}</div><h1 class="heading-sm serif">${ui58H('功能選單',item[0])}</h1><p>${ui58H('功能選單',item[1])}</p><p class="note">${ui58H('功能選單','功能規劃中')}</p></section>`;
}
function header(){
 const art=`<span class="custom57-fallback" aria-hidden="true">☾</span><img class="custom57-image" alt="" aria-hidden="true" decoding="async">`;
 const mark=state.stage==='setup'
  ? `<button class="mark" type="button" data-action="atlas-secret-tap" data-custom57="icon" aria-label="${ui58H("牌圖與品牌","挪威貓貓神諭卡標誌")}">${art}</button>`
  : `<div class="mark" data-custom57="icon" aria-hidden="true">${art}</div>`;
 return `<div class="stars"></div><header class="topbar ${state.stage==='setup'?'home-topbar':''}"><div class="brand">${mark}<div><div class="brand-name">${ui58H("牌圖與品牌","品牌名稱")}</div><div class="brand-sub">${ui58H("牌圖與品牌","CATS ORACLE")}</div></div></div>${state.stage==='setup'?homeFunctionDrawer():['mood','mailbox','stars','settings'].includes(state.stage)?`<button type="button" class="aux-home" data-action="aux-home" aria-label="${ui58H('功能選單','返回首頁')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg><span>${ui58H('功能選單','返回首頁')}</span></button>`:''}</header>`;
}
function setupView(){return `<div class="eyebrow">${ui58H("首頁","⋆˚✦ THE CAT KNOWS ✦˚⋆")}</div><h1 class="heading serif">${ui58H("首頁","主標題上行")}<br>${ui58H("首頁","主標題下行")}</h1>${greet12HomeHtml()}<p class="intro">${escapeHtml(ui56Text('homeIntro'))}</p><div class="hero-art"><div class="halo"></div><div class="orbit"></div><div class="hero-back1"></div><div class="hero-back2"></div><div class="hero-main-stack"><div class="hero-card" id="hero-main-cover"><span class="hero-question">?</span><img class="hero-main-image" alt="${ui58H("首頁","隨機首頁封面")}"></div><img id="hero-card-sign" class="hero-card-sign" alt="${ui58H("首頁","封面右下角標誌")}" decoding="async"></div></div><section class="panel"><div class="section-label">${escapeHtml(ui56Label(0))}</div><div class="chips">${topics.map(([k,n])=>`<button class="chip ${k===state.topic?'active':''}" data-action="topic" data-topic="${k}" aria-pressed="${k===state.topic}">${escapeHtml(ui58Text("提問主題",k))}</button>`).join('')}</div>${focusPickerHtml()}<div class="section-label">${escapeHtml(ui56Label(1))}</div><div class="mode-grid">${[1,3,5].map(n=>`<button class="mode ${state.mode===n?'active':''}" data-action="mode" data-mode="${n}" aria-pressed="${n===state.mode}"><div class="mode-symbol">${n===1?'✦':n===3?'✦ ✦ ✦':'✧ ✦ ✧'}</div><div class="mode-title">${ui58H("首頁","〔變數〕 張牌", [n])}</div></button>`).join('')}</div><div class="space"></div><button class="primary" data-action="start">${ui58H("首頁","開始洗牌按鈕")}</button></section><p class="note">${ui58H("首頁","牌卡只是象徵性的自我探索工具，不替他人代言，也不")}</p>`}
function atlasView(){
 // 沿用 cards 的完整 54 張資料及 6 個分類，避免圖鑑與抽牌內容不同步。
 const sections=groups.map((g,gi)=>{
  const items=cards.filter(c=>c.group===gi);
  return `<section class="atlas-group"><h2 class="atlas-group-title serif">${escapeHtml(g.name)}</h2><p class="atlas-group-sub">${ui58H("圖鑑","〔變數〕 · 〔變數〕 張", [escapeHtml(g.subtitle), items.length])}</p><div class="atlas-grid">${items.map(c=>`<button class="atlas-entry" data-action="detail" data-id="${c.id}" aria-label="${ui58H("圖鑑","閱讀第 〔變數〕 張 〔變數〕 的完整牌義", [num(c.id), escapeHtml(c.name)])}"><span class="atlas-num">${ui58H("圖鑑","NO. 〔變數〕", [num(c.id)])}</span>${cardArt(c)}<span class="atlas-card-name">${escapeHtml(c.name)}</span></button>`).join('')}</div></section>`;
 }).join('');
 return `<div class="atlas-top-action"><button class="atlas-back" data-action="atlas-back">${ui58H("圖鑑","← 返回首頁")}</button></div><div class="eyebrow">${ui58H("圖鑑","DORIS · CAT ORACLE")}</div><h1 class="atlas-heading serif">${ui58H("圖鑑","63 張貓咪神諭卡圖鑑")}</h1><p class="atlas-intro">${ui58H("圖鑑","依七種主題收藏全部 63 張牌（秘境系列僅限單張")}</p>${sections}<div class="atlas-bottom-action"><button class="secondary" data-action="atlas-back">${ui58H("圖鑑","返回首頁")}</button></div>`;
}
const pawMarkup='<span class="paw-print" aria-hidden="true"><i class="toe"></i><i class="toe"></i><i class="toe"></i><i class="toe"></i><i class="pad"></i></span>';
/* 三種固定牌桌：完整 54 張洗牌，依模式取前 9/16/25 張。 */
const SCATTER_CONFIG={1:{grid:3,size:9,windMin:1,windMax:2},3:{grid:4,size:16,windMin:2,windMax:4},5:{grid:5,size:25,windMin:4,windMax:6}};
function scatterConfig(){return SCATTER_CONFIG[state.mode]||SCATTER_CONFIG[3]}
const SCATTER_POSITIONS=[
 // 五列五行：保留可輕觸的間距，讓牌角輕微歪斜、位置有自然錯落。
 [12.0,11.8,-11],[31.1,12.6,8],[50.2,11.2,-9],[68.9,12.4,13],[87.9,11.7,-11],
 [12.7,30.4,11],[30.3,31.4,-13],[49.5,30.2,15],[69.9,31.5,-14],[87.3,30.5,9],
 [11.7,50.7,-10],[31.4,49.7,13],[50.0,50.8,-6],[69.1,49.5,10],[88.1,50.2,-13],
 [12.5,69.9,9],[30.9,68.4,-12],[49.4,70.1,13],[69.8,69.1,-9],[87.6,68.6,12],
 [12.3,88.2,-9],[30.4,87.8,11],[50.3,88.2,-12],[69.3,87.7,9],[88.2,88.0,-9]
];
function scatterPositions(grid){
 if(grid===5)return SCATTER_POSITIONS;
 return Array.from({length:grid*grid},(_,i)=>{
  const col=i%grid,row=Math.floor(i/grid),edge=grid===3?18:14,step=(100-2*edge)/(grid-1);
  return [edge+col*step+(randomInt(13)-6)/10,edge+row*step+(randomInt(13)-6)/10,(randomInt(2)?1:-1)*(6+randomInt(7))];
 });
}
function initScatterDeck(reshuffle=false){
 if(reshuffle||!state.deck.length)state.deck=shuffle(deck50());
 const cfg=scatterConfig();
 state.tableCards=state.deck.slice(0,cfg.size);
 state.reserveCards=state.deck.slice(cfg.size);
 state.selected=Array(state.mode).fill(null);
 state.selectedSlots=Array(state.mode).fill(null);
 state.scatterLayout=scatterPositions(cfg.grid).map(([x,y,r])=>[x+(randomInt(13)-6)/10,y+(randomInt(17)-8)/10,r+(randomInt(9)-4)]);
 state.windRevealed=[];state.windGusts=0;state.windLine="";state.windBusy=false;
}
function windFace(id){const c=getCard(id);return `<span class="wind-face"><span class="wind-number">${ui58H("牌圖與品牌","NO. 〔變數〕", [num(id)])}</span>${cardArt(c)}<span class="wind-name">${escapeHtml(c.name)}</span></span>`}
// 選牌區保留固定牌位；null 代表未選或已取消的格位。
function selectedCount(){return state.selected.reduce((n,id)=>n+(id!=null?1:0),0)}
function nextSelectionSlot(){return state.selected.indexOf(null)}
function selectionTray(){return Array.from({length:state.mode},(_,i)=>{
 if(state.selected[i]==null)return `<div class="picked-slot" aria-label="${ui58H("抽牌區","等待選取第 〔變數〕 張牌", [i+1])}">${i+1}</div>`;
 const id=state.selected[i],face=state.windRevealed.includes(id);
 return `<button type="button" class="picked-slot filled ${face?'is-wind-face':''}" data-action="unpick" data-index="${i}" aria-label="${ui58H("抽牌區","取消第 〔變數〕 張已選牌〔變數〕，放回牌桌", [i+1, face?' '+escapeHtml(getCard(id).name):''])}" title="${ui58H("抽牌區","點選取消這張牌")}" ${state.windBusy?'disabled':''}>${face?windFace(id):pawMarkup}</button>`;
}).join('')}
function scatterCardsHtml(){const cfg=scatterConfig();return state.tableCards.map((id,i)=>{
 if(id===null)return '';
 const [x,y,r]=state.scatterLayout[i];const face=state.windRevealed.includes(id);
 return `<button type="button" class="pick-card scatter-card ${face?'is-wind-face':''}" data-action="pick" data-id="${id}" style="--sx:${x}%;--sy:${y}%;--angle:${r}deg;--order:${i+1};--col:${i%cfg.grid};--row:${Math.floor(i/cfg.grid)}" aria-label="${face?ui58H("抽牌區","選擇已揭露的")+num(id)+' '+escapeHtml(getCard(id).name):ui58H("抽牌區","選擇牌桌上的第")+(i+1)+ui58H("抽牌區","張牌")}" ${state.windBusy||selectedCount()===state.mode?'disabled':''}>${face?windFace(id):pawMarkup}</button>`;
}).join('')}
const windIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h12.5a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 1-2.5 2.5M5 16h6a3 3 0 1 1-3 3"/></svg>';
function windToolbar(){
 const stopped=state.windStopped;
 const count=state.windGusts?ui58H("抽牌區","已吹拂 〔變數〕 次",[state.windGusts]):'';
 const message=stopped
  ?escapeHtml(state.windStopLine)+`<span class="wind-stop-help">${ui58H("抽牌區","風止後提示")}</span>`
  :state.windBusy?ui58H("抽牌區","微風正在掠過牌桌…"):state.windGusts?escapeHtml(state.windLine):'';
 const label=stopped?ui58H("抽牌區","風已止息"):ui58H("抽牌區","微風按鈕");
 const aria=stopped?ui58H("抽牌區","風之呢喃已停止"):ui58H("抽牌區","風之呢喃，可吹到風停");
 return `<div class="deck-toolbar"><span class="wind-status ${stopped?'wind-stopped':''}" role="status" aria-live="polite">${message}${count?`<span class="wind-count">${count}</span>`:''}</span><button type="button" class="wind-trigger ${stopped?'wind-closed':''}" data-action="wind" aria-label="${aria}" ${stopped||state.windBusy||scatterPickBusy?'disabled':''}>${windIcon}<span>${label}</span></button></div>`;
}
function pickView(){const cfg=scatterConfig();return `<div class="eyebrow">${ui58H("抽牌區","THE DECK IS IN YOUR HAND")}</div><h1 class="heading-sm serif">${ui58H("抽牌區","標題")}</h1><p class="intro">${ui58H("抽牌區","操作說明")}</p><div class="progress-bar"><div id="progress-fill" style="width:${selectedCount()/state.mode*100}%"></div></div><div class="deck-count" aria-live="polite">${ui58H("抽牌區","已選擇")} <b id="selected-count">${selectedCount()}</b> ${ui58H("抽牌區","/ 〔變數〕 張", [state.mode])}</div><div class="picked-strip" id="selection-tray">${selectionTray()}</div>${windToolbar()}<div class="deck-table" id="deck-table" data-grid="${cfg.grid}" role="group" aria-label="${ui58H("抽牌區","〔變數〕 個固定格位的散牌桌，可選擇正面或背面朝", [cfg.size])}">${scatterCardsHtml()}</div><button id="reveal-btn" class="primary" data-action="reveal" ${!state.windBusy&&selectedCount()===state.mode?'':'disabled'}>${(state.mode!==1&&state.topic!=="general")?ui58H("抽牌區","多牌確認按鈕"):ui58H("抽牌區","單牌確認按鈕")}　✧</button>`}
/* 隨機挑選現有、未被選走的牌 ID，風只改變可見性，不改牌序。 */
/* V5.15: every gust redraws face-up states only among unselected table cards;
 * selected card identities, fixed slots and their current face presentation stay untouched. */
function windChooseNext(available,count){
 const prev=new Set(state.windRevealed.filter(id=>available.includes(id)));
 const ids=shuffle(available).slice(0,count);
 const picked=new Set(ids);
 // If the random draw repeats the exact face pattern, swap one card when possible.
 if(prev.size===picked.size&&[...prev].every(id=>picked.has(id))){
  const replace=available.find(id=>!picked.has(id));
  if(replace!==undefined&&ids.length)ids[ids.length-1]=replace;
 }
 return ids;
}
// A cat may close the window only after this gust has revealed/covered cards.
// This is shared by the normal animation, reduced-motion and missing-table paths.
function finalizeWindGust(nextRevealed){
 state.windRevealed=nextRevealed;
 window.__catStars?.windFaces(nextRevealed);
 state.windBusy=false;
 if(state.stage!=='pick')return;
 if(randomInt(100)<30){
  state.windStopped=true;
  state.windStopLine=ui58Text('隨機文案','風之呢喃止風');
 }
 render();
}
function invokeWind(){
 if(state.stage!=='pick'||state.windStopped||state.windBusy||scatterPickBusy)return;
 const cfg=scatterConfig(),available=state.tableCards.filter(id=>id!==null);
 const count=Math.min(available.length,cfg.windMin+randomInt(cfg.windMax-cfg.windMin+1));
 if(!count)return;
 // Every valid click must first flip cards. The 30% stopping roll runs only
 // AFTER the new face pattern has been applied (and its animation has ended).
 state.windAttempts++;
 const ids=windChooseNext(available,count);
 const currentTable=new Set(state.windRevealed.filter(id=>available.includes(id)));
 const newTable=new Set(ids);
 const selectedFaces=state.windRevealed.filter(id=>state.selected.includes(id));
 const nextRevealed=selectedFaces.concat(ids);
 const flipped=available.filter(id=>currentTable.has(id)!==newTable.has(id));
 state.windGusts++;
 window.__catStars?.recordWind();
 delete ui56Round.wind; // a fresh non-repeating cat remark for every gust
 state.windLine=ui56Text('wind');
 state.windBusy=true;
 prefetchCardArt(ids);
 if(dreamReducedMotion()){
  finalizeWindGust(nextRevealed);return;
 }
 render();
 const table=document.getElementById('deck-table');
 if(!table){finalizeWindGust(nextRevealed);return}
 table.classList.add('wind-active');
 table.insertAdjacentHTML('beforeend','<div class="wind-sweep" aria-hidden="true"><svg viewBox="0 0 360 500" preserveAspectRatio="none"><g fill="none" stroke="currentColor" stroke-linecap="round"><path stroke-width="2" d="M-60 134 C50 88 130 175 235 127 S370 88 430 125 M-70 255 C47 201 139 289 251 246 S380 220 430 226 M-70 359 C45 300 135 394 242 346 S370 315 430 331"/><path stroke-width=".8" d="M-50 150 C45 109 130 185 230 145 S360 105 420 143 M-50 270 C60 225 145 307 248 261 S360 235 420 242 M-50 377 C50 325 144 410 250 365 S361 336 420 348"/></g></svg></div>');
 const nodes=[...table.querySelectorAll('.scatter-card')].filter(el=>flipped.includes(+el.dataset.id));
 for(const el of nodes){
  el.classList.add('wind-chosen');
  const id=+el.dataset.id,i=state.tableCards.indexOf(id);
  const delay=650+(i%cfg.grid)*55+Math.floor(i/cfg.grid)*28;
  setTimeout(()=>{
   if(!el.isConnected)return;
   el.classList.remove('wind-chosen','is-wind-face');
   const face=newTable.has(id);
   el.innerHTML=face?windFace(id):pawMarkup;
   if(face){el.classList.add('is-wind-face');hydrateCardImages(el)}
   el.setAttribute('aria-label',face?ui58H('抽牌區','選擇已揭露的')+num(id)+' '+escapeHtml(getCard(id).name):ui58H('抽牌區','選擇牌桌上的第')+(i+1)+ui58H('抽牌區','張牌'));
   el.classList.add('wind-turn-in');
  },delay);
 }
 setTimeout(()=>{
  finalizeWindGust(nextRevealed);
 },1650);
}
/* English guided-question presentation: stable IDs and answers are unchanged. */
function englishGuideView(q,isFive,numQuestions){
 const scope=guide38Scope(state.topic);
 const focusName=focusFor(state.topic)?.id;
 const context=focusName?ui58Text('細分情境',focusName):ui58Text('提問主題',state.topic);
 const t=window.__catReadingEn.guide(q,context,scope);
 const ix=state.guideIndex;
 const options=q.options.map((o,i)=>`<button data-action="guide-answer" data-value="${o.id}" class="answer-choice ${state.answers[ix]===o.id?'active':''}" aria-pressed="${state.answers[ix]===o.id}"><span class="letter">${'ABC'[i]}</span><span>${escapeHtml(t.labels[i]||'Consider this possibility')}</span></button>`).join('');
 const extra=isFive&&ix===1&&state.answers[1]!==null?`<button class="five-extra" data-action="guide-extra">+ One more thought (optional third question)</button>`:'';
 return `<div class="eyebrow">✧ THE CAT ASKS ✧</div><h1 class="heading-sm serif">A Little Conversation</h1><p class="intro">Choose whatever feels closest to your own situation. There is no right answer.</p><section class="guide-panel"><div class="guide-top"><span>${isFive?'Five-card reflection':'Three-card reflection'}</span><span>Question ${ix+1} of ${numQuestions}</span></div><div class="guide-progress"><span style="width:${(ix+1)/numQuestions*100}%"></span></div><div class="guide-title">${escapeHtml(t.text)}</div><p class="guide-sub">${q.kind==='five-closing'?'An extra perspective, if you would like one.':'Choose the thought that feels most helpful.'}</p>${options}<div class="guide-actions"><button class="secondary" data-action="guide-back">${ix===0?'Back to cards':'Previous question'}</button><button class="primary" data-action="guide-next" ${state.answers[ix]===null?'disabled':''}>${ix===0?'Next question':'Read my cards'}　✦</button></div>${extra}<button class="line-link guide-skip" data-action="guide-skip">I'm not sure / None of these — skip</button></section>`;
}
function guideView(){
 const q=state.guideQuestions[state.guideIndex],isFive=state.mode===5;
 const numQuestions=state.guideQuestions.length;
 const canExtra=isFive&&state.guideIndex===1&&state.answers[1]!==null;
 if(window.__catI18n?.current==='en'&&window.__catReadingEn)return englishGuideView(q,isFive,numQuestions);
 return `<div class="eyebrow">${ui58H("直覺牽引","⋆˚ THE CAT ASKS ⋆˚")}</div><h1 class="heading-sm serif">${ui58H("直覺牽引","標題")}</h1><p class="intro">${ui58H("直覺牽引","開場說明")}</p><section class="guide-panel"><div class="guide-top"><span>${isFive?ui58H("直覺牽引","五張牌・故事牽引"):ui58H("直覺牽引","三張牌・直覺牽引")}</span><span>${ui58H("直覺牽引","第 〔變數〕 / 〔變數〕 題〔變數〕", [state.guideIndex+1, numQuestions, isFive?ui58H("直覺牽引","（最多 3 題）"):''])}</span></div><div class="guide-progress"><span style="width:${(state.guideIndex+1)/numQuestions*100}%"></span></div><div class="guide-title">${escapeHtml(q.text)}</div><p class="guide-sub">${q.kind==='five-closing'?ui58H("直覺牽引","補充提示"):ui58H("直覺牽引","回答提示")}</p>${q.options.map((o,i)=>`<button data-action="guide-answer" data-value="${o.id}" class="answer-choice ${state.answers[state.guideIndex]===o.id?'active':''}" aria-pressed="${state.answers[state.guideIndex]===o.id}"><span class="letter">${'ABC'[i]}</span><span>${escapeHtml(o.label)}</span></button>`).join('')}<div class="guide-actions"><button class="secondary" data-action="guide-back">${state.guideIndex===0?ui58H("直覺牽引","返回選牌"):ui58H("直覺牽引","上一題")}</button><button class="primary" data-action="guide-next" ${state.answers[state.guideIndex]===null?'disabled':''}>${state.guideIndex===0?ui58H("直覺牽引","下一題"):ui58H("直覺牽引","閱讀解讀")}　✦</button></div>${canExtra?`<button class="five-extra" data-action="guide-extra">${ui58H("直覺牽引","＋ 再聊一點（選答第三題）")}</button>`:''}<button class="line-link guide-skip" data-action="guide-skip">${ui58H("直覺牽引","不確定／這些都不符合，略過這題")}</button></section>`;
}

function faceCard(c,i,role){return `<div class="face-item" style="--delay:${i*80}ms"><div class="face-number">${ui58H("牌圖與品牌","NO. 〔變數〕", [num(c.id)])}</div>${cardArt(c)}<div class="face-name">${escapeHtml(c.name)}</div><div class="face-role">${escapeHtml(ui58Role(role))}</div></div>`}
/* 牌義手札只顯示一張；依牌位切換而不重繪整張占卜頁。 */
const journalShortRoles=window.__catContent.labels.journalShortRoles;
function journalPanel(c,i,role){
 // 保留完整四層牌義：核心象徵與綜合啟示直接可見；順勢及警示可展開。
 return `<div class="journal-head"><div class="journal-number" aria-hidden="true"><span class="journal-glyph">✧</span><span class="journal-id">${ui58H("貓貓祕典","NO. 〔變數〕", [num(c.id)])}</span></div><div class="journal-heading"><div class="journal-position">${ui58H("貓貓祕典","〔變數〕 · 第 〔變數〕 張", [escapeHtml(ui58Role(role)), i+1])}</div><h3 class="journal-name">${escapeHtml(c.name)}</h3><p class="journal-core">${escapeHtml(c.core)}</p></div></div><hr class="journal-divider"><div class="journal-section-label">${ui58H("貓貓祕典","✦ 綜合啟示")}</div><p class="journal-meaning">${escapeHtml(c.synthesis)}</p><details class="journal-extra"><summary>${ui58H("貓貓祕典","閱讀順勢指引與潛在警示")}</summary><div class="journal-extra-content"><div class="journal-section-label">${ui58H("貓貓祕典","順勢指引")}</div><p>${escapeHtml(c.positive)}</p><div class="journal-section-label">${ui58H("貓貓祕典","潛在警示")}</div><p>${escapeHtml(c.caution)}</p></div></details>`;
}
function journalView(picks,roles){
 const count=picks.length;
 const idx=Math.min(count-1,Math.max(0,state.journalIndex||0));
 state.journalIndex=idx;
 const tabs=count>1?`<div class="journal-tabs" role="group" aria-label="${ui58H("貓貓祕典","選擇牌位")}" style="--journal-count:${count}">${picks.map((c,i)=>`<button type="button" class="journal-tab" data-action="journal-select" data-index="${i}" aria-pressed="${i===idx}" aria-label="${ui58H("貓貓祕典","第 〔變數〕 張 〔變數〕：〔變數〕", [i+1, escapeHtml(ui58Role(roles[i])), escapeHtml(c.name)])}"><span class="tab-role">${escapeHtml(ui58Text("牌位簡稱",roles[i]))}</span><span class="tab-no">${num(c.id)}</span></button>`).join('')}</div>`:'';
 const nav=count>1?`<div class="journal-navigation"><button type="button" class="journal-pager" data-action="journal-prev" ${idx===0?'disabled':''} aria-label="${ui58H("貓貓祕典","上一張牌義")}">${ui58H("貓貓祕典","‹　上一張")}</button><span class="journal-indicator" id="journal-count">${idx+1} / ${count}</span><button type="button" class="journal-pager" data-action="journal-next" ${idx===count-1?'disabled':''} aria-label="${ui58H("貓貓祕典","下一張牌義")}">${ui58H("貓貓祕典","下一張　›")}</button></div>`:`<div class="journal-navigation single"><span class="journal-indicator">${ui58H("貓貓祕典","✧ 此刻的提醒 ✧")}</span></div>`;
 return `<section class="read-block journal-wrap" id="card-journal"><div class="read-title">${ui58H("貓貓祕典","✦　貓貓祕典")}</div>${tabs}<div class="journal-panel" id="journal-panel" aria-live="polite" aria-atomic="true">${journalPanel(picks[idx],idx,roles[idx])}</div>${nav}</section>`;
}
function updateJournal(index){
 if(state.stage!=='result'||!state.result.length)return;
 const picks=state.result,roles=readingRoles();
 const idx=Math.max(0,Math.min(picks.length-1,index));
 if(idx===state.journalIndex)return;
 state.journalIndex=idx;
 const panel=document.getElementById('journal-panel');
 if(!panel)return;
 // 只更新內文，不讓故事頁重新載入，也避免閱讀時頁面跳至最上方。
 panel.innerHTML=journalPanel(picks[idx],idx,roles[idx]);
 panel.style.animation='none';void panel.offsetWidth;panel.style.animation='';
 document.querySelectorAll('#card-journal .journal-tab').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===idx)));
 const prev=document.querySelector('#card-journal [data-action="journal-prev"]');
 const next=document.querySelector('#card-journal [data-action="journal-next"]');
 const indicator=document.getElementById('journal-count');
 if(prev)prev.disabled=idx===0;
 if(next)next.disabled=idx===picks.length-1;
 if(indicator)indicator.textContent=`${idx+1} / ${picks.length}`;
}
/* Language-specific display uses the SAME symbolic result, not a new draw. */
function englishResultView(){
 const picks=state.result,roles=readingRoles();
 // The separate English interpretation must not prime the Chinese reading cache with English card text.
 const r=window.__catReadingEn.reading(picks,null,state.topic,state.guideQuestions,state.answers,roles,guide38Scope(state.topic));
 const focus=focusFor(state.topic)?.id;
 const topicLabel=ui58Text('提問主題',state.topic);
 const top=`<div class="eyebrow">✧ YOUR CAT ORACLE ✧</div><h1 class="heading-sm serif">A Message from the Cat</h1><div class="center"><span class="topic-flag">${escapeHtml(topicLabel)}${focus?' / '+escapeHtml(ui58Text('細分情境',focus)):''} · ${picks.length} ${picks.length===1?'card':'cards'}</span></div><div class="face-grid ${state.deepMode?'len50-two':state.mode===1?'one':state.mode===5?'five':''}">${picks.map((c,i)=>faceCard(c,i,roles[i])).join('')}</div><div class="ornament"></div>`;
 let story=`<section class="read-block plain-reading"><div class="story-head"><div class="tiny">A reflection to consider</div><h2>${escapeHtml(r.title)}</h2></div><div class="story-flow">`;
 for(const b of r.blocks){
  if(b.kind==='next')story+=`<div class="story-section-title">A Little Whisper from Your Cat</div><p class="plain-next">${escapeHtml(b.text)}</p>`;
  else if(b.kind==='card')story+=`<div class="story-section-title">${escapeHtml(b.label)}</div><p class="plain-reason">${escapeHtml(b.text)}</p>`;
  else story+=`<p class="plain-reason${b.kind==='opening'?' cat-voice-opening':''}">${escapeHtml(b.text)}</p>`;
 }
 story+=`</div></section>`;
 return top+story+`<div class="space"></div><div class="result-actions"><button class="secondary" data-action="copy">Copy reading</button><button class="primary" data-action="restart">Draw again</button></div><button class="journal-open-button" type="button" data-action="journal-unlock">✦　Card Journal</button><div id="journal-mount">${state.journalUnlocked?journalView(picks,roles):''}</div><p class="note">${escapeHtml(r.disclaimer)}</p>`;
}
function resultView(){if(window.__catI18n?.current==='en'&&window.__catReadingEn)return englishResultView();const picks=state.result,roles=readingRoles(),three=state.mode===3;
 const top=`<div class="eyebrow">${ui58H("結果分析","✧ YOUR CAT ORACLE ✧")}</div><h1 class="heading-sm serif">${escapeHtml(ui56Text('resultTitle'))}</h1><div class="center"><span class="topic-flag">${escapeHtml(ui58Text("提問主題",state.topic))}${focusFor(state.topic)?' ／ '+escapeHtml(ui58Text("細分情境",focusFor(state.topic).id)):''} ・ ${state.deepMode?ui58H("結果分析","深層直覺牽引"):(state.mode+(window.__catI18n?.current==='en'&&state.mode===1?' card':ui58H("結果分析","張牌")))}</span></div><div class="face-grid ${state.deepMode?'len50-two':state.mode===1?'one':state.mode===5?'five':''}">${picks.map((c,i)=>faceCard(c,i,roles[i])).join('')}</div><div class="ornament"></div>`;
 const r=currentReading();
 let story=`<section class="read-block plain-reading"><div class="story-head"><div class="tiny">${state.deepMode?ui58H("結果分析","多牌重點標題"):state.mode===1?ui58H("結果分析","單牌重點標題"):ui58H("結果分析","多牌重點標題")}</div><h2>${escapeHtml(r.title)}</h2></div><div class="story-flow">`;
 for(const block of catReadingBlocks(r)){
  if(block.kind==='arc')story+=`<div class="trajectory-reading"><div class="trajectory-label">${ui58H("結果分析","✧ 局勢弧線 ・ 〔變數〕", [escapeHtml(block.label)])}</div><p>${escapeHtml(block.text)}</p></div>`;
  else if(block.kind==='next')story+=`<div class="story-section-title">${ui58H("結果分析","悄悄話區標題")}</div><p class="plain-next">${escapeHtml(block.text)}</p>`;
  else story+=`<p class="plain-reason${block.kind==='opening'?' cat-voice-opening':''}">${escapeHtml(block.text)}</p>`;
 }
 story+=`</div></section>`;
 return top+story+`<div class="space"></div><div class="result-actions"><button class="secondary" data-action="copy">${ui58H("結果分析","複製按鈕")}</button><button class="primary" data-action="restart">${ui58H("結果分析","重新抽牌按鈕")}</button></div><button class="journal-open-button" type="button" data-action="journal-unlock">${ui58H("結果分析","✦　貓貓祕典")}</button><div id="journal-mount">${state.journalUnlocked?journalView(picks,roles):''}</div><p class="note">${ui58H("結果分析","聲明第一行")}<br>${ui58H("結果分析","聲明第二行")}</p>`;
}

let catAudioPreviousStage=null;
function render(){if(catAudioPreviousStage!==state.stage){if(state.stage==='result'&&catAudioPreviousStage!==null)window.__catAudio?.play('reveal');catAudioPreviousStage=state.stage}if(state.stage==='result'&&state.result?.length&&!window.__catI18n?.renderingLanguage)window.__catStars?.recordResult({mode:state.mode,cardIds:state.result.map(c=>c.id)});document.getElementById('app').innerHTML=header()+`<main>${''}${state.stage==='setup'?setupView():state.stage==='pick'?pickView():state.stage==='guide'?guideView():state.stage==='atlas'?atlasView():state.stage==='mood'?moodView():state.stage==='mailbox'?mailboxView():state.stage==='stars'?(window.__catStars?.view()||auxPlaceholderView('stars')):state.stage==='settings'?settingsView():state.stage==='deep-invite'?deep50InviteView():state.stage==='deep-pick'?deep50PickView():resultView()}</main>`;hydrateCardImages();hydrateCustom57();if(state.stage==='setup')hydrateMainCover();window.__catStars?.afterRender();window.__catNotify?.draw();if(state.stage==='settings')window.__catAudio?.refreshStatus?.();window.__catI18n?.afterRender?.()}
/* V5.15.1: keep hero/card cover (and brand) mounted while switching setup options.
 * Only update selected state and the dynamic focus chips; no full app render. */
function refreshSetupControls(){
 if(state.stage!=='setup')return render();
 const panel=document.querySelector('#app .panel');
 if(!panel)return render();
 panel.querySelectorAll('.chips [data-action="topic"]').forEach(button=>{
  const active=button.dataset.topic===state.topic;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
 });
 const currentFocus=panel.querySelector('.focus-section');
 if(currentFocus)currentFocus.remove();
 const focusHtml=focusPickerHtml();
 if(focusHtml){
  const chips=panel.querySelector('.chips');
  if(chips)chips.insertAdjacentHTML('afterend',focusHtml);
 }
 panel.querySelectorAll('.mode-grid [data-action="mode"]').forEach(button=>{
  const active=Number(button.dataset.mode)===state.mode;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
 });
}
function topScroll(){window.scrollTo({top:0,behavior:'instant'})}
function showToast(message){document.querySelectorAll('.toast').forEach(el=>el.remove());const el=document.createElement('div');el.className='toast';el.textContent=message;document.body.appendChild(el);setTimeout(()=>el.remove(),2200)}

function taipeiAtlasCode(instant=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Taipei',month:'2-digit',day:'2-digit'}).formatToParts(instant);
 const month=parts.find(p=>p.type==='month').value.padStart(2,'0');
 const day=parts.find(p=>p.type==='day').value.padStart(2,'0');
 return '7310'+month+day;
}
/* V4.26: 心情罐頭。獨立於牌義、抽牌與牽引引擎；所有紀錄只在本機。 */
const MOOD_DB='NorwegianCat_MoodJournal',MOOD_FILE='NorwegianCat_MoodJournal.json',MOOD_MAX=4000;
let moodDBPromise=null,moodSnapshot=null,moodLoadToken=0,moodUnlockedDay='',moodGateBusy=false;
function moodTaipeiISO(date=new Date()) {return new Date(date.getTime()+8*3600000).toISOString().replace('Z','+08:00')}
function moodToday(date=new Date()){return moodTaipeiISO(date).slice(0,10)}
function moodEmpty(){return {entries:[],totalAdded:0}}
const MOOD_STORAGE_TIMEOUT=8000;
function moodDB(){
 if(moodDBPromise)return moodDBPromise;
 moodDBPromise=new Promise((resolve,reject)=>{
  let req,finished=false,timer;
  const fail=e=>{if(finished)return;finished=true;clearTimeout(timer);reject(e)};
  try{if(!window.indexedDB)throw new Error(ui58Text("心情罐頭","瀏覽器不支援本機資料庫"));req=indexedDB.open(MOOD_DB,1)}catch(e){fail(e);return}
  timer=setTimeout(()=>fail(new Error(ui58Text("心情罐頭","開啟本機資料庫逾時，請關閉其他遊戲分頁再試"))),MOOD_STORAGE_TIMEOUT);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('journal'))req.result.createObjectStore('journal')};
  req.onblocked=()=>fail(new Error(ui58Text("心情罐頭","資料庫被其他頁面占用，請關閉其他遊戲分頁")));
  req.onerror=()=>fail(req.error||new Error(ui58Text("心情罐頭","無法開啟資料庫")));
  req.onsuccess=()=>{const db=req.result;if(finished){db.close();return}finished=true;clearTimeout(timer);db.onversionchange=()=>{db.close();moodDBPromise=null};db.onclose=()=>{moodDBPromise=null};resolve(db)};
 }).catch(err=>{moodDBPromise=null;throw err});
 return moodDBPromise;
}
async function moodTransaction(mutator){
 const db=await moodDB();
 return new Promise((resolve,reject)=>{
  let tx,store,req,result,err,timer,finished=false;
  const end=(ok,value)=>{if(finished)return;finished=true;clearTimeout(timer);ok?resolve(value):reject(value)};
  try{tx=db.transaction('journal',mutator?'readwrite':'readonly');store=tx.objectStore('journal');req=store.get('snapshot')}catch(e){moodDBPromise=null;end(false,e);return}
  tx.oncomplete=()=>end(true,result);
  tx.onabort=()=>end(false,err||tx.error||new Error(ui58Text("心情罐頭","本機儲存已中斷")));
  tx.onerror=()=>{if(!err)err=tx.error||new Error(ui58Text("心情罐頭","本機儲存失敗"))};
  timer=setTimeout(()=>{err=new Error(ui58Text("心情罐頭","本機儲存逾時，請再試一次"));try{tx.abort();end(false,err)}catch(e){/* 已進入提交階段：等待 complete/abort，避免將成功寫入誤報為失敗。 */}},MOOD_STORAGE_TIMEOUT);
  req.onsuccess=()=>{if(finished)return;try{const s=req.result||moodEmpty();if(mutator){result=mutator(s);store.put(s,'snapshot')}else result=s}catch(e){err=e;try{tx.abort()}catch(_){end(false,e)}}};
 });
}
const moodRead=()=>moodTransaction();
function moodHasToday(s,day=moodToday()){return s.entries.some(e=>moodToday(new Date(e.createdAt))===day)}
function moodId(){if(window.crypto?.randomUUID)return crypto.randomUUID();const a=new Uint8Array(16);crypto.getRandomValues(a);return Array.from(a,n=>n.toString(16).padStart(2,'0')).join('')}
async function moodAdd(content,onlyIfNeeded=false){
 content=String(content).trim();if(!content||content.length>MOOD_MAX)throw new Error(ui58Text("心情罐頭","請輸入有效的心情文字"));
 const outcome=await moodTransaction(s=>{
  const now=moodTaipeiISO();
  if(onlyIfNeeded&&moodHasToday(s,now.slice(0,10)))return {snapshot:s,added:false,remind:false};
  s.entries.push({id:moodId(),createdAt:now,updatedAt:now,content});s.totalAdded=Math.max(s.totalAdded||0,s.entries.length-1)+1;
  return {snapshot:s,added:true,remind:s.totalAdded%5===0};
 });
 if(outcome.added)window.__catStars?.syncDerived(true);
 return outcome;
}
function moodEdit(id,content){content=String(content).trim();if(!content||content.length>MOOD_MAX)return Promise.reject(new Error(ui58Text("心情罐頭","請輸入有效的心情文字")));return moodTransaction(s=>{const e=s.entries.find(x=>x.id===id);if(!e)throw new Error(ui58Text("心情罐頭","找不到這個罐頭"));e.content=content;e.updatedAt=moodTaipeiISO();return s})}
function moodDelete(id){return moodTransaction(s=>{s.entries=s.entries.filter(e=>e.id!==id);return s})}
function moodBackup(s){return {version:1,exportedAt:moodTaipeiISO(),totalAdded:s.totalAdded,entries:s.entries.slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt))}}
function moodValidate(data){
 if(!data||data.version!==1||!Array.isArray(data.entries)||data.entries.length>20000)throw new Error(ui58Text("心情罐頭","不是支援的心情罐頭備份格式"));
 const iso=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
 const validDate=v=>typeof v==='string'&&iso.test(v)&&Number.isFinite(Date.parse(v));
 const map=new Map();
 for(const x of data.entries){
  if(!x||typeof x.id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(x.id)||!validDate(x.createdAt)||typeof x.content!=='string'||!x.content.trim()||x.content.length>MOOD_MAX||(x.updatedAt!=null&&!validDate(x.updatedAt)))throw new Error(ui58Text("心情罐頭","備份內有無法辨識的紀錄，未匯入任何資料"));
  const e={id:x.id,createdAt:moodTaipeiISO(new Date(x.createdAt)),updatedAt:moodTaipeiISO(new Date(x.updatedAt||x.createdAt)),content:x.content};
  if(!map.has(e.id)||Date.parse(e.updatedAt)>Date.parse(map.get(e.id).updatedAt))map.set(e.id,e);
 }
 return {entries:[...map.values()],totalAdded:Number.isSafeInteger(data.totalAdded)&&data.totalAdded>=0&&data.totalAdded<=100000000?Math.max(data.totalAdded,map.size):map.size};
}
async function moodMerge(data){const incoming=moodValidate(data);return moodTransaction(s=>{const map=new Map(s.entries.map(e=>[e.id,e]));let added=0,updated=0;for(const e of incoming.entries){const local=map.get(e.id);if(!local){map.set(e.id,e);added++}else if(Date.parse(e.updatedAt)>Date.parse(local.updatedAt)){map.set(e.id,{...e,createdAt:local.createdAt});updated++}}s.entries=[...map.values()];s.totalAdded=Math.max(s.totalAdded||0,incoming.totalAdded,s.entries.length);return {snapshot:s,added,updated}})}
function moodCanIcon(){return `<span class="custom57-can" data-custom57="cans" aria-hidden="true"><svg class="mood-can-icon" width="84" height="66" viewBox="0 0 84 66" aria-hidden="true"><path d="M8 16V49C8 66 76 66 76 49V16Z" fill="#ad946d" stroke="#e2c79e"/><path d="M8 27Q42 36 76 27V47Q42 56 8 47Z" fill="#35415d"/><ellipse cx="42" cy="16" rx="34" ry="10" fill="#dbc8a7" stroke="#f5e2b8"/><ellipse cx="42" cy="16" rx="27" ry="6" fill="none" stroke="#9e896c"/><ellipse cx="47" cy="15" rx="8" ry="3" fill="none" stroke="#77654e" stroke-width="2"/><path d="M42 48C23 35 35 29 42 36C49 29 61 35 42 48Z" fill="#efd3a1"/></svg><img class="custom57-image" alt="" decoding="async"></span>`}
function moodDialog(title,html){closeModal();const overlay=document.createElement('div');overlay.className='modal-overlay mood-overlay';overlay.innerHTML=`<section class="modal mood-modal" role="dialog" aria-modal="true" aria-labelledby="mood-dialog-heading"><button class="modal-close" type="button" data-action="close-modal" aria-label="${ui58H("心情罐頭","關閉")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button><h3 id="mood-dialog-heading">${escapeHtml(title)}</h3>${html}</section>`;document.body.appendChild(overlay);document.body.style.overflow='hidden';hydrateCustom57(overlay);return overlay}
function moodError(err){showToast(ui58Text("心情罐頭","無法讀寫心情罐頭，請確認瀏覽器允許網站儲存。"));console.warn('Mood journal storage failed',err?.name||'Error')}
function moodMountJournal(){if(state.stage!=='result'||!state.result.length)return;const mount=document.getElementById('journal-mount');if(!mount)return;const already=!!document.getElementById('card-journal');state.journalUnlocked=true;moodUnlockedDay=moodToday();if(!already){state.journalIndex=0;mount.innerHTML=journalView(state.result,readingRoles());showToast(ui58Text("貓貓祕典","貓貓祕典已開啟"))}requestAnimationFrame(()=>document.getElementById('card-journal')?.scrollIntoView({behavior:dreamReducedMotion()?'instant':'smooth',block:'start'}))}
async function openJournalGate(){
 if(state.stage!=='result'||!state.result.length||moodGateBusy||document.querySelector('.modal-overlay'))return;
 moodGateBusy=true;
 try{const snap=await moodRead();if(state.stage!=='result')return;if(moodHasToday(snap)){moodMountJournal();return}state.journalUnlocked=false;const mount=document.getElementById('journal-mount');if(mount)mount.innerHTML='';moodOpenEditor('gate')}catch(e){moodError(e)}finally{moodGateBusy=false}
}
function moodOpenEditor(mode='new',entry=null){
 const gate=mode==='gate',editing=mode==='edit';
 const overlay=moodDialog(editing?ui58Text("心情罐頭","編輯心情罐頭"):ui58Text("心情罐頭","✦ 心情罐頭"),`<div class="mood-illustration">${moodCanIcon()}</div><h2 class="mood-title">${editing?ui58H("心情罐頭","把這段回憶再整理一下"):gate?ui58H("心情罐頭","餵貓貓一個心情罐頭吧！"):ui58H("心情罐頭","今天想送貓貓什麼故事？")}</h2><p class="mood-copy">${editing?ui58H("心情罐頭","原本的收藏日期會保留。"):ui58H("心情罐頭","最近三天，有什麼特別的經驗，或是想記住的事情？")}</p>${gate?`<p class="mood-copy">${ui58H("心情罐頭","送出一個心情罐頭，今天就能自由翻閱貓貓祕典。")}</p>`:''}<form id="mood-form"><label for="mood-note" class="sr-only">${ui58H("心情罐頭","心情文字")}</label><textarea id="mood-note" rows="4" maxlength="${MOOD_MAX}" placeholder="${ui58H("心情罐頭","貓貓想聽聽你的故事……")}">${escapeHtml(entry?.content||'')}</textarea><button class="primary" id="mood-send" type="button">${editing?ui58H("心情罐頭","儲存修改"):gate?ui58H("心情罐頭","送出心情罐頭 ♡"):ui58H("心情罐頭","收藏心情罐頭 ♡")}</button><p id="mood-progress" class="mood-progress" role="status" aria-live="polite"></p><p id="mood-form-error" class="mood-error" role="alert"></p></form><p class="mood-private">${ui58H("心情罐頭","隱私說明")}</p>`);
 const form=overlay.querySelector('#mood-form'),field=overlay.querySelector('#mood-note'),btn=overlay.querySelector('#mood-send'),error=overlay.querySelector('#mood-form-error'),progress=overlay.querySelector('#mood-progress');
 const closer=overlay.querySelector('.modal-close'),buttonLabel=btn.textContent;
 let busy=false;
 const sync=()=>{btn.disabled=busy;field.readOnly=busy;closer.disabled=busy;overlay.dataset.saving=busy?'1':'0';btn.textContent=busy?ui58Text("心情罐頭","正在收藏…"):buttonLabel;form.setAttribute('aria-busy',String(busy))};
 field.addEventListener('input',()=>{if(!busy)error.textContent=''});sync();
 async function sendMood(event){
  event?.preventDefault();if(busy||!overlay.isConnected)return;
  const content=field.value.trim();error.textContent='';progress.textContent='';
  if(!content){error.textContent=ui58Text("心情罐頭","先寫下一點心情，再送給貓貓吧！");field.focus();return}
  if(content.length>MOOD_MAX){error.textContent=ui58Text("心情罐頭","心情文字太長，請縮短後再送出。");return}
  busy=true;sync();progress.textContent=ui58Text("心情罐頭","正在將罐頭收藏到這個瀏覽器…");
  let result;
  try{result=editing?{snapshot:await moodEdit(entry.id,content),added:false,remind:false}:await moodAdd(content,gate)}
  catch(err){progress.textContent='';const detail=err?.name==='QuotaExceededError'?ui58Text("心情罐頭","儲存空間不足。"):err?.name==='SecurityError'||err?.name==='NotAllowedError'?ui58Text("心情罐頭","瀏覽器沒有開放本機儲存權限。"):err?.message||ui58Text("心情罐頭","本機資料庫暫時無法使用。");error.textContent=ui58Text("心情罐頭","未能保存：")+detail+ui58Text("心情罐頭","文字仍保留，請再試一次。");moodError(err);busy=false;sync();return}
  // 寫入交易完成才解鎖；避免 UI 異常被誤認為寫入失敗而重複收藏。
  moodSnapshot=result.snapshot;busy=false;sync();progress.textContent=ui58Text("心情罐頭","已收藏！");
  const stillOpen=overlay.isConnected;if(stillOpen)closeModal();
  try{
   if(gate&&stillOpen&&state.stage==='result')moodMountJournal();else if(state.stage==='mood')moodRefresh();
   if(result.added){window.__catAudio?.play('jar_save');showToast(ui58Text("心情罐頭","喵～謝謝你的心情罐頭！"))}else if(editing)showToast(ui58Text("心情罐頭","心情罐頭已更新"));
   if(result.remind&&stillOpen)moodReminder(result.snapshot);
  }catch(err){console.warn('Mood journal display failed',err?.name||'Error');showToast(ui58Text("心情罐頭","心情罐頭已保存，請重新點擊貓貓祕典或收藏室。"))}
 }
 // Direct click is the primary path; also handle form submit and desktop Ctrl/Cmd+Enter.
 btn.addEventListener('click',sendMood);form.addEventListener('submit',sendMood);
 field.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing)sendMood(e)});
}

/* V5.16.4: no external email endpoint or player input form. */
let mailboxSending=false;
function catMailUi(k){const locale=window.__catI18n?.current||'zh-TW';const dict=window.__catContent?.mailboxUi;return dict?.[locale]?.[k]||dict?.['zh-TW']?.[k]||k;}
function mailboxView(){return `<section class="mailbox-page"><div class="mailbox-hero"><div class="mailbox-emblem" aria-hidden="true">✉</div><h1 class="heading-sm serif">${ui58H("功能選單","貓咪信箱")}</h1><p class="mailbox-intro">${catMailUi("mailbox.ui.016")}</p></div><button class="secondary" type="button" data-action="mailbox-open">${catMailUi("mailbox.ui.020")}</button></section>`}
function moodView(){return `<div class="eyebrow">${ui58H("心情罐頭","✦ MOOD CANS ✦")}</div><div class="mood-illustration">${moodCanIcon()}</div><h1 class="heading-sm serif">${ui58H("心情罐頭","收藏室標題")}</h1><p class="intro">${ui58H("心情罐頭","收藏室簡介")}</p><button class="primary" data-action="mood-new">${ui58H("心情罐頭","＋ 送出心情罐頭")}</button><div id="mood-list" aria-live="polite" class="mood-list"><p class="note">${ui58H("心情罐頭","正在翻閱收藏……")}</p></div>${window.__catBackupPanel.render('mood')}`}
function moodRenderList(s){const list=document.getElementById('mood-list');if(!list)return;const entries=s.entries.slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));list.innerHTML=`<div class="mood-list-head"><span>${ui58H("心情罐頭","收藏 〔變數〕 個罐頭", [entries.length])}</span><span>${moodHasToday(s)?ui58H("心情罐頭","今日祕典已解鎖"):ui58H("心情罐頭","今天尚未送出罐頭")}</span></div>`+(entries.length?entries.map(e=>`<article class="read-block mood-entry"><div class="mood-date">${escapeHtml(moodTaipeiISO(new Date(e.createdAt)).slice(0,16).replace('T','　').replaceAll('-','/'))}</div><p class="mood-content">${escapeHtml(e.content)}</p><div class="mood-entry-actions"><button class="mood-text-button" data-action="mood-edit" data-id="${escapeHtml(e.id)}">${ui58H("心情罐頭","編輯")}</button><button class="mood-text-button" data-action="mood-delete" data-id="${escapeHtml(e.id)}">${ui58H("心情罐頭","刪除")}</button></div></article>`).join(''):`<div class="empty">${ui58H("心情罐頭","收藏室還空空的。")}<br>${ui58H("心情罐頭","想記住的片刻，隨時都能放進來。")}</div>`);const exp=document.querySelector('[data-action="mood-export"]');if(exp)exp.disabled=false}
async function moodRefresh(){const t=++moodLoadToken;try{const s=await moodRead();if(state.stage!=='mood'||t!==moodLoadToken)return;moodSnapshot=s;moodRenderList(s)}catch(e){if(state.stage!=='mood'||t!==moodLoadToken)return;const list=document.getElementById('mood-list');if(list)list.textContent=ui58Text("心情罐頭","目前無法讀取收藏，請確認瀏覽器允許本機儲存。");moodError(e)}}
function moodEnter(){state.stage='mood';moodSnapshot=null;render();topScroll();moodRefresh();const inp=document.getElementById('mood-file');inp.addEventListener('change',async()=>{const f=inp.files?.[0];inp.value='';if(!f)return;try{if(f.size>20*1024*1024)throw new Error(ui58Text("心情罐頭","備份超過 20 MB"));const note=await window.__catMailReceiveAPI.importFile(f);if(state.stage==='mood')moodRefresh();showToast(note)}catch(e){showToast(ui58Text("心情罐頭","備份格式無法讀取，原有紀錄未更動。"))}})}
function moodDeletePrompt(entry){const overlay=moodDialog(ui58Text("心情罐頭","刪除心情罐頭？"),`<p class="mood-copy">${ui58H("心情罐頭","這段心情將從目前的收藏室移除。舊備份仍可能包含這")}</p><div class="mood-controls"><button class="secondary" data-action="close-modal">${ui58H("心情罐頭","取消")}</button><button class="primary" id="mood-delete-confirm">${ui58H("心情罐頭","確認刪除")}</button></div>`);const b=overlay.querySelector('#mood-delete-confirm');b.addEventListener('click',async()=>{b.disabled=true;try{moodSnapshot=await moodDelete(entry.id);if(overlay.isConnected)closeModal();if(state.stage==='mood')moodRefresh();showToast(ui58Text("心情罐頭","已移除心情罐頭"))}catch(e){moodError(e);b.disabled=false}})}
/* Backup: prepare the latest snapshot BEFORE choosing how to save. No database writes. */
let moodExportBusy=false;
async function moodExport(s){
 if(moodExportBusy||document.querySelector('.mood-export-dialog'))return;
 moodExportBusy=true;
 const t=(key,args=[])=>ui58Text('心情罐頭',key,args);
 const h=(key)=>ui58H('心情罐頭',key);
 const canPick=window.isSecureContext&&typeof window.showSaveFilePicker==='function';
 let overlay;
 try{
  overlay=moodDialog(t('✦ 收藏備份'),`<p class="mood-copy" id="mood-export-info">${h('備份準備中')}</p><p class="mood-private">${escapeHtml(MOOD_FILE)}</p><div class="mood-export-actions" style="display:grid;gap:8px;margin-top:14px"><button class="primary" type="button" id="mood-download" disabled>${h('直接下載備份')}</button>${canPick?`<button class="secondary" type="button" id="mood-save-location" disabled>${h('選擇儲存位置')}</button>`:''}</div><p class="mood-private">${h('下載位置說明')}</p><p class="mood-progress" id="mood-export-status" role="status" aria-live="polite"></p><p class="mood-error" id="mood-export-error" role="alert"></p>`);
  overlay.classList.add('mood-export-dialog');
  const $=id=>overlay.querySelector('#'+id),info=$('mood-export-info'),status=$('mood-export-status'),error=$('mood-export-error'),download=$('mood-download'),save=$('mood-save-location'),closer=overlay.querySelector('.modal-close');
  const latest=await moodRead();
  if(!overlay.isConnected)return;
  const text=JSON.stringify(moodBackup(latest),null,2),blob=new Blob([text],{type:'application/json;charset=utf-8'});
  info.textContent=t('備份已備妥',[latest.entries.length,blob.size])+(blob.size>20*1024*1024?' '+t('備份過大警示'):'');
  let saving=false;
  const sync=()=>{download.disabled=saving;if(save)save.disabled=saving;closer.disabled=saving;overlay.dataset.saving=saving?'1':'0'};
  const reason=e=>String(e?.name||'Error');
  download.addEventListener('click',()=>{
   if(saving||!overlay.isConnected)return;
   error.textContent='';status.textContent='';let url,link;
   try{
    url=URL.createObjectURL(blob);link=document.createElement('a');link.href=url;link.download=MOOD_FILE;document.body.appendChild(link);link.click();
    status.textContent=t('下載確認提示');
   }catch(e){error.textContent=t('下載啟動失敗',[reason(e)])}
   finally{link?.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),60000)}
  });
  save?.addEventListener('click',async()=>{
   if(saving||!overlay.isConnected)return;
   saving=true;sync();error.textContent='';status.textContent=t('指定位置儲存中');
   let handle,writer,committed=false;
   try{
    // The picker is called directly in its own click handler (fresh user activation).
    handle=await window.showSaveFilePicker({suggestedName:MOOD_FILE,types:[{description:t('心情罐頭 JSON 備份'),accept:{'application/json':['.json']}}]});
    writer=await handle.createWritable();await writer.write(blob);await writer.close();committed=true;
    const saved=await handle.getFile();
    if(saved.size!==blob.size||await saved.text()!==text)throw new Error('VerificationMismatch');
    status.textContent=t('儲存驗證完成',[saved.name||handle.name||MOOD_FILE]);
   }catch(e){
    if(writer&&!committed)try{await writer.abort()}catch(_){}
    status.textContent='';
    if(!handle&&e?.name==='AbortError')status.textContent=t('儲存取消');
    else error.textContent=t(committed?'儲存驗證失敗':'儲存失敗備援',[e?.message==='VerificationMismatch'?'VerificationMismatch':reason(e)]);
   }finally{saving=false;sync()}
  });
  sync();
 }catch(e){if(overlay?.isConnected){overlay.querySelector('#mood-export-info').textContent=t('讀取備份失敗',[String(e?.name||'Error')]);}else if(!overlay)showToast(t('備份未完成，原有收藏仍保留。'))}
 finally{moodExportBusy=false}
}
function moodReminder(s){const overlay=moodDialog(ui58Text("心情罐頭","✦ 收藏備份"),`<div class="mood-illustration">${moodCanIcon()}</div><h2 class="mood-title">${ui58H("心情罐頭","貓貓已經收到 〔變數〕 個罐頭了！", [s.totalAdded])}</h2><p class="mood-copy">${ui58H("心情罐頭","要不要替這些回憶留一份備份？這次會保存目前所有 ", [s.entries.length])}</p><div class="mood-controls"><button class="secondary" data-action="close-modal">${ui58H("心情罐頭","稍後再說")}</button><button class="primary" id="mood-remind-export">${ui58H("心情罐頭","備份收藏")}</button></div><p class="mood-private">${ui58H("心情罐頭","固定檔名：〔變數〕", [MOOD_FILE])}</p>`);overlay.querySelector('#mood-remind-export').addEventListener('click',()=>{closeModal();window.__catMailReceiveAPI.exportAll()})}
function moodCheckDay(){if(state.stage==='result'&&state.journalUnlocked&&moodUnlockedDay!==moodToday()){state.journalUnlocked=false;const m=document.getElementById('journal-mount');if(m)m.innerHTML=''}}
window.addEventListener('focus',moodCheckDay);window.addEventListener('focus',greet12CheckTime);document.addEventListener('visibilitychange',()=>{if(!document.hidden){moodCheckDay();greet12CheckTime()}});

function backFromAtlas(){state.stage='setup';state.question='';state.focus='';welcome14UsePrewarmedCover();render();topScroll()}
function enterAtlas(){
 // 圖鑑只由首頁標誌的四連點與四位數密碼開啟。
 state.question='';state.selected=[];state.selectedSlots=[];state.result=[];state.reading=null;
 state.answers=[null,null,null];state.guideQuestions=[];state.guideIndex=0;
 state.stage='atlas';render();topScroll();
}
let atlasTapCount=0,atlasLastTap=0;
function secretAtlasTap(){
 if(state.stage!=='setup'||dreamTransitionBusy)return;
 const now=Date.now();
 if(now-atlasLastTap>2400)atlasTapCount=0; // 中斷連點便重新計數。
 atlasTapCount++;atlasLastTap=now;
 if(atlasTapCount>=4){atlasTapCount=0;atlasLastTap=0;openAtlasGate()}
}
function openAtlasGate(){
 if(state.stage!=='setup')return;
 closeModal();
 const overlay=document.createElement('div');
 overlay.className='modal-overlay atlas-code-overlay';
 overlay.innerHTML=`<section class="modal atlas-code-modal" role="dialog" aria-modal="true" aria-labelledby="atlas-code-heading"><button class="modal-close" type="button" data-action="close-modal" aria-label="${ui58H("圖鑑","關閉視窗")}">×</button><h3 id="atlas-code-heading">${ui58H("圖鑑","✦ 典藏圖鑑")}</h3><form id="atlas-code-form" novalidate><label class="atlas-code-label" for="atlas-code-input">${ui58H("圖鑑","請輸入四位數字")}</label><input id="atlas-code-input" type="tel" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${ui58H("圖鑑","四位數密碼")}" placeholder="${ui58H("圖鑑","四位數密碼")}"/><button class="primary atlas-code-submit" type="button" id="atlas-code-confirm">${ui58H("圖鑑","確認")}</button></form></section>`;
 document.body.appendChild(overlay);
 document.body.style.overflow='hidden';
 const form=overlay.querySelector('#atlas-code-form');
 const field=overlay.querySelector('#atlas-code-input');
 const confirmButton=overlay.querySelector('#atlas-code-confirm');
 let submitted=false;
 function verifyAtlasCode(){
  if(submitted||!overlay.isConnected)return;
  submitted=true;
  const input=field.value.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'');
  const valid=input==='7310';
  closeModal();
  // 錯誤密碼：不顯示提示，直接關閉。正確密碼：進入原本 3～5 秒的圖鑑轉場。
  if(valid && state.stage==='setup')dreamTransition(enterAtlas,ui58Text("圖鑑","翻閱貓咪圖鑑"));
  else if(input==='9527'&&state.stage==='setup')ui59Open();
 }
 // 輸入完整四碼後立即驗證，不必另外尋找按鈕（手機也適用）。
 field.addEventListener('input',e=>{
  if(e.isComposing)return;
  if(field.value.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'').length>=4)verifyAtlasCode();
 });
 field.addEventListener('compositionend',()=>{
  if(field.value.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'').length>=4)verifyAtlasCode();
 });
 confirmButton.addEventListener('click',e=>{e.preventDefault();verifyAtlasCode()});
 form.addEventListener('submit',e=>{e.preventDefault();verifyAtlasCode()});
 field.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();verifyAtlasCode()}
 });
 try{field.focus({preventScroll:true})}catch(e){field.focus()}
}
function start(){
 state.journalUnlocked=false;
 state.question='';state.deepMode=false;state.deepPool=[];state.deepLayout=[];state.deepChoice=null;
 state.deck=shuffle(deck50());state.selected=[];state.selectedSlots=[];state.result=[];state.reading=null;
 state.answers=[null,null,null];state.guideQuestions=[];state.guideIndex=0;state.stage='pick';
 state.windStopped=false;state.windStopLine='';state.windAttempts=0;
 initScatterDeck();window.__catStars?.beginRound();render();topScroll();
}
let scatterPickBusy=false;
function syncSelection(){render();if(selectedCount()===state.mode)showToast(ui58Text("抽牌區","喵～卡牌選好了，可以翻牌囉！"))}
function commitPick(id){
 const index=state.tableCards.indexOf(id),slot=nextSelectionSlot();
 if(state.stage!=='pick'||id==null||index<0||slot<0||selectedCount()>=state.mode)return;
 state.tableCards[index]=null; // 牌桌原位置留空。
 state.selected[slot]=id;
 state.selectedSlots[slot]=index; // 依固定上方牌位記錄原始牌桌位置。
 // 選中的圖案在占卜結果出現前就開始預讀，不影響抽牌內容或選擇。
 prefetchCardArt([id]);
 syncSelection();
}
// Shared flight: same animation timing and easing on both tables; optional exact target scale for face-up cards.
function scatterFlight(element,target,done,fit=false){
 if(!element||!target||dreamReducedMotion()||!element.animate){done();return}
 const from=element.getBoundingClientRect(),to=target.getBoundingClientRect();
 if(!from.width||!from.height||!to.width||!to.height){done();return}
 const ghost=element.cloneNode(true);ghost.classList.add('scatter-flight-ghost');
 ghost.removeAttribute('id');ghost.removeAttribute('data-action');ghost.removeAttribute('data-id');ghost.removeAttribute('data-index');ghost.removeAttribute('data-card-id');ghost.removeAttribute('disabled');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
 ghost.style.cssText=`position:fixed;z-index:180;pointer-events:none;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;min-height:0;transform:none;opacity:1;margin:0`;
 document.body.appendChild(ghost);element.classList.add('is-taking');
 const dx=to.left+to.width/2-(from.left+from.width/2),dy=to.top+to.height/2-(from.top+from.height/2);
 const scale=fit?Math.min(to.width/from.width,to.height/from.height):.75;
 let finished=false;
 const finish=()=>{if(finished)return;finished=true;ghost.remove();done()};
 try{const ani=ghost.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${scale}) rotate(6deg)`,opacity:.75}],{duration:340,easing:'cubic-bezier(.2,.72,.23,1)',fill:'forwards'});ani.finished.then(finish,finish);setTimeout(finish,520)}catch(e){finish()}
}
function pick(id,element){
 if(scatterPickBusy||state.windBusy||state.stage!=='pick'||!Number.isInteger(id)||!state.tableCards.includes(id))return;
 if(selectedCount()>=state.mode){showToast(ui58Text("抽牌區","已選滿卡牌，可點擊上方已選的牌取消"));return}
 const slot=nextSelectionSlot();if(slot<0)return;
 const target=document.querySelectorAll('#selection-tray .picked-slot')[slot];
 if(!element||!target||dreamReducedMotion()||!element.animate){commitPick(id);return}
 scatterPickBusy=true;
 scatterFlight(element,target,()=>{scatterPickBusy=false;commitPick(id)});
}
function unpick(index){
 if(scatterPickBusy||state.windBusy||state.stage!=='pick'||!Number.isInteger(index)||index<0||index>=state.mode)return;
 const id=state.selected[index],originalSlot=state.selectedSlots[index];
 if(id==null||!Number.isInteger(originalSlot)||state.tableCards[originalSlot]!==null)return;
 state.tableCards[originalSlot]=id; // 精準放回原本的牌桌格位。
 state.selected[index]=null;state.selectedSlots[index]=null; // 上方原格留白，其他牌不遞補。
 syncSelection();
}
function clearPick(){if(scatterPickBusy||state.windBusy)return;state.selected=[];state.selectedSlots=[];initScatterDeck();render()}
function reshufflePick(){if(scatterPickBusy||state.windBusy)return;state.deck=shuffle(deck50());state.selected=[];state.selectedSlots=[];initScatterDeck();render();showToast(ui58Text("抽牌區","已重新洗牌 ✦"))}
function reveal(){if(state.stage!=='pick'||selectedCount()!==state.mode||state.windBusy||scatterPickBusy)return;fiveClosingCache=null;state.journalUnlocked=false;state.journalIndex=0;state.result=state.selected.map(getCard);state.variant=randomInt(3);state.answers=[null,null,null];state.guideQuestions=[];state.guideIndex=0;state.reading=null;
 if(state.topic==='general'&&state.mode!==1){state.stage='result'}
 else if(state.mode===3){state.guideQuestions=makeGuides(state.result,state.topic).questions;state.stage='guide'}
 else if(state.mode===5){state.guideQuestions=makeGuidesFive(state.result,state.topic).questions;state.stage='guide'}
 else if(len50ById.has(state.result[0].id)){state.deepMode=false;state.deepChoice=null;state.deepPool=[];state.stage='deep-invite'}
 else {state.reading=oneCardReading(state.result[0]);state.stage='result'}
 render();topScroll()}
let guideAnswer;
let guideAdvance;
let guideExtra;
let guideBack;

function openModal(contents){document.querySelector('.modal-overlay')?.remove();const overlay=document.createElement('div');overlay.className='modal-overlay';overlay.innerHTML=`<section class="modal" role="dialog" aria-modal="true" aria-label="${ui58H("圖鑑","卡牌完整牌義")}"><div class="modal-grab"></div><button class="modal-close" data-action="close-modal" aria-label="${ui58H("圖鑑","關閉")}">×</button>${contents}</section>`;document.body.appendChild(overlay);document.body.style.overflow='hidden';hydrateCardImages(overlay)}
function closeModal(){const overlay=document.querySelector('.modal-overlay');if(overlay?.dataset.saving==='1')return;overlay?.remove();document.body.style.overflow=''}
function detail(id){const c=getCard(id);if(!c)return;const g=groups[c.group];openModal(`<div class="sheet-card-title"><div class="number">${num(c.id)}</div><div><div class="group">${escapeHtml(g.name)}</div><h3>${escapeHtml(c.name)}</h3></div></div><div class="modal-art">${cardArt(c)}</div><div class="pill-row">${c.keys.map(k=>`<span class="tag">${escapeHtml(k)}</span>`).join('')}</div><div class="hint-card"><strong>${ui58H("圖鑑","畫面意象")}</strong><p>${escapeHtml(c.scene)}</p></div><div class="hint-card"><strong>${ui58H("圖鑑","核心象徵")}</strong><p>${escapeHtml(c.core)}</p></div><div class="hint-card"><strong>${ui58H("圖鑑","順勢指引")}</strong><p>${escapeHtml(c.positive)}</p></div><div class="hint-card"><strong>${ui58H("圖鑑","潛在警示")}</strong><p>${escapeHtml(c.caution)}</p></div><div class="hint-card"><strong>${ui58H("圖鑑","綜合啟示")}</strong><p>${escapeHtml(c.synthesis)}</p></div><div class="space-sm"></div><button class="secondary" data-action="close-modal">${state.stage==='atlas'?ui58H("圖鑑","返回圖鑑"):ui58H("圖鑑","回到解讀")}</button>`)}

function englishReadingText(){
 const picks=state.result,roles=readingRoles();
 const r=window.__catReadingEn.reading(picks,null,state.topic,state.guideQuestions,state.answers,roles,guide38Scope(state.topic));
 return ['Norwegian Cat Intuition Oracle', 'Topic: '+r.topic,
 ...picks.map((c,i)=>`${window.__catReadingEn.role(roles[i])} · ${String(c.id).padStart(2,'0')} ${c.name}`),
 r.title,...r.blocks.map(x=>(x.label?x.label+'\n':'')+x.text),r.disclaimer].join('\n\n');
}
function readingText(){
 if(window.__catI18n?.current==='en'&&window.__catReadingEn)return englishReadingText();
 const p=state.result,mode=state.mode,role=readingRoles();
 const lines=[ui58Text("結果分析","挪威貓貓直覺神諭卡｜〔變數〕", [state.deepMode?ui58Text("結果分析","深層直覺牽引"):ui58Text("牌陣名稱",String(mode))]),ui58Text("結果分析","主題：〔變數〕", [ui58Text("提問主題",state.topic)]),
   ...(focusFor(state.topic)?[ui58Text("結果分析","探索方向：〔變數〕", [ui58Text("細分情境",focusFor(state.topic).id)])]:[])];
 p.forEach((c,i)=>{lines.push(`${ui58Role(role[i])}｜${num(c.id)} ${c.name}`)});
 const r=currentReading();
 lines.push(ui58Text("結果分析","重點：〔變數〕", [r.title]));
 for(const block of catReadingBlocks(r)){
  if(block.kind==='arc')lines.push(ui58Text("結果分析","局勢弧線・〔變數〕", [block.label]),block.text);
  else if(block.kind==='next')lines.push(ui58Text("結果分析","本喵的悄悄話：〔變數〕", [block.text]));
  else lines.push(block.text);
 }
 lines.push(ui58Text("結果分析","本解讀僅供自我探索，不推定他人想法，也不取代客觀"));
 // The locked journal's four-layer meanings are intentionally not copied without unlocking.
 return lines.filter(Boolean).join('\n\n');
}

async function copyReading(){const txt=readingText();let ok=false;try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(txt);ok=true}}catch(e){}if(!ok){const area=document.createElement('textarea');area.value=txt;area.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(area);area.select();try{ok=document.execCommand('copy')}catch(e){}area.remove()}showToast(ok?ui58Text("結果分析","占卜解讀已複製"):ui58Text("結果分析","無法自動複製，請長按文字複製"))}

/* V4.9：頁面主要轉場皆隨機 3～5 秒，同步預讀已選的正式卡牌圖片。 */
let dreamTransitionBusy=false;
let lastDreamDuration=0;
let lastPrefetchIds=[];
const dreamReducedMotion=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function prefetchCardArt(ids){
 const uniq=[...new Set((ids||[]).map(Number).filter(id=>id>=1&&id<=cards.length))];
 uniq.forEach(id=>lookupCardImage(id,()=>{},true));
 return uniq;
}
function preloadForTransition(){
 return [...state.selected.filter(id=>id!=null),...(state.deepChoice?[state.deepChoice]:[])];
}
function dreamTransition(task,label=ui58Text("轉場動畫","循著直覺，緩緩翻頁")){
 if(dreamTransitionBusy)return;
 lastPrefetchIds=prefetchCardArt(preloadForTransition());
 const chosenReady=waitForChosenCardImages(lastPrefetchIds);
 lastDreamDuration=1450+randomInt(751);
 if(dreamReducedMotion()){task();return}
 dreamTransitionBusy=true;
 document.querySelector('.dream-transition')?.remove();
 const layer=document.createElement('div');
 layer.className='dream-transition';
 layer.setAttribute('role','status');
 layer.setAttribute('aria-label',label);
 layer.setAttribute('aria-live','polite');
 layer.innerHTML=`<div class="dream-center"><div class="dream-orbit"><div class="dream-paw">${pawMarkup}</div><span class="dream-star a">✦</span><span class="dream-star b">✧</span></div><div class="dream-label">${escapeHtml(label)}</div><div class="dream-note">${escapeHtml(ui56Text('transitionNote'))}</div><div class="dream-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
 document.body.appendChild(layer);
 requestAnimationFrame(()=>layer.classList.add('is-visible'));
 setTimeout(async()=>{
  // Short animated pause; wait a limited time for selected artwork, never for all card images.
  try{
   await Promise.race([chosenReady,new Promise(resolve=>setTimeout(resolve,1200))]);
   task();
  }catch(error){console.warn('[CardPreload] transition',error)}finally{
   layer.classList.remove('is-visible');layer.classList.add('is-leaving');
   setTimeout(()=>{layer.remove();dreamTransitionBusy=false},320);
  }
 },lastDreamDuration);
}

document.getElementById('app').addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 const a=b.dataset.action;
 if(dreamTransitionBusy||(state.stage==='deep-pick'&&scatterPickBusy))return;
 if(a==='function-toggle'&&state.stage==='setup')homeFunctionToggle();
 else if(a==='function-feature'&&state.stage==='setup')homeFunctionFeature(b.dataset.feature);
 else if(a==='atlas-secret-tap')secretAtlasTap();
 else if(a==='topic'){state.topic=b.dataset.topic;state.focus='';refreshSetupControls()}
 else if(a==='focus'){const id=b.dataset.focus||'';if(!id||(focusOptions[state.topic]||[]).some(v=>v.id===id)){state.focus=id;refreshSetupControls()}}
 else if(a==='mode'){state.mode=+b.dataset.mode;refreshSetupControls()}
 else if(a==='start')dreamTransition(start,ui56Text('shuffle'));
 else if(a==='atlas-back'){welcome14PrewarmNextHome();dreamTransition(backFromAtlas,ui58Text("轉場動畫","回到月光下"))}
 else if(a==='deep-yes'&&state.stage==='deep-invite')dreamTransition(deep50Start,ui56Text('deepStart'));
 else if(a==='deep-no'&&['deep-invite','deep-pick'].includes(state.stage))dreamTransition(deep50Decline,ui58Text("轉場動畫","聆聽原來的啟示"));
 else if(a==='deep-select')deep50Select(+b.dataset.index,b);
 else if(a==='deep-unselect')deep51Unselect(b);
 else if(a==='deep-confirm'&&state.stage==='deep-pick'&&state.deepChoice!==null)dreamTransition(deep50Finish,ui58Text("轉場動畫","讓兩道線索相遇"));
 else if(a==='wind')invokeWind();
 else if(a==='pick')pick(+b.dataset.id,b);
 else if(a==='unpick')unpick(+b.dataset.index);
 else if(a==='journal-unlock')openJournalGate();
 else if(a==='mood-open'&&state.stage==='setup')moodEnter();
 else if(a==='aux-home')auxReturnHome();
 else if(a==='mood-back'&&state.stage==='mood')auxReturnHome();
 
 
 else if(a==='theme-select'&&state.stage==='settings'){window.__catTheme?.transitionTo(b.dataset.theme,render);}
 else if(a==='sound-toggle'&&state.stage==='settings'){const audio=window.__catAudio;audio?.setEnabled(!audio.get().enabled);render();}
 else if(a==='sound-preview'&&state.stage==='settings'){window.__catAudio?.play('wind');}
 else if(a==='sound-test-click-01'&&state.stage==='settings'){window.__catAudio?.testFile('ui_click_01');}
 else if(a==='sound-test-click-02'&&state.stage==='settings'){window.__catAudio?.testFile('ui_click_02');}
  else if(a==='mailbox-open'){window.__catMailReceiveAPI?.openInbox();}
 else if(a==='mood-new'&&state.stage==='mood')moodOpenEditor();
 else if(a==='mood-edit'&&state.stage==='mood'){const entry=moodSnapshot?.entries.find(x=>x.id===b.dataset.id);if(entry)moodOpenEditor('edit',entry)}
 else if(a==='mood-delete'&&state.stage==='mood'){const entry=moodSnapshot?.entries.find(x=>x.id===b.dataset.id);if(entry)moodDeletePrompt(entry)}
 else if(a==='mood-export'&&state.stage==='mood')window.__catMailReceiveAPI.exportAll();
 else if(a==='mood-import'&&state.stage==='mood')document.getElementById('mood-file')?.click();
 else if(a==='journal-select')updateJournal(+b.dataset.index);
 else if(a==='journal-prev')updateJournal(state.journalIndex-1);
 else if(a==='journal-next')updateJournal(state.journalIndex+1);
 else if(a==='reveal'){if(selectedCount()===state.mode&&!scatterPickBusy&&!state.windBusy)dreamTransition(reveal,ui56Text('reveal'))}
 else if(a==='clear-pick')clearPick();
 else if(a==='reshuffle')dreamTransition(reshufflePick,ui58Text("轉場動畫","星光正在重新排列"));
 else if(a==='guide-answer')guideAnswer(b.dataset.value);
 else if(a==='guide-next'){if(state.answers[state.guideIndex]!==null)dreamTransition(()=>guideAdvance(false),state.guideIndex===0?ui58Text("轉場動畫","沿著直覺，再靠近一點"):ui56Text('story'))}
 else if(a==='guide-extra'){if(state.mode===5&&state.guideIndex===1&&state.answers[1]!==null)dreamTransition(guideExtra,ui58Text("轉場動畫","選擇適合你的下一步"))}
 else if(a==='guide-skip')dreamTransition(()=>guideAdvance(true),state.guideIndex===0?ui58Text("轉場動畫","讓心自由地向前"):ui58Text("轉場動畫","讓故事悄悄展開"));
 else if(a==='guide-back')dreamTransition(guideBack,ui58Text("轉場動畫","循著月光回望"));
 else if(a==='detail'&&state.stage==='atlas')detail(+b.dataset.id);
 else if(a==='copy')copyReading();
 else if(a==='restart'){welcome14PrewarmNextHome();dreamTransition(()=>{state.journalUnlocked=false;state.deepMode=false;state.deepPool=[];state.deepLayout=[];state.deepChoice=null;state.focus='';state.stage='setup';state.selected=[];state.selectedSlots=[];state.result=[];state.reading=null;state.answers=[null,null,null];ui56NewRound();welcome14UsePrewarmedCover();render();topScroll()},ui56Text('restart'))}
});

/* V5.16.5: one accessible volume slider, no sound on every input tick. */
document.addEventListener('input',event=>{
 if(event.target?.id!=='cat-sound-volume')return;
 const level=Number(event.target.value);window.__catAudio?.setVolume(level);
 const label=document.getElementById('cat-sound-volume-value');if(label)label.textContent=level+'%';
 document.querySelectorAll('[data-action="sound-preview"],[data-action^="sound-test-click-"]').forEach(button=>{button.disabled=!window.__catAudio?.get().enabled||level===0;});
});
document.addEventListener('change',event=>{
 if(event.target?.id==='cat-sound-volume')window.__catAudio?.play('ui_confirm');
});

/* 可選擇左右滑動；不攔截垂直捲動及展開詳細牌義。 */
let journalTouchStart=null;
document.getElementById('app').addEventListener('touchstart',e=>{
 if(state.stage!=='result'||(state.mode===1&&!state.deepMode)||!e.target.closest('#journal-panel')||e.touches.length!==1)return;
 const t=e.touches[0];journalTouchStart={x:t.clientX,y:t.clientY};
},{passive:true});
document.getElementById('app').addEventListener('touchend',e=>{
 if(!journalTouchStart)return;
 const start=journalTouchStart;journalTouchStart=null;
 if(state.stage!=='result'||!e.target.closest('#journal-panel')||e.changedTouches.length!==1)return;
 const t=e.changedTouches[0],dx=t.clientX-start.x,dy=t.clientY-start.y;
 if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.45)updateJournal(state.journalIndex+(dx<0?1:-1));
},{passive:true});
document.getElementById('app').addEventListener('touchcancel',()=>{journalTouchStart=null},{passive:true});




document.addEventListener('pointerdown',e=>{const drawer=document.getElementById('home-function-wrap');if(drawer&&!drawer.contains(e.target))homeFunctionToggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('home-function-menu')?.hidden===false){homeFunctionToggle(false);document.getElementById('home-function-toggle')?.focus({preventScroll:true})}});
document.addEventListener('click',e=>{if(e.target.classList.contains('modal-overlay')||e.target.closest('[data-action="close-modal"]'))closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
/* V4.37 QA repair. Keep deck, arc classifier, original lexicon, journal and all UI/storage intact.
   Text realization is role-complete; answer intent and focus are separate from symbolic analysis. */

// 每張牌在同一篇只安排一次主要解讀；方向牌仍有行動建議，不受弧線顯示門檻影響。



/* V4.38: semantic branching guide; separate from card identity and reading engine. */
const guide38Bank=window.__catContent.reading.guide38Bank;
const guide38Groups=[
 ['pace','resources','clarity'],['relation','risk','opportunity'],['change','stability','clarity'],['pace','relation','opportunity'],['resources','change','risk']
];
const guide38FirstPrompts=window.__catContent.reading.guide38FirstPrompts;
// Alternative follow-ups explore different dimensions; never recycle risk as opportunity.
const guide38Alt=window.__catContent.reading.guide38Alt;
const guide38Axis={pace:'timing',resources:'resources',relation:'boundaries',change:'transition',clarity:'evidence',risk:'safeguard',stability:'recovery',opportunity:'discovery'};
const guide38TagAxis={prepare:'readiness',time:'timing',energy:'resources',resource:'resources',support:'support',communication:'interaction',boundary:'boundaries',reciprocity:'boundaries',closure:'transition',adapt:'transition',options:'transition',facts:'evidence',information:'evidence',emotion:'emotion',perspective:'evidence',constraint:'safeguard',rest:'recovery',order:'recovery',explore:'discovery',smallstep:'action',inspiration:'discovery'};
const guide38HistoryKey='catOracle.guideHistory.v438';
function guide38Load(){try{const x=JSON.parse(localStorage.getItem(guide38HistoryKey)||'{}');if(!x||typeof x!=='object'||Array.isArray(x))return {};return Object.fromEntries(Object.entries(x).filter(([k,v])=>/^[a-zA-Z0-9|_-]{1,100}$/.test(k)&&Array.isArray(v)).slice(0,600).map(([k,v])=>[k,v.filter(i=>typeof i==='string'&&i.length<150).slice(-8)]));}catch(e){return {};}}
const guide38History=guide38Load();
function guide38Remember(group,id,max=4){const a=guide38History[group]||[];guide38History[group]=[...a.filter(v=>v!==id),id].slice(-max);try{localStorage.setItem(guide38HistoryKey,JSON.stringify(guide38History));}catch(e){/* storage unavailable: retain page memory */}}
function guide38ResetHistory(){for(const k of Object.keys(guide38History))delete guide38History[k];}
function guide38Scope(topic=state.topic){return focusFor(topic)?.id||topic;}
function guide38Pick(pool,group,weight=()=>1){const recent=guide38History[group]||[];let valid=pool.filter(o=>!recent.includes(o.id));if(!valid.length){const age=o=>recent.indexOf(o.id);const oldest=Math.min(...pool.map(age));valid=pool.filter(o=>age(o)===oldest);}const weighted=valid.flatMap(o=>Array(Math.max(1,Math.min(20,Math.round(weight(o))))).fill(o));return weighted[randomInt(weighted.length)];}
let guide38Session=new WeakMap();
function guide38Cache(picks){let m=guide38Session.get(picks);if(!m){m=new Map();guide38Session.set(picks,m);}return m;}
function guide38LensScores(picks,topic){if(picks.length===5)return analyzeFive(picks,topic).lenses;return fiveLenses.map(l=>({...l,score:((fiveTopicBias[topic]||{})[l.key]||0)+picks.reduce((a,c,i)=>a+c.tags.reduce((s,t)=>s+(l.tags[t]||0),0)*(i===2?1.2:1),0)})).sort((a,b)=>b.score-a.score);}
function guide38First(picks,topic){const mode=picks.length,ctx=guide38Scope(topic),bank=guide38Bank[ctx],cache=guide38Cache(picks),key=`${ctx}|${mode}|first`;if(cache.has(key))return cache.get(key);const scores=guide38LensScores(picks,topic);const top=scores[0].score||1;const ranked=guide38Groups.map((tags,i)=>({id:'g'+i,i,tags,score:tags.reduce((s,t)=>s+(scores.find(x=>x.key===t)?.score||0),0)/top}));const group=ctx+'|q1';const best=guide38Pick(ranked,group,o=>2+o.score*5); const q={kind:mode===5?'five-focus':'phase',bankId:ctx+'-q1-'+best.id,dimension:'intent',text:guide38FirstPrompts[mode][best.i].replace('{s}',bank.scope),options:best.tags.map((tag,i)=>({id:String(i),tag,label:(window.__catI18n?.current==='ja'?bank.lenses[tag].intent+'。':window.__catI18n?.current==='ko'?bank.lenses[tag].intent+'.':'想'+bank.lenses[tag].intent+'。'),focus:bank.lenses[tag].intent,detail:'',dimension:guide38Axis[tag]}))};cache.set(key,q);guide38Remember(group,best.id,3);return q;}
/* V5.10: the original semantic tags remain internal; finance relation lenses mean personal allocation/boundaries. */
const scope510PersonalMoney=new Set(['money','budget','assets','security']);
function scope510Alt(ctx,lens){
 if(!scope510PersonalMoney.has(ctx)||lens!=='relation')return guide38Alt[lens];
 const options={money:['列出自己的用錢目標','設定可承擔的財務上限','比較投入與實際需求'],budget:['把開銷依用途分類','設定每月可自由花用的額度','回頭核對每月收支是否平衡'],assets:['列出資產的使用期限','確認可動用資金與風險承受度','比較不同配置的費用與限制'],security:['列出每月必要生活費','確認緊急預備金可動用的範圍','比較保障內容與費用']}[ctx];
 const jp=window.__catI18n?.current==='ja'?window.__catContent?.guideJa?.financeAlt:window.__catI18n?.current==='ko'?window.__catContent?.guideKo?.financeAlt:null;
 const localized=jp?.[ctx]||options;
 return {dimension:'allocation',text:jp?.text||'整理{s}時，哪個方法更貼近你的需要？',opts:localized.map((t,i)=>[['prepare','boundary','facts'][i],t,t])};
}

function guide38Second(picks,topic,first,commit=true){const ctx=guide38Scope(topic),bank=guide38Bank[ctx],lens=first?.tag&&bank.lenses[first.tag]?first.tag:guide38LensScores(picks,topic)[0].key;const cache=guide38Cache(picks),key=`${ctx}|q2|${lens}`,group=ctx+'|q2|'+lens;let q=cache.get(key);if(!q){const v=guide38Pick([{id:'a'},{id:'b'}],group).id;const row=bank.lenses[lens],alt=scope510Alt(ctx,lens);const opts=v==='a'?row.options.map(([tag,label])=>[tag,label,label]):alt.opts;const text=v==='a'?row.question:alt.text.replace('{s}',bank.scope);q={kind:picks.length===5?'five-'+lens:lens,sourceKind:lens,bankId:ctx+'-q2-'+lens+'-'+v,dimension:v==='a'?guide38Axis[lens]:alt.dimension,lens,variant:v,text,options:opts.map(([tag,label,advice],i)=>({id:String(i),tag,label:label+(window.__catI18n?.current==='ko'?'.':'。'),focus:label,qaIntent:advice,detail:advice,dimension:guide38TagAxis[tag]||tag}))};cache.set(key,q);}if(commit&&!cache.has(key+'|seen')){guide38Remember(group,q.variant,1);cache.set(key+'|seen',true);}return q;}
// Q3 evaluates a different axis, never a synonym of Q2's selected action.
function guide38ThirdPool(topic,first,second,q2){const ctx=guide38Scope(topic),b=guide38Bank[ctx],s=b.scope,lens=first?.tag||q2?.lens||'';const axis=second?.dimension||guide38TagAxis[second?.tag]||'',dim=q2?.dimension||'';const avoid=new Set([guide38Axis[lens],dim,axis]);const pool=[
 {id:'outcome',dimension:'outcome',avoid:[],text:`如果${s}有一點進展，你會用哪種變化來辨認？`,opts:b.outcomes.map(x=>[x,`回頭檢視時，可以把「${x}」當作觀察進展的線索，不必要求立刻做到。`])},
 {id:'review',dimension:'review',avoid:['timing','readiness'],text:`關於${s}，你希望什麼時候再回頭看看這次的想法？`,opts:[['今天有空的時候','今天有空時，可以回頭看看這次的想法，不必立刻決定。'],['過幾天有些新經驗之後','給自己幾天累積實際經驗，再回頭檢視。'],['等有重要新資訊再說','等重要的新資訊出現，再重新評估這次的想法。']]},
 {id:'privacy',dimension:'privacy',avoid:['boundaries','interaction','support'],text:`這次關於${s}的想法，你希望先放在哪裡？`,opts:[['只留給自己慢慢整理','可以先把想法留給自己，不必對外分享。'],['和一位可信任的人聊聊','若願意，可以與可信任的人聊聊，但仍由自己作決定。'],['只與直接相關的人討論','若適合討論，可以只與直接相關的人分享必要的內容。']]},
 {id:'limit',dimension:'limit',avoid:['safeguard','boundaries','resources','allocation','contingency'],text:`無論${s}最後怎麼選，哪樣東西你最不想犧牲？`,opts:b.keep.map(x=>[x,`任何調整都可以先考量「${x}」是否能保留。`])},
 {id:'setback',dimension:'setback',avoid:['transition','recovery','action','contingency'],text:`如果${s}的發展不如預期，你希望怎樣重新評估？`,opts:[['先休息一下再回頭看','若事情不如預期，可以先留一段休息時間再重新檢視。'],['找出一項做法需要修正的地方','若嘗試不順利，先找一項可以修正的做法，不必推翻全部。'],['承認原方向不適合，保留停止的選擇','若條件不合適，也可以選擇停止並重新評估。']]},
 {id:'record',dimension:'record',avoid:['evidence','emotion','discovery'],text:`等下次回想${s}，你最想記得今天的哪種線索？`,opts:[['一件已經弄清楚的事情','若想留下紀錄，可以寫下一件今天弄清楚的事。'],['當時做選擇的理由','若想留下紀錄，可以寫下當時作選擇的理由。'],['此刻最真實的感受','若想留下紀錄，可以簡單記下當時的真實感受。']]},
 {id:'precedent',dimension:'precedent',avoid:['evidence','discovery','emotion'],text:`回想以前與${s}有關的經驗，你比較希望從哪一種經驗借鏡？`,opts:[['曾經做得順利的一次','可以回想曾經順利的經驗，看看哪些做法仍適用。'],['以前碰過的挫折','可以把過往挫折中學到的事當成參考，而不是責怪自己。'],['看過他人處理類似事情的方法','可以參考他人的做法，但仍要核對是否符合自己的條件。']]},
 {id:'effort',dimension:'effort',avoid:['timing','readiness','resources','allocation','action','recovery'],text:`把這次關於${s}的想法帶回生活，你希望投入到什麼程度？`,opts:[['先放在心上，不增加待辦','今天只留下值得記住的提醒就好，不必新增待辦。'],['留一點力氣做一次小嘗試','若條件適合，可以留一點力氣做一次低負擔的小嘗試。'],['等安排好再慢慢進行','先把需要的準備安排好，再按自己的步調進行。']]},
 {id:'ownership',dimension:'ownership',avoid:['boundaries','interaction','support'],text:`如果${s}需要其他人參與，你比較重視哪種決定原則？`,opts:[['自己的事情由自己負責決定','涉及自己的選擇時，保留自行決定的權利。'],['共同的事情先取得相關人的同意','涉及共同安排時，先確認相關人的意願與同意。'],['可以請人給意見，但不請人替我作決定','可以請可信任且合適的人提供意見，但不必把決定交給別人。']]}
 ];if(scope510PersonalMoney.has(ctx)){const item=pool.find(x=>x.id==='ownership');item.text=`關於${s}，你希望如何掌握自己的決定？`;item.opts=[['由自己依實際條件決定','保留自主決定權。'],['先確認金額、責任與風險再決定','先核對實際金額與風險。'],['必要時參考合格專業人士的意見','可以尋求合適的專業意見，仍由自己作決定。']];}
 // Translate generated Q3 prompts and choices by stable semantic ID, never by text matching.
 const extra=window.__catI18n?.current==='ja'?window.__catContent?.guideJa?.third:window.__catI18n?.current==='ko'?window.__catContent?.guideKo?.third:null;
 if(extra)for(const item of pool){
  const translation=(scope510PersonalMoney.has(ctx)&&item.id==='ownership')?extra.financeOwnership:extra[item.id];
  if(!translation)continue;
  item.text=translation.text.replaceAll('{s}',s);
  if(Array.isArray(translation.options))item.opts=translation.options.map(([label,advice])=>[label,advice]);
  else if(translation.advice)item.opts=item.opts.map(([label])=>[label,translation.advice.replaceAll('{value}',label)]);
 }
 return pool.filter(x=>!x.avoid.some(d=>avoid.has(d)));}
function guide38Third(analysis){const topic=state.topic,ctx=guide38Scope(topic),p=analysis.cards,first=state.guideQuestions[0]?.options.find(o=>o.id===state.answers[0]),q2=state.guideQuestions[1],second=q2?.options.find(o=>o.id===state.answers[1]);const cache=guide38Cache(p),key=`${ctx}|q3|${state.guideQuestions[0]?.bankId}|${state.answers[0]}|${q2?.bankId}|${state.answers[1]}`;if(cache.has(key))return cache.get(key);const pool=guide38ThirdPool(topic,first,second,q2),group=ctx+'|q3';const item=guide38Pick(pool,group);const q={kind:'five-closing',bankId:ctx+'-q3-'+item.id,dimension:item.dimension,text:item.text,options:item.opts.map(([label,advice],i)=>({id:String(i),label:label+(window.__catI18n?.current==='ko'?'.':'。'),tag:'closing-'+item.id+'-'+i,focus:label,dimension:item.dimension,advice}))};cache.set(key,q);guide38Remember(group,item.id,4);return q;}
// V5.17.8.16: translating a guide already in progress must preserve answer IDs,
// selected answers, Q1 semantic lens, and optional Q3 kind. No new random draw.
function catRefreshGuideLanguagePresentation(){
 if(state.stage!=='guide'||!Array.isArray(state.guideQuestions)||!state.guideQuestions.length||!state.result?.length)return;
 const saved=state.guideQuestions,ctx=guide38Scope(state.topic),bank=guide38Bank[ctx],mode=state.result.length;
 const first=saved[0],g=/g(\d+)$/.exec(first?.bankId||'');
 if(!first||!g)return;
 const idx=+g[1],firstOptions=first.options.map(opt=>{
  const intent=bank.lenses[opt.tag]?.intent||opt.focus;
  return {...opt,focus:intent,label:window.__catI18n?.current==='ja'?intent+'。':window.__catI18n?.current==='ko'?intent+'.':'想'+intent+'。'};
 });
 const renewed=[{...first,text:guide38FirstPrompts[mode][idx].replace('{s}',bank.scope),options:firstOptions}];
 if(saved[1]){
  const second=saved[1],lens=second.lens,v=second.variant,row=bank.lenses[lens],alt=scope510Alt(ctx,lens);
  if(row){
   const opts=v==='a'?row.options.map(([tag,label])=>[tag,label,label]):alt.opts;
   renewed.push({...second,text:v==='a'?row.question:alt.text.replace('{s}',bank.scope),options:second.options.map((opt,i)=>{
    const [tag,label,advice]=opts[i]||[opt.tag,opt.focus,opt.qaIntent];
    return {...opt,tag,label:label+(window.__catI18n?.current==='ko'?'.':'。'),focus:label,qaIntent:advice,detail:advice};
   })});
  }else renewed.push(second);
 }
 if(saved[2]){
  const third=saved[2],firstChoice=renewed[0].options.find(o=>o.id===state.answers[0]);
  const secondChoice=renewed[1]?.options.find(o=>o.id===state.answers[1]);
  const id=(third.bankId||'').split('-q3-')[1];
  const source=guide38ThirdPool(state.topic,firstChoice,secondChoice,renewed[1]).find(x=>x.id===id);
  renewed.push(source?{...third,text:source.text,options:third.options.map((opt,i)=>({...opt,label:(source.opts[i]?.[0]||opt.focus)+(window.__catI18n?.current==='ko'?'.':'。'),focus:source.opts[i]?.[0]||opt.focus,advice:source.opts[i]?.[1]||opt.advice}))}:third);
 }
 state.guideQuestions=renewed;
 guide38Session=new WeakMap();
}
window.catRefreshGuideLanguagePresentation=catRefreshGuideLanguagePresentation;
makeGuides=function(picks,topic){const analysis=analyzeThree(picks,topic);return {analysis,questions:[guide38First(picks,topic),guide38Second(picks,topic,null,false)]};};
makeGuidesFive=function(picks,topic){const analysis=analyzeFive(picks,topic);return {analysis,questions:[guide38First(picks,topic),guide38Second(picks,topic,null,false)]};};
fiveQuestionThree=guide38Third;
// Render controls remain unchanged. Only regenerate on a real choice change, not back/forward.
guideAnswer=function(id){const i=state.guideIndex,q=state.guideQuestions[i];if(!q||!q.options.some(o=>o.id===id))return;if(state.answers[i]!==id){for(let j=i+1;j<3;j++)state.answers[j]=null;if(i<2)state.guideQuestions=state.guideQuestions.slice(0,Math.max(2,i+1));}state.answers[i]=id;render();};
guideAdvance=function(skip=false){const i=state.guideIndex;if(!skip&&state.answers[i]===null)return;if(skip){if(state.answers[i]!==null){state.answers[i]=null;for(let j=i+1;j<3;j++)state.answers[j]=null;}if(i<2)state.guideQuestions=state.guideQuestions.slice(0,2);}if(i===0){const first=state.guideQuestions[0]?.options.find(o=>o.id===state.answers[0]);const prev=state.guideQuestions[1];const q=guide38Second(state.result,state.topic,first,true);if(prev?.bankId!==q.bankId){state.answers[1]=null;state.answers[2]=null;state.guideQuestions=state.guideQuestions.slice(0,2);}state.guideQuestions[1]=q;state.guideIndex=1;render();topScroll();return;}if(i===1||i===2){if(i===1&&state.mode===5){state.answers[2]=null;state.guideQuestions=state.guideQuestions.slice(0,2);}state.reading=state.mode===5?fiveStory():makeStory();state.stage='result';render();topScroll();}};
guideExtra=function(){if(state.mode!==5||state.guideIndex!==1||state.answers[1]===null)return;const q=guide38Third(analyzeFive(state.result,state.topic));if(state.guideQuestions[2]?.bankId!==q.bankId)state.answers[2]=null;state.guideQuestions[2]=q;state.guideIndex=2;render();topScroll();};
guideBack=function(){if(state.guideIndex>0){state.guideIndex--;render();topScroll();}else{state.result=[];state.stage='pick';render();topScroll();}};

// V4.45: independently authored card × context body. Index = canonical card ID minus one.
const contextual45Body=window.__catContent.reading.contextual45Body;
// V4.48: each title is scoped to one canonical card; each opening is a complete scoped sentence or paragraph.
const contextual48Titles=window.__catContent.reading.contextual48Titles;
const contextual48Openings=window.__catContent.reading.contextual48Openings;
function contextual48Title(c,scope=guide38Scope(state.topic)){
 if(c.id>54){const e=secret50[scope]?.find(x=>x[0]===c.id);if(!e)throw Error("Missing Secret title");return e[1];}
 const title=contextual48Titles[scope]?.[c.id-1];if(!title)throw Error('Missing V4.48 title '+scope+'/'+c.id);return title;
}
// Opening indices 0..2 = lively, 3..6 = steady, 7..9 = gentle. Mood describes narrator, not the player.
// Financial questions retain the original safety weighting. A non-sensitive steady financial reading may be lighthearted,
// but the actual cautionary cards and explicit risk/constraint choices never use the joking group.
function contextual48Opening(p,plan,scope,title){
 const bank=contextual48Openings[scope];if(!bank||bank.length!==10)throw Error('Missing V4.48 openings '+scope);
 const cautious=p.some(c=>[11,12,15,17,23,29,30,32,36,38,39,40,43,47,48].includes(c.id))||getAnswers().slice(0,2).some(a=>a&&['risk','scarcity','constraint','boundary'].includes(a.tag));
 const moneyLight=state.topic==='money'&&!cautious&&plan.moodTone==='steady';
 const gentle=cautious||plan.moodTone==='careful'||(plan.safe&&!moneyLight);
 const indices=gentle?[3,4,5,6,7,8,9]:plan.moodTone==='light'||moneyLight?[0,1,2,3,4,5,6]:[3,4,5,6,7,8,9];
 // Filter title/opening near duplicates only within the chosen context and tone-compatible pool.
 const pool=indices.map(i=>bank[i]);const distinct=pool.filter(t=>!guardNear(title,t,.80));
 const opening=guardPick('context48-open-'+scope,distinct.length?distinct:pool,'opening');
 const id=bank.indexOf(opening);return {text:opening,id,tone:id<3?'light':id<7?'steady':'careful',gentle};
}
// Use the existing selection weights and 24 named moods, without pre-generating discarded older-language readings.
function catPlan(p){
 const key=state.topic+'|'+state.focus+'|'+p.map(c=>c.id).join(',')+'|'+state.answers.join(',');let map=catPlans.get(p);if(!map){map=new Map();catPlans.set(p,map)}if(map.has(key))return map.get(key);
 const safe=catSensitive(p),focus=focusFor(state.topic)?.id||'',energy=arcEnergy[p.at(-1).id].primary;
 const weights=(catTopicWeights[state.topic]||catTopicWeights.general).slice();
 const boosts=[[1,1.5,1.1,1.6,.7,1.2,1.1,.8],[1.3,1.5,.8,.8,1.1,.8,1,1.6],[1.2,.8,1.2,.7,1.3,.6,1.5,1.6],[1.7,.9,.7,.7,1.4,.7,1,1.4],[.8,1,1.1,1.7,1.1,1.3,1.1,1],[1.2,.8,1.1,1.1,1.7,.8,1.2,1.1]][energy];
 const tags=getAnswers().slice(0,2).filter(Boolean).map(a=>a.tag);weights.forEach((_,i)=>weights[i]*=boosts[i]);
 if(focus==='balance'||tags.some(t=>['rest','time','pace'].includes(t)))weights[0]*=1.6;
 if(focus==='skills'||focus==='jobchange'||tags.includes('opportunity'))weights[3]*=1.4;
 if(focus==='emotion'||focus==='values'||tags.includes('support'))weights[7]*=1.5;
 if(['budget','security','assets','venture'].includes(focus)||tags.some(t=>['risk','resources','scarcity'].includes(t)))weights[6]*=1.5;
 if(safe){weights[5]*=.24;weights[1]*=.85;weights[2]*=.85;weights[3]*=.7;weights[7]*=1.5;weights[6]*=1.3;}
 const prior=catRecents.get('persona')||[];weights.forEach((_,i)=>{if(prior.includes(i))weights[i]*=.35;if(guardHistory.persona.includes(guardHash(catKeys[i])))weights[i]*=.55;});
 const i=catWeighted(weights),id=catKeys[i],mood=catMoodSelect(id,p,energy,safe);catRecents.set('persona',[...prior,i].slice(-2));
 const sw=catVoices[id].skeleton.slice(),a=p.length>1?analyzeArc(p,state.topic,state.focus):null;if(!a||a.primary[0]===a.primary[2]&&!a.vertical?.contrast)sw[3]=0;if(p.length===1)sw[0]=0;if(safe)sw[5]*=.4;
 const prev=catRecents.get('skeleton')||[];prev.forEach(j=>sw[j]*=.4);sw.forEach((_,j)=>{if(guardHistory.skeleton.includes(guardHash(catNarratives[j])))sw[j]*=.6});const skeleton=catWeighted(sw);catRecents.set('skeleton',[...prev,skeleton].slice(-2));
 const habitCautious=safe||p.some(c=>[11,12,15,17,23,29,30,32,36,38,39,40,43,47,48].includes(c.id))||getAnswers().slice(0,2).some(a=>a&&['risk','scarcity','constraint','boundary'].includes(a.tag));
 const plan=Object.freeze({persona:id,skeleton,safe,habitCautious,mood:mood.id,moodName:mood.name,moodTone:mood.tone,moodIndex:catMoodBank[id].indexOf(mood)});map.set(key,plan);return plan;
}
function feline40Pick(plan,k,arr,group=''){return guardPick('v445:'+plan.persona+':'+plan.mood+':'+k,arr,group);}
// V4.49: full scoped alternatives; never substitute isolated nouns or verbs into a sentence.
const habit49MoodClass={sunny:'curious',unhurried:'calm',restful:'calm',bouncy:'play',snuggly:'calm',gentle:'calm',smug:'play',pointed:'care',protective:'care',spark:'play',tracking:'curious',watchful:'care',starlit:'curious',reflective:'calm',sheltered:'calm',playful:'play',sly:'play',soft:'calm',cheerful:'curious',orderly:'care',cautious:'care',warm:'curious',quiet:'calm',tender:'calm'};
const habit49Variants=window.__catContent.reading.habit49Variants;
const habit49WhisperModes={"general":{"18":"play"},"love":{"19":"play"},"family":{"2":"calm"},"friends":{"3":"play"},"ambiguous":{"1":"play"},"partner":{"12":"play"},"other":{"6":"calm"},"work":{"9":"play"},"jobchange":{"5":"calm"},"workplace":{"6":"play"},"skills":{"6":"play"},"venture":{"6":"play"},"money":{"3":"care"},"budget":{"2":"care"},"income":{"3":"care"},"assets":{"3":"care"},"security":{"3":"care"},"self":{"9":"play"},"emotion":{"15":"calm"},"values":{"5":"play"},"direction":{"12":"play"},"balance":{"18":"calm"}};
function habit49Class(plan){return habit49MoodClass[plan?.mood]||'calm';}
function habit49Select(c,scope,plan){
 const entry=habit49Variants[scope]?.[c.id];if(!entry||!plan)return null;
 const mood=habit49Class(plan),careful=plan.moodTone==='careful';
 // Playful alternatives require low-sensitivity cards AND the cat's compatible mood. Monetary paths use the separate verification variant.
 const cautious=plan.safe||plan.habitCautious||careful;
 if(entry.mode==='light'&&!cautious&&['play','curious'].includes(mood))return entry;
 if(entry.mode==='calm'&&mood==='calm')return entry;
 if(entry.mode==='care'&&mood==='care')return entry;
 return null;
}
function habit49WhisperFit(scope,id,plan){const mode=habit49WhisperModes[scope]?.[id];if(!mode)return 0;const mood=habit49Class(plan),cautious=plan.safe||plan.habitCautious||plan.moodTone==='careful';if(mode==='play')return cautious?-.65:['play','curious'].includes(mood)?.45:0;if(mode==='calm')return ['calm','care'].includes(mood)?.4:0;if(mode==='care')return ['calm','care'].includes(mood)?.4:0;return 0;}

function contextual45Text(c,scope=guide38Scope(state.topic),plan=null){
 if(c.id>54){const e=secret50[scope]?.find(x=>x[0]===c.id);if(!e)throw Error("Missing Secret body");return e[2];}
 const table=contextual45Body[scope];if(!table||!Number.isInteger(c.id)||!table[c.id-1])throw Error('Missing V4.45 body: '+scope+'/'+c.id);
 return habit49Select(c,scope,plan)?.text||table[c.id-1];
}
// Only speech style and connective grammar may be shared. The substantive text always comes from the exact scope/card entry.
// Japanese connective grammar must be authored separately: translating the 6,431
// content entries alone cannot translate clauses assembled by the engine.
// Keep selection roles identical; only surface-language strings differ.
function contextual45JapaneseLine(c,plan,role='first',prev=null,scope=guide38Scope(state.topic)){ 
 const text=contextual45Text(c,scope,plan),name=langName(c),source=(window.__catI18n?.current==='ko'?window.__catContent.readingGlueKo:window.__catContent.readingGlueJa).roles;
 const decorate=items=>items.map(template=>template.replaceAll('{name}',name));
 let pool=[];
 if(role==='support')pool=decorate(source.support);
 else if(role==='risk')pool=decorate(source.risk);
 else if(role==='first')pool=decorate(plan.safe?source.safe:source.persona[plan.persona]||source.safe);
 else{
  const r=prev?relation(prev,c):null,same=prev&&arcEnergy[prev.id].primary===arcEnergy[c.id].primary;
  if(r&&['contrast','balance'].includes(r.type))pool=decorate(source.contrast);
  else if(same||r?.type==='support')pool=decorate(source.supportRelation);
  else if(role==='last')pool=decorate(source.last);
  else pool=decorate(source.middle);
 }
 const lead=feline40Pick(plan,'body45-'+role+'-'+(prev?relation(prev,c).type:'none'),pool);
 return lead+text;
}
function contextual45Line(c,plan,role='first',prev=null,scope=guide38Scope(state.topic)){
 if(['ja','ko'].includes(window.__catI18n?.current))return contextual45JapaneseLine(c,plan,role,prev,scope);
 const text=contextual45Text(c,scope,plan),name=langName(c);let pool=[];
 if(role==='support')pool=['助力位置的'+name+'給了本喵另一個想法：','還有'+name+'這個可以借力的角度：'];
 else if(role==='risk')pool=['不過，風險位置的'+name+'也不能忽略：','至於'+name+'，有個地方需要多留意：'];
 else if(role==='first'){
  const safe=['先看看'+name+'：','從'+name+'說起，'];
  const voice={lazy:['說起'+name+'呀，','看看'+name+'：'],kitten:['你看'+name+'！','看到'+name+'，'],strategist:[name+'，這張值得劃重點！','本喵先看看'+name+'：'],explorer:['咦，'+name+'！','從'+name+'說起，'],moon:['望著'+name+'，','說到'+name+'：'],imp:['欸，'+name+'！','看到'+name+'，'],steward:['說到'+name+'，','看看'+name+'：'],companion:['一起看看'+name+'吧。','說到'+name+'，']};
  pool=plan.safe?safe:voice[plan.persona]||safe;
 }else{
  const r=prev?relation(prev,c):null,same=prev&&arcEnergy[prev.id].primary===arcEnergy[c.id].primary;
  if(r&&['contrast','balance'].includes(r.type))pool=['不過'+name+'又帶來另一個角度：','而'+name+'得從另一面想想：'];
  else if(same||r?.type==='support')pool=['這與'+name+'也有些呼應：','接著看'+name+'，'];
  else if(role==='last')pool=['至於'+name+'，','最後看看'+name+'：'];
  else pool=['接著是'+name+'：','再想想'+name+'，'];
 }
 // If an entry starts with its own emotional particle, use a neutral colon to avoid colliding interjections.
 if(/^(?:呼嚕|哼|喵嗚|喵，|唔|欸|叮鈴|嘿嘿|奇怪)/u.test(text))return (role==='support'?'助力位置的':role==='risk'?'風險位置的':'')+name+'：'+text;
 const lead=feline40Pick(plan,'body45-'+role+'-'+(prev?relation(prev,c).type:'none'),pool);
 return lead+text;
}
const whisper44Bank=window.__catContent.reading.whisper44Bank;
const whisper44ThirdHints={"general":[[17,20,8],[5,19,18],[1,7,11,12],[8,20,15],[17,2,10],[9,19,11]],"love":[[4,11,18],[3,16,17],[5,12,14],[1,4,15],[5,10,14],[3,11,16]],"family":[[3,10,19],[6,13,18],[1,2,17],[13,18,20],[1,4,8,12],[5,6,18]],"friends":[[1,3,20],[5,19,2],[7,13,18],[1,13,20],[5,7,11],[12,15,16]],"ambiguous":[[2,6,10],[1,4,14],[3,13,18],[3,13,18],[5,12,19],[11,15,17]],"partner":[[5,8,19],[9,12,17],[3,6,10],[1,14,11],[2,7,20],[8,17,20]],"other":[[2,6,15],[8,14,18],[3,4,17],[1,3,19],[5,9,10],[4,10,19]],"work":[[5,9,12,17],[8,13,15],[1,10,18],[8,13,16],[1,10,18],[4,6,9]],"jobchange":[[2,4,17],[1,4,8,13],[2,9,15],[6,8,20],[8,19,12],[10,15,18]],"workplace":[[1,4,15],[1,4,6],[3,9,14,17],[12,18],[5,18,19],[3,6,17]],"skills":[[1,3,15,20],[6,7,11],[5,13,14,18],[4,13,16],[9,16],[7,14,18]],"venture":[[1,2,5,6],[4,8,14],[3,10,19],[8,14,20],[7,12],[3,4,8,19]],"money":[[2,8,13],[2,5,16],[1,9,17,20],[8,12],[9,10,14],[6,13,19]],"budget":[[1,4,9],[2,3,14],[7,12,18],[1,8,19],[6,9,19],[17,20,12]],"income":[[2,7,8,12],[1,3,5,10],[2,6,19],[9,15,19],[6,2,20],[7,12,17]],"assets":[[2,5,8],[3,6,7,19],[8,15,20],[2,5,12],[2,9,12],[4,13,18]],"security":[[1,2,9],[6,13,17],[3,4,12],[2,4,14],[1,3,5,15],[11,16,17]],"self":[[1,7,8,11],[5,10,12,13],[3,4,16],[2,14,19],[3,4,12],[7,17,19]],"emotion":[[1,3,5,11],[4,8,15,16],[7,10,18],[4,6,20],[6,12,13],[14,17,19]],"values":[[4,6,7,19],[9,13,18],[3,8,10,15],[1,5,11],[4,7,16],[1,17,20]],"direction":[[1,2,5,13],[1,10,13],[3,9,12,17],[11,18],[2,9,20],[13,18]],"balance":[[1,6,7,12],[3,8,19],[4,8,11],[1,3,6,7],[4,8,13,14],[2,11,15,17]]};
// V4.44 — static, editorially tagged whole thoughts. Never construct an answer by repeating Q1/Q2/Q3.
const whisper44Lens={pace:'apsk',resources:'mnhs',relation:'tubhd',change:'voda',clarity:'fic',risk:'rfmb',stability:'sihk',opportunity:'ajof'};
const whisper44Answer={adapt:'va',boundary:'bd',closure:'vd',communication:'tu',constraint:'rbm',emotion:'ic',energy:'sm',explore:'aoj',facts:'fc',information:'fc',inspiration:'jc',options:'odc',order:'nm',perspective:'cf',reciprocity:'uh',resource:'mp',rest:'si',smallstep:'ag',support:'hu',time:'sp',prepare:'pa'};
const whisper44Card={action:'a',goal:'cp',prepare:'p',boundary:'bd',explore:'ao',curiosity:'j',rest:'s',safety:'r',security:'ms',clarity:'fc',observe:'f',ideal:'jc',change:'v',ending:'vd',decision:'do',adapt:'v',opportunity:'o',risk:'r',caution:'rf',disrupt:'vr',conflict:'bu',emotion:'i',pressure:'is',scarcity:'m',resources:'m',support:'h',order:'n',connect:'tu',group:'u',care:'h',reflect:'ic',confusion:'fc',signal:'f',time:'sk',joy:'j'};
const whisper44Energy=['ag','hu','rib','sp','vo','fc'];
const whisper44ThirdTags={review:['sc','vg','f'],privacy:['di','ht','tb'],setback:['si','vg','vd'],record:['f','cd','i'],precedent:['gk','ve','fc'],effort:['sd','a','p'],ownership:['dc','ut','cf']};
const whisper44Persona={lazy:'skj',kitten:'ehj',strategist:'rbde',explorer:'aoj',moon:'icd',imp:'jve',steward:'mfnpr',companion:'ihes'};
const whisper44HistoryKey='CatOracle.ContextWhisper.v444';
const whisper44History=(()=>{try{const raw=JSON.parse(localStorage.getItem(whisper44HistoryKey)||'{}');return Object.fromEntries(Object.keys(whisper44Bank).map(s=>[s,Array.isArray(raw?.[s])?raw[s].filter(x=>Number.isInteger(x)&&x>=1&&x<=20).slice(-5):[]]));}catch(e){return Object.fromEntries(Object.keys(whisper44Bank).map(s=>[s,[]]));}})();
function whisper44Remember(intent){if(!intent||!whisper44Bank[intent.scope]||!Number.isInteger(intent.id))return;const a=whisper44History[intent.scope]||[];whisper44History[intent.scope]=[...a.filter(x=>x!==intent.id),intent.id].slice(-5);try{localStorage.setItem(whisper44HistoryKey,JSON.stringify(whisper44History));}catch(e){}}
function whisperDigest(p){const [first,second,third]=getAnswers(),scope=guide38Scope(state.topic),q2=state.guideQuestions[1],q3=state.guideQuestions[2];return {scope,lens:first?.tag||q2?.lens||'',first,second,third:p.length===5?third:null,thirdKind:p.length===5&&third?q3?.dimension||'':'',q2,q3};}
function whisper44Weights(p,rel,digest){
 const w={};const boost=(tags,n)=>{Array.from(new Set(tags||'')).forEach((t,i)=>{w[t]=(w[t]||0)+n*(i===0?1:.72);});};
 const direction=p.at(-1),center=p.length===5?p[0]:direction;
 for(const c of p){const role=c===direction?2.1:c===center?1.8:p.length===5&&c===p[2]?1.35:.7;boost((c.tags||[]).map(t=>whisper44Card[t]||'').join(''),role);boost(whisper44Energy[arcEnergy[c.id].primary],role*.6);}
 if(p.length>1){const arc=analyzeArc(p,state.topic,state.focus);if(arc?.visible){const end=arc.primary?.[2];boost(whisper44Energy[end],1.1);}}
 if(digest.first||digest.second)boost(whisper44Lens[digest.lens],2.5);
 if(digest.second)boost(whisper44Answer[digest.second.tag]||whisper44Lens[digest.lens],5.0);
 const dir=guardDirection(direction),prior=guardPrior(p,rel);
 // A card's need to pause means review at a sustainable pace, not an assertion that the player is sad.
 if(dir==='pause'||prior==='pause')boost('sp',2.2);
 if(dir==='check'||prior==='check')boost('fr',2.2);
 if(digest.third){const n=Number(digest.third.id);boost(whisper44ThirdTags[digest.thirdKind]?.[n],2.5);}
 return {w,dir,prior};
}
function whisper44Rank(p,plan,rel,digest=whisperDigest(p),earlier=''){
 const {scope,first,second,third,thirdKind}=digest;const bank=whisper44Bank[scope];if(!bank)throw Error('Missing contextual whisper scope: '+scope);
 const {w,dir,prior}=whisper44Weights(p,rel,digest);const q3index=thirdKind==='outcome'?Number(third?.id):thirdKind==='limit'?Number(third?.id)+3:-1;
 const q3ids=q3index>=0?whisper44ThirdHints[scope]?.[q3index]||[]:[];
 const strict=(state.topic==='money'||scope==='venture')&&(['pause','check'].includes(dir)||['pause','check'].includes(prior)||digest.lens==='risk'||['constraint','facts','information'].includes(second?.tag));
 const requested=whisper44Answer[second?.tag]||'';const answers=[first,second,third].filter(Boolean).map(x=>x.label||'');
 const history=whisper44History[scope]||[];
 return bank.map(entry=>{
   const tags=entry.tags,chars=Array.from(tags);const tagScore=(t)=>w[t]||0;
   // Do not reward many tags just because the line has a longer annotation.
   const scores=chars.map(tagScore).sort((a,b)=>b-a);let fit=(scores[0]||0)*.73+(scores[1]||0)*.27+tagScore(chars[0])*.22;
   if(requested){if(tags.includes(requested[0]))fit+=2.5;else if(Array.from(requested).some(t=>tags.includes(t)))fit+=1.1;else fit-=1.1;}
   if(q3ids.includes(entry.id))fit+=3.5;
   if(strict&&/[rfmp]/.test(tags))fit+=1.7;
   // Avoid an immediate-action-only line when the cards explicitly call for pause/check.
   if((dir==='pause'||prior==='pause'||dir==='check'||prior==='check')&&tags[0]==='a'&&!/[fpsr]/.test(tags))fit-=2.8;
   // Tone is a tie-breaker; never let personality override the chosen subject or needs.
   if(Array.from(whisper44Persona[plan.persona]||'').some(t=>tags.includes(t)))fit+=.35;
   if(plan.safe&&tags.includes('i'))fit+=.2;
   fit+=habit49WhisperFit(scope,entry.id,plan);
   const full=entry.text;const near=guardSentences(full).some(s=>answers.some(a=>guardSimilarity(s,a)>=.78));if(near)fit-=5;
   if(earlier&&guardSentences(full).some(s=>guardNear(s,earlier,.73)))fit-=3.2;
   return {entry,fit,near,recent:history.includes(entry.id)};
 }).sort((a,b)=>b.fit-a.fit||a.entry.id-b.entry.id);
}
function whisperClose(p,plan,rel,digest=whisperDigest(p),earlier=''){
 const ranked=whisper44Rank(p,plan,rel,digest,earlier);const top=ranked[0].fit;
 // Vary only among similarly suitable choices. Recency may not push selection into unrelated content.
 const similar=ranked.filter(x=>x.fit>=top-1.6);const fresh=similar.filter(x=>!x.recent);const pool=fresh.length?fresh:similar;
 const chosen=pool[randomInt(pool.length)],entry=chosen.entry;
 return {text:entry.text,closing:entry.text,intent:{scope:digest.scope,id:entry.id,tags:entry.tags,fit:Number(chosen.fit.toFixed(2)),lens:digest.lens,q2:digest.second?`${digest.q2?.bankId||''}:${digest.second.id}`:'',q3:digest.third?`${digest.q3?.bankId||''}:${digest.third.id}`:'',thirdKind:digest.thirdKind,eligible:pool.map(x=>x.entry.id)}};
}

function feline40Reading(p){
 const plan=catPlan(p),five=p.length===5,center=five?p[0]:p.at(-1),scope=guide38Scope(state.topic);
 let a=null,lens=null,rel='',arc=p.length>1?analyzeArc(p,state.topic,state.focus):null,why='',supports='';
 const path=five?[p[3],p[0],p[4]]:p;
 const title=contextual48Title(center,scope),intro=contextual48Opening(p,plan,scope,title),opening=intro.text;
 const digest=whisperDigest(p);
 if(p.length===1)why=contextual45Line(p[0],plan,'first',null,scope);
 else {
  if(five){a=analyzeFive(p,state.topic);lens=selectedFiveLens(a);rel=fiveChooseEdge(a,lens).topic;
   supports=contextual45Line(p[1],plan,'support',p[0],scope)+contextual45Line(p[2],plan,'risk',p[1],scope);
  }else{a=analyzeThree(p,state.topic);rel=a.primary.topic;}
  // Role order is kept on the horizontal trajectory; only the original skeleton changes section placement.
  const body=path.map((c,i)=>contextual45Line(c,plan,i===0?'first':i===2?'last':'middle',i?path[i-1]:null,scope)).join('');
  if(arc?.visible){const candidate=arc.summary;const seen=[...path,...(five?[p[1],p[2]]:[])].map(c=>contextual45Text(c,scope,plan));const redundant=seen.some(t=>guardSimilarity(t,candidate)>=.86||t.includes(candidate));arc={...arc,summaryShown:!redundant,text:redundant?body:candidate+'\n\n'+body};}else why=body;
 }
 const advice=whisperClose(p,plan,rel,digest,[opening,why,arc?.visible?arc.text:'',supports].join(''));
 return {habitClass:habit49Class(plan),bodyTexts:Object.fromEntries(p.map(c=>[c.id,contextual45Text(c,scope,plan)])),habitVariants:p.filter(c=>habit49Select(c,scope,plan)).map(c=>scope+'-'+c.id),whisperIntent:advice.intent,title,opening,titleScope:scope,titleCardId:center.id,openingScope:scope,openingId:intro.id,openingTone:intro.tone,openingGentle:intro.gentle,why,supports,next:advice.text,guardClosing:advice.closing,analysis:a,lens,arc,persona:plan.persona,mood:plan.mood,moodName:plan.moodName,moodTone:plan.moodTone,skeleton:catNarratives[plan.skeleton],skeletonIndex:plan.skeleton,engine:'feline-context-v449',roleCoverage:p.map(c=>c.id),bodyScope:scope,bodyIds:p.map(c=>scope+'-'+String(c.id).padStart(2,'0'))};
}
makeStory=function(){return feline40Reading(state.result);};
oneCardReading=function(c){return feline40Reading(state.result.length===1&&state.result[0].id===c.id?state.result:[c]);};
fiveStory=function(){return feline40Reading(state.result);};

/* V5.0: separate Lenormand subject/modifier engine. 36 symbols; 35 possible partners per symbol.
  References (method and conventional meanings, not copied interpretations):
  https://learnlenormand.com/lenormand-card-combinations/
  https://www.herzwandler.net/en/lenormand/combinations/
  https://www.lenormanddeck.com/cards/
  All Chinese wording is original. The second card modifies the first; no prediction or certainty. */
const len50TopicOrder=['general','love','work','money','self'];
const len50Intents=['','af','oj','ov','hs','sk','fr','rdb','dv','hj','rv','bu','uf','oa','fr','hm','jc','vo','ht','bd','ut','rp','do','ms','ih','du','fc','fu','dc','dc','sk','aj','ic','fc','mn','sk','is'];
const len50Risk=new Set([6,7,8,10,11,14,21,23,36]);
// Hand-authored contextual overrides for particularly useful pairs, in draw order.
const len50Special=window.__catContent.reading.len50Special;
function deep50InviteView(){const c=state.result[0];return `<div class="eyebrow">${ui58H("深層直覺牽引","✧ SECRET INTUITION ✧")}</div><h1 class="heading-sm serif">${escapeHtml(ui56Text('inviteTitle'))}</h1><section class="deep50-panel"><div class="deep50-first">${faceCard(c,0,ui58Text("深層直覺牽引","邀請牌位名稱"))}</div><p class="intro">${escapeHtml(ui56Text('inviteBody'))}</p><div class="deep50-actions"><button class="primary" data-action="deep-yes">${ui58H("深層直覺牽引","接受邀請按鈕")}</button><button class="secondary" data-action="deep-no">${ui58H("深層直覺牽引","拒絕邀請按鈕")}</button></div></section><p class="note">${ui58H("深層直覺牽引","隱藏契機提示")}</p>`;}
/* V5.3: fixed first card + four face-up candidates on the same scatter table. */
function deep50Start(){if(state.mode!==1||state.stage!=='deep-invite'||!len50ById.has(state.result[0]?.id))return;state.deepPool=shuffle(len50Cards.map(c=>c.id).filter(id=>id!==state.result[0].id)).slice(0,4);state.deepChoice=null;state.deepLayout=Array.from({length:4},(_,i)=>[27+(i%2)*46+(randomInt(13)-6)/10,26+Math.floor(i/2)*48+(randomInt(13)-6)/10,(randomInt(2)?1:-1)*(5+randomInt(6))]);prefetchCardArt(state.deepPool);state.stage='deep-pick';render();topScroll();}
function deep53Position(i){const [x,y,r]=state.deepLayout[i];return `--sx:${x}%;--sy:${y}%;--angle:${r}deg;--order:${i+1};--col:${i%2};--row:${Math.floor(i/2)}`}
function deep50PickView(){const first=state.result[0],choice=state.deepChoice,chosen=choice!==null?getCard(choice):null;return `<div class="eyebrow">${ui58H("深層直覺牽引","✧ SECRET REALM ✧")}</div><h1 class="heading-sm serif">${ui58H("深層直覺牽引","第二次選牌標題")}</h1><p class="intro">${ui58H("深層直覺牽引","第二次選牌說明")}</p><div class="progress-bar"><div id="deep53-progress" style="width:${chosen?100:50}%"></div></div><div class="deck-count" id="deep51-count" aria-live="polite">${ui58H("深層直覺牽引","已選擇")} <b>${chosen?2:1}</b> ${ui58H("深層直覺牽引","/ 2 張")}</div><div class="picked-strip deep53-tray" id="deep51-tray" role="group" aria-label="${ui58H("深層直覺牽引","上方固定牌位")}"><div class="deep53-slot-wrap"><div class="picked-slot filled is-wind-face" id="deep51-first" data-card-id="${first.id}" aria-label="${ui58H("深層直覺牽引","第一張牌 〔變數〕，已固定", [escapeHtml(first.name)])}">${windFace(first.id)}</div><span class="deep53-slot-label fixed">${ui58H("深層直覺牽引","主題牌・已固定")}</span></div><div class="deep53-slot-wrap">${chosen?`<button type="button" class="picked-slot filled is-wind-face" id="deep51-second" data-card-id="${chosen.id}" data-action="deep-unselect" aria-label="${ui58H("深層直覺牽引","取消啟示牌 〔變數〕，放回原位置", [escapeHtml(chosen.name)])}">${windFace(chosen.id)}</button>`:`<div class="picked-slot" id="deep51-second" aria-label="${ui58H("深層直覺牽引","第二張牌空位")}">2</div>`}<span class="deep53-slot-label">${chosen?ui58H("深層直覺牽引","啟示牌・點擊取消"):ui58H("深層直覺牽引","啟示牌・等待選取")}</span></div></div><div class="deep53-table-label">${ui58H("深層直覺牽引","四張啟示牌・依照眼前的圖案與直覺選擇")}</div><div class="deck-table" id="deep53-table" data-grid="2" role="group" aria-label="${ui58H("深層直覺牽引","四個固定格位的正面散牌桌")}">${state.deepPool.map((id,i)=>id===choice?`<div class="deep53-vacant" data-index="${i}" style="${deep53Position(i)}" aria-hidden="true"></div>`:`<button type="button" class="pick-card scatter-card is-wind-face" data-action="deep-select" data-index="${i}" data-card-id="${id}" style="${deep53Position(i)}" aria-label="${ui58H("深層直覺牽引","選擇啟示牌 〔變數〕", [escapeHtml(getCard(id).name)])}">${windFace(id)}</button>`).join('')}</div><div class="deep53-actions"><button class="primary" data-action="deep-confirm" ${chosen?'':'disabled'}>${ui58H("深層直覺牽引","第二次選牌確認")}</button><button class="secondary" data-action="deep-no">${ui58H("深層直覺牽引","略過第二次選牌")}</button></div><p class="note">${ui58H("深層直覺牽引","上方第二張可點擊取消，亦可直接改選下方其他牌。第")}</p>`;}
function deep53Commit(id){if(state.stage!=='deep-pick')return;state.deepChoice=id;render()}
function deep53Move(next,element){
 if(state.stage!=='deep-pick'||scatterPickBusy||dreamTransitionBusy)return;
 const prev=state.deepChoice;if(prev===next)return;
 const tray=document.getElementById('deep51-second'),oldSlot=prev===null?null:document.querySelector(`#deep53-table .deep53-vacant[data-index="${state.deepPool.indexOf(prev)}"]`);
 if(!element||!tray||dreamReducedMotion()){deep53Commit(next);return}
 // On replacement the old card returns and the new one flies up; never change the pool/layout.
 scatterPickBusy=true;
 const table=document.getElementById('deep53-table');table?.setAttribute('aria-busy','true');
 document.querySelectorAll('[data-action="deep-select"],[data-action="deep-unselect"],[data-action="deep-confirm"],[data-action="deep-no"]').forEach(b=>b.disabled=true);
 let pending=(prev!==null&&oldSlot?1:0)+(next!==null?1:0);
 const finish=()=>{if(--pending>0)return;scatterPickBusy=false;deep53Commit(next)};
 if(!pending){scatterPickBusy=false;deep53Commit(next);return}
 if(prev!==null&&oldSlot)scatterFlight(tray,oldSlot,finish,true);
 if(next!==null)scatterFlight(element,tray,finish,true);
}
function deep50Select(index,element){if(state.stage!=='deep-pick'||!Number.isInteger(index)||index<0||index>=state.deepPool.length||scatterPickBusy)return;const id=state.deepPool[index];if(id===state.deepChoice){deep51Unselect(element);return}deep53Move(id,element);}
function deep51Unselect(element){if(state.stage!=='deep-pick'||state.deepChoice===null||scatterPickBusy)return;deep53Move(null,element);}
function deep50Decline(){if(state.mode!==1||!['deep-invite','deep-pick'].includes(state.stage))return;state.result=state.result.slice(0,1);state.deepMode=false;state.deepPool=[];state.deepLayout=[];state.deepChoice=null;state.reading=oneCardReading(state.result[0]);state.stage='result';render();topScroll();}
function deep50Finish(){if(state.stage!=='deep-pick'||!state.deepPool.includes(state.deepChoice)||state.result.length!==1||state.deepChoice===state.result[0].id)return;const c=getCard(state.deepChoice);if(!c||!len50ById.has(c.id))return;state.result=[state.result[0],c];state.deepMode=true;state.reading=deep50Reading(state.result);state.stage='result';render();topScroll();}
const scope510Subjects=window.__catContent.reading.scope510Subjects;
const scope510MoneyHints=window.__catContent.reading.scope510MoneyHints;
function deep50Reading(p){const [a,b]=p.map(c=>len50ById.get(c.id));if(!a||!b||a.id===b.id)throw Error('Invalid Lenormand pair');const i=Math.max(0,len50TopicOrder.indexOf(state.topic)),scope=guide38Scope(state.topic),key=`${a.n}-${b.n}`;
 const finance=i===3,scoped=finance&&scope510Subjects[scope];
 const subject=c=>scoped?scoped[c.n-1]:c.subject[i];
 const hint=finance?(scope510MoneyHints[b.n]||b.hint):b.hint;
 // Keep curated broad-topic pairs for the broad topic; only retain scoped overrides specifically aligned with that focus.
 const allowSpecial=!scoped||(scope==='budget'&&['34-23','23-34','25-34','34-25'].includes(key))||(scope==='assets'&&['26-33','33-26','14-15','15-14'].includes(key))||(scope==='income'&&['25-34','34-25'].includes(key));
 const custom=allowSpecial?len50Special[key]?.[i]:null;const merged=b.mod[i]+subject(a);const title=custom?custom.split('|')[0]:merged;
 const why=custom?custom.split('|')[1]:(['ja','ko'].includes(window.__catI18n?.current)
   ?(window.__catI18n.current==='ko'?window.__catContent.readingGlueKo:window.__catContent.readingGlueJa).deep50.replace(/\{(first|second|merged|hint|subjectA|subjectB)\}/g,(_match,key)=>({first:p[0].name,second:p[1].name,merged,hint,subjectA:subject(a),subjectB:subject(b)})[key])
   :`本喵把「${p[0].name}」當成主題，「${p[1].name}」替它添上一道線索：${merged}。${hint}也可以回頭確認，${subject(a)}與${subject(b)}之間是否真的有關聯。`);
 // Reuse scoped closing texts, scoring only Lenormand intent tags, not original oracle meaning/arc.
 const tagsA=len50Intents[a.n]||'',tagsB=len50Intents[b.n]||'',strict=i===3||len50Risk.has(a.n)||len50Risk.has(b.n);const recent=whisper44History[scope]||[];
 // Narrator variation is independent of the original oracle identities; use only topic and Lenormand caution.
 const weights=(catTopicWeights[state.topic]||catTopicWeights.general).map((v,j)=>strict&&j===5?v*.18:strict&&[6,7].includes(j)?v*1.5:v);
 const persona=catKeys[catWeighted(weights)],profiles=catMoodBank[persona],mood=profiles[catWeighted(strict?[0,3,7]:[4,5,2])];
 const oi=strict||mood.tone==='careful'?[3,4,5,6,7,8,9]:mood.tone==='light'?[0,1,2,3,4,5,6]:[3,4,5,6,7,8,9];
 const openingPool=oi.map(n=>contextual48Openings[scope][n]);const different=openingPool.filter(t=>!guardNear(t,why,.73));const opening=guardPick('len50-open-'+scope,different.length?different:openingPool,'opening');
 const ranked=whisper44Bank[scope].map(e=>({e,score:Array.from(new Set(e.tags)).reduce((n,t)=>n+(tagsA.includes(t)?1.8:0)+(tagsB.includes(t)?2.5:0),0)+(strict&&/[rfmp]/.test(e.tags)?2:0)-(strict&&e.tags[0]==='a'&&!/[rfmp]/.test(e.tags)?3:0)-(guardNear(e.text,why,.75)?4:0)})).sort((x,y)=>y.score-x.score||x.e.id-y.e.id);
 const best=ranked.filter(x=>x.score>=ranked[0].score-1.2),fresh=best.filter(x=>!recent.includes(x.e.id)),pick=(fresh.length?fresh:best)[randomInt((fresh.length?fresh:best).length)].e;
 return {title,opening,why,next:pick.text,guardClosing:pick.text,supports:'',arc:null,skeletonIndex:1,whisperIntent:{scope,id:pick.id,tags:pick.tags},engine:'lenormand-v50',pair:key,scope,custom:!!custom,persona,mood:mood.id,moodName:mood.name,moodTone:mood.tone};
}

/* V5.9 developer console: local only, hidden entry, not authentication. */
function ui59Open(){
 if(state.stage!=='setup'||dreamTransitionBusy)return;
 closeModal();
 const overlay=document.createElement('div');overlay.className='modal-overlay dev59-overlay';
 overlay.innerHTML=`<section class="modal dev59-modal" role="dialog" aria-modal="true" aria-labelledby="dev59-heading">
 <button class="modal-close" type="button" data-action="close-modal" aria-label="關閉開發者控制台">×</button>
 <div class="dev59-kicker">CAT ORACLE · DEVELOPER MODE</div><h3 id="dev59-heading">貓貓的程式實驗室</h3><p class="dev59-muted">開發者控制台 · ${window.CatRelease?.version||"V5.17.8.16"}</p>
 <div class="dev59-panel"><h4>介面文字狀態</h4><dl id="dev59-status"></dl><p id="dev59-notice" role="status" aria-live="polite"></p></div>
 <div class="dev59-panel"><h4>UI 文字管理</h4><div class="dev59-actions">
 <button class="secondary" data-dev59="reload">重新讀取外部 JSON</button><button class="secondary" data-dev59="import">匯入本機 JSON</button>
 <button class="secondary" data-dev59="check">檢查 JSON 格式</button><button class="secondary" data-dev59="export">匯出目前 UI JSON</button>
 <button class="secondary dev59-wide" data-dev59="reset">還原內建預設文字</button></div>
 <input type="file" id="dev59-file" accept=".json,application/json" hidden>
 <p class="dev59-muted">本機匯入只套用於這次開啟的網頁。要永久修改，請匯出並替換網站的 ui_text.json。格式檢查不會套用文字。</p>
 <details id="dev59-diagnostics"><summary>最近一次欄位檢查</summary><div id="dev59-issues" class="dev59-issues"></div></details></div>
 <div class="dev59-panel"><h4>隨機文案預覽</h4><label for="dev59-pool" class="dev59-muted">選擇文字欄位</label><select id="dev59-pool"></select><div id="dev59-preview" class="dev59-preview" aria-live="polite"></div><button class="secondary" data-dev59="preview">切換預覽</button><p class="dev59-muted">只預覽文字，不影響占卜中的隨機選擇。</p></div>
 <div class="dev59-panel" id="dev59-audio-section"><h4>音效相容性檢測（31 段）</h4>
 <p class="dev59-muted">顯示這台裝置實際成功解碼／可預載的音檔與格式。載入成功不保證一定聽得到，可逐檔點「試聽」確認。未就緒的音檔可以重試。</p>
 <p id="dev59-audio-status" role="status" aria-live="polite">讀取音效狀態中…</p>
 <p id="dev59-audio-format" class="dev59-audio-format"></p>
 <div class="dev59-audio-actions"><button class="secondary" data-dev59="audio-scan">檢測未就緒音檔</button><button class="secondary" data-dev59="audio-copy">複製音效診斷報告</button></div>
 <div id="dev59-audio-list" class="dev59-audio-list"></div><p id="dev59-audio-notice" class="dev59-muted" role="status"></p></div>
 <div class="dev59-panel"><h4>圖檔檢測</h4><p class="dev59-muted">檢測 63 張牌圖、10 張首頁封面、cardsign、icon、cans、function。封面與裝飾圖可選配。</p><button class="secondary" data-dev59="images">開始檢測圖檔</button><p id="dev59-image-status" role="status" aria-live="polite">尚未檢測</p><details id="dev59-image-details" hidden><summary>圖檔清單</summary><div id="dev59-image-list" class="dev59-issues"></div></details></div>
 <button class="primary" type="button" data-action="close-modal">返回遊戲</button><p class="dev59-muted">此入口僅供介面維護，不是安全驗證。</p></section>`;
 document.body.appendChild(overlay);document.body.style.overflow='hidden';
 const $=s=>overlay.querySelector(s),esc=escapeHtml;
 let busy=false,fileMode='import',previewKey='',previewIndex=0,scanRunning=false,audioScanning=false;
 const audio=window.__catAudio;
 const audioLabel=x=>x==='ready-web'?'✓ 解碼就緒（Web Audio）':x==='ready-media'?'✓ 媒體就緒（HTML Audio）':x==='loading'?'載入中':x==='unavailable'?'✕ 目前無法載入':'尚未檢測';
 const audioReason=file=>file.attempts.map(a=>{
  const base=a.url.split('/').pop();return `${base}：${[a.web,a.html].filter(Boolean).join('；')}`;
 }).join('\n');
 const renderAudio=()=>{
  if(!overlay.isConnected||!audio?.diagnostics)return;
  const d=audio.diagnostics(),missing=d.files.filter(f=>f.status==='unavailable').length;
  const pending=d.files.filter(f=>f.status==='unverified'||f.status==='loading').length;
  $('#dev59-audio-status').textContent=`已就緒 ${d.ready}/${d.total} · 無法載入 ${missing} · 未確認 ${pending} ｜音效${d.enabled?'開啟':'關閉'} · AudioContext：${d.contextState} · Session：${d.audioSessionType}`;
  $('#dev59-audio-format').textContent='格式支援參考（瀏覽器聲明，非播放保證）：'+Object.entries(d.formatHints).map(([k,v])=>`${k.toUpperCase()} ${v||'未宣告支援'}`).join('、');
  const audioList=$('#dev59-audio-list'),scroll=audioList.scrollTop;
  const openRecords=new Set([...audioList.querySelectorAll('.dev59-audio-record details[open]')].map(e=>e.closest('.dev59-audio-record')?.querySelector('code')?.textContent));
  audioList.innerHTML=d.files.map(f=>{
   const ok=f.status.startsWith('ready');const cls=ok?'cat-sound-ok':f.status==='unavailable'?'cat-sound-bad':'cat-sound-pending';
   const src=f.source?f.source.split('/').pop():'';
   const fails=!ok?audioReason(f):'';
   return `<div class="dev59-audio-record"><header><code>${esc(f.key)}</code><span class="${cls}">${esc(audioLabel(f.status))}</span></header>`+
    (src?`<p class="dev59-muted">使用：${esc(src)}</p>`:'')+
    (fails?`<details><summary>失敗紀錄（點開查看）</summary><p class="dev59-muted" style="white-space:pre-wrap">${esc(fails)}</p></details>`:'')+
    `<button type="button" class="secondary" data-dev59="audio-test" data-sound-key="${esc(f.key)}" ${ok&&d.enabled?'':'disabled'}>▶ 試聽</button></div>`;
  }).join('');
  for(const record of audioList.querySelectorAll('.dev59-audio-record'))if(openRecords.has(record.querySelector('code')?.textContent))record.querySelector('details')?.setAttribute('open','');
  audioList.scrollTop=scroll;
  overlay.querySelector('[data-dev59="audio-scan"]').disabled=audioScanning;
 };
 const audioProgressHandler=()=>renderAudio();
 window.addEventListener('cat-audio-progress',audioProgressHandler);
 const cleanupAudio=new MutationObserver(()=>{if(!overlay.isConnected){window.removeEventListener('cat-audio-progress',audioProgressHandler);cleanupAudio.disconnect()}});
 cleanupAudio.observe(document.body,{childList:true});

 const notice=(msg,kind='')=>{if(!overlay.isConnected)return;$('#dev59-notice').textContent=msg;$('#dev59-notice').dataset.kind=kind};
 const updateStatus=()=>{const t=ui58Status,source={json:'外部 JSON',local:'本機匯入',builtin:'內建預設'}[t.source]||t.source;
   const rows=[['程式版本','V5.15'],['文字來源',source],['載入狀態',t.reason||'正常'],['有效自訂欄位',`${t.accepted} / ${ui59Total}`],['使用預設欄位',String(ui59Total-t.accepted)],['無效欄位',String(t.ignored||0)],['未知欄位',String(t.unknown||0)]];
   $('#dev59-status').innerHTML=rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')};
 const showReport=r=>{const target=$('#dev59-issues');if(!r){target.textContent='尚無欄位檢查結果。';return}target.innerHTML=`<p>有效 ${r.accepted} · 缺漏 ${r.missing} · 無效 ${r.ignored} · 未知 ${r.unknown}</p>`+ (r.issues.length?r.issues.map(x=>`<div class="dev59-issue"><strong>${esc(x.type)} · ${esc(x.path)}</strong><span>${esc(x.reason)}</span></div>`).join(''):'<p>所有欄位均有效。</p>')};
 const options=()=>{const data=ui59Effective(),list=[];for(const [section,fields] of Object.entries(data))for(const [key,value] of Object.entries(fields))if(Array.isArray(value))list.push({id:JSON.stringify([section,key]),name:section+' / '+key,pool:value});return list};
 const refreshPreview=(next=false)=>{const select=$('#dev59-pool'),list=options();if(!list.some(x=>x.id===previewKey))previewKey=list[0]?.id||'';select.innerHTML=list.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}（${x.pool.length} 則）</option>`).join('');select.value=previewKey;const pool=list.find(x=>x.id===previewKey)?.pool||[];if(next&&pool.length>1)previewIndex=(previewIndex+1+randomInt(pool.length-1))%pool.length;else previewIndex=Math.min(previewIndex,Math.max(0,pool.length-1));$('#dev59-preview').textContent=pool.length?`${previewIndex+1} / ${pool.length}\n${pool[previewIndex]}`:'沒有候選文案';overlay.querySelector('[data-dev59="preview"]').disabled=pool.length<=1};
 const apply=(report,source)=>{ui59Apply(report,source);ui58ApplyPageInfo();render();previewIndex=0;updateStatus();showReport(report);refreshPreview()};
 const setBusy=v=>{busy=v;overlay.querySelectorAll('[data-dev59="reload"],[data-dev59="import"],[data-dev59="check"],[data-dev59="reset"],[data-dev59="export"]').forEach(b=>b.disabled=v)};
 $('#dev59-pool').addEventListener('change',e=>{previewKey=e.target.value;previewIndex=0;refreshPreview()});
 $('#dev59-file').addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(!f||busy)return;const mode=fileMode;setBusy(true);notice('正在讀取 '+f.name+'…');try{if(f.size>2000000)throw Error('檔案超過 2 MB 上限。');const report=ui59Parse(await f.text());if(!overlay.isConnected)return;ui59LastCheck=report;showReport(report);$('#dev59-diagnostics').open=report.issues.length>0;if(mode==='import'){if(!report.accepted)throw Error('沒有有效欄位，保留目前文案。');apply(report,'local');notice(`已匯入 ${report.accepted} 個欄位，其餘使用內建文字。`,'ok')}else notice(`檢查完畢：${report.accepted} 個有效欄位；未套用。`,report.issues.length?'warn':'ok')}catch(err){notice('未套用：'+err.message,'warn')}finally{setBusy(false)}});
 overlay.addEventListener('click',async e=>{const b=e.target.closest('[data-dev59]');if(!b)return;const action=b.dataset.dev59;
   if(action==='audio-test'){
    if(!audio?.get()?.enabled){$('#dev59-audio-notice').textContent='請先在偏好設定開啟音效，再逐檔試聽。';return}
    audio.testFile(b.dataset.soundKey);$('#dev59-audio-notice').textContent='已要求試聽 '+b.dataset.soundKey+'；請用耳朵確認是否真的有聲音。';return;
   }
   if(action==='audio-copy'){
    const d=audio?.diagnostics();if(!d)return;
    const report=[`挪威貓貓音效診斷（${new Date().toLocaleString()}）`,navigator.userAgent,`已就緒 ${d.ready}/${d.total} · AudioContext ${d.contextState} · Session ${d.audioSessionType}`, ...d.files.map(f=>`${f.key}: ${audioLabel(f.status)}${f.source?' / '+f.source:''}${f.attempts.length?' / '+audioReason(f).replaceAll('\n',' | '):''}`)].join('\n');
    try{await navigator.clipboard.writeText(report);$('#dev59-audio-notice').textContent='診斷報告已複製，可傳給開發者。'}catch(_){$('#dev59-audio-notice').textContent='瀏覽器不允許複製；可截圖上方清單。'}return;
   }
   if(action==='audio-scan'){
    if(audioScanning||!audio?.diagnose)return;audioScanning=true;renderAudio();$('#dev59-audio-notice').textContent='正在使用這台裝置檢測尚未就緒的音效，沒有自動播放。';
    try{await audio.diagnose();if(overlay.isConnected)$('#dev59-audio-notice').textContent='檢測結束。成功載入的項目可點「試聽」確認音量。'}
    catch(err){if(overlay.isConnected)$('#dev59-audio-notice').textContent='檢測未完成：'+String(err?.message||err)}
    finally{audioScanning=false;renderAudio()}return;
   }
   if(action==='preview'){refreshPreview(true);return}
   if(action==='images'){if(scanRunning)return;scanRunning=true;b.disabled=true;$('#dev59-image-details').hidden=true;$('#dev59-image-list').textContent='';try{await ui59ImageScan(overlay,$)}finally{scanRunning=false;b.disabled=false}return}
   if(busy)return;
   if(action==='import'||action==='check'){fileMode=action;$('#dev59-file').click();return}
   if(action==='export'){const blob=new Blob([JSON.stringify(ui59Effective(),null,2)+'\n'],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ui_text.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);notice('已送出匯出下載。','ok');return}
   if(action==='reset'){if(!window.confirm('還原內建預設文字？不會修改磁碟上的 JSON 檔案。'))return;const report={active:Object.create(null),accepted:0,ignored:0,missing:ui59Total,unknown:0,issues:[]};apply(report,'builtin');ui58Status.reason='手動還原';ui59LastCheck=null;updateStatus();showReport(null);notice('已還原內建文字；未修改外部檔案。','ok');return}
   if(action==='reload'){setBusy(true);notice('正在重新讀取 ui_text.json…');try{const report=await ui59Fetch();if(!overlay.isConnected)return;ui59LastCheck=report;showReport(report);$('#dev59-diagnostics').open=report.issues.length>0;if(!report.accepted)throw Error('沒有有效欄位，保留目前文案。');apply(report,'json');notice(`已重新載入 ${report.accepted} 個欄位。`,'ok')}catch(err){notice('讀取失敗，保留目前文案：'+err.message,'warn')}finally{setBusy(false)}}
 });
 updateStatus();showReport(ui59LastCheck);refreshPreview();renderAudio();overlay.querySelector('.modal-close').focus({preventScroll:true});
}
function ui59Probe(name,extensions){return new Promise(resolve=>{let i=0,done=false,img;const finish=(status,src='')=>{if(done)return;done=true;clearTimeout(timer);if(img){img.onload=null;img.onerror=null}resolve({name,status,src})};const timer=setTimeout(()=>finish('timeout'),3500);const next=()=>{if(done)return;if(i===extensions.length){finish('missing');return}const src=name+'.'+extensions[i++];img=new Image();img.onload=()=>finish('found',src);img.onerror=next;img.src=src};next()})}
async function ui59ImageScan(overlay,$){
 const jobs=[...cards.map(c=>({name:'card'+num(c.id),ext:imageExtensions,required:true})),...mainCoverNames.map(name=>({name,ext:imageExtensions,required:false})),{name:'cardsign',ext:imageExtensions,required:false},...['icon','cans','function'].map(name=>({name,ext:custom57Extensions,required:false}))];
 const results=new Array(jobs.length);let cursor=0,finished=0;const status=$('#dev59-image-status');status.textContent=`檢測中 0 / ${jobs.length}`;
 async function worker(){while(overlay.isConnected&&cursor<jobs.length){const i=cursor++,j=jobs[i];results[i]={...await ui59Probe(j.name,j.ext),required:j.required};finished++;if(overlay.isConnected)status.textContent=`檢測中 ${finished} / ${jobs.length}`}}
 await Promise.all(Array.from({length:6},worker));if(!overlay.isConnected)return;
 const count=key=>results.filter(x=>x.status===key).length;status.textContent=`找到 ${count('found')} · 未找到 ${count('missing')} · 逾時未確認 ${count('timeout')}（共 ${jobs.length} 項）`;
 $('#dev59-image-list').innerHTML=results.map(x=>`<div class="dev59-issue"><strong>${escapeHtml(x.name)}${x.required?'':'（選配）'}</strong><span>${escapeHtml(x.status==='found'?'✓ '+x.src:x.status==='timeout'?'逾時，未能確認':'未找到可載入的支援圖檔')}</span></div>`).join('');$('#dev59-image-details').hidden=false;$('#dev59-image-details').open=true;
}

/* V5.14：畫面一開始立即出現原有貓掌過場；圖片與 JSON 並行預載。
 * 最短 420ms，最長目標 2400ms，圖片失敗或等待過久不阻塞首頁。 */
const welcome14Started=performance.now();
let welcome14Layer=null,welcome14ExitCause='waiting';
function welcome14Mount(){
 const layer=document.createElement('div');layer.className='dream-transition welcome14-layer is-visible';
 layer.setAttribute('role','status');layer.setAttribute('aria-live','polite');
 layer.setAttribute('aria-label','貓貓正在準備首頁');
 layer.innerHTML=`<div class="dream-center"><div class="dream-orbit"><div class="dream-paw">${pawMarkup}</div><span class="dream-star a">✦</span><span class="dream-star b">✧</span></div><div class="dream-label" id="welcome14-title">${escapeHtml(ui58Text('首頁迎賓','主訊息'))}</div><div class="dream-note" id="welcome14-note">${escapeHtml(ui58Text('首頁迎賓','副訊息'))}</div><div class="dream-dots" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
 document.body.appendChild(layer);welcome14Layer=layer;
}
function welcome14RefreshText(){
 if(!welcome14Layer?.isConnected)return;
 const title=welcome14Layer.querySelector('#welcome14-title'),note=welcome14Layer.querySelector('#welcome14-note');
 if(title)title.textContent=ui58Text('首頁迎賓','主訊息');
 if(note)note.textContent=ui58Text('首頁迎賓','副訊息');
}
function welcome14Dismiss(){
 const layer=welcome14Layer;if(!layer)return;
 layer.classList.add('is-leaving');layer.classList.remove('is-visible');
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){layer.remove();welcome14Layer=null;return}
 setTimeout(()=>{layer.remove();if(welcome14Layer===layer)welcome14Layer=null},330);
}
function welcome14Delay(ms){return new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)))}
welcome14Mount();
resetHomeCover();
const ui58Ready=(async()=>{
 try{await ui58Load()}catch(e){/* ui58Load itself restores defaults on failure. */}
 ui58ApplyPageInfo();welcome14RefreshText();
 const remaining=Math.max(0,1250-(performance.now()-welcome14Started));
 const outcome=await Promise.race([welcome14CoverPromise.then(src=>src?'image':'fallback'),welcome14Delay(remaining).then(()=> 'timeout')]);
 welcome14ExitCause=outcome;
 try{render()}finally{
  const minWait=Math.max(0,260-(performance.now()-welcome14Started));
  if(minWait)await welcome14Delay(minWait);
  welcome14Dismiss();
 }
})();
// Intentionally exposed only for local QA; no network or analytics.
window.__catOracleQA={homeFunctionToggle,homeFunctionDrawer,homeFunctionFeature,welcome14Status:()=>({reason:welcome14ExitCause,elapsedMs:Math.round(performance.now()-welcome14Started),coverSrc:welcome14CoverSrc,layerVisible:!!welcome14Layer?.isConnected}),welcome14CoverReady:()=>welcome14CoverPromise,greet12State,greet12Period,greet12TimeText,greet12HomeHtml,greet12CheckTime,scope510Alt,scope510Subjects,scope510MoneyHints,ui59Analyze,ui59Effective,ui58Ready,ui58Status:()=>({...ui58Status}),ui58Text,ui58H,ui58Defaults,ui56Bank,ui56Text,ui56NewRound,ui56Label,len50Cards,len50ById,secret50,deck50,deep50Start,deep50Select,deep50Decline,deep50Finish,deep50Reading,deep50InviteView,deep50PickView,readingRoles,habit49MoodClass,habit49Variants,habit49WhisperModes,habit49Class,habit49Select,habit49WhisperFit,contextual46Arc,contextual46ArcText,arc46Names,whisperDigest,whisperClose,whisper44Bank,whisper44Rank,whisper44Weights,whisper44History,whisper44Remember,feline40Reading,contextual45Body,contextual45Text,contextual45Line,contextual48Titles,contextual48Openings,contextual48Title,contextual48Opening,catMoodBank,catPlan,guide38Bank,guide38Groups,guide38First,guide38Second,guide38Third,guide38ThirdPool,guide38History,guide38HistoryKey,guide38ResetHistory,guideBack,reveal,guardHistory,guardHistoryKey,guardDirection,guardCommit,catNarratives,currentReading,arcEnergy,arcEnergyNames,arcClassify,analyzeArc,oneCardReading,dreamTransition,dreamTransitionBusy:()=>dreamTransitionBusy,lastTransitionDuration:()=>lastDreamDuration,lastPrefetchIds:()=>lastPrefetchIds.slice(),initScatterDeck,scatterConfig,selectedCount,nextSelectionSlot,invokeWind,windToolbar,pick,unpick,prefetchCardArt,cards,topics,focusOptions,focusFor,state,taipeiAtlasCode,atlasView,start,backFromAtlas,relation,analyzeThree,makeGuides,makeStory,analyzeFive,makeGuidesFive,fiveQuestionThree,fiveClosingAdvice,fiveStory,guideAdvance,guideExtra,guideAnswer,readingText,journalView,journalPanel,updateJournal,openJournalGate,secretAtlasTap,openAtlasGate,enterAtlas,moodToday,moodTaipeiISO,moodHasToday,moodValidate};

