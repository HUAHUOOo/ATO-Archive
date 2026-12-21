// All lookups are scoped to the current visible collection. Nothing here unlocks a cycle.
window.archiveResearch = function({normal,series,catalog,resolve,index,matches,termsForCode}) {
  const primary={
    AA0018:'c1-card-018',AJ0259:'c1-lore-8_5',AJ0273:'c1-card-013',AJ0274:'c1-card-013',AA0038:'c1-lore-7_5',
    AJ0175:'c1-card-002',AJ0258:'c1-lore-8_5',AJ0279:'c1-lore-8_5',AQ0627:'c1-bio-060',AQ0387:'cross-olympians',
    BA1044:'c2-lore-9_6',BA0999:'c2-bio-064',BA1002:'c2-bio-065',BJ0847:'c2-card-004',BJ0859:'c2-card-004',
    BJ0945:'cross-sisyphus',BJ0961:'c2-lore-8_6',BJ0962:'c2-lore-8_6',BJ0970:'cross-sisyphus',BQ0702:'cross-olympians',
    CJ1423:'c3-card-004',CT1329:'c3-card-021',CA1589:'c3-card-016',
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
    CJ1494:'c3-lore-8_7',CR1750:'c3-lore-7_1',CS1772:'c3-card-016',CJ1496:'c3-lore-7_1',
    CJ1527:'c3-lore-8_5',CJ1528:'c3-lore-8_5',CJ1529:'c3-lore-8_5',CJ1531:'c3-lore-8_5',CJ1535:'c3-lore-8_5',
    CJ1542:'c3-lore-8_7',CP1321:'cross-pandora c3-anth-008',CP1324:'cross-pandora',CP1323:'c3-anth-022',CG1277:'c3-bio-013',
    CA1595:'c3-card-012',CA1578:'c3-lore-8_3',CB1674:'c3-bio-051',
    DA2170:'c4-bio-020',DJ2351:'c4-lore-8_5',DJ2364:'c4-lore-8_5',DJ2365:'c4-lore-8_5',DJ2366:'c4-lore-8_5',
    DJ2382:'c4-lore-8_7',DA2207:'c4-bio-044b',DA2206:'c4-lore-7_1',DC2104:'c4-bio-016',DC2105:'c4-lore-7_3 c4-anth-024',
    DM2045:'c4-bio-037',DM2561:'c4-bio-037',DM2565:'c4-bio-037',DC2102:'cross-pandora',DC2103:'c4-lore-7_1',DC2107:'c4-bio-049',
    EJ9901:'c5-anth-034',EJ9897:'c5-anth-035',EJ2992:'cross-typhon',EJ2993:'cross-typhon',EU3144:'cross-titanx-medea',
    EQ2635:'cross-olympians',EQ2637:'cross-olympians',EC3204:'c5-lore-9_3',EJ2391:'c5-bio-044',EJ2884:'c5-card-002',EB2699:'c5-card-039'
  };
  const toCards=new Map(),toPages=new Map(),byPage=new Map(),topics=[],starts=new Map(),slotsByDoc=new Map();
  const ref=d=>d.id+(d.stage?'@'+d.stage:'');
  const visible=id=>series.has(id);
  const asList=v=>Array.isArray(v)?v:(v?[v]:[]);
  function paragraphs(d){
    if(!slotsByDoc.has(d)){
      const out=[];
      d.blocks.forEach((b,i)=>{
        const add=(part,lines,boost=0)=>lines?.forEach((text,j)=>out.push({text,anchor:'b'+i+'-'+part+'-p'+j,boost}));
        b.sections?.forEach((s,n)=>add('card'+n,s.paras,n===0?9:6));
        add('body',b.bodyParas,3);add('quote',b.quoteParas);
        if(b.prototype)add('proto',asList(b.prototype));
        if(b.adaptation)add('adapt',asList(b.adaptation));
        add('meta',b.meta?.map(m=>m.join(' ')),-15);
      });
      slotsByDoc.set(d,out);
    }
    return slotsByDoc.get(d);
  }
  const cardTopics=window.archiveCardTopics;
  for(const d of normal)if(d.kind==='card'){
    const row={...d,topic:d.id,source:d,title:d.title,anchor:'b0-card0-p0',slots:[]};
    topics.push(row);byPage.set(ref(d),[row]);
  }
  // The order and lengths come from the original sections; never maintain a second copy of the prose.
  for(const [old,[title,...spec]] of Object.entries(cardTopics)){
    const d=resolve(old);
    if(!d)continue;
    const key=ref(d);
    let slots;
    if(Array.isArray(spec[0])){
      const byAnchor=new Map(paragraphs(d).map(p=>[p.anchor,p.text]));
      slots=spec[0].filter(a=>byAnchor.has(a)).map(a=>({text:byAnchor.get(a),anchor:a}));
    }else{
      const start=starts.get(key)||[0,0,0],ss=d.blocks[0].sections||[];
      slots=ss.flatMap((s,i)=>(s.paras||[]).slice(start[i],start[i]+spec[i])
        .map((text,j)=>({text,anchor:'b0-card'+i+'-p'+(start[i]+j)})));
      starts.set(key,start.map((n,i)=>n+spec[i]));
    }
    const row=index({id:d.id,stage:d.stage,kind:'card',cycle:d.cycle,title,source:d,topic:old,
      images:[],anchor:slots[0]?.anchor,slots},slots.map(s=>s.text));
    row.images=d.images;
    if(!byPage.has(key))byPage.set(key,[]);
    byPage.get(key).push(row);topics.push(row);
  }
  topics.sort((a,b)=>a.topic.localeCompare(b.topic));
  function locate(d,k,number=''){
    let best=0,anchor='';
    const codes=(number?[number]:[...k.numbers]).map(x=>x.toUpperCase());
    const name=k.title.split(/[（(]/)[0].trim();
    for(const s of paragraphs(d)){
      const named=!number&&name.length>1&&s.text.includes(name);
      const exact=codes.length?codes.some(c=>s.text.includes(c)):s.text.includes(k.code);
      let range=false;
      if(!exact&&codes.length&&/[–—-]/.test(s.text)){
        for(const m of s.text.matchAll(/([A-Z]{2})(\d{4})\s*[–—-]\s*(?:\1)?(\d{4})/g)){
          if(codes.some(c=>c.startsWith(m[1])&&c.slice(2)>=m[2]&&c.slice(2)<=m[3])){range=true;break}
        }
      }
      const score=(exact?68:range?27:0)+(named?41:0)+s.boost;
      if((named||exact||range)&&score>best){anchor=s.anchor;best=score}
    }
    return anchor;
  }
  for(const k of catalog){
    const orig=k.raw.relatedEntryId;
    const local=id=>id&&(id.startsWith('cross-')||id.startsWith('c'+k.cycle+'-'));
    const first=local(primary[k.code])?primary[k.code]:orig;
    const keep=!/^(EB268[5-9]|BA1044)$/.test(k.code);
    const ids=new Set([first,...(keep?[orig]:[]),...(also[k.code]||'').split(' ').filter(local)]);
    const links=[];
    for(const id of ids){
      const d=resolve(id,visible(id)?String(k.cycle):'');
      if(!d||d.cycle!==k.cycle)continue;
      const anchor=locate(d,k);
      const row={...d,anchor:anchor||'cards',specific:!!anchor};
      links.push(row);
      const key=ref(d);
      if(!toCards.has(key))toCards.set(key,[]);
      toCards.get(key).push(k);
    }
    toPages.set(k.id,links);
  }
  function pagesFor(k,terms=[]){
    const pages=toPages.get(k.id)||[];
    if(k.numbers.size<2)return pages;
    const number=terms.find(t=>k.numbers.has(t));
    if(!number)return pages;
    return pages.map(d=>{
      const anchor=locate(resolve(d.id,d.stage),k,number);
      return anchor?{...d,anchor,specific:true,number}:d;
    });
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
    return {...d,kind:'card',source:d,topic:topic?.topic||item.id,anchor:d.anchor,
      code:matching||item.code,title:item.title,en:item.en,numbers:item.numbers,
      images:item.images.length?item.images:d.images,lines:[topic?.title||d.title,item.raw.note],
      origin:item,blob:item.blob};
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
      const slot=t.slots.find(s=>terms.some(q=>s.text.toLowerCase().includes(q)));
      rows.push({...t,anchor:slot?.anchor||''});
    }
    return rows;
  }
  return {topics,byPage,pagesFor,cardsFor,search,ref,byTopic:existing};
};
