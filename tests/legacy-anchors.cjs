'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const base=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(base,file),'utf8');
const scope={window:{}};
vm.runInNewContext(read('data/legacy-anchors.js'),scope);
const migrate=scope.window.archiveLegacyAnchor;

// A disappeared ID is safe to move even without a source version. A live
// homonym is not. Keep through, master and numbered stages independent.
for(const [ref,from,to,live] of [
  ['c1-bio-065','b0-card2','b0-adapt'],
  ['c1-bio-065','b0-card2-p0','b0-adapt-p0'],
  ['c1-bio-065','b0-card1-p1','b0-proto-p1'],
  ['c1-lore-8_3','b0-card0-p3','b0-body-p1'],
  ['c1-lore-8_3','b0-body-p2','b0-body-p3',true],
  ['c1-lore-8_3','b0-body-p3','b0-body-p4',true], // full-only in 2.1
  ['c1-bio-062','b0-body-p6','b0-body-p2'],
  ['c1-bio-067','b0-card0-p2','b0-card0-p1',true],
  ['c1-bio-067','b0-card0-p3','b0-card0-p2'],
  ['cross-olympians@1','b0-body-p0','b0-body-p1',true],
  ['cross-olympians@through','v1-b0-body-p0','v1-b0-body-p1',true],
  ['cross-olympians@through','v2-b0-card1-p2','v2-b0-proto-p1'],
  ['cross-olympians@master','b0-card4-p2','b0-proto-p1'],
  ['cross-argo-nemesis@master','b1-card0-p3','b1-body-p2'],
  ['cross-mazey@master','b0-body-p3','b0-body-p1',true]
]){
  assert.equal(migrate(ref,from,21),to,ref+' '+from);
  assert.equal(migrate(ref,from,0),live?from:to);
  for(const v of [22,23])assert.equal(migrate(ref,from,v),from);
  assert.equal(migrate(ref,to),to);
}
for(const [ref,anchor] of [
  ['c1-bio-065','b0-card2-p1'],['c1-bio-065','b0-card2-p00'],
  ['c1-bio-065','v1-b0-card2-p0'],['cross-olympians@through','b0-card2-p0'],
  ['cross-olympians@through','v4-b0-card2-p0'],['cross-olympians@1','b0-card4-p2'],
  ['c1-bio-065','cards'],['unknown','b0-card2-p0']
])assert.equal(migrate(ref,anchor,21),anchor);
console.log('Legacy anchor cases passed.');

// Optional exhaustive check in a Git clone: node tests/legacy-anchors.cjs --v21
// Render both editions, including the dynamically assembled master dossiers.
function edition(old){
  const window={},context=vm.createContext({window});
  const revision='8200f8cbe87056f2984a07ac35a1032cd66fe81a';
  const files=old?['data/manifest','data/cross-profiles',...[1,2,3,4,5].map(i=>'data/entries-c'+i),
    'data/cards-catalog','data/appendices','data/external-art','data/card-topics',
    'typography','research','archive','reader']:require('./data-files.cjs').files();
  for(const file of files){
    const filename=file+'.js';
    const code=old?execFileSync('git',['show',revision+':'+filename],{cwd:base,encoding:'utf8',maxBuffer:16e6}):read(filename);
    vm.runInContext(code,context,{filename});
  }
  const lib=window.makeArchive(window.__ATO_DB__);
  return full=>{
    const db=lib.build({cycles:lib.volumes,full}),views=new Map();
    const readerOptions={lib,db,prefs:{read:[]},route:{},esc:String,highlight:String,
      ico:()=>'',imageButton:()=>'',starButton:()=>'',openLink:()=>''};
    for(const d of [...db.normal,...[...db.series.values()].flat(),...[...db.series.keys()].map(id=>db.resolve(id,'through'))]){
      const ids=window.archiveReader(readerOptions)(d).matchAll(/\bid="((?:v\d-)?b\d+-[a-z0-9]+(?:-p\d+)?)"/g);
      views.set(db.research.ref(d),new Set(Array.from(ids,m=>m[1])));
    }
    return views;
  };
}
if(process.argv.includes('--v21')){
  const old=edition(true),current=edition(false);
  const all=new Set(),missing=new Set(),shifted=new Set();
  for(const full of [false,true]){
    const now=current(full);
    for(const [ref,anchors] of old(full)){
      const present=now.get(ref);
      assert.ok(present,ref);
      for(const a of present)for(const v of [0,22,23])assert.equal(migrate(ref,a,v),a,ref+' '+a);
      for(const a of anchors){
        const key=ref+' '+a,to=migrate(ref,a,21);
        all.add(key);
        assert.ok(present.has(to),key+' -> '+to);
        assert.equal(/-p\d+$/.test(a),/-p\d+$/.test(to),key);
        if(!present.has(a)){
          missing.add(key);
          assert.equal(migrate(ref,a,0),to,key);
        }else if(a!==to)shifted.add(key);
      }
    }
  }
  console.log('Unique legacy anchors:',all.size,'disappeared:',missing.size,'reused with new content:',shifted.size);
  assert.equal(missing.size,1449);
  assert.equal(shifted.size,120);
}
