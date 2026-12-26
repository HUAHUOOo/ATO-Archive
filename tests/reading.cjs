// node tests/reading.cjs — same Playwright/ATO_TEST_CHROME setup as browser.cjs.
'use strict';
const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
const bio='c1-bio-065', article='entry='+bio;
const star='.reader-head [data-star]', body='[data-chapter="b0-body"]';
const read='.article-end [data-act=read]';
let browser;
before(async()=>{browser=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined})});
after(async()=>{await browser?.close()});

// Every scenario has its own temporary storage. Only pages within one scenario share it.
function scenario(name,check){
  test(name,async t=>{
    const ctx=await browser.newContext({viewport:{width:1440,height:960}});
    t.after(()=>ctx.close());
    ctx.setDefaultTimeout(5000);
    const errors=[];
    ctx.on('page',page=>page.on('pageerror',e=>errors.push(e.message)));
    await check(ctx);
    assert.deepEqual(errors,[]);
  });
}
async function open(ctx,hash){
  const p=await ctx.newPage();
  await p.goto(url+'#'+hash);
  await p.locator('.loading').waitFor({state:'detached'});
  return p;
}
async function upto(p,cycle){
  await p.locator('#progress').click();
  await p.locator('#panel [data-upto="'+cycle+'"]').click();
  await p.locator('#panel [data-act=apply]').click();
  await p.locator('#panel').waitFor({state:'hidden'});
}
async function pressed(p,selector,expected){
  assert.equal(await p.locator(selector).getAttribute('aria-pressed'),String(expected),selector);
}

for(const add of [true,false]){
  scenario('two tabs: theme change preserves '+(add?'new':'removed')+' favorite and chapter',async ctx=>{
    const a=await open(ctx,article);
    if(!add)await a.locator(star).click();
    const b=await open(ctx,article);
    await pressed(b,star,!add);
    await a.locator(star).click();
    await a.locator(body).click();
    await pressed(a,star,add);
    await pressed(a,body,true);
    await a.close();
    await b.locator('#theme').click();
    await b.reload();
    assert.equal(await b.locator('html').getAttribute('data-theme'),'dark');
    await pressed(b,star,add);
    await pressed(b,body,true);
  });
}

scenario('two tabs: changing font size preserves a chapter marked elsewhere',async ctx=>{
  const a=await open(ctx,article), b=await open(ctx,article);
  await a.locator(body).click();
  await a.close();
  await b.locator('.reader-head [data-act=type]').click();
  await b.locator('#size').selectOption('22');
  await b.locator('#panel .primary[data-act=close]').click();
  await b.reload();
  await pressed(b,body,true);
  await b.locator('.reader-head [data-act=type]').click();
  assert.equal(await b.locator('#size').inputValue(),'22');
});

scenario('two tabs: closing a stationary tab does not rewind the other reader',async ctx=>{
  const a=await open(ctx,article),b=await open(ctx,article);
  async function at(p,key){
    await p.locator('.toc [data-jump="'+key+'"]').evaluate(el=>el.click());
    await p.waitForFunction(([id,key])=>JSON.parse(localStorage.getItem('ato.archive.v2')).positions[id]?.anchor===key,[bio,key]);
  }
  await at(a,'b0-proto');
  await at(b,'b0-adapt');
  await a.close();
  assert.equal(await b.evaluate(id=>JSON.parse(localStorage.getItem('ato.archive.v2')).positions[id].anchor,bio),'b0-adapt');
});

scenario('a malformed local record is not overwritten just by opening and reading',async ctx=>{
  const seed=await open(ctx,'home');
  await seed.evaluate(()=>localStorage.setItem('ato.archive.v2','{"saved":'));
  await seed.close();
  const p=await open(ctx,article);
  await p.locator(star).click();
  await pressed(p,star,true);
  assert.equal(await p.evaluate(()=>localStorage.getItem('ato.archive.v2')),'{"saved":');
});

scenario('old chapters survive, while the added research section stays unread until selected',async ctx=>{
  const seed=await open(ctx,'home');
  await seed.evaluate(id=>localStorage.setItem('ato.archive.v2',JSON.stringify({
    chapters:{[id]:['b0-body','b0-card0','b0-card1','b0-card2']}
  })),bio);
  await seed.close();
  const p=await open(ctx,article);
  assert.equal(await p.locator('.section-count').innerText(),'已读 4 / 5 节');
  await p.locator('[data-chapter="b0-study"]').click();
  assert.equal(await p.locator('.section-count').innerText(),'已读 5 / 5 节');
  assert.equal(await p.locator(read).innerText(),'已读 · 撤销');
  await p.locator(read).click();
  assert.equal(await p.locator('.section-count').innerText(),'已读 0 / 5 节');
});

scenario('through: marking I read does not complete II or lose hidden chapters',async ctx=>{
  const p=await open(ctx,'entry=cross-olympians&stage=through');
  const sections=p.locator('.article [data-chapter]');
  async function progress(done,total){
    assert.equal(await sections.count(),total);
    assert.equal(await p.locator('.article [data-chapter][aria-pressed=true]').count(),done);
    assert.equal((await p.locator('.toc .section-count').innerText()).replace(/\s/g,''),'已读'+done+'/'+total+'节');
    assert.equal(await p.locator(read).innerText(),done===total?'已读 · 撤销':'标为已读');
  }
  await p.locator(read).click();
  await progress(3,3);
  await upto(p,2);
  await progress(3,7);
  const second=p.locator('.article [data-chapter^="v2-"]');
  assert.equal(await second.count(),4);
  assert.deepEqual(await second.evaluateAll(els=>els.map(e=>e.getAttribute('aria-pressed'))),Array(4).fill('false'));
  await second.first().click();
  await progress(4,7);
  await upto(p,1);
  await progress(3,3);
  await p.reload();
  await upto(p,2);
  await p.reload();
  await progress(4,7);
  assert.equal(await second.first().getAttribute('aria-pressed'),'true');
});

scenario('appendix-13: 8668 is searchable and visible only with V unlocked',async ctx=>{
  const p=await open(ctx,'v=appendix&q=8668');
  const result=p.locator('.result [data-ref="appendix-13"]');
  await upto(p,4);
  assert.equal(await result.count(),0,'8668 leaked from appendix-13 in search');
  await p.goto(url+'#v=appendix&entry=appendix-13&find=8668');
  const table=p.locator('.article tbody');
  await table.waitFor();
  const rows=table.locator('tr').filter({hasText:'8668'});
  assert.equal(await rows.count(),0,'8668 leaked in the appendix table');
  await upto(p,5);
  assert.equal(await rows.count(),2,'both rows should return with V');
  await p.goto(url+'#v=appendix&q=8668');
  await result.waitFor();
  assert.equal(await result.count(),1);
});

async function atAdaptation(p){
  const distance=await p.locator('#b0-adapt-p0').evaluate(el=>
    el.getBoundingClientRect().top-document.querySelector('.reader-head').getBoundingClientRect().bottom-32);
  assert.ok(Math.abs(distance)<3,'expected adaptation paragraph at reading edge, off by '+distance+'px');
}

scenario('v2 chapters and saved positions resume at the merged adaptation',async ctx=>{
  const seed=await open(ctx,'home');
  // The fixture uses the historical format; only observable reading behavior is asserted.
  await seed.evaluate(id=>localStorage.setItem('ato.archive.v2',JSON.stringify({
    cycles:[1],chapters:{[id]:['b0-card2']},positions:{[id]:{anchor:'b0-card2-p0',delta:0}}
  })),bio);
  await seed.close();
  const p=await open(ctx,article);
  await pressed(p,'[data-chapter="b0-adapt"]',true);
  await pressed(p,body,false);
  await atAdaptation(p);
  await p.reload();
  await pressed(p,'[data-chapter="b0-adapt"]',true);
  await atAdaptation(p);
});

scenario('old deep link lands on adaptation and copies a current paragraph link',async ctx=>{
  const p=await open(ctx,article+'&at=b0-card2-p0');
  await atAdaptation(p);
  // Keep the real clipboard untouched, even in headless Chrome.
  await p.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}});
  });
  // Playwright's scroll-into-view can move the text beneath this sticky toolbar.
  await p.locator('.reader-head [data-act=copy]').evaluate(el=>el.click());
  const copied=new URL(await p.evaluate(()=>window.copied));
  const params=new URLSearchParams(copied.hash.slice(1));
  assert.equal(params.get('entry'),bio);
  assert.equal(params.get('at'),'b0-adapt-p0');
  await p.goto(url+'#home');
  await p.goto(url+'#'+article);
  await atAdaptation(p);
});

scenario('a reused paragraph ID: old explicit link, unknown edition and current copy',async ctx=>{
  const link='entry=c1-lore-8_3&at=b0-body-p2';
  const p=await open(ctx,link+'&rev=21');
  assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('at'),'b0-body-p3');
  await p.goto(url+'#'+link);
  const choice=p.locator('#b0-body-p2 .legacy-jump');
  await choice.click();
  const here=new URLSearchParams(new URL(p.url()).hash.slice(1));
  assert.equal(here.get('at'),'b0-body-p3');
  assert.ok(here.get('place'));
  await p.goto(url+'#'+link+'&rev=23');
  await p.locator('#b0-body-p2.landed').waitFor();
  assert.equal(await p.locator('.legacy-jump').count(),0);
  await p.goto(url+'#'+link+'&rev=23&place='+here.get('place'));
  await p.locator('#b0-body-p3.landed').waitFor();
});

scenario('v2.5 merged links, withdrawn images and real backup survive a reload',async ctx=>{
  const key='ato.archive.v2', withdrawn='plate-faust_delacroix';
  const prior={revision:23,cycles:[1],read:['c1-bio-048',bio],saved:['c1-bio-048',withdrawn]};
  const p=await open(ctx,'home');
  await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,prior]);
  await p.reload();
  await p.goto(url+'#entry=c1-bio-048&at=b0-body-p1&rev=23&place=body-1qatpc7');
  await p.locator('#b0-body-p0.landed').waitFor();
  assert.match(p.url(),/entry=cross-polyphemos/);
  await pressed(p,star,true);
  await pressed(p,body,true);
  await pressed(p,'[data-chapter="b0-adapt"]',false);
  await p.goto(url+'#entry='+withdrawn);
  await p.locator('.article .study-sources a').waitFor();
  assert.match(await p.locator('.article').innerText(),/已撤图|已从图录中撤下/);
  await pressed(p,star,true);
  await p.reload();
  await pressed(p,star,true);
  const get=suffix=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+suffix);
  assert.deepEqual(await get('.before-2.7'),prior);
  const saved=await get('');
  assert.equal(saved.revision,27);
  assert.deepEqual(saved.read,[bio]);
  assert.deepEqual(saved.cycles,[1]);
  assert.equal(saved.full,false);
  await p.locator('#rail [data-act=options]').evaluate(e=>e.click());
  await p.evaluate(()=>{
    HTMLAnchorElement.prototype.click=function(){
      window.downloaded=fetch(this.href).then(r=>r.json());
    };
  });
  await p.locator('[data-backup="2.7"]').click();
  const snapshot=await p.evaluate(()=>window.downloaded);
  assert.equal(snapshot.schema,'ato-records-2');
  assert.equal(snapshot.revision,23);
  assert.deepEqual(snapshot.saved,prior.saved);
  assert.deepEqual(snapshot.read,prior.read);
  assert.equal(snapshot.cycles,undefined);
  assert.equal(snapshot.full,undefined);
});

scenario('v2.5 full-only paragraph and consolidated card detail reopen in their new places',async ctx=>{
  const p=await open(ctx,'home');
  await p.evaluate(()=>localStorage.setItem('ato.archive.v2',JSON.stringify({revision:23,full:true})));
  await p.reload();
  await p.goto(url+'#entry=c1-bio-048&at=b0-body-p1&rev=23&place=body-1qatpc7');
  await p.locator('#b0-body-p1.landed').waitFor();
  assert.match(p.url(),/stage=master/);
  assert.match(await p.locator('#b0-body-p1').innerText(),/故事集 II/);
  await p.goto(url+'#entry=c5-card-026&at=b0-card1-p1&rev=23&place=card1-1op5y1v');
  await p.locator('#b0-card1-p0.landed').waitFor();
  await p.goto(url+'#entry=c5-card-026&at=b0-card1-p1&rev=23');
  await p.locator('#b0-card1-p1.landed').waitFor();
});

scenario('upgrade, import backup and reload retain old progress without unlocking new volumes',async ctx=>{
  const p=await open(ctx,'home');
  const storage='ato.archive.v2',r='cross-olympians@through';
  const old={cycles:[1],saved:[bio],read:[r],chapters:{[bio]:['b0-card2']}};
  await p.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[storage,old]);
  await p.reload();
  await p.goto(url+'#entry=cross-olympians&stage=through');
  await p.waitForSelector('.section-count');
  const get=suffix=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),storage+suffix);
  assert.deepEqual(await get('.before-2.3'),old);
  await upto(p,2);
  assert.equal(await p.locator('.section-count').innerText(),'已读 3 / 7 节');
  const imported={schema:'ato-records-2',revision:21,saved:['c5-bio-044'],full:true,
    positions:{'c1-lore-8_3':{anchor:'b0-body-p2',delta:61}}};
  await p.locator('#import').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))});
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).saved.includes('c5-bio-044'),storage);
  const before=await get('.before-import'),after=await get('');
  assert.deepEqual(before.saved,[bio]);
  assert.equal(after.full,false);
  assert.deepEqual(after.cycles,[1,2]);
  assert.deepEqual(after.positions['c1-lore-8_3'],{anchor:'b0-body-p3',delta:0});
  assert.deepEqual(after.chapters[bio],['b0-adapt']);
  assert.equal(after.revision,27);
  // Inspect the download from inside the temporary tab; don't write to Downloads.
  await p.evaluate(()=>{
    HTMLAnchorElement.prototype.click=function(){
      window.downloaded=fetch(this.href).then(r=>r.json());
    };
  });
  await p.locator('#rail [data-act=options]').evaluate(e=>e.click());
  await p.setViewportSize({width:320,height:700});
  for(const label of ['import','2.3']){
    const button=p.locator('[data-backup="'+label+'"]');
    await button.click();
    const backup=await p.evaluate(()=>window.downloaded);
    assert.equal(backup.schema,'ato-records-2');
    assert.deepEqual(backup.saved,[bio]);
    assert.deepEqual(backup.chapters[bio],['b0-adapt']);
    assert.equal(backup.full,undefined);
    assert.equal(backup.cycles,undefined);
  }
  assert.ok(await p.locator('#panel .actions').first().evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  assert.deepEqual((await get('')).saved,after.saved);
});
