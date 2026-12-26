/* Only documents returned by build() may be searched, linked, or rendered. */
window.makeArchive = function (db) {
  "use strict";
  const volumes = window.archiveVolumes.ids;
  const profiles = db.profileIndex;
  const illustrations = window.archiveIllustrations(db);
  // Only the card code defines membership. A group label often contains the
  // first and last IDs of the entire deck, and a note may mention other cards.
  const isCardNumber=t=>/^[a-z]{2}\d{4}$/i.test(t);
  function numbersFor(code) {
    let prefix='';
    const numbers=new Set();
    for(const part of code.toLowerCase().split('/')){
      const m=part.trim().match(/^([a-z]{2})?(\d{4})(?:\s*[-–—]\s*(?:[a-z]{2})?(\d{4}))?\*?$/);
      if(!m)continue;
      prefix=m[1]||prefix;
      if(!prefix)continue;
      for(let j=+m[2];j<=Number(m[3]||m[2]);j++)numbers.add(prefix+String(j).padStart(4,'0'));
    }
    return numbers;
  }
  function matchedCode(d,terms){
    return terms.find(t=>isCardNumber(t)&&d.numbers?.has(t)&&!d.code.toLowerCase().includes(t))?.toUpperCase()||'';
  }
  const names = {bio:'人物与地标',cross:'跨卷专题',lore:'世界与器物',card:'卡牌考据',anthology:'原文考据',item:'卡牌名录',art:'艺术图录',appendix:'附录'};
  const romans = ['','I','II','III','IV','V'];
  const volume = c => db.manifest.cycles[c].title.replace(/^.*?：/,'');
  const clean = v => String(v ?? '').trim();
  const asList = v => Array.isArray(v) ? v : (v ? [v] : []);
  const strip = v => clean(v).replace(/^【[^】]*】/,'').trim();
  const termList = q => [...new Set(clean(q).toLowerCase().split(/\s+/).filter(Boolean))].slice(0,12);
  const stages = p => volumes.filter(c=>p.stages[c]);
  function blockLines(b) {
    return [...(b.bodyParas||[]),...(b.quoteParas||[]),...(b.studyParas||[]),...(b.sources||[]).map(([title,,type])=>[type,title].filter(Boolean).join(' ')),...(b.sections||[]).flatMap(s=>[...s.paras,s.heading]),
      ...(b.branchNotes||[]),...(b.evidenceNotes||[]).map(a=>a.join(' ')),
      ...asList(b.prototype),...asList(b.adaptation),b.citations,b.sourceLabel,b.quoteHeader,b.chapter,...(b.meta||[]).map(m=>m.join(' '))].filter(Boolean);
  }
  function index(d,lines) {
    d.lines = [...lines,...d.images.flatMap(i=>[i.caption,i.museum,i.context])].filter(Boolean).map(clean);
    d.blob = [d.title,d.en,d.code,...d.lines].join(' ').toLowerCase();
    return d;
  }
  const bareArt = ({matchReason,context,...art}) => art;
  function matchSource(d,terms){
    if(!terms.length)return '';
    const has=t=>typeof t==='string'&&terms.some(q=>t.toLowerCase().includes(q));
    if(terms.some(q=>d.numbers?.has(q))||has(d.code))return '卡牌编码';
    if(has(d.title)||has(d.en))return d.slots?.length?'专题别名':'标题';
    if(d.origin)return matchSource(d.origin,terms);
    const bs=d.parts?.flatMap(p=>p.blocks)||d.blocks||[];
    if(bs.some(b=>[...b.bodyParas||[],...b.studyParas||[],...b.quoteParas||[],...asList(b.prototype),...asList(b.adaptation)].some(has)))return '正文';
    if(bs.some(b=>b.sections?.some(s=>s.paras.some(has)||has(s.heading))))return '卡牌小节';
    if(bs.some(b=>b.branchNotes?.some(has)))return '分支条件';
    if(bs.some(b=>b.evidenceNotes?.flat().some(has)||b.sources?.some(r=>has(r[2]))))return '考据依据';
    if(d.images.some(i=>[i.caption,i.museum,i.context].some(has)))return '图注与馆藏';
    if(bs.some(b=>[b.citations,b.sourceLabel,b.chapter,...(b.sources||[]).map(s=>s[0]),...(b.meta||[]).flat()].some(has)))return '档案与出处';
    if(d.topicAliases?.some(a=>has(a.title)))return '专题别名';
    return d.kind==='item'?'卡牌备注':d.kind==='art'?'图像资料':'正文';
  }
  // Variant prose is editorial, not append-only. Keep shared card dossiers
  // separate from rewritten narrative and never mutate the safe source.
  function fullBlock(e) {
    const v=e.ccVariant, b={...e,...v};
    const keys=new Set((v.meta||[]).map(([key])=>key));
    if(v.meta)b.meta=[...v.meta,...(e.meta||[]).filter(([key])=>!keys.has(key))];
    b.sections=e.sections;
    if(v.branchNotes&&e.branchNotes)b.branchNotes=[...new Set([...e.branchNotes,...v.branchNotes])];
    if(e.id==='c5-lore-7_1'){
      b.bodyParas=[...new Set([...e.bodyParas,...v.bodyParas])];
      b.prototype=e.prototype;
    }
    return b;
  }
  function masterBlocks(p){
    const blocks=p.fullMaster.blocks.map(b=>({...b,sections:[...(b.sections||[])],meta:[...(b.meta||[])]}));
    const key=t=>t.replace(/^【[^】]+】/,'').replace(/\s/g,'');
    const seen=new Set(blocks.flatMap(b=>[...(b.bodyParas||[]),...(b.sections||[]).flatMap(s=>s.paras)].map(key)));
    const dest=blocks[p.id==='cross-argo-nemesis'?1:0];
    for(const c of stages(p))for(const b of p.stages[c].blocks){
      for(const s of b.sections||[]){
        const paras=s.paras.filter(t=>!seen.has(key(t)));
        if(!paras.length)continue;
        paras.forEach(t=>seen.add(key(t)));
        dest.sections.push({...s,heading:'故事集 '+romans[c]+' · '+s.heading,paras});
      }
      for(const [k,v] of b.meta||[])if(/^收录卡/.test(k)&&!blocks.some(x=>x.meta.some(m=>m[1]===v))){
        dest.meta.push(['卷 '+romans[c]+' · '+k,v]);
      }
    }
    return blocks;
  }
  function single(e,full) {
    const b = full && e.ccVariant ? fullBlock(e) : e;
    return index({id:e.id,kind:e.kind,cycle:e.cycle,title:b.titleCn,en:b.titleEn,code:e.code,
      blocks:[b],images:illustrations.entry(b),raw:b}, blockLines(b));
  }
  function cross(p,c) {
    const master=c==='master', v=master?p.fullMaster:p.stages[c];
    const alias=master ? p.tags : v.safeAliases;
    const blocks=master?masterBlocks(p):v.blocks;
    return index({id:p.id,kind:'cross',stage:String(c),cycle:master?0:Number(c),
      title:master?p.fullTitleCn:v.safeTitleCn,en:master?p.fullTitleEn:v.safeTitleEn,
      subtitle:master?p.category:v.safeCategory,blocks, returning:v.returning||[],alias,
      images:illustrations.entry(v,p.id+'@'+c)},[
      ...blocks.flatMap(b=>[...blockLines(b),b.titleCn,b.titleEn]),...(v.returning||[]).map(r=>r.entity+' '+r.summary),
      ...(alias||[]),master?p.category:v.safeCategory]);
  }
  function build(progress) {
    const full=progress.full===true;
    const cycles=volumes.filter(c=>full||progress.cycles.includes(c));
    // Use the same filtered passages for the index, excerpts, links and reader.
    const selected=window.archiveVolumes.assemble(db,cycles,full);
    const visible=window.archiveVisibleData(selected,cycles,full);
    const singles=cycles.flatMap(c=>visible.cycles[c]);
    const allowed=e=>full||(!e.spoilerOnly&&cycles.includes(e.cycle));
    const normal=singles.filter(allowed).map(e=>single(e,full));
    const series=new Map(), byId=new Map(normal.map(d=>[d.id,d]));
    for(const p of visible.crossProfiles) {
      const parts=stages(p).filter(c=>cycles.includes(c)).map(c=>cross(p,c));
      if(!parts.length)continue;
      if(full)parts.push(cross(p,'master'));
      series.set(p.id,parts);
      byId.set(p.id,parts.at(-1));
    }
    const keys=new Map();
    const catalog=visible.cardCatalog.filter(allowed).map(row=>{
      const stem='card-'+row.cycle+'-'+row.code;
      const nth=(keys.get(stem)||0)+1;
      keys.set(stem,nth);
      const k={...row,id:nth===1?stem:stem+'-'+nth};
      const images=illustrations.card(k);
      return index({id:k.id,kind:'item',raw:k,cycle:k.cycle,
        title:k.nameCn,en:k.nameEn,code:k.code,numbers:numbersFor(k.code),images},
        [k.note,k.group]);
    });
    // Links and local reading records use the original IDs, not array positions.
    const appendices=visible.appendices.filter(allowed).map(a=>
      index({id:a.id,kind:'appendix',cycle:a.cycle,title:a.title,images:[],raw:a},[a.intro,...a.rows.map(r=>r.join(' ')),...a.headers]));
    for(const d of [...catalog,...appendices])byId.set(d.id,d);
    const topics=[...normal,...Array.from(series.values()).flat()];
    const plates=new Map();
    for(const d of [...topics,...catalog]) {
      for(const img of d.images){
        if(!img.src)continue;
        if(!plates.has(img.src))plates.set(img.src,{...bareArt(img),refs:[]});
        plates.get(img.src).refs.push(d);
      }
    }
    const art=Array.from(plates.values()).map(i=>{
      const d=index({id:'plate-'+i.src.split('/').pop().split('.')[0],kind:'art',
        title:i.caption||'馆藏图',images:[i],cycle:i.refs[0].cycle,raw:i},
        [i.museum,i.category,i.credit,i.license]);
      byId.set(d.id,d);
      return d;
    });

    const aliases = db.manifest?.aliases || {};
    function resolve(id,stage='') {
      if(window.archiveRetiredPlates&&Object.hasOwn(window.archiveRetiredPlates,id))return window.archiveRetiredPlates[id];
      const alias=Object.hasOwn(aliases,id)?aliases[id]:null;
      if(alias){id=alias.id;if(alias.stage)stage=String(alias.stage);}
      if(!series.has(id)||!stage)return byId.get(id);
      const parts=series.get(id);
      if(stage==='through'){
        const unlocked=parts.filter(s=>s.stage!=='master');
        const last=unlocked.at(-1);
        return index({...last,stage:'through',parts:unlocked,images:[...new Map(unlocked.flatMap(u=>u.images).map(i=>[i.src,i])).values()]},
          unlocked.flatMap(u=>[u.title,u.en,...u.lines]));
      }
      return parts.find(s=>s.stage===String(stage));
    }
    const research=window.archiveResearch({normal,series,catalog,resolve,index,matches,termsForCode:matchedCode});
    for(const rows of research.byPage.values()){
      const d=rows[0].source;
      if(d.kind==='card')continue;
      d.topicAliases=rows.map(({title,anchor})=>({title,anchor}));
      const names=rows.map(t=>t.title);
      d.lines.push(...names);
      d.blob+=' '+names.join(' ').toLowerCase();
    }
    function inCycle(d,cycle){
      if(!cycle)return true;
      if(d.kind==='art')return d.raw.refs.some(x=>x.cycle===cycle);
      if(d.parts)return d.parts.some(x=>x.cycle===cycle);
      return d.cycle===cycle;
    }
    function candidates(c=0) {
      return topics.filter(x=>!c||x.cycle===c);
    }
    function results({view='all',cycle=0,q='',kind='',illustrated=false}) {
      const terms=termList(q);
      if(view==='card'||(view==='all'&&kind==='card'))return research.search(terms,cycle);
      let source;
      switch(view){
        case 'catalog':source=catalog;break;
        case 'art':source=art;break;
        case 'appendix':source=appendices;break;
        case 'people':source=[...normal.filter(d=>d.kind==='bio'),...Array.from(series.values()).flat()];break;
        case 'lore':case 'anthology':source=normal.filter(d=>d.kind===view);break;
        default:source=terms.length?[...topics,...catalog,...art,...appendices]:topics;
      }
      const chosen=new Map();
      for(const d of source){
        if(!inCycle(d,cycle))continue;
        if(view==='art'&&kind==='references'){
          if(!d.raw.reference)continue;
        }else if(kind && (view==='art'?(d.raw.category||'其他'):d.kind)!==kind)continue;
        if(illustrated && !d.images.length)continue;
        if(!matches(d,terms))continue;
        let score=0;
        for(const t of terms){
          if(d.numbers?.has(t)||[d.code,d.title,d.en].some(v=>v&&v.toLowerCase()===t))score+=100;
          else if([d.title,d.en].some(v=>v&&v.toLowerCase().includes(t)))score+=42;
          else if(d.lines.some(l=>l.toLowerCase().includes(t)))score+=d.kind==='item'?2:
            (matchSource(d,[t])==='档案与出处'?1:6);
        }
        const prior=chosen.get(d.id);
        if(!prior||prior.score<=score)chosen.set(d.id,{d,score});
      }
      return [...chosen.values()].sort((a,b)=>b.score-a.score).map(({d})=>{
        if(!terms.length||!d.blocks)return d;
        const alias=d.topicAliases?.find(a=>terms.some(q=>a.title.toLowerCase().includes(q)));
        if(alias&&matchSource(d,terms)==='专题别名')return {...d,anchor:alias.anchor};
        const anchor=terms.length>1&&research.bestPassage(d,terms);
        return anchor?{...d,anchor}:d;
      });
    }
    function related(d) {
      const refs=new Set(d.images.map(i=>i.src)),links=new Set();
      for(const k of research.cardsFor(d))for(const x of research.pagesFor(k))links.add(research.ref(x));
      const title=x=>x.title.split(/[（( /：·]/)[0].trim();
      const a=title(d),seen=new Set();
      const ranked=topics.filter(x=>x.id!==d.id&&(!d.cycle||inCycle(d,x.cycle)))
        .map(x=>{
          const b=title(x);
          const pair=links.has(research.ref(x));
          const named=(b.length>=2&&d.blob.includes(b))||(a.length>=2&&x.blob.includes(a));
          const plates=x.images.filter(i=>refs.has(i.src)).length;
          return {x,score:(pair?10:0)+(named?5:0)+Math.min(plates,3),
            reason:pair?'共同卡牌':named?'正文关联':'共同图像'};
        }).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score);
      const out=[];
      for(const {x,reason} of ranked){
        if(seen.has(x.id))continue;
        out.push({...x,reason});seen.add(x.id);
        if(out.length===5)break;
      }
      return out;
    }
    return {cycles,full,byId,normal,series,art,plates,catalog,appendices,candidates,resolve,results,related,research,inCycle};
  }
  function matches(d,terms){
    return terms.every(t=>d.kind==='item'&&isCardNumber(t)?d.numbers.has(t):d.blob.includes(t));
  }
  function snippet(d,terms) {
    if(d.kind==='item'&&terms.some(isCardNumber))return d.raw.note||d.raw.nameEn;
    if(!terms.length){
      const line=strip(d.lines[0]);
      return line.length>90?line.slice(0,90)+'…':line;
    }
    const ranked=d.lines.map(line=>({line,score:terms.filter(t=>line.toLowerCase().includes(t)).length}))
      .filter(r=>r.score).sort((a,b)=>b.score-a.score);
    if(!ranked.length)return d.lines[0]?.slice(0,90)||'';
    const text=ranked[0].line;
    const at=Math.min(...terms.map(t=>text.toLowerCase().indexOf(t)).filter(n=>n>=0));
    const start=Math.max(0,at-26),end=at+66;
    return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'');
  }
  return {build,termList,matches,matchedCode,snippet,matchSource,volumes,volume,romans,names,profiles,aliases:db.manifest.aliases};
};
