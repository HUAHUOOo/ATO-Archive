// node tests/topic-coverage.cjs [--v21]  (history check requires a Git clone)
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const base=path.resolve(__dirname,'..');
const oldFile=(rev,file)=>execFileSync('git',['show',rev+':'+file],{cwd:base,encoding:'utf8',maxBuffer:16e6});
function edition(rev){
  const window={},scope=vm.createContext({window});
  const files=rev?['data/manifest',...[1,2,3,4,5].map(c=>'data/entries-c'+c),
    'data/cards-catalog','data/cross-profiles','data/appendices','data/external-art',
    'data/card-topics','research','archive']:require('./data-files.cjs').files();
  for(const name of files){
    const filename=name+'.js';
    const script=rev?oldFile(rev,filename):fs.readFileSync(path.join(base,filename),'utf8');
    vm.runInContext(script,scope,{filename});
  }
  const lib=window.makeArchive(window.__ATO_DB__);
  return {topics:window.archiveCardTopics,migrate:window.archiveLegacyAnchor,
    build:full=>lib.build({full,cycles:lib.volumes})};
}

const now=edition(),ids=Object.keys(now.topics);
assert.equal(ids.length,137);
const old=process.argv.includes('--v21')&&edition('8200f8cbe87056f2984a07ac35a1032cd66fe81a');
const baseline={};
if(old){
  assert.deepEqual(Object.keys(old.topics).sort(),[...ids].sort());
  vm.runInNewContext(oldFile('1dea6519879854f2b20404682f80b6d00f4ad418','data/card-topics.js'),{window:baseline});
}

const cases=[
  ['c2-card-030','弱者恶德 技能增益','b0-adapt-p1'],
  ['c2-card-020','斯蒂芬 科幻名作','b0-proto-p0'],
  ['c3-card-027','高等泰坦西西弗斯 一拳','b0-body-p2'],
  ['c3-card-030','山林泉水 现代神学','b0-body-p0'],
  ['c4-card-018','生命价值 诅咒交换','b0-body-p1'],
  ['c5-card-027','赫拉执念 守护与复仇并存','b0-adapt-p0'],
  // A first-slot match on just one term must not beat the full match.
  ['c2-card-020','斯蒂芬 纵火者 金','b0-proto-p0'],
  ['c5-card-027','赫拉 守护与复仇并存','b0-adapt-p0']
];
const wrongLandings=[];
for(const full of [false,true]){
  const db=now.build(full),prior=old&&old.build(full);
  const byId=id=>db.research.byTopic.get(id);
  for(const id of ids){
    const topic=byId(id),[title,anchors]=now.topics[id];
    assert.equal(topic.title,title,id);
    assert.equal(topic.source,db.resolve(id),id);
    assert.equal(topic.anchor,anchors[0],id);
    const search=db.results({view:'card',q:title.slice(0,100)}).find(r=>r.topic===id);
    assert.ok(search&&search.id===topic.id,id+' title search');
    assert.ok(anchors.length&&new Set(anchors).size===anchors.length,id);
    assert.deepEqual(Array.from(topic.slots,s=>s.anchor),Array.from(anchors),id);
    for(const {anchor,text} of topic.slots){
      assert.ok(text&&topic.source.lines.includes(text)&&topic.blob.includes(text.toLowerCase()),id+' '+anchor);
    }
    if(!prior)continue;
    const before=prior.research.byTopic.get(id),ref=prior.research.ref(before);
    assert.equal(db.research.ref(topic),ref,id);
    assert.equal(title,before.title,id);
    assert.equal(topic.anchor,baseline.archiveCardTopics[id][1][0],id+' changed default landing');
    for(const {anchor,text} of before.slots){
      const dest=now.migrate(ref,anchor,21);
      assert.ok(anchors.includes(dest),id+' '+anchor+' -> '+dest);
      for(const code of text.match(/[A-Z]{2}\d{4}/g)||[]){
        // AJ0258 is a comparison in the shield entry. The sword has its own topic.
        const owner=id==='c1-card-011'&&code==='AJ0258'?byId('c1-card-014'):topic;
        // V2.1 misnumbered Theseus's Razor. Require the corrected cross-volume reference.
        if(id==='c2-card-019'&&code==='AJ0263'){
          assert.equal(db.catalog.find(d=>d.code==='AJ0268')?.title,'忒修斯的剃刀');
          assert.ok(owner.slots.some(s=>s.text.includes('AJ0268 忒修斯的剃刀')));
          assert.ok(!owner.slots.some(s=>s.text.includes(code)));
          continue;
        }
        assert.ok(owner.slots.some(s=>s.text.includes(code)),id+' '+code);
      }
    }
  }
  // Do not index every other topic in a shared article to satisfy coverage.
  for(const [id,other,term] of [
    ['c1-card-011','c1-card-014','三列桨战船'],
    ['c3-card-028','c3-card-029','染毒智慧'],
    ['c5-card-012','c5-card-015','单神话工坊']
  ]){
    assert.ok(byId(other).blob.includes(term)&&!byId(id).blob.includes(term),id+' '+term);
  }
  for(const [id,q,anchor] of cases){
    const hit=db.results({view:'card',q}).find(row=>row.topic===id&&!row.origin);
    if(hit?.anchor!==anchor)wrongLandings.push({full,id,q,expected:anchor,actual:hit?.anchor});
    const slot=byId(id).slots.find(s=>s.anchor===anchor);
    assert.ok(q.split(' ').every(term=>slot.text.includes(term)),id+' '+anchor);
  }
}
assert.deepEqual(wrongLandings,[],'Incorrect topic search landings: '+JSON.stringify(wrongLandings));
console.log('Merged topic coverage passed in both editions'+(old?' with V2.1 history.':'.'));
