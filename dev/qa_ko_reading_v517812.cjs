const assert=require('assert'),fs=require('fs'),path=require('path');
const r=path.resolve(__dirname,'..'); const cn=JSON.parse(fs.readFileSync(r+'/locales/zh-TW/reading.json','utf8')).banks;
const ko=JSON.parse(fs.readFileSync(r+'/locales/ko/reading.json','utf8')).banks;
const live=JSON.parse(JSON.stringify(cn));
function merge(target,orig,lang){for(const [k,v] of Object.entries(orig)){const other=lang&&typeof lang==='object'?lang[k]:undefined;
 if(typeof v==='string')target[k]=typeof other==='string'?other:v;else if(v&&typeof v==='object')merge(target[k],v,other);}}
merge(live,cn,ko);
for(const c of ['venture','money','self','emotion','values']){assert.notEqual(live.contextual48Titles[c]['0'],cn.contextual48Titles[c]['0']);
 assert.notEqual(live.contextual45Body[c]['0'],cn.contextual45Body[c]['0']); assert.notEqual(live.contextual46Arc[c]['0'],cn.contextual46Arc[c]['0']);}
for(const c of ['budget','income','assets','security','direction','balance'])assert.notEqual(live.contextual48Titles[c]['0'],cn.contextual48Titles[c]['0']);
merge(live,cn,{});assert.deepStrictEqual(live,cn); console.log('PASS 5 full new contexts, 6 residual fallback, restore Chinese');
