// node tests/lazy-loading.cjs — use the same Playwright/ATO_TEST_CHROME setup as reading.cjs.
'use strict';
const assert=require('node:assert/strict');
const {test,before,after}=require('node:test');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'index.html')).href;
const storage='ato.archive.v2';
let browser;
before(async()=>{browser=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined})});
after(async()=>{await browser?.close()});

function scenario(name,check){
  test(name,async t=>{
    const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:960},deviceScaleFactor:1});
    t.after(()=>ctx.close());
    ctx.setDefaultTimeout(10000);
    const errors=[];
    ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await check(ctx);
    assert.deepEqual(errors,[]);
  });
}

// Keep actual file:// requests, including failed fetches and duplicate attempts.
// Never seed a user's normal browser, and never reset a tab's storage on reload.
async function tab(ctx,hash,{prefs,failSecond=false}={}){
  const p=await ctx.newPage(),scripts=[];
  if(prefs)await p.addInitScript(([key,data])=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(data));
  },[storage,prefs]);
  p.on('request',r=>{
    if(r.resourceType()==='script')scripts.push(new URL(r.url()).pathname.split('/').pop());
  });
  if(failSecond)await p.route(/\/entries-c2\.js(?:\?.*)?$/,r=>r.abort('failed'),{times:1});
  await go(p,hash);
  return {p,requested(...expected){
    const actual=scripts.map(s=>s.match(/^entries-(?:c([1-5])|full)\.js$/)).filter(Boolean).map(m=>m[1]?Number(m[1]):'full');
    assert.deepEqual(actual.sort(),expected.sort(),p.url());
    assert.equal(scripts.filter(s=>s==='images.js').length,1,'one shared image library per page');
  }};
}
const go=(p,hash)=>p.goto(url+'#'+hash);
const read=p=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),storage);
async function ready(p,text){
  await p.bringToFront();
  await p.waitForFunction(expected=>document.querySelector('#progress')?.textContent.trim()===expected
    &&!document.querySelector('#main .loading'),text);
}
async function upto(p,c){
  await p.bringToFront();
  await p.locator('#progress').click();
  await p.locator('#panel [data-upto="'+c+'"]').click();
  await p.locator('#panel [data-act=apply]').click();
}

scenario('offline: load only selected entries and reuse cached scripts without leaking locked results',async ctx=>{
  const {p,requested}=await tab(ctx,'v=all&q=CU1792');
  await ready(p,'已开启至 I');
  await p.locator('#main .empty').waitFor();
  requested(1);
  await upto(p,3);
  await ready(p,'已开启至 III');
  const result=p.locator('.row-link[data-ref="c3-bio-047"]');
  await result.waitFor();
  await p.locator('.row-link[data-ref="card-3-CU1792"]').waitFor();
  requested(1,2,3);
  await upto(p,1);
  await ready(p,'已开启至 I');
  await p.locator('#main .empty').waitFor();
  assert.equal(await result.count(),0);
  await go(p,'v=card&q=BJ0963');
  await p.locator('#main .empty').waitFor();
  await upto(p,3);
  await ready(p,'已开启至 III');
  await p.locator('.row-link[data-ref="c2-lore-8_5"]').waitFor();
  requested(1,2,3);
});

scenario('offline: non-contiguous II + IV opens a legacy target without loading I, III or V',async ctx=>{
  const {p,requested}=await tab(ctx,'entry=c2-card-020',{prefs:{cycles:[2,4],saved:['c1-bio-065','c2-card-020']}});
  await ready(p,'已开启 II、IV');
  await p.locator('#b0-body-p2').waitFor();
  const route=new URLSearchParams(new URL(p.url()).hash.slice(1));
  assert.equal(route.get('entry'),'c2-bio-067');
  assert.equal(route.get('at'),'b0-body-p2');
  await go(p,'v=card&q=DC2104');
  await p.locator('.row-link[data-ref="c4-lore-8_1"]').waitFor();
  await go(p,'v=saved');
  await p.locator('.row-link[data-ref="c2-bio-067"]').waitFor();
  assert.equal(await p.locator('.row-link[data-ref="c1-bio-065"]').count(),0);
  assert.ok((await read(p)).saved.includes('c1-bio-065'));
  requested(2,4);
  // IV loaded before I: duplicate codes keep the original catalog order and IDs.
  await go(p,'v=catalog&q=ZJ1239');
  const ids=()=>p.locator('.card-cell').evaluateAll(nodes=>nodes.map(el=>el.dataset.ref));
  assert.deepEqual(await ids(),['card-4-ZJ1239']);
  await upto(p,4);
  await ready(p,'已开启至 IV');
  assert.deepEqual(await ids(),['card-1-ZJ1239','card-4-ZJ1239']);
  requested(1,2,3,4);
});

scenario('offline: full spoilers open all five volumes including full-only passages',async ctx=>{
  const {p,requested}=await tab(ctx,'entry=c5-lore-7_1',{prefs:{cycles:[1],full:true}});
  await ready(p,'全剧透');
  await p.locator('.article').filter({hasText:'跨五部认识论总闭环'}).waitFor();
  await go(p,'entry=cross-olympians&stage=master');
  await p.locator('.article h1').filter({hasText:'奥林匹斯神权弧光'}).waitFor();
  requested(1,2,3,4,5,'full');
  await upto(p,5);
  await ready(p,'已开启至 V');
  await go(p,'entry=c5-lore-7_1');
  await p.locator('.article').waitFor();
  assert.doesNotMatch(await p.locator('.article').innerText(),/跨五部认识论总闭环/);
  requested(1,2,3,4,5,'full');
});

scenario('offline: unlocking I–V normally never requests the extra full-spoiler pack',async ctx=>{
  const {p,requested}=await tab(ctx,'home',{prefs:{cycles:[1,2,3,4,5]}});
  await ready(p,'已开启至 V');
  requested(1,2,3,4,5);
});

scenario('offline: a locked deep link in a second tab follows remote unlock and relock',async ctx=>{
  const first=await tab(ctx,'home');
  await ready(first.p,'已开启至 I');
  const second=await tab(ctx,'entry=c2-lore-8_5');
  const {p}=second;
  await p.locator('#main .empty').waitFor();
  second.requested(1);
  await upto(first.p,2);
  await ready(p,'已开启至 II');
  await p.locator('.article').filter({hasText:'BJ0963'}).waitFor();
  await upto(first.p,1);
  await ready(p,'已开启至 I');
  assert.equal(await p.locator('.article').count(),0);
  first.requested(1,2);
  second.requested(1,2);
});

for(const boot of [true,false]){
  scenario('offline: retry a failed volume at '+(boot?'startup':'unlock')+' without losing the reader record',async ctx=>{
    const prefs={cycles:boot?[1,2]:[1],saved:['c1-bio-065'],chapters:{'c1-bio-065':['b0-body']}};
    const {p,requested}=await tab(ctx,'v=all&q=BJ0963',{prefs,failSecond:true});
    if(!boot){
      await ready(p,'已开启至 I');
      await upto(p,2);
    }
    const retry=p.locator('[data-act="retry-load"]');
    await retry.waitFor();
    async function retained(){
      const state=await read(p);
      assert.deepEqual(state.saved,prefs.saved);
      assert.deepEqual(state.chapters,prefs.chapters);
    }
    await retained();
    await retry.click();
    await ready(p,'已开启至 II');
    await p.locator('.row-link[data-ref="c2-lore-8_5"]').waitFor();
    await retry.waitFor({state:'hidden'});
    await retained();
    requested(1,2,2);
  });
}

async function picture(locator,pattern){
  await locator.scrollIntoViewIfNeeded();
  const {src,width}=await locator.evaluate(async image=>{
    await image.decode();
    return {src:image.currentSrc,width:image.naturalWidth};
  });
  const path=new URL(src).pathname;
  assert.match(path,pattern);
  const size=path.match(/\/thumbs\/(\d+)\//);
  if(size)assert.ok(width>0&&width<=Number(size[1]),path+' decoded to '+width+'px');
  return src;
}
scenario('offline: previews decode at the correct size, reading and zoom retain the same original',async ctx=>{
  const {p,requested}=await tab(ctx,'home');
  await ready(p,'已开启至 I');
  const small=/\/assets\/thumbs\/240\/.+\.webp$/;
  const tile=/\/assets\/thumbs\/480\/.+\.webp$/;
  const original=/\/assets\/img\//;
  await picture(p.locator('.mural'),original);
  await picture(p.locator('.portraits .frame img').first(),tile);
  await go(p,'v=all&q=米诺斯');
  await picture(p.locator('.row-link .thumb img').first(),small);
  await go(p,'v=art');
  await picture(p.locator('.art-grid .frame img').first(),tile);
  await go(p,'entry=c1-bio-065');
  const plate=p.locator('.article .large-plate:visible').first();
  const src=await picture(plate.locator('img'),original);
  await plate.click();
  assert.equal(await picture(p.locator('#viewer img'),original),src);
  requested(1);
});

scenario('offline: a missing WebP preview falls back to the corresponding original',async ctx=>{
  await ctx.route(/\/thumbs\/480\/.+\.webp$/,r=>r.abort('failed'));
  const {p}=await tab(ctx,'home');
  await ready(p,'已开启至 I');
  const fallback=p.locator('.portraits .frame img[src^="assets/img/"]').first();
  await picture(fallback,/\/assets\/img\//);
  assert.equal(await fallback.getAttribute('data-original'),null);
});

scenario('static hosting: deep link, added volume and thumbnails respect the repository prefix',async ctx=>{
  // Simulate the Pages project path without connecting to the published site.
  const prefix='https://archive.test/ATO-Archive/',unexpected=[];
  await ctx.route('**/*',async r=>{
    const u=r.request().url();
    const name=u.slice(prefix.length).split('?')[0];
    const file=path.resolve(root,name);
    if(!u.startsWith(prefix)||!file.startsWith(root+path.sep)||!require('node:fs').existsSync(file)){
      unexpected.push(u);
      return r.abort();
    }
    return r.fulfill({path:file});
  });
  const p=await ctx.newPage();
  await p.goto(prefix+'index.html#v=all&q=BJ0963');
  await ready(p,'已开启至 I');
  await p.locator('#main .empty').waitFor();
  await upto(p,2);
  await ready(p,'已开启至 II');
  await p.locator('.row-link[data-ref="c2-lore-8_5"]').waitFor();
  await p.goto(prefix+'index.html#v=art');
  await picture(p.locator('.art-grid .frame img').first(),/^\/ATO-Archive\/assets\/thumbs\/480\//);
  assert.deepEqual(unexpected,[]);
});
