// node tests/card-search.cjs — same Playwright/ATO_TEST_CHROME setup as reading.cjs.
'use strict';
const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
let browser;
before(async()=>{browser=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined})});
after(async()=>{await browser?.close()});

function search(view,cycle,q,check){
  test(view+' / '+cycle+' / '+q,async t=>{
    const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:960}});
    t.after(()=>ctx.close());
    ctx.setDefaultTimeout(5000);
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(url+'#v='+view);
    await p.locator('.loading').waitFor({state:'detached'});
    if(cycle>1){
      await p.locator('#progress').click();
      await p.locator('#panel [data-upto="'+cycle+'"]').click();
      await p.locator('#panel [data-act=apply]').click();
      await p.locator('#panel').waitFor({state:'hidden'});
      await p.locator('[data-filter=cycle]').selectOption(String(cycle));
    }
    await p.locator('#q').fill(q);
    await p.locator('#q').press('Enter');
    await p.waitForURL(u=>new URLSearchParams(u.hash.slice(1)).get('q')===q);
    await check(p,q);
    assert.deepEqual(errors,[]);
  });
}

// Check the shareable href as well as the actual location after a normal click.
async function follow(p,link,ref,at){
  function checkURL(href){
    const params=new URLSearchParams(new URL(href,url).hash.slice(1));
    const [entry,stage=null]=ref.split('@');
    assert.equal(params.get('entry'),entry);
    assert.equal(params.get('stage'),stage);
    if(at)assert.equal(params.get('at'),at);
  }
  assert.ok(await link.count(),'no result for '+ref);
  checkURL(await link.getAttribute('href'));
  await link.click();
  await p.locator('.article').waitFor();
  checkURL(p.url());
  if(at){
    const target=at==='cards'?'.source-card.background':'#'+at;
    // Abbreviated numbers such as BB1226/1228 can land without a literal mark.
    assert.ok(await p.locator(target+'.landed, '+target+' .match').isVisible(),ref+' → '+at);
  }
}

for(const [cycle,code,ref,at] of [
  [4,'DJ2386','c4-lore-8_7','b0-body-p0'],
  [2,'BJ0963','c2-lore-8_5','b0-body-p0'],
  [4,'DU2514','cross-dahaka@4','b0-card0-p0'],
  [4,'DH2064','c4-bio-040','b0-body-p1'],
  [2,'BB1228','c2-card-037','b0-card0-p2'],
  [2,'BB1236','c2-card-037','b0-card0-p1'],
  [1,'AS0581','c1-bio-065','b0-card0-p2'],
  [1,'AB0080','c1-study-01','b0-body-p3'],
  [2,'BB1221','c2-card-037','b0-card0-p0'],
  [1,'AS0420','c1-card-004','b0-card0-p0'],
  [1,'AI0362','c1-lore-8_3','cards']
]){
  search('catalog',cycle,code,async p=>{
    const row=p.locator('.card-row').filter({has:p.locator('.card-cell b mark',{hasText:code})});
    await follow(p,row.locator('.direct-study'),ref,at);
    if(at==='cards')assert.match(await p.locator('.source-card.background').innerText(),/AI0362/);
    if(code==='BB1221')assert.match(await p.locator('.source-card.background').innerText(),/牌组概述/);
    if(code==='AB0080')assert.match(await p.locator('#'+at).innerText(),/沿岸贸易站/);
    if(code==='AS0581')assert.match(await p.locator('#'+at).innerText(),/黑血藏秘筒/);
    if(at!=='cards')await visibleHit(p,code);
  });
}

async function visibleHit(p,q){
  const marks=p.locator('.article mark:visible',{hasText:q});
  assert.ok(await marks.evaluateAll(nodes=>nodes.some(el=>{
    const r=el.getBoundingClientRect();
    return r.top>=document.querySelector('.reader-head').getBoundingClientRect().bottom&&r.bottom<=innerHeight;
  })),q+' must be highlighted in the reading viewport');
  assert.match(await p.locator('#matches').innerText(),/[1-9]/);
}

for(const view of ['all','card']){
  search(view,1,'三大黑色幽默',async(p,q)=>{
    const link=p.locator('.row-link[data-ref="c1-lore-8_6"]');
    await follow(p,link,'c1-lore-8_6');
    await visibleHit(p,q);
  });
}

search('card',1,'古典希腊海战武备体系',async(p,q)=>{
  await follow(p,p.locator('.row-link[data-ref="c1-card-001"]'),'c1-card-001');
  assert.equal(await p.locator('.article h1 mark').innerText(),q);
  await visibleHit(p,q);
});

search('card',1,'推石上山',async(p,q)=>{
  const link=p.locator('.row-link[data-ref="c1-lore-8_3"]');
  assert.equal(await link.count(),1);
  await follow(p,link,'c1-lore-8_3');
  await visibleHit(p,q);
  assert.ok(await p.locator('figcaption mark.match').count());
});

for(const view of ['all','card'])search(view,4,'生命价值 诅咒交换',async(p,q)=>{
  const link=p.locator('.row-link[data-ref="c4-lore-7_1"]');
  await follow(p,link,'c4-lore-7_1','b0-body-p1');
  const hits=await p.locator('#b0-body-p1 mark').allInnerTexts();
  for(const term of q.split(' '))assert.ok(hits.includes(term),term);
});
