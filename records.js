// Migrate without consulting the current spoiler filter. Locked records must survive.
window.archiveRecords = function(lib){
  const ref=d=>d.id+(d.stage?'@'+d.stage:'');
  const revision=23;
  const anchor=(r,a,version)=>window.archiveLegacyAnchor(r,a,Number(version)||0);
  // A through article grows when another cycle is opened. Never give future
  // chapters a blanket 'read' flag, even when migrating a legacy record.
  const chapterIds=d=>d.parts
    ?d.parts.flatMap(p=>chapterIds(p).map(id=>'v'+p.stage+'-'+id))
    :(d.blocks||[]).flatMap((b,i)=>{
      const ids=[];
      function add(key,items){if(items?.length)ids.push('b'+i+'-'+key)}
      add('body',b.bodyParas);add('quote',b.quoteParas);
      b.sections?.forEach((s,n)=>add('card'+n,s.paras));
      add('proto',b.prototype);add('adapt',b.adaptation);add('study',b.studyParas);
      return ids;
    });
  function completed(prefs,d){
    const r=ref(d);
    if(!d.parts&&prefs.read.includes(r))return true;
    if(!prefs.chapters?.[r]?.length)return false;
    const ids=chapterIds(d);
    return ids.length>0&&ids.every(id=>prefs.chapters[r]?.includes(id));
  }
  function setRead(prefs,d,chapter){
    const r=ref(d),ids=chapterIds(d),done=completed(prefs,d);
    const list=new Set(prefs.chapters[r]);
    if(done)for(const id of ids)list.add(id);
    if(chapter){
      if(!ids.includes(chapter))return;
      if(list.has(chapter))list.delete(chapter);else list.add(chapter);
    }else{
      for(const id of ids)if(done)list.delete(id);else list.add(id);
    }
    const complete=chapter?ids.every(id=>list.has(id)):!done;
    prefs.read=prefs.read.filter(id=>id!==r);
    if(complete&&!d.parts)prefs.read.unshift(r);
    if(list.size&&(d.parts||!complete))prefs.chapters[r]=[...list];
    else delete prefs.chapters[r];
  }
  const legacyBlock={
    'c1-bio-003':0,'c1-bio-020':1,'c1-bio-021':2,'c1-bio-043':0,'c1-bio-044':1,'c1-bio-045':2,'c1-bio-056':3,
    'c2-bio-003':0,'c2-bio-004':2,'c2-bio-008':1,'c2-bio-012':0,'c2-bio-027':1,'c2-bio-028':2,
    'c3-bio-001':0,'c3-bio-004':1,'c5-bio-056':0
  };
  function canonical(r){
    const [id,stage]=r.split('@'),a=Object.hasOwn(lib.aliases,id)&&lib.aliases[id];
    if(!a)return r;
    const s=a.stage||stage;
    return a.id+(s?'@'+s:'');
  }
  function oldAnchor(id,db){
    if(Object.hasOwn(window.archiveCardTopics,id))return db.research.byTopic.get(id)?.anchor;
    if(['c1-anth-026','c2-anth-021','c3-anth-033','c1-anth-sp-035'].includes(id))return 'b0-quote-p0';
    if(['c5-bio-040','c5-lore-8_8','c1-bio-033','c1-bio-048','c1-bio-061','c4-bio-002','c5-bio-002','c1-bio-057','c2-bio-058'].includes(id))return 'b0-body-p0';
    if(Object.hasOwn(legacyBlock,id))return 'b'+legacyBlock[id]+'-body-p'+(id==='c5-bio-056'?1:0);
    return '';
  }
  function migrate(x){
    const strings=v=>Array.isArray(v)?v.filter(y=>typeof y==='string'&&y.length>0&&y.length<250).slice(0,5000):[];
    const unique=a=>[...new Set(a)];
    const recent=unique(strings(x.recent).map(canonical)).slice(0,100);
    const saved=unique(strings(x.saved).map(canonical));
    // v2 used bare profile IDs for read status. Use one witnessed stage, not every future stage.
    const read=unique(strings(x.read).map(canonical).map(id=>{
      const p=lib.profiles.find(p=>p.id===id);
      if(!p)return id;
      return [...recent,...saved].find(r=>r.startsWith(id+'@'))||id+'@'+p.cycles[0];
    }));
    const offsets=Object.create(null),positions=Object.create(null);
    for(const [r,y] of Object.entries(x.offsets||{})){
      if(!r||r.length>=250||!Number.isFinite(y)||y<0)continue;
      const key=canonical(r);
      if(key in offsets && key!==r)continue;
      offsets[key]=y;
      if(key!==r)positions[key]={legacy:r.split('@')[0]};
      else delete positions[key];
    }
    for(const [r,v] of Object.entries(x.positions||{})){
      if(!v||!r||r.length>=250)continue;
      const key=canonical(r);
      if(typeof v.legacy==='string'&&v.legacy.length<250&&canonical(v.legacy)===key)positions[key]={legacy:v.legacy};
      else if(typeof v.anchor==='string'&&/^[a-z0-9-]{1,80}$/.test(v.anchor)&&Number.isFinite(v.delta)&&Math.abs(v.delta)<100000){
        const target=anchor(key,v.anchor,x.revision);
        positions[key]={anchor:target,delta:target===v.anchor?v.delta:0};
        if(typeof v.place==='string'&&/^[a-z0-9-]{1,64}$/.test(v.place))positions[key].place=v.place;
      }
    }
    const chapters=Object.create(null);
    for(const [r,list] of Object.entries(x.chapters||{})){
      if(!r||r.length>=250)continue;
      const valid=strings(list).filter(s=>/^[a-z0-9-]{1,80}$/.test(s));
      const key=canonical(r);
      if(valid.length)chapters[key]=unique([...(chapters[key]||[]),...valid.map(id=>anchor(key,id,x.revision))]);
    }
    for(const r of read.filter(r=>r.endsWith('@through'))){
      const profile=lib.profiles.find(p=>p.id===r.split('@')[0]);
      if(!profile)continue;
      const stages=profile.cycles;
      // Old exports did not include progress; prefer the first witnessed stage
      // to treating every chapter of a newly unlocked volume as already read.
      const visible=x.full===true?stages:Array.isArray(x.cycles)?stages.filter(c=>x.cycles.includes(+c)):stages.slice(0,1);
      const ids=visible.flatMap(c=>profile.chapters[c].map(id=>'v'+c+'-'+id));
      chapters[r]=unique([...(chapters[r]||[]),...ids]);
    }
    return {recent,saved,read:read.filter(r=>!r.endsWith('@through')),offsets,positions,chapters,revision};
  }
  // A missing, unversioned anchor can be migrated safely. A living anchor
  // may have been reused, so do not guess which edition a reader saw.
  function locate(r,a,version){
    const target=anchor(r,a,version);
    return {target,alternative:!version&&target===a?anchor(r,a,21):target};
  }
  return {ref,migrate,oldAnchor,canonical,revision,anchor,locate,completed,setRead,chapterIds};
};
