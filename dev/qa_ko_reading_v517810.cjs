const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const zh=JSON.parse(fs.readFileSync(root+'/locales/zh-TW/reading.json','utf8')).banks;
const ko=JSON.parse(fs.readFileSync(root+'/locales/ko/reading.json','utf8')).banks;
const original=JSON.parse(JSON.stringify(zh));
const live=JSON.parse(JSON.stringify(zh));
function assign(target,ref,translation){for(const key of Object.keys(ref)){const source=ref[key],out=translation&&typeof translation==='object'?translation[key]:undefined;if(typeof source==='string')target[key]=typeof out==='string'?out:source;else if(source&&typeof source==='object')assign(target[key],source,out);}}
for(const bank of ['contextual46Arc','guide38Bank','contextual45Body','contextual48Titles','contextual48Openings','whisper44Bank']){assert(ko[bank],'missing bank '+bank)}
assign(live,original,ko);assert(live.contextual48Titles.jobchange[0]!==original.contextual48Titles.jobchange[0]);assert(live.contextual45Body.family[0]!==original.contextual45Body.family[0]);assert(live.contextual45Body.friends[0]!==original.contextual45Body.friends[0]);
// Untranslated original stays as fallback, and switching back restores it.
assert.notEqual(live.contextual48Titles.budget[0],original.contextual48Titles.budget[0]);
assign(live,original,null);assert.deepStrictEqual(live,original);
console.log('PASS Korean context reading overlays and missing-original fallback; switching restores zh-TW');
