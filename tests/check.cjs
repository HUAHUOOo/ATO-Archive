'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const base=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
global.window={};
for(const f of require('./data-files.cjs').files())require('../'+f+'.js');
const raw=window.__ATO_DB__;
const cycles=window.archiveVolumes.assemble(raw,window.archiveVolumes.ids,true).cycles;
const lib=window.makeArchive(raw);
for(const [,p] of read('index.html').matchAll(/(?:href|src)="([^"#?]+)(?:\?[^"]*)?"/g))assert.ok(fs.existsSync(path.join(base,p)),p);
const all=lib.build({full:true,cycles:[1]});
assert.equal(all.catalog.length,1432);
assert.equal(all.art.length,270);
assert.equal(Object.keys(raw.images).length,all.art.length);
// A volume may own the reason an illustration is relevant, not another
// copy of its credits, license, URL or image path.
function checkReferences(value){
  if(!value||typeof value!=='object')return;
  if(value.imageId)assert.ok(Object.hasOwn(raw.images,value.imageId),value.imageId);
  if(Array.isArray(value.images))for(const ref of value.images){
    assert.ok(Object.hasOwn(raw.images,ref.id),ref.id);
    assert.ok(Object.keys(ref).every(k=>['id','matchReason'].includes(k)),ref.id);
  }
  for(const nested of Object.values(value))checkReferences(nested);
}
checkReferences(raw.packs);
assert.equal(all.normal.length,606);
assert.equal(all.series.size,27);
assert.equal(all.appendices.length,7);
assert.equal(raw.manifest.totals.appendices,all.appendices.length);
assert.equal(all.byId.size,2342);
assert.deepEqual(all.appendices.map(a=>a.id),[0,3,6,9,13,14,18].map(i=>'appendix-'+i));
assert.deepEqual(lib.volumes.map(cycle=>all.results({view:'appendix',cycle}).length),[1,1,1,2,2]);
assert.ok(all.appendices.every(a=>!/(专有名词|专名总表|编号索引|矩阵码索引|（甲）|（乙）)/.test(a.title)));
for(const i of [1,2,4,5,7,8,10,11,12,15,16,17])assert.equal(all.resolve('appendix-'+i),undefined);
assert.equal(all.appendices.reduce((total,a)=>total+a.raw.rows.length,0),56);
assert.equal(all.results({view:'catalog',q:'ZJ1239'}).filter(d=>d.code==='ZJ1239').length,2);
assert.equal(all.results({view:'catalog',q:'EJ2391'})[0].title,'氧气摧毁者');
const safe=lib.build({cycles:[1]});
for(const [q,expected] of [['AA0001','AA0001'],['AA0052','AA0052'],['AB0080','AB0079–0080'],['AB0099','AB0086 / 0099'],['AR0399','AU0447 / AR0394–0413 / AS0415–0432']]){
  assert.deepEqual(safe.results({view:'catalog',q}).map(r=>r.code),[expected]);
}
const first=safe.results({q:'0076'})[0];
assert.equal(first.id,'c1-bio-001');
assert.match(lib.snippet(first,['0076']),/0044\/0076/);
assert.equal(safe.resolve('c5-card-029'),undefined);
assert.equal(safe.resolve('c2-card-024'),undefined);
assert.equal(safe.resolve('c1-card-025').id,'c1-bio-065');
assert.equal(all.resolve('c1-card-025').id,'c1-bio-065');
assert.equal(all.resolve('c2-card-024').id,'cross-nietzschean');
assert.equal(all.resolve('c2-card-024').stage,'2');
assert.equal(all.resolve('c5-card-029').id,'c5-bio-044');
assert.equal(all.resolve('c2-anth-021').id,'c2-lore-7_1');
assert.equal(all.resolve('c3-anth-033').id,'c3-lore-7_7');
assert.equal(all.resolve('c1-anth-026').id,'c1-bio-053');
assert.equal(all.resolve('c1-anth-sp-035').id,'c5-anth-036');
assert.equal(all.resolve('c5-bio-040').id,'c5-lore-7_3');
assert.equal(all.resolve('c1-bio-043').id,'cross-argo-advisors');
assert.equal(all.resolve('c1-bio-043').stage,'1');
assert.equal(all.resolve('c2-bio-004').id,'cross-argo-advisors');
assert.equal(all.resolve('c2-bio-004').stage,'2');
assert.equal(all.resolve('c2-bio-058').id,'cross-olympians');
assert.equal(all.resolve('c2-bio-058').stage,'2');
assert.equal(all.resolve('c2-card-025').id,'cross-olympians');
assert.equal(all.resolve('c2-card-025').stage,'2');
assert.equal(safe.resolve('c2-anth-021'),undefined);
assert.equal(safe.resolve('c2-bio-004'),undefined);
assert.equal(safe.resolve('c1-bio-043').id,'cross-argo-advisors');
assert.equal(safe.resolve('c1-bio-043').stage,'1');
assert.equal(all.resolve('c5-lore-8_8').id,'c5-bio-044');
assert.equal(all.resolve('c5-card-014').id,'c5-bio-057');
assert.equal(all.resolve('c5-bio-056').id,'c5-lore-7_1');
assert.equal(all.resolve('c5-card-040').id,'c5-lore-9_6');
assert.equal(all.resolve('c1-card-011').id,'c1-lore-8_5');
assert.equal(all.resolve('c2-card-036').id,'c2-lore-8_2');
assert.equal(all.resolve('c4-card-013').id,'c4-lore-8_7');
assert.equal(all.resolve('c5-card-006').id,'c5-lore-8_6');
assert.equal(all.resolve('c5-card-013').id,'cross-mazey');
assert.equal(all.resolve('c5-card-013').stage,'5');
assert.equal(all.catalog.find(c=>c.code==='EJ2791').raw.relatedEntryId,'c5-lore-8_6');
// Chapter names now participate in search, but their hits must not outrank prose.
const gods=all.results({q:'三大神之形态',cycle:5});
assert.equal(gods[0].id,'c5-bio-044');
assert.deepEqual(gods.filter(d=>lib.matchSource(d,['三大神之形态'])!=='档案与出处').map(d=>d.id),['c5-bio-044']);
assert.ok(gods.length>1 && gods.slice(1).every(d=>d.blocks.some(b=>b.chapter?.includes('三大神之形态'))));
for(const f of ['entries-c1','entries-c2','entries-c3','entries-c4','entries-c5','entries-full','cross-profiles','cards-catalog','appendices','external-art','images']){
  const t=read('data/'+f+'.js');
  for(const bad of [/特里斯梅吉斯特斯/,/特里斯墨吉斯托斯/,/特里斯墨吉斯(?!忒斯)/,/赫尔墨斯追猎者/,/忆识剧场/,/凯法利尼亚/,/德尔菲/]){
    assert.ok(!bad.test(t),'Non-official term '+bad+' in '+f);
  }
}
for(const k of all.catalog){
  const t=all.resolve(k.raw.relatedEntryId,k.raw.relatedStage||(all.series.has(k.raw.relatedEntryId)?String(k.cycle):''));
  assert.ok(t,'Unresolved catalog link: '+k.id+' -> '+k.raw.relatedEntryId);
  assert.equal(t.cycle,k.cycle,'Cross-cycle catalog link: '+k.id+' (C'+k.cycle+') -> '+t.id+' (C'+t.cycle+')');
}
assert.equal(safe.resolve('cross-sisyphus','master'),undefined);
assert.equal(safe.resolve('c1-bio-sp-blackbeak'),undefined);
assert.equal(safe.resolve('c1-anth-sp-035'),undefined);
assert.equal(safe.resolve('cross-old-priest','2'),undefined);
assert.equal(safe.results({q:'EJ2391',view:'catalog'}).length,0);
assert.equal(safe.resolve('c1-bio-001').raw.titleCn,cycles[1][0].titleCn);
const additions=all.results({view:'art',kind:'references'});
assert.equal(additions.length,126);
assert.equal(new Set(all.art.map(a=>decodeURIComponent(a.raw.sourceUrl))).size,all.art.length);
const hashes=new Set();
for(const {raw:i} of all.art){
  assert.match(i.src,/^assets\/img\/(lore|references)\/[\w-]+\.(jpg|png)$/);
  assert.equal(raw.images[i.id]?.src,i.src);
  for(const width of [240,480]){
    const thumb=i.src.replace('assets/img/','assets/thumbs/'+width+'/').replace(/\.\w+$/,'.webp');
    const data=fs.readFileSync(path.join(base,thumb));
    assert.equal(data.toString('ascii',0,4),'RIFF',thumb);
    assert.equal(data.readUInt32LE(4)+8,data.length,thumb);
    assert.equal(data.toString('ascii',8,12),'WEBP',thumb);
  }
  const buf=fs.readFileSync(path.join(base,i.src));
  assert.ok(buf.length>1000 && [0xffd8,0x8950].includes(buf.readUInt16BE(0)),i.src);
  const hash=require('node:crypto').createHash('sha256').update(buf).digest('hex');
  assert.ok(!hashes.has(hash),i.src);hashes.add(hash);
  assert.match(decodeURIComponent(i.sourceUrl),/^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|www\.metmuseum\.org\/art\/collection\/search\/\d+$)/);
  if(i.sourceUrl.includes('metmuseum.org/')){
    assert.equal(i.license,'CC0');
    assert.match(i.credit,/The Metropolitan Museum of Art/);
  }
  assert.ok(i.caption&&i.museum&&i.license&&i.refs.length,i.id);
  if(i.reference||i.license.startsWith('CC BY'))assert.ok(i.credit,i.id);
  if(i.license.startsWith('CC'))assert.match(i.licenseUrl,/^https:\/\/creativecommons\.org\//);
  assert.ok(!i.context&&!i.matchReason);
}
for(const [code,id] of Object.entries({AJ0235:'heron_steam',BJ0847:'asclepius_statue',CP1322:'nyx_selene',
  CA1589:'darwin_origin_1859',DC2104:'ur_board',DJ2359:'ur_golden_lyre',EA2751:'kintsugi_cup',
  EJ2391:'oxygen_destroyer_prop',ED2662:'monolith_2001',EJ2979:'urumi_whip_sword',EJ2976:'jabberwock_tenniel',DJ9992:'doomsday_clock_dial',DQ2051:'trinitite_glass'})){
  assert.equal(all.catalog.find(c=>c.code===code).images[0].id,id);
}
assert.equal(all.resolve('c5-lore-7_1').images[0].id,'monolith_2001');
assert.equal(all.resolve('c5-lore-8_3').images[0].id,'oxygen_destroyer_prop');
assert.equal(all.resolve('c5-lore-8_6').images[0].id,'urumi_whip_sword');
assert.equal(all.catalog.find(c=>c.code==='BJ0956').images.length,0);
assert.ok(!safe.resolve('plate-ur_board'));
assert.ok(all.resolve('c3-lore-9_1').images.some(i=>i.caption.includes('雅典娜')));
assert.ok(all.resolve('c3-lore-9_1').images.some(i=>i.caption.includes('阿波罗')));
const imageButton=(i,cls)=>cls==='small-plate'?'<button>thumbnail</button>':'<button>'+i.src+'</button>';
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;');
function render(db,d,q=''){
  const highlight=t=>q?esc(t).replaceAll(q,'<mark>'+q+'</mark>'):esc(t);
  const html=window.archiveReader({lib,db,prefs:{read:[],cleanReading:true},route:{q},ico:window.symbol,esc,highlight,imageButton,
    starButton:()=>'',openLink:(x,s)=>x?s:''})(d);
  assert.ok(html.includes('<h1>') && html.includes('article-end'),d.id);
  assert.ok(!html.includes('>undefined<'),d.id);
  assert.ok(!/(?<![不早晚近])[在于]<span class="fn-wrap/.test(html),'Awkward prep+footnote in '+d.id);
  if(d.kind==='item'||d.blocks)for(const i of d.images.filter(i=>i.reference)){
    assert.ok(html.includes(i.src),d.id+' missing inline '+i.id);
  }
  return html;
}
assert.ok(render(safe,first,'0076').includes('0044/<mark>0076</mark>'));
{
  const mk=(q,find)=>window.archiveReader({lib,db:safe,prefs:{read:[],cleanReading:true},route:{q,find},ico:window.symbol,esc,
    highlight:(t,ts)=>ts.length?ts.reduce((s,w)=>s.replaceAll(w,'<mark>'+w+'</mark>'),esc(t)):esc(t),
    imageButton,starButton:()=>'',openLink:(x,s)=>x?s:''})(first);
  const emptyDoc=mk('0076','');
  assert.ok(emptyDoc.includes('id="doc-q"')&&!emptyDoc.includes('<mark>0076</mark>'),'Global q must not leak into doc highlight when find is empty');
  const activeDoc=mk('其他全局词','0076');
  assert.ok(activeDoc.includes('value="0076"')&&activeDoc.includes('0044/<mark>0076</mark>'),'In-doc find should highlight independently of global q');
}
for(const d of additions){
  const html=render(all,d);
  assert.ok(html.includes(esc(d.raw.credit))&&html.includes(esc(d.raw.sourceUrl)),d.id);
}
assert.deepEqual(all.results({view:'art',cycle:4,kind:'references',q:'棋'}).map(a=>a.raw.id).sort(),['ur_board','ur_rules']);
assert.ok(render(all,all.resolve('plate-theatre_masks')).includes('creativecommons.org/licenses/by/2.0/'));
let renders=0;
for(const db of [all,lib.build({cycles:lib.volumes})]){
  const docs=[...db.byId.values(),...[...db.series.values()].flat(),...[...db.series.keys()].map(id=>db.resolve(id,'through'))];
  for(const d of docs){render(db,d);renders++}
}
console.log('Read views rendered:',renders);

for(let mask=1;mask<32;mask++){
  const cycles=lib.volumes.filter(c=>mask&(1<<(c-1)));
  const db=lib.build({cycles});
  if(cycles.includes(4)){
    for(const q of ['8668','8664'])for(const view of ['all','appendix']){
      assert.equal(db.results({view,q}).some(d=>d.id==='appendix-13'),cycles.includes(5));
    }
  }
  if(cycles.includes(1)){
    for(const [q,c] of [['恶咒',3],['开掘',2]]){
      for(const id of ['c1-lore-8_8','card-1-C1-TITAN-SKYSEER']){
        assert.equal(db.resolve(id).blob.includes(q),cycles.includes(c),id+' '+q);
      }
    }
  }
  for(const d of db.results({view:'art',kind:'references'})){
    assert.ok(d.raw.reference&&d.raw.credit&&d.raw.sourceUrl);
    assert.ok(d.raw.refs.every(x=>cycles.includes(x.cycle)));
  }
  for(const d of db.byId.values()){
    assert.ok(cycles.includes(d.cycle),d.id);
    assert.ok(!d.raw?.spoilerOnly);
    if(d.kind==='art')for(const ref of d.raw.refs)assert.ok(cycles.includes(ref.cycle));
  }
  for(const [id,stages] of db.series){
    assert.equal(db.resolve(id,'master'),undefined);
    assert.ok(db.resolve(id,'through').parts.every(x=>cycles.includes(x.cycle)));
    for(const stage of stages)assert.ok(cycles.includes(stage.cycle));
    for(const c of lib.volumes)if(!cycles.includes(c))assert.ok(!db.resolve(id,c));
  }
  for(const cycle of cycles){
    assert.ok(db.results({view:'people',cycle}).every(d=>d.cycle===cycle));
    assert.ok(db.results({view:'art',cycle}).every(d=>d.raw.refs.some(ref=>ref.cycle===cycle)));
  }
}
console.log('All 31 safe progress combinations, cross-volume boundaries, card collisions, images and 0076 passed.');

// v2.1: prove the prose survives editorial merges, not just the redirect.
const records=window.archiveRecords(lib);
for(const profile of raw.profileIndex){
  for(const c of profile.cycles){
    assert.deepEqual(profile.chapters[c],records.chapterIds(raw.packs[c].stages[profile.id]),profile.id+'@'+c);
  }
}
const normal=lib.build({cycles:lib.volumes});
const legacy=records.migrate({
  saved:['c1-card-025','c1-bio-065','c1-bio-043','c1-bio-044','c5-card-029'],
  read:['c1-card-025','cross-argo-advisors'],recent:['c1-bio-044','c1-bio-043'],
  offsets:{'c1-card-025':785}
});
assert.deepEqual(legacy.saved,['c1-bio-065','cross-argo-advisors@1','c5-bio-044']);
assert.deepEqual(legacy.read,['c1-bio-065','cross-argo-advisors@1']);
assert.equal(legacy.offsets['c1-bio-065'],785);
assert.equal(legacy.positions['c1-bio-065'].legacy,'c1-card-025');
assert.deepEqual(records.migrate(legacy),legacy);
assert.ok(!safe.resolve(legacy.saved.at(-1)));
assert.ok(!safe.results({view:'card',q:'EJ9897'}).length);
assert.ok(!safe.resolve('c1-bio-065').blob.includes('ej9897')&&all.resolve('c1-bio-065').blob.includes('ej9897'));
assert.ok(safe.results({q:'克里特王室与米诺斯王朝人物'}).length>=18);
assert.ok(!normal.resolve('c5-lore-7_1').blob.includes('跨五部认识论总闭环'));
assert.equal(all.resolve('c5-lore-7_1').raw.bodyParas.length,5);
for(const q of ['幻忆剧场模拟运行','奇袭涅墨西斯号','跨五部认识论总闭环','索拉里斯星','0010','0059','1260','1092','6121','6124','4204','8649'])
  assert.ok(all.resolve('c5-lore-7_1').blob.includes(q),q);
for(const d of normal.normal.filter(d=>d.raw.ccVariant)){
  const full=all.resolve(d.id);
  for(const [field] of d.raw.meta||[])assert.ok(full.raw.meta.some(m=>m[0]===field),d.id+' '+field);
  for(const code of d.blob.match(/[a-z]{2}\d{4}/g)||[])assert.ok(full.blob.includes(code),d.id+' '+code);
  if(d.raw.sections)assert.deepEqual(d.raw.sections,full.raw.sections);
}
const cardParas=d=>d.blocks.flatMap(b=>(b.sections||[]).flatMap(s=>s.paras)).map(t=>t.replace(/^【[^】]+】/,'').replace(/\s+/g,''));
let count=0;
for(const [id,stages] of all.series){
  const master=cardParas(all.resolve(id,'master'));
  const standard=stages.filter(t=>t.stage!=='master').flatMap(cardParas);
  assert.equal(master.length,new Set(master).size,id+' repeated paragraph');
  for(const t of standard)assert.ok(master.includes(t),id+' missing paragraph');
  const stageCodes=new Set(stages.filter(t=>t.stage!=='master').flatMap(t=>(all.research.byPage.get(records.ref(t))||[]).flatMap(x=>x.blob.match(/[a-z]{2}\d{4}/g)||[])));
  const masterBlob=all.resolve(id,'master').blob;
  for(const code of stageCodes)assert.ok(masterBlob.includes(code),id+' master missing card code '+code);
  count+=master.length;
}
assert.equal(count,12);
for(const d of [...all.normal,...[...all.series.values()].flat()]){
  if(d.kind==='card')continue;
  for(const b of d.blocks||[]){
    for(const s of b.sections||[])assert.equal(s.role,'visual',d.id+' non-visual section '+s.role);
    const asList=v=>Array.isArray(v)?v:(v?[v]:[]);
    const leads=[...(b.bodyParas||[]),...(b.sections||[]).flatMap(s=>s.paras),...asList(b.prototype),...asList(b.adaptation)]
      .map(t=>(t.match(/^【([^】]{2,120})】/)||[])[1]).filter(Boolean);
    assert.equal(leads.length,new Set(leads).size,d.id+' repeated lead heading');
  }
}
const surface=(db,d,q='')=>render(db,d,q).split('<article class="article">')[1].split('</article>')[0];
const titles=Object.keys(window.archiveCardTopics);
assert.equal(titles.length,137);
assert.equal(Object.keys(raw.manifest.aliases).length,164);
for(const db of [normal,all]){
  const html=new Map();
  const reader=d=>{
    const key=records.ref(d);
    if(!html.has(key))html.set(key,surface(db,d));
    return html.get(key);
  };
  for(const id of Object.keys(raw.manifest.aliases)){
    const anchor=records.oldAnchor(id,db);
    assert.ok(anchor&&reader(db.resolve(id)).includes('id="'+anchor+'"'),id+' -> '+anchor);
  }
  assert.deepEqual(lib.volumes.map(cycle=>db.results({view:'card',cycle}).length),[38,38,40,40,40]);
  assert.equal(db.research.topics.length,196);
  assert.equal(new Set(db.research.topics.map(t=>t.topic)).size,196);
  const sections=new Set();
  for(const t of db.research.topics){
    const dom=reader(t.source);
    assert.ok(dom.includes('id="'+t.anchor+'"'),t.topic);
    const ids=t.slots.length?t.slots.map(s=>s.anchor):t.source.blocks[0].sections.flatMap((s,i)=>s.paras.map((_,j)=>'b0-card'+i+'-p'+j));
    for(const id of ids){
      const key=records.ref(t)+':'+id;
      assert.ok(dom.includes('id="'+id+'"'),key);
      sections.add(key);
    }
  }
  assert.equal(sections.size,1109);
  for(const k of db.catalog){
    const links=db.research.pagesFor(k);
    assert.ok(links.length,k.id);
    for(const x of links){
      assert.equal(x.cycle,k.cycle,k.code);
      assert.ok(db.research.cardsFor(x).includes(k),x.id+' reverse link');
      assert.ok(reader(x).includes('id="'+x.anchor+'"'),x.id+' / '+x.anchor);
      assert.equal(x.specific,['code','combined','range','name'].includes(x.evidence),k.code);
      assert.equal(x.anchor==='cards',x.evidence==='background',k.code);
      assert.equal(/-meta-/.test(x.anchor),x.evidence==='meta',k.code);
    }
    if(k.numbers.size>1)for(const n of k.numbers){
      const [page]=db.research.pagesFor(k,[n]);
      assert.ok(page&&page.cycle===k.cycle&&reader(page).includes('id="'+page.anchor+'"'),n);
      const hit=db.results({view:'card',cycle:k.cycle,q:n}).find(t=>t.origin===k);
      assert.ok(hit&&hit.anchor===page.anchor&&hit.id===page.id&&hit.stage===page.stage,n);
    }
    assert.ok(db.results({view:'card',cycle:k.cycle,q:k.code}).some(t=>t.origin?.id===k.id),k.id);
  }
}
const golden={DC2104:['c4-lore-8_1','b0-body-p2'],AJ0235:['c1-lore-8_3','b0-body-p0'],EJ2391:['c5-lore-8_3','b0-body-p0'],
  EA2751:['c5-lore-8_1','b0-body-p0'],DJ2359:['c4-lore-8_6','b0-body-p1'],AR0585:['c1-bio-065','b0-card0-p1'],
  AS0581:['c1-bio-065','b0-card0-p2'],AS0420:['c1-card-004','b0-card0-p0'],BA1026:['c2-lore-7_6','b0-body-p1'],
  DJ2386:['c4-lore-8_7','b0-body-p0'],BJ0963:['c2-lore-8_5','b0-body-p0'],DU2514:['cross-dahaka','b0-card0-p0'],
  DH2064:['c4-bio-040','b0-body-p1'],BB1228:['c2-card-037','b0-card0-p2'],BB1236:['c2-card-037','b0-card0-p1']};
for(const [q,[id,anchor]] of Object.entries(golden)){
  const first=all.results({view:'card',q})[0];
  assert.equal(first.id,id,q);assert.equal(first.anchor,anchor,q);
}
for(let n=2685;n<=2689;n++)assert.equal(all.results({view:'card',q:'EB'+n})[0].id,'c5-card-039');
assert.equal(all.results({view:'card',q:'ZJ1239'}).filter(t=>t.origin).length,2);
assert.ok(all.resolve('c2-lore-8_5').blob.includes('bj0969《执政官肩甲》、bj0889《攻城塔肩甲》'));
const evidenceCounts={};
for(const k of all.catalog){
  const {evidence}=all.research.pagesFor(k)[0];
  evidenceCounts[evidence]=(evidenceCounts[evidence]||0)+1;
}
for(const [evidence,codes] of Object.entries({
  combined:['BB1228'],range:['BB1236','AB0080'],code:['AS0581','AS0420','DC2575'],name:['BA1026'],
  group:['BB1221','EC3205','EC3206','EC3210'],meta:['AA0003'],
  background:['AA0025','AI0362','AI0363','AI0370','BB1229','BB1230','AB0100','AB0101','BA0982','BA1022']
})){
  for(const q of codes)assert.equal(all.results({view:'card',q})[0].evidence,evidence,q);
}
for(const q of ['三大黑色幽默','迷宫快刀','古代蒸汽动力']){
  const [topic]=safe.results({view:'card',q});
  const article=safe.results({view:'all',q}).find(d=>d.id===topic.id);
  assert.equal(topic.anchor,article.anchor,q);
  assert.equal(lib.matchSource(article,[q]),'专题别名');
  assert.ok(surface(safe,article,q).includes('<mark>'+q+'</mark>'),q);
  assert.ok(!surface(safe,article).includes('匹配专题：'));
}
const artHits=safe.results({view:'card',q:'推石上山'}).filter(d=>d.slots?.length);
assert.ok(artHits.some(t=>t.topic==='c1-card-038'));
assert.ok(!artHits.some(t=>t.topic==='c1-card-007'));
for(const t of artHits)assert.ok(surface(safe,t.source,'推石上山').includes('<mark>推石上山</mark>'));
for(const [q,id] of Object.entries({
  AJ0220:'c1-card-004',AJ0224:'c1-lore-8_7',AB0078:'c1-card-035',AB0116:'c1-bio-002',
  BA0992:'c2-bio-035',BA0995:'c2-bio-044',CA1581:'c3-bio-022',
  EA2737:'c5-bio-048',EA2739:'c5-bio-048',EB2699:'c5-card-039'
})){
  const [t]=all.results({view:'card',q});
  assert.equal(t.id,id,q);
  assert.ok(t.specific&&all.research.pagesFor(t.origin).length>1,q+' retain original association');
}
for(const q of ['大英博物馆','希罗','博物馆']){
  const matches=all.results({view:'catalog',q});
  assert.ok(matches.length);
  for(const d of matches)assert.ok(surface(all,d,q).includes('<mark>'+q+'</mark>'),q+' / '+d.code);
}
const figHtml=surface(all,all.resolve('c4-lore-8_1'));
assert.ok(figHtml.indexOf('ur_board.jpg')>figHtml.indexOf('id="b0-body-p2"')&&figHtml.indexOf('ur_board.jpg')<figHtml.indexOf('id="b0-body-p3"'));
const advisors=surface(all,all.resolve('cross-argo-advisors','1'));
assert.ok(advisors.indexOf('socrates_death_david')>advisors.indexOf('id="b1-body"'));
assert.ok(advisors.indexOf('agrippa_bust_louvre')>advisors.indexOf('id="b3-body"'));
for(const id of ['c1-bio-066','c1-anth-007','c1-anth-009','c5-bio-048'])assert.ok(!all.resolve(id).images.some(i=>i.id==='talos_bronze_vase'));
const typo=window.ArchiveTypography({cleanReading:true},esc,esc);
for(const t of ['《2001 太空漫游》','《1984》','（如果已标 G6，则获得1希望）','（风味文：「获得1点」）','1954 年','（主线 0181 与旧忆 M007 授出，象征傲慢与悲壮）']){
  const notes=[];assert.equal(typo.prose(t,[],notes),t);assert.equal(notes.length,0);
}
assert.ok(surface(all,all.resolve('c5-lore-7_1')).includes('《2001 太空漫游》'));
assert.equal(all.art.length,raw.manifest.totals.lorePlatesUsed);
assert.equal(all.catalog.filter(d=>d.images.length).length,raw.manifest.totals.catalogWithImg);
assert.equal(additions.length,raw.manifest.totals.referencePlates);
console.log('Verified: 164 aliases; 196 studies / 1109 unified paragraphs; 0 duplicate proto/adapt sections; 1432 card routes; source captions, anchors and record migration.',evidenceCounts);
