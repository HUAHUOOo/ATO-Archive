/* Read-only audit. Pass the local five-book JS as an argument; never import
   it as code or publish its text. --json prints a review ledger to stdout. */
'use strict';
const fs=require('node:fs');
global.window={};
for(const f of require('../tests/data-files.cjs').files())require('../'+f+'.js');
const raw=window.__ATO_DB__, lib=window.makeArchive(raw);
const db=lib.build({full:true,cycles:lib.volumes});
function audit(filename){
  const input=fs.readFileSync(filename,'utf8');
  const books=JSON.parse(input.slice(input.indexOf('{'),input.lastIndexOf('}')+1)).books;
  if(books.length!==5)throw Error('Expected five volumes');
  const norm=s=>s.replace(/[^\p{Script=Han}]/gu,'');
  const index=new Map(),alternates=new Map(),quotes=new Map();
  const identify=(c,h,n)=>c+':'+h+':'+n;
  for(const [i,b] of books.entries()){
    const c=i+1;
    quotes.set(c,b.entries.map(e=>norm(e.officialText||'')).join('|'));
    for(const t of b.entries){
      const chapter=Number(t.key.split('-')[1]);
      const hub=chapter-[0,2,1,2,0,0][c];
      const m=t.officialTitle?.match(/^(\d{4,5})(?!\d)/);
      if(!m||chapter!==0&&!(hub>=1&&hub<=(c===2?8:7)))continue;
      const key=identify(c,chapter===0?0:hub,m[1]);
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(t.key);
      if(!alternates.has(m[1]))alternates.set(m[1],[]);
      alternates.get(m[1]).push({c,hub:chapter===0?0:hub,key:t.key});
    }
  }
  const refs=[],outliers=[],windows=[],cardCodes=new Set(),unlisted=[],rows=[],urls=new Set();
  for(const k of db.catalog)for(const n of k.numbers)cardCodes.add(n.toUpperCase());
  const visited=new Set();
  const docs=[...db.normal,...[...db.series.values()].flat(),...lib.build({cycles:lib.volumes}).normal.filter(d=>raw.packs.full.variants[d.id])];
  for(const d of docs){
    const key=d.id+(d.stage?'@'+d.stage:'')+(visited.has(d.id)&&!d.stage?'@base':'');
    visited.add(d.id);
    const fragments=[];
    for(const b of d.blocks){
      for(const [,url] of b.sources||[])urls.add(url);
      fragments.push(...[b.citations,b.sourceLabel,...(b.meta||[]).map(p=>p[1]),...b.bodyParas||[],...b.studyParas||[],...b.sections?.flatMap(s=>s.paras)||[],...[b.prototype,b.adaptation].flat()].filter(t=>typeof t==='string'));
      const paras=(b.quoteParas||[]).map(norm);
      // A window that misses the local text is a lead, not an OCR correction.
      if(paras.some(s=>s.length>=15)&&d.cycle){
        let total=0,hits=0;
        for(const body of paras)for(let j=0;j+15<=body.length;j+=22){
          total++;if(quotes.get(d.cycle).includes(body.slice(j,j+15)))hits++;
        }
        const expansion=/破碎图案|破碎链条|消失点/.test(b.quoteHeader||'');
        windows.push({key,total,hits,expansion});
      }
    }
    const seen=new Set();
    for(const t of fragments){
      for(const m of t.matchAll(/(?<![A-Za-z])[A-EZ][A-Z]\d{4}(?!\d)/g)){
        if(!cardCodes.has(m[0])&&!seen.has(m[0]))unlisted.push({key,code:m[0]});
        seen.add(m[0]);
      }
      let c=d.cycle;
      const rx=/C([1-5])(\.5)?(?!\d)|故事集\s*(IV|III|II|I|V)(?![A-Z])|主线(?:故事|剧情)?|(?:枢纽|Hub)\s*0?([1-8])(?!\d)(?!\s*[-–至])|《消失点》|《破碎(?:图案|链条)》/gi;
      for(const match of t.matchAll(rx)){
        if(match[1]){c=match[2]?0:Number(match[1]);continue}
        if(match[3]){c=['','I','II','III','IV','V'].indexOf(match[3].toUpperCase());continue}
        if(match[0][0]==='《'){c=0;continue}
        if(!c)continue;
        const h=Number(match[4]||0);
        const clause=t.slice(match.index+match[0].length).split(/[。；;：\n]|主线|枢纽|Hub|内部之旅|航标|[A-Z]{2}\d|故事集|C[1-5]|《消失点》|尾声|旧忆|休整|战斗|秘密|卡牌|增补|补遗|冒险|公元|破碎图案/i)[0].slice(0,125);
        for(const n of clause.matchAll(/(?<![a-zA-Z\d])\d{4,5}(?!\d)/g)){
          const loc=identify(c,h,n[0]);
          if(seen.has(loc))continue;
          seen.add(loc);
          const matches=index.get(loc)||[];
          refs.push({key,loc,matches});
          if(!matches.length){
            const context=clause.slice(Math.max(0,n.index-16),n.index+16);
            const other=alternates.get(n[0])||[];
            const local=other.filter(a=>a.c===c);
            const reason=/^(?:19|20)\d\d$/.test(n[0])&&/^\s*年/.test(clause.slice(n.index+4))?'年份':
              local.some(a=>a.hub===0)?'同卷主线有同号':local.length?'同卷其他枢纽有同号':other.length?'其他卷有同号':'索引未命中';
            const suggest=(local.length?local:other).map(a=>a.key);
            outliers.push({key,loc,context,reason,suggest});
          }
        }
      }
    }
  }
  for(const k of db.catalog){
    const [page]=db.research.pagesFor(k);
    rows.push({code:k.code,cycle:k.cycle,name:k.title,main:page?.id,stage:page?.stage,anchor:page?.anchor,evidence:page?.evidence});
  }
  const stats={docs:docs.length,refs:refs.length,located:refs.length-outliers.length,unmatched:outliers.length,unlisted:unlisted.length,quotes:windows.length,fullWindows:windows.filter(x=>x.total===x.hits).length,
    cards:rows.length,weak:rows.filter(k=>['group','background'].includes(k.evidence)).length,links:urls.size,
    books:books.reduce((a,b)=>a+b.entries.length,0)};
  return {stats,refs,outliers,unlisted,windows,rows,urls:[...urls]};
}
module.exports=audit;
if(require.main===module){
  const a=audit(process.argv[2]);
  console.log(JSON.stringify(process.argv.includes('--json')?a:a.stats,null,2));
}
