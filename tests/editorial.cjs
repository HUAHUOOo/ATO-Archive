'use strict';
const assert=require('node:assert/strict');
global.window={};
for(const file of require('./data-files.cjs').files())require('../'+file+'.js');
const raw=window.__ATO_DB__,lib=window.makeArchive(raw);
const all=lib.build({full:true,cycles:lib.volumes});
const additions=all.results({view:'all',q:'文明与遗物'});
const groups=additions.filter(d=>d.kind==='cross').map(d=>d.id);
assert.equal(groups.length,5);
assert.equal(additions.filter(d=>d.kind==='lore').length,27);
const docs=[...all.normal,...[...all.series.values()].flat()];
const urls=new Set();
for(const d of docs){
  const sec=window.archivePassages(d).sections;
  for(const b of d.blocks){
    if(b.sources?.length)assert.ok(sec.some(s=>s.key==='meta'),d.id);
    for(const [t,u] of b.sources||[]){
      assert.ok(t.trim()); assert.equal(new URL(u).protocol,'https:');
      urls.add(u);
    }
    if(b.studyParas)assert.ok(sec.some(s=>s.key==='study'&&s.ls.length),d.id);
    if(d.cycle>=4&&b.quoteParas?.length)assert.match(b.quoteHeader,/中文工作译文/);
    if(d.id.includes('-study-')||groups.includes(d.id)){
      assert.ok(b.citations||b.meta.length,d.id);
      assert.ok(b.bodyParas?.length>=2,d.id);
    }
  }
}
assert.equal(urls.size,386);
assert.equal(docs.filter(d=>d.blocks.some(b=>b.studyParas?.length)).length,83);
assert.match(all.resolve('c2-lore-7_6').blob,/aj0268 忒修斯的剃刀/);
assert.match(all.resolve('c1-lore-9_3').blob,/主线 0129\/0211/);
assert.ok(all.resolve('c2-study-04').images.some(i=>i.id==='chernobyl_reactor_4'));
assert.ok(all.resolve('c2-study-04').blocks[0].sources?.length>=2);
assert.ok(all.resolve('c3-study-01').images.some(i=>i.id==='delphi_apollo_kylix'));
assert.ok(all.resolve('c3-study-01').images.some(i=>i.id==='geometric_ship'));
assert.ok(all.resolve('c3-study-01').blocks[0].sources?.length>=2);
assert.ok(all.resolve('c2-lore-9_5').images.some(i=>i.id==='chernobyl_reactor_4'));
assert.ok(all.resolve('c2-study-05').images.some(i=>i.id==='sparta_leonidas_statue'));
assert.ok(all.resolve('c2-study-05').blocks[0].sources?.length>=3);
assert.ok(all.resolve('c4-study-05').images.some(i=>i.id==='croesus_gold_stater'));
assert.ok(all.resolve('c4-study-05').blocks[0].sources?.length>=3);
assert.ok(all.resolve('c5-study-05').images.some(i=>i.id==='delos_lions'));
assert.ok(all.resolve('c5-study-05').blocks[0].sources?.length>=3);
assert.ok(all.resolve('c1-study-05').images.some(i=>i.id==='argo_building_relief'));
assert.ok(all.resolve('c1-study-05').blocks[0].sources?.length>=3);
assert.ok(all.resolve('c3-study-07').images.some(i=>i.id==='antikythera_mechanism'));
assert.ok(all.resolve('c3-study-07').blocks[0].sources?.length>=3);
assert.ok(all.resolve('cross-absent-dead','3').blocks[0].sources?.length>=2);
assert.ok(all.resolve('cross-hands-below','5').blocks[0].sources?.length>=2);
for(const c of lib.volumes){
  const one=lib.build({cycles:[c]});
  const subset=one.results({view:'all',q:'文明与遗物'});
  assert.equal(subset.filter(t=>t.kind==='lore').length,c===3?7:5);
  for(const id of groups){
    const expected=raw.profileIndex.find(p=>p.id===id).cycles.includes(c);
    assert.equal(subset.some(d=>d.id===id),expected,id);
    assert.ok(!one.resolve(id,'master'));
    if(expected)assert.deepEqual(one.resolve(id,'through').parts.map(d=>d.cycle),[c]);
  }
}
console.log('Verified new reading lists, source attribution, passages, single-volume stages and picture associations.');
