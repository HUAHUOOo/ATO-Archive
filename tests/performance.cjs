// Optional: node tests/performance.cjs [trusted-directory ...]
// Median of alternating fresh, offline contexts. Sizes are unique requested
// local files, NOT HTTP transfer sizes. Timings are not CI pass/fail thresholds.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL,fileURLToPath}=require('node:url');
const {resolve}=require('node:path');
const fs=require('node:fs');
const dirs=process.argv.slice(2).map(d=>resolve(d));
if(!dirs.length)dirs.push(resolve(__dirname,'..'));
const rounds=7;
async function sample(browser,dir){
  const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:960},deviceScaleFactor:1});
  try{
    const p=await ctx.newPage(),files=new Map();
    p.setDefaultTimeout(10000);
    const requests=r=>{
      if(r.url().startsWith('file:'))files.set(fileURLToPath(r.url()),r.resourceType());
    };
    p.on('request',requests);
    await p.addInitScript(()=>{
      const observe=new MutationObserver(()=>{
        if(!document.querySelector('#main .feature'))return;
        observe.disconnect();
        void document.querySelector('#main').offsetHeight;
        window.homeLayout=performance.now();
      });
      observe.observe(document,{subtree:true,childList:true});
    });
    await p.goto(pathToFileURL(resolve(dir,'index.html')).href);
    await p.waitForFunction(()=>window.homeLayout>0);
    const layout=await p.evaluate(async()=>{
      // Count the same whole homepage, not just what happened to be in the viewport.
      await Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode()}));
      return window.homeLayout;
    });
    p.off('request',requests);
    const bytes=type=>[...files].filter(([,t])=>!type||t===type).reduce((n,[f])=>n+fs.statSync(f).size,0);
    const timings=await p.evaluate(()=>{
      // Synchronous route, search/index work, DOM and forced layout. No network or scrolling delay.
      const go=(hash,selector)=>{
        history.pushState({},'',hash);
        const start=performance.now();
        window.dispatchEvent(new PopStateEvent('popstate'));
        const element=document.querySelector(selector);
        if(!element?.offsetHeight)throw Error('View did not render: '+hash);
        return performance.now()-start;
      };
      const searchMs=go('#v=all&q=米诺斯','.row-link');
      const articleMs=go('#entry=c1-bio-066','.article h1');
      return {searchMs,articleMs};
    });
    return {homeBytes:bytes(),jsBytes:bytes('script'),imageBytes:bytes('image'),
      images:[...files.values()].filter(t=>t==='image').length,layoutMs:layout,...timings};
  }finally{await ctx.close()}
}
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.ATO_TEST_CHROME||undefined});
  try{
    const results=new Map(dirs.map(dir=>[dir,[]]));
    for(let n=0;n<rounds;n++){
      for(const dir of n%2?[...dirs].reverse():dirs)results.get(dir).push(await sample(browser,dir));
    }
    console.log(browser.version(),rounds,'offline contexts per site, 1440x960, median:');
    for(const [dir,values] of results){
      const median=k=>values.map(row=>row[k]).sort((a,b)=>a-b)[Math.floor(rounds/2)];
      console.log(dir,Object.fromEntries(Object.keys(values[0]).map(k=>[k,+median(k).toFixed(1)])));
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
