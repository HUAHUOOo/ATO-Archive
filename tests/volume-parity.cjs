// Optional regression oracle: node tests/volume-parity.cjs <trusted V2.3 directory>
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {isDeepStrictEqual}=require('node:util');
const current=path.resolve(__dirname,'..');
const volumes=[1,2,3,4,5];
function readSite(dir){
  const ctx=vm.createContext({window:{},URL,URLSearchParams});
  const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
  const run=f=>vm.runInContext(read(f),ctx,{filename:f});
  for(const [,f] of read('index.html').matchAll(/<script src="([^"?]+\.js)/g))if(f!=='app.js')run(f);
  const w=ctx.window;
  if(w.archiveVolumes){
    // Deliberately simulate completion out of order.
    for(const key of ['full','c5','c3','c1','c4','c2'])run('data/entries-'+key+'.js');
  }
  return {w,lib:w.makeArchive(w.__ATO_DB__)};
}
function snapshot(site,choice){
  const {w,lib}=site,db=lib.build(choice);
  const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;');
  // Each article has its own footnotes, TOC and image dedupe state.
  const render=d=>w.archiveReader({lib,db,prefs:{read:[],cleanReading:true},route:{q:''},ico:w.symbol,
    esc,highlight:esc,imageButton:(i,cls)=>cls+':'+i.src,starButton:()=>'',openLink:(x,s)=>x?x.id+':'+s:''})(d);
  const docs=[...db.byId.values(),...[...db.series.values()].flat(),...[...db.series.keys()].map(id=>db.resolve(id,'through'))];
  const ref=d=>d.id+'@'+(d.stage||'');
  // Include full text, captions, order, visible gallery references and card targets.
  return docs.map(d=>{
    const art=d.images.map(({refs,...img})=>({...img,refs:refs?.map(ref)}));
    const links=d.kind==='item'?db.research.pagesFor(d).map(p=>[ref(p),p.anchor,p.evidence,p.specific]):null;
    const row={id:ref(d),title:d.title,en:d.en,code:d.code,blob:d.blob,art,links};
    if(choice.cycles.length===5)row.html=render(d);
    return JSON.parse(JSON.stringify(row));
  });
}
if(!process.argv[2])throw Error('Supply the directory containing the trusted previous index.html');
const before=readSite(path.resolve(process.argv[2])),after=readSite(current);
assert.ok(!before.w.archiveVolumes&&after.w.archiveVolumes,'Expected the pre-split baseline and the new edition');
let compared=0,rendered=0;
for(let mask=1;mask<=32;mask++){
  const full=mask===32,cycles=volumes.filter(c=>full||(mask&(1<<(c-1))));
  const a=snapshot(before,{cycles,full}),b=snapshot(after,{cycles,full});
  assert.equal(a.length,b.length,'view count '+mask);
  for(let i=0;i<a.length;i++){
    for(const key of Object.keys(a[i]))if(!isDeepStrictEqual(a[i][key],b[i][key])){
      throw Error('Selection '+mask+' / '+a[i].id+' vs '+b[i].id+': changed '+key);
    }
    compared++;
    if(a[i].html)rendered++;
  }
}
console.log('All 31 selections + full: matched',compared,'indexed views and',rendered,'rendered pages.');
