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
for (const [ref,last] of [
  ['c4-anth-002',5],['c4-anth-005',8],['c4-anth-007',11],['c4-anth-013',12],
  ['c4-anth-030',9],['c4-anth-034',12],['c5-anth-035',4]
]) for(const version of [0,21,23]){
  assert.equal(migrate(ref,'b0-quote-p'+last,version),'b0-quote-p'+(last-1));
  assert.equal(migrate(ref,'b0-quote-p'+(last-1),version),'b0-quote-p'+(last-1));
}
for(const index of [2,3,4])assert.equal(migrate('c5-card-026','b0-card1-p'+index,23),'b0-card1-p0');
for(const [ref,from,to,place] of [
  ['c5-card-026','b0-card1-p1','b0-card1-p0','card1-1op5y1v'],
  ['c4-anth-034','b0-quote-p10','b0-quote-p9','quote-vqdqbu'],
  ['c4-anth-034','b0-quote-p11','b0-quote-p10','quote-cw5gi2'],
  ['cross-absent-dead@master','b0-body-p5','b0-body-p7','body-1d1dq12'],
  ['cross-absent-dead@master','b0-body-p6','b0-body-p8','body-n3o9k5']
]){
  assert.equal(migrate(ref,from,23,place),to);
  assert.equal(migrate(ref,from,23),from);
  assert.equal(migrate(ref,from,27,place),from);
}
console.log('Legacy anchor cases passed.');

// Check the actual runtime, with records from a different selection of cycles.
{
  const {files}=require('./data-files.cjs');
  global.window={};
  for(const file of files())require('../'+file+'.js');
  const lib=window.makeArchive(window.__ATO_DB__), records=window.archiveRecords(lib);
  const full=lib.build({full:true,cycles:[]}), one=lib.build({cycles:[1]}), two=lib.build({cycles:[2]});
  const merged=['c1-bio-048','c1-bio-061'], canonical=['cross-polyphemos@1','cross-prometheus-heracles@1'];
  const withdrawn=['plate-mentor_greek_sage','plate-faust_delacroix'];
  const expanded=[...merged,'c1-bio-069','c2-bio-055','c2-bio-056','c4-bio-020','c4-bio-026','c4-bio-028',
    'c4-bio-030','c4-bio-031','c4-bio-050','c4-bio-052','c5-bio-051',
    ...['midas','pandora','bora','jason','symmachy','typhon','daedalus-icarus','titanx-medea','ancient-peoples']
      .map(id=>'cross-'+id+'@master')];
  const whole=[...canonical,...expanded.slice(2)];
  const old={
    revision:23,full:true,saved:[...merged,...withdrawn,'c5-bio-044'],recent:[...merged,...withdrawn],
    read:[...expanded,'c1-bio-065','c5-bio-044'],
    positions:{
      'c1-bio-048':{anchor:'b0-body-p1',delta:64,place:'body-1qatpc7'},
      'c1-bio-061':{anchor:'b0-proto-p0',delta:18},
      'c5-card-026':{anchor:'b0-card1-p4',delta:84,place:'card1-125plf'}
    }
  };
  const after=records.migrate(old);
  assert.deepEqual(after.saved,[...canonical,...withdrawn,'c5-bio-044']);
  assert.deepEqual(after.recent,['cross-polyphemos@master',canonical[1],...withdrawn]);
  assert.deepEqual(after.read,['c1-bio-065','c5-bio-044']);
  assert.equal(after.positions['cross-polyphemos@master'].anchor,'b0-body-p1');
  assert.equal(after.positions[canonical[0]].anchor,'b0-body-p0');
  assert.deepEqual(after.positions[canonical[1]],old.positions['c1-bio-061']);
  assert.equal(after.positions['c5-card-026'].anchor,'b0-card1-p0');
  assert.equal(after.positions['c5-card-026'].delta,0);
  assert.deepEqual(records.migrate(after),after);
  for(const r of whole){
    const d=full.resolve(...r.split('@'));
    assert.equal(records.completed(after,d),false,r);
    assert.deepEqual(after.chapters[r],records.chapterIds(d).filter(a=>!a.endsWith('-adapt')),r);
    records.setRead(after,d);
    assert.equal(records.completed(after,d),true,r);
  }
  assert.deepEqual(records.migrate(after),after);
  // Revision 23 alone does not tell us whether a dossier was read in 2.5 or 2.6.
  for(const rev of [23,27])for(const saved of [[],['c1-study-05','c1-bio-048']]){
    const prefs=records.migrate({revision:rev,read:whole.slice(2),saved});
    assert.deepEqual(prefs.read,whole.slice(2));
  }
  const current=records.migrate({revision:23,read:whole});
  assert.deepEqual(current.read,whole);
  for(const id of withdrawn){
    const notice=one.resolve(id);
    assert.match(notice.title,/已撤图/);
    assert.equal(notice.images.length,0);
    assert.match(notice.blocks[0].sources[0][1],/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.ok(!one.byId.has(id));
  }
  const route={entry:merged[0],revision:23,anchor:'b0-body-p1',place:'body-1qatpc7'};
  assert.equal(records.resolveRoute(full,{...route}).stage,'master');
  assert.equal(records.resolveRoute(two,{...route}),undefined);
  assert.equal(records.resolveRoute(one,route).stage,'1');
  assert.equal(route.anchor,'b0-body-p0');
  assert.equal(records.resolveRoute(full,{entry:'cross-polyphemos',stage:'1',revision:23,anchor:'b0-body-p1'}).stage,'1');
  console.log('Legacy reading records, 22 extended dossiers, merged profiles and withdrawn plates passed.');
}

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
      const currentRef={'c1-bio-048':'cross-polyphemos@1','c1-bio-061':'cross-prometheus-heracles@1'}[ref]||ref;
      const present=now.get(currentRef);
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
  assert.equal(missing.size,1460);
  assert.equal(shifted.size,120);
}
