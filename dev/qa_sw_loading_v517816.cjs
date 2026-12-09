// V5.17.8.16 | Service Worker install, cache, progress and failure simulation.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.resolve(__dirname,'..'),scope='https://cat.local/';
const urlPath=u=>new URL(u).pathname.slice(1);
function world(){
 const events={},disks=new Map();let requests=0,blocked='';const messages=[];
 function disk(){return {async match(url){return disks.get(this.name)?.get(url)||null},async put(url,resp){if(!disks.has(this.name))disks.set(this.name,new Map());disks.get(this.name).set(url,resp.clone())}}}
 const caches={
  async open(name){if(!disks.has(name))disks.set(name,new Map());const c=disk();c.name=name;return c},
  async keys(){return [...disks.keys()]},async delete(k){return disks.delete(k)}
 };
 const self={location:{origin:'https://cat.local'},registration:{scope},clients:{async matchAll(){return [{postMessage:x=>messages.push(x)}]},async claim(){}},
 addEventListener(name,fn){events[name]=fn},async skipWaiting(){}};
 async function fetch(url){const u=typeof url==='string'?url:url.url;const key=urlPath(u);requests++;
  if(blocked&&key===blocked) return new Response('missing',{status:404});
  const f=path.join(root,decodeURIComponent(key));
  if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){
   if(key===''||key==='index.html')return new Response(fs.readFileSync(path.join(root,'index.html')),{status:200});
   return new Response('not found',{status:404});
  }
  return new Response(fs.readFileSync(f),{status:200,headers:{'Content-Type':key.endsWith('.json')?'application/json':'application/octet-stream'}})
 }
 const c={self,caches,fetch,URL,Response,Request,console,setTimeout,clearTimeout};vm.createContext(c);vm.runInContext(fs.readFileSync(root+'/sw.js','utf8'),c);
 function fire(name,extra={}){let task;const event={...extra,waitUntil(p){task=p},respondWith(p){task=p}};events[name](event);return task}
 return {fire,caches,messages,events,get requests(){return requests},set blocked(x){blocked=x}};
}
(async()=>{
 const w=world();await w.fire('install');assert(w.messages.length>0,'install reports progress');
 const shell=w.messages.filter(m=>m.stage==='shell');assert.equal(shell.at(-1).done,shell.at(-1).total);
 assert.equal(shell.at(-1).failed,0);assert(shell.at(-1).total<45,'minimal core should not include all languages');
 await w.fire('activate');
 let cache=await w.caches.open('cat-oracle-offline-v5.17.8.16');
 assert(await cache.match(scope+'locales/zh-TW/reading.json'),'Chinese reading is cached');
 assert(!await cache.match(scope+'locales/ko/reading.json'),'Korean is NOT precached without request');
 let count=w.requests;
 let fetchResult=await w.fire('fetch',{request:{method:'GET',url:scope+'locales/zh-TW/reading.json',mode:'cors'}});
 assert(fetchResult&&fetchResult.ok);assert.equal(w.requests,count,'resource is cache first');
 const client={postMessage:data=>w.messages.push(data)};
 await w.fire('message',{data:{type:'CAT_PREPARE_LANGUAGE',language:'ko'},source:client});
 assert(await cache.match(scope+'locales/ko/reading.json'),'active locale cached for offline');
 assert(!await cache.match(scope+'card63.PNG'),'image not downloaded without explicit offline pack');
 const languageProgress=w.messages.filter(m=>m.stage==='language');
 assert(languageProgress.length>0&&languageProgress.at(-1).finished===true&&languageProgress.at(-1).failed===0);
 await w.fire('message',{data:{type:'CAT_PREPARE_OFFLINE',language:'ko'},source:client});
 assert(await cache.match(scope+'locales/ko/reading.json'));
 assert(await cache.match(scope+'card63.PNG'));
 const progress=w.messages.filter(m=>m.stage==='offline');
 assert(progress.length>4);assert(progress.at(-1).finished===true);assert.equal(progress.at(-1).failed,0);
 assert.equal(progress.at(-1).done,progress.at(-1).total);
 const fail=world();await fail.caches.open('cat-oracle-offline-v5.17.8.15');fail.blocked='locales/zh-TW/cards.json';
 await assert.rejects(()=>fail.fire('install'),'required missing file must fail new installation');
 assert((await fail.caches.keys()).includes('cat-oracle-offline-v5.17.8.15'),'failed install never deletes previous cache');
 console.log('PASS: small shell '+shell.at(-1).total+', cache-first, opt-in Korean+art offline '+progress.at(-1).total+', exact progress, missing-core install fails');
})().catch(e=>{console.error(e);process.exitCode=1});
