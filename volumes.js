// Classic scripts work over both file:// and HTTP. A pack is cached after it
// registers successfully, but cached volumes are never implicitly searchable.
window.archiveVolumes=(()=>{
  'use strict';
  const ids=[1,2,3,4,5];
  const source=window.__ATO_DB__;
  source.packs=Object.create(null);
  const pending=new Map();
  const required=progress=>progress.full?[...ids,'full']:ids.filter(c=>progress.cycles.includes(c));
  const file=key=>'data/entries-'+(key==='full'?'full':'c'+key)+'.js';
  function valid(key){
    const pack=source.packs[key];
    if(!pack||!Array.isArray(pack.cards)||!Array.isArray(pack.entries))return false;
    if(key==='full')return !!pack.variants&&source.profileIndex.every(p=>pack.profiles?.[p.id]?.fullMaster);
    return pack.cycle===key&&pack.entries.length>0&&Array.isArray(pack.appendices)
      &&source.profileIndex.every(p=>!p.cycles.includes(key)||pack.stages?.[p.id]?.cycle===key);
  }
  function request(key){
    if(valid(key))return Promise.resolve();
    if(pending.has(key))return pending.get(key);
    const task=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=file(key)+'?v=26a';
      script.onload=()=>valid(key)?resolve():reject(Error(file(key)));
      script.onerror=()=>reject(Error(file(key)));
      document.head.append(script);
    }).finally(()=>pending.delete(key));
    pending.set(key,task);
    return task;
  }
  const ready=progress=>required(progress).every(valid);
  async function load(progress){
    const keys=required(progress);
    await Promise.allSettled(keys.map(request));
    const missing=keys.filter(k=>!valid(k));
    if(missing.length)throw Error(missing.map(file).join('、'));
  }
  // Rebuild an isolated view in canonical book/card order, not network order.
  // Full-only prose is joined without mutating the cached ordinary entries.
  function assemble(db,cycles,full){
    const packs=cycles.map(c=>db.packs[c]),extra=full?db.packs.full:null;
    const entries={};
    for(const pack of packs){
      const rows=pack.entries;
      entries[pack.cycle]=full?rows.map(e=>extra.variants[e.id]?{...e,ccVariant:extra.variants[e.id]}:e)
        .concat(extra.entries.filter(e=>e.cycle===pack.cycle)):rows;
    }
    const crossProfiles=db.profileIndex.map(({id,kind,cycles})=>{
      const stages={};
      for(const p of packs)if(p.stages[id])stages[p.cycle]=p.stages[id];
      return {id,kind,cycles,stages,...extra?.profiles[id]};
    });
    const cards=packs.flatMap(p=>p.cards).concat(extra?.cards||[]).sort((a,b)=>a.order-b.order);
    const cardCatalog=cards.map(({order,group,...k})=>({...k,group:db.cardGroups[group]}));
    const appendices=packs.flatMap(p=>p.appendices.map(a=>({...db.appendixHeaders[a.id],...a})));
    return {manifest:db.manifest,images:db.images,cycles:entries,crossProfiles,cardCatalog,appendices};
  }
  return {ids,load,ready,assemble};
})();
