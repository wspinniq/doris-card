const assert=require('assert');const fs=require('fs');const path=require('path');const base=path.resolve(__dirname,'..');
const cn=JSON.parse(fs.readFileSync(base+'/locales/zh-TW/reading.json','utf8')).banks;
const ko=JSON.parse(fs.readFileSync(base+'/locales/ko/reading.json','utf8')).banks;
const live=JSON.parse(JSON.stringify(cn));
function walk(target,original,trans){for(const key in original){const a=original[key],b=trans&&typeof trans==='object'?trans[key]:undefined;
if(typeof a==='string'){if(typeof b==='string')target[key]=b;else target[key]=a;}else if(a&&typeof a==='object')walk(target[key],a,b);}}
walk(live,cn,ko);
for(const c of ['ambiguous','partner','other','workplace','skills']){
 const bank='contextual48Titles';assert.notEqual(live[bank][c][0],cn[bank][c][0],c+' translated');
 assert.notEqual(live.contextual45Body[c][0],cn.contextual45Body[c][0],c+' body translated');
}
assert.notEqual(live.contextual48Titles.budget[0],cn.contextual48Titles.budget[0]);
assert.notEqual(live.catVoices.lazy.name,cn.catVoices.lazy.name);
assert.notEqual(live.guide38Alt.pace.text,cn.guide38Alt.pace.text);
assert.notEqual(live.len50Special['24-25'][0],cn.len50Special['24-25'][0]);
walk(live,cn,{});assert.deepStrictEqual(live,cn,'back to Chinese restores whole bank');
console.log('PASS new Korean 5 contexts, shared/narrative/special banks, Chinese fallback, zh switching');
