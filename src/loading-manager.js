/* V5.17.8.16 | Real resource-progress counters; never show guessed percent for OS PWA install. */
(()=>{
 'use strict';
 const VERSION='V5.17.8.16';
 const phrase={
  'zh-TW':{start:'貓貓正在整理小行囊…',done:'準備好了，去看看今天的故事吧。',failed:'部分資料尚未準備好，請重試。',offline:'準備離線卡牌',offlineLabel:'離線資源',retry:'重新準備',busy:'正在準備…',noWorker:'此瀏覽器尚無法準備離線資源',note:'離線下載不包含手機系統安裝進度；可以照常遊玩。'},
  en:{start:'The cat is packing a little bag…',done:'Ready for a little story.',failed:'Some files could not be loaded. Please retry.',offline:'Prepare offline cards',offlineLabel:'Offline resources',retry:'Try again',busy:'Preparing…',noWorker:'Offline preparation is unavailable here.',note:'This is download progress, not OS installation progress. You can keep playing.'},
  ja:{start:'にゃんこが小さな荷物を準備中…',done:'準備ができたよ。',failed:'一部のデータを読み込めなかったよ。再試行してね。',offline:'オフラインカードを準備',offlineLabel:'オフライン素材',retry:'再試行',busy:'準備中…',noWorker:'この環境ではオフライン準備ができません。',note:'端末のインストール進捗とは別です。遊びながら準備できます。'},
  ko:{start:'냥이가 작은 짐을 챙기고 있어요…',done:'준비됐어요. 오늘의 이야기를 만나 보세요.',failed:'일부 자료를 불러오지 못했어요. 다시 시도해 주세요.',offline:'오프라인 카드 준비하기',offlineLabel:'오프라인 자료',retry:'다시 시도',busy:'준비 중…',noWorker:'이 환경에서는 오프라인 준비를 할 수 없어요.',note:'휴대전화 설치 진행률이 아닌 다운로드 진행률이에요. 계속 플레이할 수 있어요.'}
 };
 const state={startup:{done:0,total:0,failed:0,active:true},offline:{done:0,total:0,failed:0,active:false},shell:{done:0,total:0,failed:0,active:false},languagePack:{done:0,total:0,failed:0,active:false},locale:{done:0,total:0,failed:0,active:false},firstInteractive:0,started:performance.now(),problems:[]};
 const current=()=>window.__catI18n?.current||document.documentElement.lang||'zh-TW';
 const t=key=>(phrase[current()]||phrase['zh-TW'])[key];
 const htmlSafe=s=>String(s).replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
 let banner,settingsBox;
 function display(){
  if(!document.body)return;
  if(!banner){
   banner=document.createElement('div');banner.id='cat-startup-progress';banner.setAttribute('role','status');banner.setAttribute('aria-live','polite');
   banner.innerHTML='<span class="cat-load-label"></span><div class="cat-load-track"><div class="cat-load-fill"></div></div><span class="cat-load-count"></span>';
   document.body.append(banner);
  }
  const b=state.startup.active?state.startup:state.locale;
  banner.hidden=(!state.startup.active&&!state.locale.active)||(b.total===0);
  if(!banner.hidden){
   banner.querySelector('.cat-load-label').textContent=b.failed?t('failed'):t('start');
   banner.querySelector('.cat-load-count').textContent=`${b.done}/${b.total}`;
   banner.querySelector('.cat-load-fill').style.width=(b.total?(b.done/b.total*100):0)+'%';
  }
  if(settingsBox?.isConnected){
   const o=state.offline;
   settingsBox.querySelector('.cat-offline-label').textContent=t('offlineLabel')+(o.total?` · ${o.done}/${o.total}`:'');
   settingsBox.querySelector('.cat-offline-count').textContent=o.failed?`${t('failed')} (${o.failed})`:o.active?t('busy'):(o.total&&o.done===o.total?t('done'):t('note'));
   settingsBox.querySelector('.cat-offline-fill').style.width=(o.total?(o.done/o.total*100):0)+'%';
   const btn=settingsBox.querySelector('.cat-offline-button');btn.disabled=o.active;btn.textContent=o.failed?t('retry'):t('offline');
  }
 }
 function track(p,label){
  const category=state.startup.active?'startup':'locale';const q=state[category];
  if(category==='locale'&&!q.active){q.done=0;q.total=0;q.failed=0}q.active=true;q.total++;display();
  const finish=()=>{q.done++;if(category==='locale'&&q.done>=q.total){q.active=false}display()};
  return Promise.resolve(p).then(value=>{finish();return value},error=>{
   q.failed++;state.problems.push({label,message:String(error?.message||error)});finish();throw error;
  });
 }
 function interactive(){state.firstInteractive=Math.round(performance.now()-state.started);state.startup.active=false;display();
  document.dispatchEvent(new CustomEvent('cat-startup-interactive',{detail:{elapsedMs:state.firstInteractive,requests:state.startup.total}}));
 }
 function offlineStatus(data){
  if(!data||data.type!=='CAT_OFFLINE_PROGRESS')return;
  const target=data.stage==='shell'?'shell':data.stage==='language'?'languagePack':'offline';
  state[target]={done:data.done||0,total:data.total||0,failed:data.failed||0,active:!data.finished};
  display();document.dispatchEvent(new CustomEvent('cat-offline-progress',{detail:{stage:target,...state[target]}}));
 }
 async function prepareOffline(){
  if(state.offline.active)return false;
  if(!('serviceWorker' in navigator))return false;
  try{
   const registration=await navigator.serviceWorker.ready;
   const target=navigator.serviceWorker.controller||registration.active;
   if(!target)return false;
   state.offline={done:0,total:0,failed:0,active:true};display();document.dispatchEvent(new CustomEvent('cat-offline-progress',{detail:{stage:'offline',...state.offline}}));
   target.postMessage({type:'CAT_PREPARE_OFFLINE',language:current()});
   return true;
  }catch(error){state.offline={done:0,total:0,failed:1,active:false};display();console.warn('[Cat Loading] offline',error);return false}
 }
 function updateSettings(){
  const root=document.querySelector('.catprefs');if(!root||root.querySelector('#cat-offline-resources'))return;
  settingsBox=document.createElement('section');settingsBox.id='cat-offline-resources';
  settingsBox.innerHTML='<h3 class="cat-offline-heading"></h3><p class="cat-offline-note"></p><div class="cat-offline-label"></div><div class="cat-load-track"><div class="cat-load-fill cat-offline-fill"></div></div><p class="cat-offline-count" aria-live="polite"></p><button type="button" class="secondary cat-offline-button"></button>';
  settingsBox.querySelector('.cat-offline-button').addEventListener('click',()=>{prepareOffline().then(ok=>{if(!ok)settingsBox.querySelector('.cat-offline-count').textContent=t('noWorker')})});
  root.append(settingsBox);settingsBox.querySelector('.cat-offline-heading').textContent=t('offlineLabel');settingsBox.querySelector('.cat-offline-note').textContent=t('note');display();
 }
 const css=document.createElement('style');css.textContent=`#cat-startup-progress{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:149;min-width:min(310px,90vw);max-width:90vw;pointer-events:none;border:1px solid #a8957455;background:#1e3145ee;color:#f0e6d4;box-shadow:0 7px 26px #0005;padding:10px 14px;border-radius:12px;text-align:center;font-size:12px}#cat-startup-progress[hidden]{display:none}.cat-load-track{height:6px;background:#a6a8a635;border-radius:99px;overflow:hidden;margin:8px 0 4px}.cat-load-fill{height:100%;background:#a9c4ab;transition:width .15s linear;width:0}.cat-load-count{color:#dfd5c5;font-variant-numeric:tabular-nums}#cat-offline-resources{margin-top:22px;padding:16px;border-radius:14px;border:1px solid #9e917d70}#cat-offline-resources .cat-offline-note,.cat-offline-count{font-size:12px;line-height:1.65;color:var(--sub,#beb8b2)}#cat-offline-resources .cat-offline-label{font-size:12px;font-variant-numeric:tabular-nums}#cat-offline-resources button{margin-top:10px;min-height:40px}`;
 document.head.append(css);
 navigator.serviceWorker?.addEventListener?.('message',event=>offlineStatus(event.data));
 document.addEventListener('cat-language-changed',()=>{if(settingsBox?.isConnected){settingsBox.querySelector('.cat-offline-heading').textContent=t('offlineLabel');settingsBox.querySelector('.cat-offline-note').textContent=t('note')}display()});
 document.addEventListener('cat-content-ready',()=>{updateSettings();new MutationObserver(()=>updateSettings()).observe(document.getElementById('app')||document.body,{childList:true,subtree:true})});
 window.CatLoading={track,interactive,prepareOffline,refresh:display,state:()=>JSON.parse(JSON.stringify(state)),version:VERSION};
})();
