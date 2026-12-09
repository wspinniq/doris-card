const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const cn=JSON.parse(fs.readFileSync(root+'/locales/zh-TW/reading.json','utf8')).banks;
const ko=JSON.parse(fs.readFileSync(root+'/locales/ko/reading.json','utf8')).banks;
function leafGet(obj,p){for(const k of p){obj=obj[k]};return obj}
const contexts=['budget','income','assets','security','direction','balance'];
for(const c of contexts){for(const b of ['contextual46Arc','contextual48Titles','contextual45Body','contextual48Openings','guide38Bank','habit49Variants','whisper44Bank']){
const zhBank=cn[b][c],koBank=ko[b][c];assert(zhBank&&koBank,'missing '+b+'/'+c);const count=Object.keys(zhBank).length;assert.equal(Object.keys(koBank).length,count,'coverage '+b+'/'+c);if(b==='whisper44Bank'){for(const i of Object.keys(zhBank))assert.notEqual(zhBank[i].text,koBank[i].text);}else{for(const i of Object.keys(zhBank))assert.notEqual(zhBank[i],koBank[i],'untranslated '+b+'/'+c+'/'+i);}}
if(['budget','income','assets','security'].includes(c)){assert.equal(Object.keys(cn.scope510Subjects[c]).length,Object.keys(ko.scope510Subjects[c]).length);}}
const live=JSON.parse(JSON.stringify(cn));
function merge(t,z,k){for(const key in z){const a=z[key],b=k&&typeof k==='object'?k[key]:undefined;if(typeof a==='string')t[key]=typeof b==='string'?b:a;else if(a&&typeof a==='object')merge(t[key],a,b);}}
merge(live,cn,ko);assert.notEqual(live.contextual45Body.balance[0],cn.contextual45Body.balance[0]);assert.notEqual(live.contextual45Body.budget[0],cn.contextual45Body.budget[0]);merge(live,cn,null);assert.deepStrictEqual(live,cn);
console.log('PASS 6 full Korean contexts, restoration of Chinese after switching');
