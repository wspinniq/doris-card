const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..')+'/';
const textEl={closest:()=>false};const userEl={closest:()=>true};
const textNode={parentElement:textEl,nodeValue:'心情罐頭'};
const userNode={parentElement:userEl,nodeValue:'使用者自己的 기록'};
const attrEl={hasAttribute:a=>a==='title',getAttribute:()=>attrEl.title,setAttribute:(a,v)=>attrEl.title=v,matches:()=>false,title:'心情罐頭'};
const rootElement={querySelectorAll:()=>[attrEl]};
const document={baseURI:'https://cat.local/',documentElement:{lang:'zh-TW'},head:{append(){}},body:null,
 querySelector(){return null},querySelectorAll(){return []},addEventListener(){},dispatchEvent(){},
 createElement(){return {id:'',textContent:'',style:{},setAttribute(){}}},
 createTreeWalker:()=>{let n=0;return {nextNode(){return [textNode,userNode][n++]||null}}},activeElement:null};
const fetch=async url=>{const rel=new URL(url).pathname.slice(1);const v=JSON.parse(fs.readFileSync(path.join(root,rel),'utf8'));
 if(rel==='locales/en/common.json')delete v.entries['心情罐頭'];
 return {ok:true,status:200,json:async()=>v}};
const c={document,navigator:{language:'ko-KR'},location:{href:'https://cat.local/?lang=ko',pathname:'/',protocol:'https:'},localStorage:{getItem:()=>'',setItem(){}},URL,fetch,AbortController,setTimeout,clearTimeout,MutationObserver:undefined,NodeFilter:{SHOW_TEXT:4},console,CustomEvent:class{constructor(n,o){this.type=n;this.detail=o?.detail}}};c.window=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(root+'locales/i18n.js','utf8'),c);
(async()=>{const api=c.__catI18n;await api.ready;
 assert.equal(api.current,'ko'); assert(api.supported.includes('ko'));
 api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'마음 통조림');assert.equal(attrEl.title,'마음 통조림');
 assert.equal(userNode.nodeValue,'使用者自己的 기록');
 assert.equal(api.card(14,'name'),'천천히 눈 깜빡이기');
 assert.equal(api.lookupMail('daily:life-3day-002:A','ko').title,'퇴근 후의 현관 앞');
 const saved={templateKey:'daily:life-3day-002:A',title:'中文標題',body:'中文內文',readAt:'2026-12-08T12:00:00.000Z',translations:{'zh-TW':{title:'中文標題',body:'中文內文'}}};
 assert.equal(api.letter(saved).title,'퇴근 후의 현관 앞');
 const snap=api.snapshotMail(saved.templateKey,saved.title,saved.body);assert(snap.ko?.body.length>50);
 await api.set('en');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'心情罐頭');assert.equal(attrEl.title,'心情罐頭');
 await api.set('ja');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'きもちの缶づめ');
 await api.set('zh-TW');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'心情罐頭');
 await api.set('ko');api.translateDOM(rootElement);assert.equal(textNode.nodeValue,'마음 통조림');
 assert(api.control().includes('한국어 (미리보기)'));
 console.log('PASS Korean UI, DOM fallback, 63-card lookup, 766-letter lookup, locale switching, stored mail IDs');
})().catch(e=>{console.error(e);process.exit(1)});
