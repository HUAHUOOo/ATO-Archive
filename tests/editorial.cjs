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
assert.equal(urls.size,442);
for(const url of urls){
  assert.doesNotMatch(url,/\/search\/(?:253348|452120)$|topostext\.org\/work\/(?:172|110)$|\/Aeschylus\/prometh\.html|\/aeneid\.6\.html|\/metam\.15\.fifteenth\.html/);
}
const details=(id,stage)=>all.resolve(id,stage).blocks[0];
// V2.8: keep an attested event separate from a character's testimony.
for(const parts of all.series.values()){
  const master=parts.find(p=>p.stage==='master');
  assert.ok(master?.blocks.some(b=>b.evidenceNotes?.length),parts[0].id);
}
const family=details('cross-ithaca-family','5');
assert.match(family.bodyParas.join(''),/供词/);
assert.match(family.bodyParas.join(''),/没有接/);
assert.doesNotMatch(JSON.stringify(docs.map(d=>d.blocks)),/轰碎赫利俄斯|虐鹿录影|2\.5 罗马里|BS1090《判决失格》|伊萨卡王国的核心属岛/);
const helios=details('cross-helios','3');
assert.match(helios.citations,/0041、8005/);
assert.match(helios.bodyParas[2],/0199.*一拳.*王座/);
assert.match(details('c2-lore-7_1').meta.flat().join(''),/BR1090《判决失格》/);
assert.match(all.catalog.find(k=>k.code==='AI0361–0371').raw.note,/有机会/);
for(const p of all.art){
  const i=p.images[0];
  assert.ok(i.credit?.trim()&&i.sourceUrl&&i.license,p.id);
  if(i.license.startsWith('CC '))assert.match(i.licenseUrl,/^https:\/\/creativecommons\.org\/licenses\//);
}
for(const k of all.catalog){
  if(k.title.includes('伊阿珀托斯'))assert.ok(!k.images.some(i=>i.id==='atlas_farnese'),k.code);
}
const kinds=new Set(['原典明确','史实对照','文学互文','推测关联']);
for(const d of docs)for(const b of d.blocks){
  for(const [,url,k] of b.sources||[])if(k)assert.ok(kinds.has(k),url);
  for(const [k,note] of b.evidenceNotes||[])assert.ok(kinds.has(k)&&note.trim()&&d.blob.includes(k),d.id);
  for(const note of b.branchNotes||[])assert.ok(note.trim()&&!note.includes('undefined'),d.id);
  if(d.id.includes('-study-'))assert.ok(b.evidenceNotes?.length,d.id);
}
assert.match(details('c1-anth-028').quoteParas[7],/^0-3：/);
assert.match(details('c1-anth-028').quoteParas[8],/^〔0043〕1-5：/);
assert.match(details('c2-anth-012').quoteParas[1],/^如果你们有科技卡牌创伤后成长：/);
assert.match(details('c2-study-04').branchNotes.join(''),/0040.*C4.*0041.*0042.*未标注.*0042/);
assert.match(details('c3-bio-003').branchNotes.join(''),/0265.*0267.*R5.*R4.*0268.*0266.*0269.*R6.*0270/);
assert.match(details('c4-anth-034').branchNotes.join(''),/0017.*0018/);
assert.match(details('c5-anth-033').branchNotes.join(''),/主矩阵.*0021.*0016/);
assert.equal(details('cross-polyphemos','1').evidenceNotes[0][0],'原典明确');
assert.equal(details('c1-study-02').evidenceNotes[0][0],'史实对照');
assert.ok(details('cross-sisyphus','2').evidenceNotes.some(([k])=>k==='文学互文'));
assert.equal(details('c2-study-04').evidenceNotes[0][0],'推测关联');
const nymph=all.catalog.find(k=>k.code==='AP0389');
assert.equal(all.research.pagesFor(nymph)[0].id,'c1-bio-062');
assert.ok(all.research.pagesFor(nymph).some(d=>d.id==='cross-nymph-taxonomy'&&d.stage==='1'&&d.specific));
assert.ok(all.research.cardsFor(all.resolve('cross-nymph-taxonomy','1')).includes(nymph));
for(const id of ['ithaca-family','sirens','prometheus-heracles','cryptex-spartoi','pharos-ciphers','exploration-motifs','ambrosia-kratos','moirai-obol','polyphemos','nymph-taxonomy','olympians-pantheon']){
  assert.ok(all.series.get('cross-'+id).some(d=>d.cycle&&all.research.cardsFor(d).length),id);
}
assert.equal(docs.filter(d=>d.blocks.some(b=>b.studyParas?.length)).length,83);
assert.match(all.resolve('c2-lore-7_6').blob,/aj0268 忒修斯的剃刀/);
assert.match(all.resolve('c1-lore-9_3').blob,/主线 0129\/0211/);
assert.ok(!all.resolve('c2-study-04').images.some(i=>i.id==='chernobyl_reactor_4'));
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
