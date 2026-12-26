'use strict';
const assert = require('node:assert/strict');
global.window = {};
const {volumes,files}=require('./data-files.cjs');
for(const file of files())require('../'+file+'.js');
const visible=window.archiveVisibleData;
const db=window.archiveVolumes.assemble(window.__ATO_DB__,volumes,true);
const lib=window.makeArchive(window.__ATO_DB__);
const expanded=[
  'cross-ithaca-family','cross-sirens','cross-prometheus-heracles','cross-cryptex-spartoi',
  'cross-pharos-ciphers','cross-exploration-motifs','cross-ambrosia-kratos','cross-moirai-obol',
  'cross-polyphemos','cross-nymph-taxonomy','cross-olympians-pantheon'
];
const original = JSON.stringify(db);
const ids = data => [
  ...volumes.map(c=>data.cycles[c].map(e=>e.id)),
  data.cardCatalog.map(k=>[k.cycle,k.code]),
  data.appendices.map(a=>[a.id,a.rows.length]),
  data.crossProfiles.map(p=>[p.id,Object.keys(p.stages)])
];
const sourceIds = ids(db);
const stage = (data,id,c) => data.crossProfiles.find(p=>p.id===id).stages[c].blocks[0].bodyParas.join('');
const appendix = data => data.appendices.find(a=>a.id==='appendix-13');
for (let mask=1; mask<32; mask++) {
  const cycles = volumes.filter(c=>mask & (1<<(c-1)));
  const has = c=>cycles.includes(c);
  const data = visible(db,cycles,false);
  assert.deepEqual(ids(data),sourceIds);
  const archive=lib.build({cycles});
  for (const id of expanded) {
    const expected=lib.profiles.find(p=>p.id===id).cycles.filter(has);
    const through=archive.resolve(id,'through');
    assert.deepEqual(through?.parts.map(d=>d.cycle)||[],expected,id);
    assert.equal(archive.resolve(id,'master'),undefined);
    for(const c of volumes){
      const entry=archive.resolve(id,c);
      assert.equal(Boolean(entry),expected.includes(c),id+'@'+c);
      if(!entry)continue;
      for(const locked of volumes.filter(v=>!has(v))){
        const other=new RegExp('故事集\\s*'+lib.romans[locked]+'(?![IV])','i');
        for(const text of [entry.blob,through.blob,JSON.stringify(entry.blocks)]){
          assert.ok(!other.test(text),id+'@'+c+' leaks '+lib.romans[locked]+': '+text.match(other)?.[0]);
        }
      }
    }
  }
  if (has(1)) {
    const entry = data.cycles[1].find(e=>e.id==='c1-lore-8_8');
    const card = data.cardCatalog.find(k=>k.code==='C1-TITAN-SKYSEER');
    for (const text of [entry.meta.flat().join(''),...entry.bodyParas.slice(1),entry.adaptation,card.note]) {
      assert.match(text,/迷宫/);
      assert.equal(text.includes('开掘'),has(2),text);
      assert.equal(text.includes('恶咒'),has(3),text);
    }
    assert.equal(entry.bodyParas[1].includes('Excavated'),has(2));
    assert.equal(entry.bodyParas[1].includes('Accursed'),has(3));
    const hermes = stage(data,'cross-trismegistus',1);
    assert.match(hermes,/AS0581/);
    assert.equal(hermes.includes('特里斯墨吉斯忒斯'),has(2));
    assert.equal(hermes.includes('三重伟大者'),has(2));
  }
  if (has(3)) {
    const sun=archive.resolve('cross-helios',3);
    assert.equal(sun.blob.includes('0041、8005'),has(1));
    assert.equal(sun.blob.includes('六臂始族'),has(1));
    assert.match(sun.blocks[0].bodyParas[0],/朝暮王座/);
    const pharos=archive.resolve('cross-pharos-ciphers',3);
    assert.equal(pharos.blocks[0].branchNotes.join('').includes('米达斯宁芙'),has(4));
    const ice = stage(data,'cross-sisyphus',3);
    assert.match(ice,/泰坦 X/);
    assert.equal(ice.includes('美狄亚'),has(5));
  }
  if (has(4)) {
    const table = appendix(data);
    assert.equal(table.rows.filter(row=>row.join('').includes('8668')).length,has(5)?2:0);
    assert.equal(JSON.stringify(table).includes('8664'),has(5));
    assert.equal(JSON.stringify(table).includes('故事集 V'),has(5));
    assert.equal(table.rows.filter(row=>row.join('').includes('U12')).length,2);
    assert.deepEqual(table.rows[1],appendix(db).rows[1]);
    if (has(5)) assert.deepEqual(table,appendix(db));
    assert.equal(stage(data,'cross-helios',4).includes('炽焰宫陨落'),has(3));
  }
  if (has(5)) {
    assert.equal(stage(data,'cross-old-priest',5).includes('末章病逝'),has(4));
    assert.equal(stage(data,'cross-nietzschean',5).includes('陨落于拉科尼亚'),has(2));
    assert.equal(data.crossProfiles.find(p=>p.id==='cross-nietzschean').stages[5].safeAliases.includes('利格戎'),has(2));
    const callbacks=[
      ['cross-polyphemos',1,'凯法罗尼亚温和的守护泰坦'],
      ['cross-polyphemos',2,'盲眼无名氏在彩绘头盔下选择宽恕'],
      ['cross-polyphemos',4,'老祭司含泪自白奥德修斯身份'],
      ['cross-polyphemos',4,'波斯荒原万里追猎老祭司'],
      ['cross-moirai-obol',1,'戏谑死神塔纳托斯之死'],
      ['cross-moirai-obol',4,'嘲讽《你贫困而死》'],
      ['cross-ambrosia-kratos',2,'核辐射渗漏'],
      ['cross-ambrosia-kratos',3,'精炼神浆与黑冰'],
      ['cross-ambrosia-kratos',4,'裂变蘑菇云'],
      ['cross-nymph-taxonomy',2,'宁芙贤者的林奈式博物志'],
      ['cross-nymph-taxonomy',3,'寒冰德尔斐化作黑夜'],
      ['cross-nymph-taxonomy',4,'硅石、黄金、泡碱与社会面具']
    ];
    for(const [id,required,q] of callbacks) {
      assert.equal(archive.resolve(id,5).blob.includes(q),has(required),id+' / '+q);
      assert.equal(archive.results({view:'people',cycle:5,q}).some(d=>d.id===id),has(required),id+' search / '+q);
    }
  }
}
// A callback can also appear in a folded note. Never modify the source.
const synthetic=structuredClone(db);
const block=synthetic.crossProfiles.find(p=>p.id==='cross-polyphemos').stages[5].blocks[0];
block.branchNotes=[block.adaptation,block.citations];
const safe=visible(synthetic,[5],false).crossProfiles.find(p=>p.id==='cross-polyphemos').stages[5].blocks[0];
assert.doesNotMatch(safe.branchNotes.join(''),/老祭司含泪自白|承接故事集 II/);
assert.match(block.branchNotes.join(''),/老祭司含泪自白/);
assert.match(safe.branchNotes.join(''),/阿波格诺西斯海沟/);
assert.deepEqual(visible(db,volumes,false),db);
assert.deepEqual(visible(db,[1],true),db);
assert.equal(JSON.stringify(db),original,'A projection mutated the source');
console.log('Verified 11 expanded dossiers, mixed-volume passages and searches across 31 combinations; originals preserved.');
