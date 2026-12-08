/* Offline upgrade QA: complete cache is required before skipWaiting. */
const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
const root=path.resolve(__dirname,'..')+'/';
const source=fs.readFileSync(root+'sw.js','utf8');
async function run(block){
 let waiting=0,cacheWrites=0;let handlers={};const saved=new Map([['cat-oracle-offline-v5.17.8.6',true]]);
 const self={registration:{scope:'https://cat.local/'},location:{origin:'https://cat.local'},
  addEventListener(name,fn){handlers[name]=fn},
  skipWaiting(){waiting++;return Promise.resolve()},clients:{claim(){return Promise.resolve()}}};
 const cacheObj={put(){cacheWrites++;return Promise.resolve()}};
 const caches={open:async()=>cacheObj,keys:async()=>Array.from(saved.keys()),delete:async key=>{saved.delete(key);return true}};
 const fetch=async url=>({ok:!new URL(url).pathname.endsWith(block),type:'basic'});
 const c={self,caches,fetch,URL,console};vm.createContext(c);vm.runInContext(source,c);
 let result=null;handlers.install({waitUntil(promise){result=promise}});
 let passed=true;try{await result}catch(e){passed=false}
 return {passed,waiting,cacheWrites};
}
(async()=>{
 const success=await run('/nothing');assert(success.passed&&success.waiting===1&&success.cacheWrites>=50);
 const failure=await run('/locales/ja/mail.json');assert(!failure.passed&&failure.waiting===0);
 console.log('PASS service worker atomic install (success='+success.cacheWrites+' files, failed core aborts activation)');
})().catch(e=>{console.error(e);process.exit(1)});
