/* Norwegian Cat Oracle | PWA V5.17.8
 * Player-initiated installation only. No intrusive install banners.
 * Reads no personal data; preserves every existing game script and save.
 */
(()=>{
 'use strict';
 const INSTALLED=()=>{
   try{return installedThisSession||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(_){return installedThisSession;}
 };
 const IOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const ANDROID=()=>/Android/i.test(navigator.userAgent);
 const htmlSafe=t=>String(t).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 let deferred=null,dialog=null,lastFocus=null,updateTimer=0,installedThisSession=false;
 const t=(key,zh)=>window.__catI18n?.t?.('pwa',key,zh)||zh;
 const READY=()=>document.readyState==='loading'?new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true})):Promise.resolve();
 function close(){
   if(!dialog)return;
   dialog.hidden=true;document.removeEventListener('keydown',escapeHandler,true);
   try{lastFocus?.focus({preventScroll:true})}catch(_){}
 }
 function escapeHandler(event){if(event.key==='Escape'&&dialog&&!dialog.hidden){event.preventDefault();close()}}
 function setupDialog(){
   if(dialog)return dialog;
   dialog=document.createElement('div');dialog.id='cat-pwa-overlay';dialog.hidden=true;
   dialog.innerHTML=`<div class="cat-pwa-dialog" role="dialog" aria-modal="true" aria-labelledby="cat-pwa-heading"><button class="cat-pwa-close" type="button" aria-label="${htmlSafe(t('close','關閉'))}">×</button><div class="cat-pwa-header"><img class="cat-pwa-icon" src="./assets/icons/icon-192.png" alt=""><div><h2 id="cat-pwa-heading">${htmlSafe(t('heading','把挪威貓貓帶回桌面'))}</h2><p class="cat-pwa-desc">${htmlSafe(t('description','有需要時，輕輕點一下就能找到本喵。'))}</p></div></div><div id="cat-pwa-instructions"></div><section class="cat-pwa-offline"><p class="cat-pwa-offline-note" role="status"></p><div class="cat-pwa-offline-track"><div class="cat-pwa-offline-fill"></div></div><button class="cat-pwa-offline-button" type="button"></button></section><p class="cat-pwa-tip">${htmlSafe(t('tip','貓貓提醒：若曾在 Safari 或其他瀏覽器留下心情罐頭與來信，桌面版可能使用獨立的本機收藏空間。請先從原本遊戲匯出「完整收藏備份」，再到桌面版匯入。'))}</p><p id="cat-pwa-status" class="cat-pwa-status" role="status" aria-live="polite"></p><button class="cat-pwa-primary" id="cat-pwa-action" type="button">${htmlSafe(t('ok','知道了'))}</button></div>`;
   document.body.appendChild(dialog);
   dialog.querySelector('.cat-pwa-close').addEventListener('click',close);
   dialog.querySelector('.cat-pwa-offline-button').addEventListener('click',()=>window.CatLoading?.prepareOffline?.());
   updateOfflineProgress();
   dialog.addEventListener('pointerdown',e=>{if(e.target===dialog)close()});
   return dialog;
 }
 function updateOfflineProgress(){
   if(!dialog)return;
   const state=window.CatLoading?.state?.()||{};const o=state.offline||{},shell=state.shell||{};
   const msg=dialog.querySelector('.cat-pwa-offline-note'),button=dialog.querySelector('.cat-pwa-offline-button'),fill=dialog.querySelector('.cat-pwa-offline-fill');
   if(!msg||!button||!fill)return;
   const status=o.active||o.total?o:shell.active?shell:null;
   const label=o.active||o.total?t('offlinePack','離線卡牌準備'):t('shellPack','離線核心準備');
   msg.textContent=status&&status.total?`${label}：${status.done}/${status.total}${status.failed?' · '+status.failed+' '+t('failed','個檔案未成功'):''}`:t('installProgressInfo','可另外準備離線卡牌；這不是手機系統安裝百分比。');
   fill.style.width=status?.total?(status.done/status.total*100)+'%':'0%';
   button.disabled=!!o.active;button.textContent=o.active?t('offlineBusy','下載中…'):t('offlineButton','準備離線卡牌');
 }
 function chooseInstructions(){
   if(INSTALLED())return {steps:[t('step.installed','桌面入口已經啟用，現在就可以用這個圖示找貓貓。')],action:t('done','完成'),canPrompt:false};
   if(location.protocol==='file:')return {steps:[t('step.local1','這個預覽是以本機 HTML 開啟的。'),t('step.local2','請先上傳 index.html、manifest.webmanifest、pwa-install.js、pwa-install.css、sw.js 與 assets/icons 到 GitHub Pages。'),t('step.local3','用手機開啟正式 HTTPS 網址，再由遊戲內選擇「加入主畫面」。')],action:t('ok','知道了'),canPrompt:false};
   if(IOS())return {steps:[t('step.ios1','請使用 iPhone／iPad 的 Safari 開啟遊戲網址。'),t('step.ios2','點 Safari 的分享按鈕（方框向上箭頭），找到「加入主畫面」。'),t('step.ios3','可依裝置版本選擇「作為網頁 App 開啟」，再點「加入」。')],action:t('ok','知道了'),canPrompt:false};
   if(ANDROID()&&deferred)return {steps:[t('step.androidPrompt1','點擊下方「安裝到主畫面」。'),t('step.androidPrompt2','在 Android 的系統確認視窗中選擇「安裝」或「新增」。')],action:t('installHome','安裝到主畫面'),canPrompt:true};
   if(ANDROID())return {steps:[t('step.android1','在手機 Chrome 中開啟這個遊戲頁面。'),t('step.android2','點右上角「⋮」瀏覽器選單。'),t('step.android3','選擇「安裝應用程式」或「新增至主畫面」，依畫面完成。')],action:t('ok','知道了'),canPrompt:false};
   if(deferred)return {steps:[t('step.desktop','按下方按鈕，開啟瀏覽器的安裝確認視窗。')],action:t('installCat','安裝挪威貓貓'),canPrompt:true};
   return {steps:[t('step.other1','在 Chrome、Edge 或 Safari 的瀏覽器選單中找「安裝應用程式／加入主畫面」。'),t('step.other2','如果你是在 LINE、Facebook 等內建瀏覽器，請先使用手機的 Chrome 或 Safari 開啟遊戲網址。')],action:t('ok','知道了'),canPrompt:false};
 }
 function open(){
   if(INSTALLED())return;
   lastFocus=document.activeElement;
   const d=setupDialog(),chosen=chooseInstructions(),box=d.querySelector('#cat-pwa-instructions');
   box.innerHTML='<ol class="cat-pwa-steps">'+chosen.steps.map(v=>'<li>'+htmlSafe(v)+'</li>').join('')+'</ol>';
   d.querySelector('#cat-pwa-status').textContent='';
   const action=d.querySelector('#cat-pwa-action');action.textContent=chosen.action;
   action.onclick=async()=>{
     if(!chosen.canPrompt){close();return;}
     const event=deferred;deferred=null;action.disabled=true;
     if(!event){d.querySelector('#cat-pwa-status').textContent=t('noPrompt','此時尚無系統安裝提示，請使用瀏覽器選單加入主畫面。');action.disabled=false;action.textContent=t('done','完成');action.onclick=close;return;}
     try{
       await event.prompt();
       const choice=await event.userChoice;
       d.querySelector('#cat-pwa-status').textContent=choice?.outcome==='accepted'?t('accepted','已接受安裝，請依照系統提示完成。'):t('declined','這次沒有安裝，需要時仍可以從瀏覽器選單加入。');
       action.textContent=t('done','完成');action.disabled=false;action.onclick=close;
     }catch(err){
       d.querySelector('#cat-pwa-status').textContent=t('promptFailed','無法開啟系統安裝提示，請使用瀏覽器選單加入主畫面。');
       action.textContent=t('done','完成');action.disabled=false;action.onclick=close;
     }
   };
   updateOfflineProgress();d.hidden=false;document.addEventListener('keydown',escapeHandler,true);d.querySelector('.cat-pwa-close').focus({preventScroll:true});
 }
 function installMenu(){
   if(INSTALLED())return;
   const menu=document.getElementById('home-function-menu');
   if(!menu||menu.querySelector('#cat-pwa-install-menu'))return;
   const button=document.createElement('button');button.type='button';button.id='cat-pwa-install-menu';button.className='function-menu-item';
   // No data-action attribute: otherwise the original game's delegated handler could misinterpret this click.
   button.innerHTML='<span class="function-menu-symbol" aria-hidden="true">⌂</span><span>'+htmlSafe(t('menu','加入手機主畫面'))+'</span>';
   button.addEventListener('click',event=>{event.stopPropagation();menu.hidden=true;const toggle=document.getElementById('home-function-toggle');if(toggle)toggle.setAttribute('aria-expanded','false');open();});
   menu.appendChild(button);
 }
 function installSettings(){
   if(INSTALLED())return;
   const prefs=document.querySelector('.catprefs');
   if(!prefs||prefs.querySelector('#cat-pwa-install-setting'))return;
   const section=document.createElement('section');section.id='cat-pwa-install-setting';
   section.innerHTML='<h3>'+htmlSafe(t('settingsTitle','手機桌面捷徑'))+'</h3><p>'+htmlSafe(t('settingsDescription','想找貓貓時，只要輕點手機主畫面的圖示就能回來。不安裝也完全不影響使用。'))+'</p><button type="button" id="cat-pwa-setting-button">'+htmlSafe(t('settingsButton','⌂ 加入手機主畫面'))+'</button>';
   section.querySelector('button').addEventListener('click',event=>{event.stopPropagation();open()});
   prefs.appendChild(section);
 }
 function updateLocalizedUI(){
  const m=document.querySelector('#cat-pwa-install-menu span:last-child');
  if(m)m.textContent=t('menu','加入手機主畫面');
  const pane=document.querySelector('#cat-pwa-install-setting');
  if(pane){const h=pane.querySelector('h3'),p=pane.querySelector('p'),b=pane.querySelector('button');
   if(h)h.textContent=t('settingsTitle','手機桌面捷徑');
   if(p)p.textContent=t('settingsDescription','想找貓貓時，只要輕點手機主畫面的圖示就能回來。不安裝也完全不影響使用。');
   if(b)b.textContent=t('settingsButton','⌂ 加入手機主畫面');
  }
  if(dialog){
   updateOfflineProgress();
   const h=dialog.querySelector('#cat-pwa-heading'),desc=dialog.querySelector('.cat-pwa-desc'),tip=dialog.querySelector('.cat-pwa-tip'),close=dialog.querySelector('.cat-pwa-close');
   if(h)h.textContent=t('heading','把挪威貓貓帶回桌面');
   if(desc)desc.textContent=t('description','有需要時，輕輕點一下就能找到本喵。');
   if(tip)tip.textContent=t('tip','貓貓提醒：若曾在 Safari 或其他瀏覽器留下心情罐頭與來信，桌面版可能使用獨立的本機收藏空間。請先從原本遊戲匯出「完整收藏備份」，再到桌面版匯入。');
   if(close)close.setAttribute('aria-label',t('close','關閉'));
   if(!dialog.hidden){
    const chosen=chooseInstructions();
    const instructions=dialog.querySelector('#cat-pwa-instructions');
    if(instructions)instructions.innerHTML='<ol class="cat-pwa-steps">'+chosen.steps.map(v=>'<li>'+htmlSafe(v)+'</li>').join('')+'</ol>';
    const action=dialog.querySelector('#cat-pwa-action');
    if(action&&!action.disabled)action.textContent=chosen.action;
   }
  }
 }
 function inject(){if(INSTALLED()){document.getElementById('cat-pwa-install-menu')?.remove();document.getElementById('cat-pwa-install-setting')?.remove();return;}installMenu();installSettings()}
 function scheduleInject(){if(updateTimer)return;updateTimer=requestAnimationFrame(()=>{updateTimer=0;inject()})}
 // Capture before app state is rendered so the installation prompt remains available on Android.
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;});
 window.addEventListener('appinstalled',()=>{installedThisSession=true;deferred=null;close();inject();});
 READY().then(()=>{
   inject();updateLocalizedUI();
   const observer=new MutationObserver(()=>scheduleInject());
   // Observe when the app replaces its menu/settings markup, not the entire document body.
   const app=document.getElementById('app');if(app)observer.observe(app,{childList:true,subtree:true});
   window.addEventListener('pageshow',scheduleInject);
   document.addEventListener('cat-offline-progress',updateOfflineProgress);
   document.addEventListener('cat-language-changed',()=>{inject();updateLocalizedUI()});
   document.addEventListener('cat-i18n-resources-ready',()=>{inject();updateLocalizedUI()});
   if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
     // Do not compete with the first screen: start installing the offline shell
     // after the essential game content is interactive. A failed boot still retries.
     let scheduled=false;
     const register=()=>{
       if(scheduled)return;scheduled=true;
       navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async()=>{
         const registration=await navigator.serviceWorker.ready;
         const target=navigator.serviceWorker.controller||registration.active;
         if(target){
          const lang=window.__catI18n?.current||document.documentElement.lang||'zh-TW';
          target.postMessage({type:'CAT_PREPARE_LANGUAGE',language:lang});
         }
       }).catch(error=>console.warn('[Cat PWA] registration or language preparation',error));
     };
     if(document.documentElement.dataset.catContentReady==='true')setTimeout(register,1000);
     else document.addEventListener('cat-content-ready',()=>setTimeout(register,1000),{once:true});
     // In case of missing core data, an existing user still needs SW recovery.
     setTimeout(register,10000);
   }
 });
 window.CatPWA={open,installed:INSTALLED};
})();
