'use strict';
const assert = require('node:assert/strict');
global.window = {};
const {volumes,files}=require('./data-files.cjs');
for(const file of files())require('../'+file+'.js');
const visible=window.archiveVisibleData;
const db=window.archiveVolumes.assemble(window.__ATO_DB__,volumes,true);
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
  }
}
assert.deepEqual(visible(db,volumes,false),db);
assert.deepEqual(visible(db,[1],true),db);
assert.equal(JSON.stringify(db),original,'A projection mutated the source');
console.log('Verified mixed-volume passages across 31 combinations; original data preserved.');
