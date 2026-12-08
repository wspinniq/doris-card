const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..')+'/';
const storage=new Map();
let head={append(){}};let listeners={};
class CustomEvent{constructor(name,options){this.type=name;this.detail=options?.detail}}
const document={baseURI:'https://cat.local/',readyState:'complete',documentElement:{lang:'zh-TW'},head,body:null,
 querySelector(){return null},querySelectorAll(){return []},getElementById(){return null},addEventListener(k,fn){listeners[k]=fn},
 dispatchEvent(event){if(listeners[event.type])listeners[event.type](event)},
 createElement(tag){return {id:'',textContent:'',style:{},setAttribute(){}}},
 activeElement:null,createTreeWalker(){return {nextNode(){return null}}},
};
const fetch=async(url)=>{let p=new URL(url).pathname.replace(/^\//,'');return {ok:fs.existsSync(path.join(root,p)),json:async()=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8')),status:200}};
const c={window:{},document,navigator:{language:'ja-JP'},location:{href:'https://cat.local/?lang=ja',protocol:'https:'},localStorage:{getItem:k=>storage.get(k)||'',setItem:(k,v)=>storage.set(k,v)},fetch,AbortController,setTimeout,clearTimeout,URL,CustomEvent,NodeFilter:{SHOW_TEXT:4},console,MutationObserver:undefined};
c.window=c.window;c.window.document=document;
vm.createContext(c);
vm.runInContext(fs.readFileSync(root+'locales/i18n.js','utf8'),c);
(async()=>{
 let api=c.window.__catI18n;await api.ready;
 console.log('language',api.current,'loaded',api.info().loaded,'resources',api.info().resources);
 assert.equal(api.current,'ja');assert.equal(api.uiText('ui.home.011'),'シャッフルする ✦');
 assert.equal(api.card(1,'name'),'獲物に飛びつく');assert(api.card(1,'scene').startsWith('猫が空中から'));
 assert.equal(api.t('backup','title'),'コレクションの完全バックアップ');
 assert(api.groupName('行動與姿態').startsWith('行動'));
 assert(api.achievement({id:'first_reading'}).title==='はじめての出会い');
 assert(!api.letter({templateKey:'daily:2026-late-november:A',title:'原文',body:'原文'}).fallback);
 assert(api.letter({templateKey:'daily:life-3day-010:A',title:'原文',body:'原文'}).fallback);
 assert.equal(api.uiValue('首頁','不指定・自由探索'),'指定なし・気ままに探索');
 assert(api.set('en'));assert.equal(api.card(1,'name'),'Pouncing Hunter');
 assert(api.set('zh-TW'));assert.equal(api.uiText('ui.home.011'),'開始洗牌　✦');
 assert(api.set('ja'));assert.equal(api.groupSubtitle('外在行動與身心節奏'),'外に表れる行動と心身のリズム');
 console.log('i18n UNIT PASS');
})().catch(e=>{console.error(e);process.exit(1)});
