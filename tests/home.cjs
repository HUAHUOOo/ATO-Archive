// node tests/home.cjs — same Playwright/ATO_TEST_CHROME setup as reading.cjs.
'use strict';
const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
const sizes={people:4,all:3,cross:4,art:4};
const groups=Object.keys(sizes);
let browser;
before(async()=>{browser=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined})});
after(async()=>{await browser?.close()});

function scenario(label,run,{width=1440,recent=[],cycles=[1]}={}){
  test(label,async t=>{
    const ctx=await browser.newContext({offline:true,viewport:{width,height:900}});
    t.after(()=>ctx.close());
    ctx.setDefaultTimeout(10000);
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    if(recent.length||cycles.length>1)await p.addInitScript(data=>{
      localStorage.setItem('ato.archive.v2',JSON.stringify(data));
    },{cycles,recent});
    await p.goto(url+'#home');
    await p.locator('#home-art').waitFor();
    await run(p);
    assert.deepEqual(errors,[]);
  });
}

const shuffle=(p,key)=>p.locator('button[data-shuffle="'+key+'"]');
const resumes=p=>p.locator('#main .recent a[data-ref], #main a.resume[data-ref]');
const titles=p=>p.locator('#main .row-title h2').allTextContents();
async function snapshot(p,cycle){
  const rows=await p.evaluate(keys=>Object.fromEntries(keys.map(key=>{
    const links=document.querySelectorAll('#home-'+key+' a[data-ref]');
    return [key,Array.from(links,a=>{
      const img=a.querySelector('img');
      return {ref:a.dataset.ref,src:img?.dataset.original||img?.getAttribute('src')};
    })];
  })),groups);
  const images=[await p.locator('.mural').getAttribute('src')];
  if(cycle===1)assert.ok(!rows.people.some(x=>x.ref==='c1-bio-068'),'ambiguous short heading: 海妖');
  for(const key of groups){
    const cards=rows[key];
    assert.equal(cards.length,sizes[key],key);
    assert.equal(new Set(cards.map(c=>c.ref)).size,cards.length,'duplicate entry in '+key);
    for(const {ref,src} of cards){
      if(key==='art')assert.match(ref,/^plate-/);
      else if(key==='cross')assert.ok(ref.startsWith('cross-')&&ref.endsWith('@'+cycle),'wrong cross stage: '+ref);
      else assert.ok(ref.startsWith('c'+cycle+'-'),'wrong story: '+ref);
      assert.ok(src,'missing image for '+ref);
      images.push(src);
    }
  }
  // Compare original files; the same plate can appear as a 240 or 480 px preview.
  assert.equal(new Set(images).size,images.length,'repeated home illustration: '+images.join(', '));
  return rows;
}
async function change(p,key,cycle=1){
  const before=await snapshot(p,cycle);
  await shuffle(p,key).click();
  const after=await snapshot(p,cycle);
  for(const other of groups.filter(k=>k!==key))assert.deepEqual(after[other],before[other],other+' changed too');
  const previous=new Set(before[key].map(c=>c.ref));
  for(const card of after[key])assert.ok(!previous.has(card.ref),key+' repeated '+card.ref);
  return after;
}

scenario('home: each section shuffles independently and no two images repeat',async p=>{
  assert.deepEqual(await titles(p),['核心人物','考据选读','跨循环词条','艺术图录']);
  assert.equal(await resumes(p).count(),0);
  for(const key of [...groups,...groups])await change(p,key);
});

scenario('home: favorite and selections survive opening an entry and returning',async p=>{
  const batch=await change(p,'people'),ref=batch.people[0].ref;
  const star=p.locator('#home-people [data-star="'+ref+'"]');
  await star.click();
  assert.equal(await star.getAttribute('aria-pressed'),'true');
  await p.locator('#home-people a[data-ref="'+ref+'"]').click();
  const readerStar=p.locator('.reader-head [data-star="'+ref+'"]');
  assert.equal(await readerStar.getAttribute('aria-pressed'),'true');
  await p.locator('.reader-head [data-act="back"]').click();
  await p.locator('#home-art').waitFor();
  assert.deepEqual(await snapshot(p,1),batch);
  assert.equal(await resumes(p).first().getAttribute('data-ref'),ref);
  assert.equal(await star.getAttribute('aria-pressed'),'true');
  await star.click();
  assert.equal(await star.getAttribute('aria-pressed'),'false');
});

const recent=['c1-bio-065','c1-bio-066','c1-lore-8_3','c1-lore-8_6'];
scenario('home: show only the three most recent unlocked entries, after art',async p=>{
  assert.deepEqual(await titles(p),['核心人物','考据选读','跨循环词条','艺术图录','继续阅读']);
  assert.deepEqual(await resumes(p).evaluateAll(links=>links.map(a=>a.dataset.ref)),recent.slice(0,3));
  await p.locator('[data-volume="3"]').click();
  await p.locator('#panel [data-act="apply"]').click();
  await p.locator('[data-volume="3"][aria-pressed=true]').waitFor();
  await change(p,'all',3);
  await p.locator('#progress').click();
  await p.locator('#panel [data-upto="1"]').click();
  await p.locator('#panel [data-act="apply"]').click();
  await p.locator('[data-volume="1"][aria-pressed=true]').waitFor();
  await change(p,'art');
  assert.deepEqual(await resumes(p).evaluateAll(links=>links.map(a=>a.dataset.ref)),recent.slice(0,3));
},{recent:['c3-bio-047','cross-olympians@2',...recent]});

scenario('home: mobile controls fit and work at narrow widths',async p=>{
  for(const width of [320,390]){
    await p.setViewportSize({width,height:800});
    for(const key of groups){
      await change(p,key);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+key);
      assert.ok(await shuffle(p,key).evaluate(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=-1&&r.right<=innerWidth+1;
      }),key+' button clipped');
    }
  }
},{width:320,recent});

scenario('home: new visits draw fresh batches; profiles stay in their own row',async p=>{
  let old=await snapshot(p,1);
  for(const action of [()=>p.reload(),()=>p.locator('.brand').click()]){
    await action();
    await p.locator('#home-cross').waitFor();
    const batch=await snapshot(p,1);
    for(const key of groups)assert.ok(batch[key].every(x=>!old[key].some(y=>y.ref===x.ref)),key);
    old=batch;
  }
  assert.equal(await p.locator('#home-cross .stage-trail span').count(),4);
  await p.locator('#home-cross a[data-ref]').first().click();
  await p.locator('.reader-head [data-act="back"]').click();
  await p.locator('#home-art').waitFor();
  assert.deepEqual(await snapshot(p,1),old);
  assert.equal(await resumes(p).count(),0);
  for(const kind of ['cross','bio']){
    await p.locator('.row-actions button[data-kind="'+kind+'"]').click();
    const refs=await p.locator('main a[data-ref]').evaluateAll(as=>as.map(a=>a.dataset.ref));
    assert.ok(refs.length>4&&refs.every(id=>kind==='cross'?id.startsWith('cross-'):id.includes('-bio-')));
    await p.locator('.brand').click();
  }
});

scenario('home: shuffle independently across five opened volumes, no master shortcuts',async p=>{
  await p.setViewportSize({width:320,height:800});
  for(const c of [5,4,3,2,1]){
    await p.locator('[data-volume="'+c+'"]').click();
    await p.locator('[data-volume="'+c+'"][aria-pressed="true"]').waitFor();
    for(const key of groups)await change(p,key,c);
    assert.equal(await p.locator('#home-cross [aria-current="step"]').count(),4);
    assert.ok(await p.locator('#home-cross .stage-trail').evaluateAll(trails=>
      trails.every(t=>t.scrollWidth<=t.clientWidth+1&&t.firstElementChild.offsetTop===t.lastElementChild.offsetTop)
    ),'stage trail should fit one row');
  }
},{cycles:[1,2,3,4,5]});

scenario('reader: branch search opens its notes; local evidence and reciprocal links',async p=>{
  await p.goto(url+'#entry=c2-study-04');
  const notes=p.locator('.article details.branch-notes').first();
  await notes.waitFor();
  assert.ok(!await notes.evaluate(el=>el.open));
  assert.equal(await p.locator('.basis [data-basis="推测关联"]').count(),1);
  await p.goto(url+'#entry=c2-study-04&find='+encodeURIComponent('0040 检查 C4'));
  await p.locator('.branch-notes[open] mark').first().waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(url+'#v=catalog&q=AP0389');
  await p.locator('.card-cell').first().click();
  assert.equal(await p.locator('#primary [data-ref="c1-bio-062"]').count(),1);
  await p.locator('#others [data-ref="cross-nymph-taxonomy@1"]').click();
  await p.locator('#b0-body-p1').waitFor();
  assert.ok(await p.locator('#cards a[data-ref]').filter({hasText:'AP0389'}).count());
},{width:390,cycles:[1,2]});
