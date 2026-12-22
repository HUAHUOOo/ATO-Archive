// Optional integration test. Uses an isolated Playwright profile, never an existing browser.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
const storage='ato.archive.v2';
async function run(){
  const b=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined});
  try{
    const p=await b.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url())});
    p.setDefaultTimeout(4000);
    const loc=s=>p.locator(s),click=s=>loc(s).first().click();
    const prefs=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),storage);
    const go=async hash=>{
      await p.goto(url+'#'+hash);
      await p.waitForFunction(()=>!document.querySelector('#main .loading, #panel[open] .loading'));
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    const fits=async label=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
    await go('home');
    await fits('home');
    await go('v=all&q=AA0001&k=item');
    await click('#erase');
    assert.equal(await loc('.list-heading h1 small').innerText(),'144');
    await go('v=catalog&q=希罗');
    await click('.card-cell');
    assert.ok(await loc('figcaption mark').count());
    await click('[data-act=focus]');
    await p.keyboard.press('/');
    assert.ok(await loc('#doc-q').evaluate(el=>el===document.activeElement));
    await click('[data-act=focus]');
    await go('v=card&q=AB0080');
    await click('.row-link');
    assert.ok(await loc('.article mark').count());
    await go('v=card&q=AA0025');
    await click('.row-link');
    assert.ok(await loc('.source-card.background').evaluate(el=>el.getBoundingClientRect().top>=105&&el.getBoundingClientRect().top<innerHeight));
    await go('v=people&entry=cross-argo-advisors&stage=1');
    await click('[data-chapter="b0-body"]');
    assert.ok((await prefs()).chapters['cross-argo-advisors@1'].includes('b0-body'));
    await click('.article-end [data-act=read]');
    assert.ok((await prefs()).read.includes('cross-argo-advisors@1'));
    await go('entry=c5-lore-7_1');
    assert.equal(await loc('.article').count(),0);
    await go('home');
    await click('#progress');
    await loc('#full').check();
    await click('[data-act=apply]');
    await loc('#panel').waitFor({state:'hidden'});
    await go('entry=cross-argo-advisors&stage=2');
    assert.equal(await loc('.article-end [data-act=read]').innerText(),'标为已读');
    for(const id of [10,15]){
      await go('v=appendix&entry=appendix-'+id);
      assert.equal(new URL(p.url()).hash,'#v=appendix');
      assert.equal(await loc('.result').count(),7);
    }
    await go('v=card&c=4&q=DC2104');
    await click('.result .row-link');
    assert.equal(await loc('#b0-body-p2 .match').innerText(),'DC2104');
    assert.ok(await loc('#b0-body-p2').evaluate(el=>el.getBoundingClientRect().top>100&&el.getBoundingClientRect().top<innerHeight));
    await click('.article [data-zoom$="/ur_board.jpg"]');
    assert.ok(await loc('#viewer').isVisible());
    const img=await loc('#viewer img').getAttribute('src');
    await p.keyboard.press('ArrowRight');
    assert.notEqual(await loc('#viewer img').getAttribute('src'),img);
    await p.keyboard.press('Escape');
    await loc('#viewer').waitFor({state:'hidden'});
    await go('v=all&entry=c1-card-025');
    assert.equal(await loc('h1').first().innerText().then(s=>s.includes('赫尔墨斯追击者')),true);
    assert.ok(p.url().includes('at=b0-card0-p0'));
    await loc('.toc [data-jump="b0-proto"]').evaluate(el=>el.click());
    const top=()=>loc('#b0-proto').evaluate(el=>el.getBoundingClientRect().top);
    const targetY=await top();
    await loc('.reader-head [data-act=type]').evaluate(el=>el.click());
    await loc('#size').selectOption('22');
    await click('#panel [data-act=close]');
    assert.ok(Math.abs(await top()-targetY)<3,'font change lost paragraph');
    await p.reload();
    assert.ok(Math.abs(await top()-targetY)<3,'reload lost paragraph');
    await go('v=all&entry=c5-lore-7_1');
    assert.ok((await loc('.article').innerText()).includes('跨五部认识论总闭环'));
    await click('#theme');
    for(const width of [1280,1024,834,768,390,320]){
      await p.setViewportSize({width,height:820});
      for(const hash of ['home','v=card&c=4&q=DC2104','v=catalog&q=AB0080','entry=cross-argo-advisors&stage=through','entry=c3-bio-047&find=CU1792']){
        await go(hash);await fits(width+': '+hash);
      }
    }
    await click('.toc-trigger');
    await click('#panel [data-jump="b0-card0"]');
    assert.ok(await loc('#b0-card0').evaluate(el=>el.getBoundingClientRect().top>115&&el.getBoundingClientRect().top<innerHeight));
    const imported={schema:'ato-records-2',saved:['c1-card-025','c1-bio-065','c1-bio-044','cross-argo-advisors@2'],
      read:['c1-card-025','c1-bio-044'],recent:['c1-card-025'],offsets:{'c1-card-025':785},cycles:[1],full:false};
    await go('home');
    await loc('#import').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))});
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).saved.includes('c1-bio-065'),storage);
    const x=await prefs();
    assert.equal(x.full,true);
    assert.deepEqual(x.saved,['c1-bio-065','cross-argo-advisors@1','cross-argo-advisors@2']);
    assert.ok(x.read.includes('c1-bio-065'));
    await go('v=saved');
    await click('[data-ref="c1-bio-065"]');
    assert.equal(await loc('.reader-head [data-star]').getAttribute('aria-pressed'),'true');
    await click('#progress');
    await loc('#full').uncheck();
    await click('#panel [data-upto="1"]');
    await click('#panel [data-act=apply]');
    await loc('#panel').waitFor({state:'hidden'});
    await go('v=saved');
    assert.equal(await loc('[data-ref="cross-argo-advisors@2"]').count(),0);
    assert.ok((await prefs()).saved.includes('cross-argo-advisors@2'));
    // Reload from a pre-merge localStorage record in this isolated browser.
    await p.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify({...data,cycles:[1]})),[storage,imported]);
    await p.reload();
    await click('[data-ref="c1-bio-065"]');
    assert.ok(await loc('#b0-card0-p0').evaluate(el=>Math.abs(el.getBoundingClientRect().top-document.querySelector('.reader-head').getBoundingClientRect().bottom-32)<3));
    assert.equal(await loc('.reader-head [data-star]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(errors,[]);
    console.log('Browser passed:',b.version(), 'file://, search, focus, anchors, viewer, chapters, saved data, spoiler locks, 6 widths.');
  }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});

