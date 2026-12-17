// Migrate without consulting the current spoiler filter. Locked records must survive.
window.archiveRecords = function(lib){
  const ref=d=>d.id+(d.stage?'@'+d.stage:'');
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
    if(['c5-bio-040','c5-lore-8_8','c1-bio-033','c4-bio-002','c5-bio-002','c1-bio-057','c2-bio-058'].includes(id))return 'b0-body-p0';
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
      return [...recent,...saved].find(r=>r.startsWith(id+'@'))||id+'@'+Object.keys(p.stages)[0];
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
        positions[key]={anchor:v.anchor,delta:v.delta};
      }
    }
    const chapters=Object.create(null);
    for(const [r,list] of Object.entries(x.chapters||{})){
      if(!r||r.length>=250)continue;
      const valid=strings(list).filter(s=>/^[a-z0-9-]{1,80}$/.test(s));
      if(valid.length)chapters[canonical(r)]=unique(valid);
    }
    return {recent,saved,read,offsets,positions,chapters};
  }
  return {ref,migrate,oldAnchor,canonical};
};
