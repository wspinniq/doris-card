/* Deterministic DOM locale switch QA without a browser/network. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..')+'/';
const textEl={closest:()=>false};const letterEl={closest:sel=>sel.includes('[data-user-content]')};
const textNode={parentElement:textEl,nodeValue:'心情罐頭'};
const userNode={parentElement:letterEl,nodeValue:'使用者の日記・中文也好'};
const attrEl={hasAttribute:a=>a==='title',getAttribute:()=>attrEl.title,setAttribute:(a,v)=>attrEl.title=v,matches:()=>false,title:'心情罐頭'};
const rootElement={querySelectorAll:()=>[attrEl]};
const document={baseURI:'https://cat.local/',documentElement:{lang:'zh-TW'},head:{append(){}},body:null,
 querySelector(){return null},querySelectorAll(){return []},addEventListener(){},dispatchEvent(){},
 createElement(){return {id:'',textContent:'',style:{},setAttribute(){}}},
 createTreeWalker:()=>{let next=0;const nodes=[textNode,userNode];return{nextNode(){return nodes[next++]||null}}},
 activeElement:null};
const fetch=async url=>{
 const rel=new URL(url).pathname.slice(1),v=JSON.parse(fs.readFileSync(path.join(root,rel),'utf8'));
 // Remove a single English translation to prove stale Japanese text is reset on misses.
 if(rel==='locales/en/common.json')delete v.entries['心情罐頭'];
 return {ok:true,status:200,json:async()=>v};
};
const c={document,navigator:{language:'ja-JP'},location:{href:'https://cat.local/?lang=ja',protocol:'https:'},localStorage:{getItem:()=>'',setItem(){}},URL,fetch,AbortController,setTimeout,clearTimeout,MutationObserver:undefined,NodeFilter:{SHOW_TEXT:4},console,CustomEvent:class{constructor(n,o){this.type=n;this.detail=o?.detail}}};
c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(root+'locales/i18n.js','utf8'),c);
(async()=>{
 const api=c.window.__catI18n;await api.ready;
 assert.equal(api.current,'ja');
 api.translateDOM(rootElement);
 assert.equal(textNode.nodeValue,'きもちの缶づめ');
 assert.equal(attrEl.title,'きもちの缶づめ');
 assert.equal(userNode.nodeValue,'使用者の日記・中文也好');
 api.set('en');api.translateDOM(rootElement);
 assert.equal(textNode.nodeValue,'心情罐頭','must restore source instead of retaining Japanese');
 assert.equal(attrEl.title,'心情罐頭');
 api.set('zh-TW');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'心情罐頭');
 api.set('ja');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'きもちの缶づめ');
 const key='daily:life-3day-002:A';const jaLetter=api.lookupMail(key,'ja');assert(jaLetter?.body.length>20);
 const source={templateKey:key,title:'中文標題',body:'中文原文',readAt:'2026-12-06T12:00:00.000Z',translations:{'zh-TW':{title:'中文標題',body:'中文原文'}}};
 assert.equal(api.letter(source).title,jaLetter.title);assert.equal(source.readAt,'2026-12-06T12:00:00.000Z');
 api.set('en');assert.notEqual(api.letter(source).title,'中文標題');
 api.set('zh-TW');assert.equal(api.letter(source).title,'中文標題');
 console.log('PASS Japanese DOM fallback, editor privacy, language switching, saved mail metadata');
})().catch(e=>{console.error(e);process.exit(1)});
