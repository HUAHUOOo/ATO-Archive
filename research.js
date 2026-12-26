// Keep image ownership, paragraph keys and display order identical in the
// merged-topic index and in the reader, including multi-block profiles.
window.archivePassages = function(d,prefix=''){
  const sections=[];
  const nested=d.blocks.length>1;
  const asList=v=>Array.isArray(v)?v:(v?[v]:[]);
  d.blocks.forEach((b,n)=>{
    const add=(key,title,ls,style='',prose=false)=>{
      if(!ls?.length&&!(key==='meta'&&(b.sources?.length||b.branchNotes?.length||b.evidenceNotes?.length)))return;
      const id=prefix+'b'+n+'-'+key;
      sections.push({id,title,ls,style,prose,n,key,b});
    };
    const cardSecs=(b.sections||[]).map((s,i)=>({s,i,role:s.role||['visual','proto','adapt'][i%3]}));
    add('body',nested?b.titleCn:b.readingTitle||'剧情纪事',b.bodyParas,'',true);
    add('quote',b.quoteHeader||'原文摘录',b.quoteParas,'quoted');
    cardSecs.filter(x=>x.role==='visual').forEach(({s,i})=>add('card'+i,s.heading,s.paras,'',true));
    add('proto','历史与神话原型',asList(b.prototype),'proto',true);
    cardSecs.filter(x=>x.role==='proto').forEach(({s,i})=>add('card'+i,s.heading,s.paras,'proto',true));
    add('adapt','游戏中的改写',asList(b.adaptation),'adapt',true);
    cardSecs.filter(x=>x.role==='adapt').forEach(({s,i})=>add('card'+i,s.heading,s.paras,'adapt',true));
    add('study','细读与辨析',b.studyParas,'',true);
    add('meta','档案与出处',[...(b.meta||[]),...[b.citations,b.sourceLabel,b.chapter].filter(Boolean)],'meta');
  });
  const slots=sections.filter(s=>s.key!=='meta').flatMap(s=>s.ls.map((t,j)=>({
    id:s.id+'-p'+j,text:t,block:s.n,key:s.key,priority:s.style==='proto'?3:1
  })));
  return {sections,slots,nested};
};

// All lookups are scoped to the current visible collection. Nothing here unlocks a cycle.
window.archiveResearch = function({normal,series,catalog,resolve,index,matches,termsForCode}) {
  const primary={
    AA0018:'c1-card-018',AJ0259:'c1-lore-8_5',AJ0273:'c1-card-013',AJ0274:'c1-card-013',AA0038:'c1-lore-7_5',
    AJ0175:'c1-card-002',AJ0258:'c1-lore-8_5',AJ0279:'c1-lore-8_5',AQ0627:'c1-bio-060',AQ0387:'cross-olympians',
    AJ0220:'c1-card-004',AJ0224:'c1-lore-8_7',AB0078:'c1-card-035',AB0116:'c1-bio-002',
    BA0992:'c2-bio-035',BA0995:'c2-bio-044',CA1581:'c3-bio-022',
    BA1044:'c2-lore-9_6',BA0999:'c2-bio-064',BA1002:'c2-bio-065',BJ0847:'c2-card-004',BJ0859:'c2-card-004',
    BJ0945:'cross-sisyphus',BJ0961:'c2-lore-8_6',BJ0962:'c2-lore-8_6',BJ0970:'cross-sisyphus',BQ0702:'cross-olympians',
    CJ1423:'c3-card-004',CT1329:'c3-card-021',CA1589:'c3-card-016',CJ1494:'c3-lore-8_7',CA1578:'c3-lore-8_3',
    CB1650:'cross-exploration-motifs',CB1651:'cross-exploration-motifs',
    DA2185:'c4-lore-8_5',DB2117:'c4-card-029',EA2740:'c5-bio-049',EB2674:'c5-lore-7_1',
    EA2737:'c5-bio-048',EA2739:'c5-bio-048',EB2699:'c5-card-039',
    EE2664:'c5-card-036',EE2665:'c5-card-036',EE2666:'c5-card-036',
    DJ2370:'c4-lore-8_5',DA2175:'c4-bio-047',DA2178:'c4-bio-048',DA2181:'c4-bio-049',
    DJ2249:'c4-lore-8_5',DJ2269:'c4-lore-8_4',DJ2324:'c4-lore-8_4',DJ2359:'c4-lore-8_6',DJ2363:'c4-lore-8_6',
    DJ2367:'c4-lore-8_5',DJ2369:'c4-lore-7_2',DJ2382:'c4-lore-8_6',ZJ2570:'c4-lore-8_8',ZJ2996:'c4-lore-8_8',
    DA2176:'c4-bio-047',DA2177:'c4-bio-047',DA2179:'c4-bio-048',DA2180:'c4-bio-048',DA2186:'cross-dahaka',
    DA2206:'c4-bio-044b',DD2080:'c4-card-035',DE2083:'c4-card-035',DD2568:'c4-card-035',
    EJ2986:'c5-lore-8_7',EJ9897:'c5-bio-057',EA2781:'c5-lore-7_4',
    EB2685:'c5-card-039',EB2686:'c5-card-039',EB2687:'c5-card-039',EB2688:'c5-card-039',EB2689:'c5-card-039'
  };
  const also={
    AA0017:'c1-card-018',AA0018:'c1-card-003',AA0038:'c1-anth-032',AC0072:'c1-bio-006',AC0074:'c1-lore-8_4',AD0123:'c1-lore-8_4',AA0037:'cross-pandora',
    BC1204:'c2-lore-8_3',BJ0903:'c2-lore-8_1',BB1248:'c2-card-033',BB1249:'c2-card-033',BA1044:'c2-bio-036',
    CA1570:'c3-lore-8_7',
    CJ1494:'c3-lore-8_7',CR1750:'c3-lore-7_1',CS1772:'c3-card-016',CJ1496:'c3-lore-7_1',
    CJ1527:'c3-lore-8_5',CJ1528:'c3-lore-8_5',CJ1529:'c3-lore-8_5',CJ1531:'c3-lore-8_5',CJ1535:'c3-lore-8_5',
    CJ1542:'c3-lore-8_7',CP1321:'cross-pandora c3-anth-008',CP1324:'cross-pandora',CP1323:'c3-anth-022',CG1277:'c3-bio-013',
    CA1595:'c3-card-012',CA1578:'c3-lore-8_3',CB1674:'c3-bio-051',
    DA2170:'c4-bio-020',DJ2351:'c4-lore-8_5',DJ2364:'c4-lore-8_5',DJ2365:'c4-lore-8_5',DJ2366:'c4-lore-8_5',
    DJ2382:'c4-lore-8_7',DA2207:'c4-bio-044b',DA2206:'c4-lore-7_1',DC2104:'c4-bio-016',DC2105:'c4-lore-7_3 c4-anth-024',
    DM2045:'c4-bio-037',DM2561:'c4-bio-037',DM2565:'c4-bio-037',DC2102:'cross-pandora',DC2103:'c4-lore-7_1',DC2107:'c4-bio-049',
    EJ9901:'c5-anth-034',EJ9897:'c5-anth-035',EJ2992:'cross-typhon',EJ2993:'cross-typhon',EU3144:'cross-titanx-medea',
    EQ2635:'cross-olympians',EQ2637:'cross-olympians',EC3204:'c5-lore-9_3',EJ2391:'c5-bio-044',EJ2884:'c5-card-002'
  };
  const toCards=new Map(),toPages=new Map(),byPage=new Map(),topics=[],slotsByDoc=new Map();
  const ref=d=>d.id+(d.stage?'@'+d.stage:'');
  const visible=id=>series.has(id);
  const normalized=s=>s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();
  // Tokenize once per paragraph. A range endpoint is NOT a standalone code.
  // Prefixes carry through a slash list, never across separate tokens.
  function mentions(text){
    const out=[];
    for(const [token] of text.matchAll(/(?<![a-z0-9])[a-z]{2}\d{4}(?:\s*[-–—]\s*(?:[a-z]{2})?\d{4})?(?:\s*[/／]\s*(?:[a-z]{2})?\d{4}(?:\s*[-–—]\s*(?:[a-z]{2})?\d{4})?)*(?!\d)/gi)){
      let prefix='';
      for(const part of token.toUpperCase().replace(/\s/g,'').split(/[/／]/)){
        const [,start,first,end,last]=part.match(/^([A-Z]{2})?(\d{4})(?:[-–—]([A-Z]{2})?(\d{4}))?$/);
        prefix=start||prefix;
        if((end&&end!==prefix)||(last&&last<first))continue;
        out.push({from:prefix+first,to:prefix+(last||first),width:last?+last-Number(first)+1:1,short:!start});
      }
    }
    return out;
  }
  function paragraphs(d){
    if(!slotsByDoc.has(d)){
      const out=[];
      for(const s of window.archivePassages(d).sections){
        const meta=s.key==='meta';
        const boost=meta?-15:s.key==='card0'?9:s.key.startsWith('card')?6:s.key==='body'?3:0;
        const lines=meta?(s.b.meta||[]).map(m=>m.join(' ')):s.ls;
        lines.forEach((text,j)=>out.push({text,anchor:s.id+'-p'+j,boost,meta,
          compact:normalized(text),codes:mentions(text)}));
      }
      slotsByDoc.set(d,out);
    }
    return slotsByDoc.get(d);
  }
  const cardTopics=window.archiveCardTopics,plans=new Map();
  const {plan}=window.ArchiveTypography();
  for(const d of normal)if(d.kind==='card'){
    const row={...d,topic:d.id,source:d,title:d.title,anchor:'b0-card0-p0',slots:[]};
    topics.push(row);byPage.set(ref(d),[row]);
  }
  // Each topic owns explicit passages, not every line of the parent article.
  for(const [old,[title,anchors]] of Object.entries(cardTopics)){
    const d=resolve(old);
    if(!d)continue;
    const key=ref(d);
    if(!plans.has(key))plans.set(key,plan(window.archivePassages(d).slots,d.images,key,(d.title||'')+' '+(d.en||'')));
    const byAnchor=new Map(paragraphs(d).map(p=>[p.anchor,p.text]));
    const slots=anchors.filter(a=>byAnchor.has(a)).map(a=>({text:byAnchor.get(a),anchor:a}));
    const images=slots.flatMap(s=>(plans.get(key).get(s.anchor)||[]).map(x=>x.im));
    const row=index({id:d.id,stage:d.stage,kind:'card',cycle:d.cycle,title,source:d,topic:old,
      images,anchor:slots[0]?.anchor,slots},slots.map(s=>s.text));
    if(!byPage.has(key))byPage.set(key,[]);
    byPage.get(key).push(row);topics.push(row);
  }
  topics.sort((a,b)=>a.topic.localeCompare(b.topic));
  // In descending order: an explicit card in the text, slash shorthand,
  // a named card or a small set, then bibliographical evidence. A deck-wide
  // span is context, not a claim that a particular card has its own passage.
  function locate(d,k,number=''){
    const codes=(number?[number]:[...k.numbers]).map(x=>x.toUpperCase());
    const name=normalized(k.title).split('(')[0].trim();
    const faces=name.split('/').filter(Boolean);
    const background={anchor:'cards',specific:false,evidence:'background'};
    // The catalog calls this wreckage; the only cited text calls it a fleet.
    if(d.id==='c2-lore-9_6'&&k.numbers.has('bb1229'))return background;
    let best=0,match=background;
    for(const s of paragraphs(d)){
      let type='',score=0;
      for(const {from,to,width,short} of s.codes){
        if(!codes.some(c=>c>=from&&c<=to))continue;
        const rank=width===1?(short?400:500):width<=5?320-width*6:50;
        if(rank>score){score=rank;type=width>5?'group':width>1?'range':short?'combined':'code'}
      }
      if(!codes.length&&s.text.includes(k.code)){type='code';score=500}
      const titled=!number&&name.length>1&&s.compact.includes('《'+name+'》');
      // Six identical map-tile titles refer to the set, not to any one tile.
      const named=!number&&name!=='地图板块'&&(titled||name.length>2&&faces.every(t=>s.compact.includes(t)));
      const rule=!number&&name.match(/^规则[一二三四五]:(.+)/);
      const qualified=rule&&s.compact.includes(rule[1]);
      if(named||qualified){
        // Avoid promoting a generic word embedded in another card title.
        if((!type||type==='group')&&(titled||qualified||name.length>=4||!s.codes.length)){
          type='name';score=300;
        }
        if(type)score+=titled?30:20;
      }
      if(!type)continue;
      if(s.meta){score-=260;type='meta'}
      score+=s.boost;
      if(score>best){
        best=score;
        match={anchor:s.anchor,specific:type!=='group'&&type!=='meta',evidence:type};
      }
    }
    return match;
  }
  const singleStudy={as0420:'c1-card-004'};
  // Additional links require a literal single-card reference in the visible
  // stage. A name, deck range, bibliography or another volume is insufficient.
  const citedBy=new Map();
  for(const parts of series.values())for(const d of parts){
    if(!d.cycle)continue;
    for(const line of paragraphs(d)){
      if(line.meta)continue;
      for(const {from,width,short} of line.codes){
        if(width!==1||short)continue;
        const key=d.cycle+':'+from.toLowerCase();
        if(!citedBy.has(key))citedBy.set(key,new Map());
        const refs=citedBy.get(key);
        if(!refs.has(d.id))refs.set(d.id,{d,anchor:line.anchor});
      }
    }
  }
  for(const k of catalog){
    const orig=k.raw.relatedEntryId;
    const local=id=>id&&(id.startsWith('cross-')||id.startsWith('c'+k.cycle+'-'));
    const first=local(primary[k.code])?primary[k.code]:orig;
    const keep=!/^(EB268[5-9]|BA1044)$/.test(k.code);
    const ids=new Set([first,...(keep?[orig]:[]),...(also[k.code]||'').split(' ').filter(local),
      ...(k.raw.studyRefs||[]).filter(local)]);
    for(const n of k.numbers)if(singleStudy[n])ids.add(singleStudy[n]);
    const links=[];
    for(const id of ids){
      const d=resolve(id,visible(id)?String(k.cycle):'');
      if(!d||d.cycle!==k.cycle)continue;
      const row={...d,...locate(d,k)};
      links.push(row);
      const key=ref(d);
      if(!toCards.has(key))toCards.set(key,[]);
      toCards.get(key).push(k);
    }
    // Prefer a documented passage over a deck-wide fallback. Don't displace
    // a hand-picked, specific anchor or remove its original backlink.
    if(k.raw.studyRefs?.length&&!links[0]?.specific){
      const i=links.findIndex(l=>l.specific);
      if(i>0)links.unshift(...links.splice(i,1));
    }
    for(const number of k.numbers){
      const refs=citedBy.get(k.cycle+':'+number);
      if(!refs)continue;
      for(const {d,anchor} of refs.values()){
        if(links.some(l=>l.id===d.id))continue;
        links.push({...d,anchor,specific:true,evidence:'code',supplement:true});
        const key=ref(d);
        if(!toCards.has(key))toCards.set(key,[]);
        toCards.get(key).push(k);
      }
    }
    toPages.set(k.id,links);
  }
  function pagesFor(k,terms=[]){
    const pages=toPages.get(k.id)||[];
    if(k.numbers.size<2)return pages;
    const number=terms.find(t=>k.numbers.has(t));
    if(!number)return pages;
    const results=pages.map(d=>({...d,...locate(resolve(d.id,d.stage),k,number),number}))
      .filter(r=>!r.supplement||r.evidence==='code');
    if(singleStudy[number])results.sort((a,b)=>Number(b.id===singleStudy[number])-Number(a.id===singleStudy[number]));
    return results;
  }
  const cardsFor=d=>{
    if(!d.parts&&d.stage!=='master')return toCards.get(ref(d))||[];
    return [...new Set((d.parts||series.get(d.id)).flatMap(x=>toCards.get(ref(x))||[]))];
  };
  const existing=new Map(topics.map(t=>[t.topic,t]));
  function linkFor(item,terms){
    const d=pagesFor(item,terms)[0];
    if(!d)return;
    const choices=byPage.get(ref(d))||[];
    const topic=choices.find(t=>t.slots.some(s=>s.anchor===d.anchor))||
      choices.find(t=>[...item.numbers].some(c=>t.blob.includes(c)))||(choices.length===1?choices[0]:null);
    const matching=termsForCode(item,terms);
    // A note or caption can belong only to the originating catalog record.
    // Its excerpt is shown at the top of the article, outside the study.
    const sourceOnly=terms.some(q=>!d.blob.includes(q)&&!item.numbers.has(q)
      &&![item.title,item.en,item.code].some(t=>t?.toLowerCase().includes(q)));
    return {...d,kind:'card',source:d,topic:topic?.topic||item.id,anchor:sourceOnly?'':d.anchor,
      code:matching||item.code,title:item.title,en:item.en,numbers:item.numbers,
      images:item.images.length?item.images:d.images,lines:[topic?.title||d.title,...item.lines],
      origin:item,blob:item.blob};
  }
  function bestPassage(d,terms){
    // Use the first passage with the highest overlap, not just the first
    // occurrence of any word. A title-only result should open at its heading.
    let anchor='',best=0;
    const slots=d.slots?.length?d.slots:paragraphs(d.source||d);
    for(const s of slots){
      const line=s.text.toLowerCase();
      const score=terms.filter(q=>line.includes(q)).length;
      if(score>best){anchor=s.anchor;best=score}
    }
    return anchor;
  }
  function search(terms,cycle){
    const local=d=>!cycle||d.cycle===cycle;
    if(!terms.length)return topics.filter(local);
    const rows=[],seen=new Set();
    for(const item of catalog){
      if(!local(item)||!matches(item,terms))continue;
      const row=linkFor(item,terms);
      if(row){rows.push(row);seen.add(row.topic)}
    }
    for(const t of topics){
      if(!local(t)||seen.has(t.topic)||!matches(t,terms))continue;
      let anchor=bestPassage(t,terms);
      if(!anchor&&t.slots.length&&terms.some(q=>t.title.toLowerCase().includes(q)))anchor=t.anchor;
      rows.push({...t,anchor});
    }
    return rows;
  }
  const labels={code:'卡号直达',combined:'组合编号',range:'编号区间',name:'卡名关联',
    meta:'档案与出处',group:'牌组概述',background:'背景关联'};
  const describe=d=>labels[d.evidence]||'收录于';
  return {topics,byPage,pagesFor,cardsFor,search,ref,bestPassage,describe,byTopic:existing};
};
