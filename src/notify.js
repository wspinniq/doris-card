/* V5.17.7 | preserved original feature implementation. */

/* Visual hints only. Source-of-truth stays in the mailbox and star IndexedDB stores. */
window.__catNotify=(()=>{
 const flags={mail:false,stars:false};
 function draw(){
  const wrap=document.getElementById('home-function-wrap');if(!wrap)return;
  const toggle=wrap.querySelector('#home-function-toggle');
  const any=flags.mail;
  if(toggle){
   toggle.classList.toggle('catnotify-active',any);
   const kinds=[flags.mail?'貓咪有封信':null].filter(Boolean);
   toggle.title=any?`有新消息：${kinds.join('、')}`:'開啟功能選單';
  }
  for(const feature of ['mailbox','stars']){
   const el=wrap.querySelector(`[data-feature="${feature}"]`);if(!el)continue;
   const active=feature==='mailbox'&&flags.mail;
   let dot=el.querySelector('.catnotify-dot');
   if(active&&!dot){dot=document.createElement('span');dot.className='catnotify-dot';dot.setAttribute('aria-hidden','true');el.append(dot)}
   else if(!active&&dot)dot.remove();
   el.setAttribute('aria-label',el.textContent.trim()+(active?'，有新消息':''));
  }
 }
 return {setMail:n=>{flags.mail=Number(n)>0;draw()},setStars:n=>{flags.stars=Number(n)>0;draw()},draw,status:()=>({...flags})};
})();
