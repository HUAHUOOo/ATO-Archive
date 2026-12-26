'use strict';
const assert = require('node:assert/strict');
global.window = {};
for (const file of require('./data-files.cjs').files()) require('../' + file + '.js');
const db = window.__ATO_DB__;
const lib = window.makeArchive(db);
const typ = window.ArchiveTypography({cleanReading:true}, s=>s, s=>s);
const references = Object.values(db.images).filter(i=>i.reference);
const gallery = window.archiveIllustrations(db);
const credit = id => window.archiveArtCredit(gallery.entry({images:[{id}]})[0], s=>s);

// A public-domain artefact and its photograph can have different terms.
const vase = credit('achilles_ajax_exekias');
assert.match(vase, /Jakob Bådagård/);
assert.ok(vase.includes('href="https://creativecommons.org/licenses/by-sa/3.0/"'));
assert.match(vase, /CC BY-SA 3\.0/);
const helen = db.images.helen_of_troy_art;
assert.match(helen.museum, /Egnazia.*G 424/);
assert.doesNotMatch(helen.museum, /热拉/);
assert.ok(credit(helen.id).includes('https://collections.louvre.fr/en/ark:/53355/cl010270274'));
assert.match(db.images.ishtar_gate_babylon.caption, /公牛与龙/);
assert.doesNotMatch(db.images.ishtar_gate_babylon.caption, /狮/);
assert.doesNotMatch(db.images.akrotiri_flotilla_real.contextNote, /原站|旧图|akrotiri_ship_fresco/);

for (const full of [false,true]) {
  const catalogue = lib.build({cycles:lib.volumes, full});
  assert.equal(catalogue.catalog.find(k=>k.code==='BJ0896').images[0].id, 'priam_cameo');
  assert.equal(catalogue.catalog.find(k=>k.code==='DC2103').images[0].id, 'babylon_contract');
  const docs = [...catalogue.normal,...[...catalogue.series.values()].flat()];
  const all = new Set(), lead = new Set();
  const byDoc = new Map();
  for (const d of docs) {
    const ref = catalogue.research.ref(d);
    const {slots} = window.archivePassages(d);
    const plan = typ.plan(slots, d.images, ref, d.title+' '+(d.en||''));
    const placed = new Map();
    byDoc.set(ref,placed);
    for (const slot of slots) {
      for (const [pos,{im}] of (plan.get(slot.id)||[]).entries()) {
        placed.set(im.id, {text:slot.text,pos});
        if (im.reference) {
          all.add(im.id);
          if (!pos) lead.add(im.id);
        }
      }
    }
    // Test the assigned paragraph, not the search blob (which includes the caption).
    for (const {id} of d.images) {
      if (id==='greek_sage_bust') assert.match(placed.get(id)?.text||'', /索福克勒斯/, ref);
      if (id==='chernobyl_reactor_4') assert.match(placed.get(id)?.text||'', /切尔诺贝利/, ref);
    }
  }
  for (const {id} of references) assert.ok(all.has(id), 'Unplaced reference: '+id);
  const at = (ref,id) => byDoc.get(ref).get(id);
  assert.match(at('c2-bio-006','sosias_cup_bandage').text, /疗伤/);
  assert.equal(at('c4-bio-016','ur_board').pos,0);
  assert.match(at('c4-bio-016','ur_board').text, /乌尔王陵/);
  assert.match(at('c4-bio-016','ur_rules').text, /后世泥板/);
  assert.match(at('c4-bio-021','babylon_contract').text, /契约/);
  assert.match(at('c4-bio-033','ziggurat_of_ur').text, /乌尔大塔庙/);
  assert.match(at('c4-bio-052','ishtar_gate_babylon').text, /伊什塔尔/);
  assert.match(at('c4-anth-020','school_of_athens').text, /亚里士多德/);
  assert.match(at('cross-titanx-medea@5','medea_boyvin').text, /欧里庇得斯/);
  if (full) assert.match(at('cross-titanx-medea@master','medea_boyvin').text, /欧里庇得斯/);
  for (const [ref,id] of [['c2-bio-006','achilles_ajax_exekias'],['c4-bio-016','ishtar_gate_babylon'],
    ['c4-anth-019','ziggurat_of_ur'],['c4-anth-020','ziggurat_of_ur'],['c4-anth-023','ziggurat_of_ur'],
    ['c4-bio-024','chigi_hoplites'],['c2-study-04','chernobyl_reactor_4']]) {
    assert.ok(!catalogue.resolve(ref).images.some(i=>i.id===id), ref+' / '+id);
  }
  console.log((full?'Full':'By volume')+': '+all.size+' references in article paragraphs, '+lead.size+' also used as lead illustrations.');
}
for (const cycle of [1,2,3,4]) {
  const stage = lib.build({cycles:[cycle]}).resolve('cross-titanx-medea',String(cycle));
  assert.ok(!stage.images.some(i=>i.id==='medea_boyvin'), 'Premature reveal in C'+cycle);
}
