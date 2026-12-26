(() => {
  'use strict';
  const lib=window.makeArchive(window.__ATO_DB__), ico=window.symbol;
  const {names,volumes,romans:R,volume}=lib;
  const $=sel=>document.querySelector(sel), all=sel=>Array.from(document.querySelectorAll(sel));
  const main=$('#main'), panel=$('#panel'), viewer=$('#viewer'), search=$('#q');
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function highlight(s,terms){
    s=String(s??'');
    if(!terms?.length)return esc(s);
    const pattern=terms.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
    return s.split(new RegExp('('+pattern+')','ig')).map((v,i)=>i%2?'<mark>'+esc(v)+'</mark>':esc(v)).join('');
  }
  const key='ato.archive.v2';
  const records=window.archiveRecords(lib),ref=records.ref;
  function normalize(x={}){
    const cycles=volumes.filter(c=>Array.isArray(x.cycles)&&x.cycles.includes(c));
    return {cycles:cycles.length?cycles:[1],full:x.full===true,dark:x.dark===true,
      updatedAt:Number.isSafeInteger(x.updatedAt)?x.updatedAt:0,
      size:[16,17,18,20,22].includes(x.size)?x.size:18,sans:!!x.sans,focus:!!x.focus,cleanReading:x.cleanReading!==false,
      ...records.migrate(x)};
  }
  let prefs=normalize(),storageOK=true,lastSaved='',syncing=false,lastPosition='';
  function backup(label,raw){
    if(!raw)return true;
    try{localStorage.setItem(key+'.before-'+label,raw);return true}
    catch{return false}
  }
  try {
    const raw=localStorage.getItem(key);
    if(raw){
      const previous=JSON.parse(raw);
      prefs=normalize(previous);
      if(!previous.revision&&!localStorage.getItem(key+'.before-2.3'))storageOK=backup('2.3',raw);
      if(previous.revision>0&&previous.revision<records.revision&&!localStorage.getItem(key+'.before-2.7'))storageOK=backup('2.7',raw);
      lastSaved=raw;
    }
  }catch{storageOK=false}
  // Rebase a single operation on the latest stored document, not this tab's
  // last copy. In particular an un-star is a removal, never a union of sets.
  function save(edit,backupLabel=''){
    if(syncing)return false;
    let current=prefs;
    if(storageOK)try{
      const raw=localStorage.getItem(key);
      if(raw&&raw!==lastSaved)current=normalize(JSON.parse(raw));
    }catch{storageOK=false}
    if(backupLabel&&(!storageOK||!backup(backupLabel,JSON.stringify(current))))return false;
    edit(current);
    current.updatedAt=Math.max(Date.now(),(current.updatedAt||0)+1);
    prefs=current;
    // Never replace broken or unbacked-up data when opening a page.
    if(storageOK)try{
      const raw=JSON.stringify(current);
      localStorage.setItem(key,raw);
      lastSaved=raw;
    }catch{storageOK=false}
    return true;
  }
  let db,route,active=null,marks=[],hit=-1,slides=[],slide=0,pending,searchTimer,docSearchTimer,toastTimer,offsetTimer;
  let loadVersion=0,retryLoad;
  const nav=[['home','首页','home'],['all','全部档案','book'],['people','人物志','person'],['lore','世界与器物','lore'],['catalog','卡牌','cards'],['anthology','原文考据','quote'],['art','艺术图录','art'],['appendix','附录','appendix']];
  const personal=[['saved','我的收藏','save'],['recent','最近阅读','clock']];
  const views=Object.fromEntries([...nav,...personal,['card','卡牌考据']].map(([k,t])=>[k,t]));
  function fromRef(r){const [id,st]=r.split('@');return db.resolve(id,st)}
  function toast(t){
    $('#message').textContent=t;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#message').textContent='',2400);
  }
  function page(view,opts={}){
    return {view,cycle:0,q:'',find:'',kind:'',mode:'',entry:'',stage:'',anchor:'',illustrated:false,limit:36,...opts};
  }

  function parse(){
    const u=new URLSearchParams(location.hash.slice(1));
    const view=u.get('v'),cycle=Number(u.get('c'));
    const r=page(Object.hasOwn(views,view)?view:'home',{
      q:(u.get('q')||'').slice(0,100),find:(u.get('find')||'').slice(0,100),entry:u.get('entry')||'',stage:u.get('stage')||'',
      cycle:db.cycles.includes(cycle)?cycle:0,kind:u.get('k')||'',mode:u.get('layout')==='grid'?'grid':'',illustrated:u.get('img')==='1',
      anchor:/^[a-z0-9-]{1,80}$/.test(u.get('at')||'')?u.get('at'):'',from:(u.get('from')||'').slice(0,180),
      revision:Number(u.get('rev'))||0,place:/^[a-z0-9-]{1,64}$/.test(u.get('place')||'')?u.get('place'):'',
      limit:Math.max(36,Math.min(5000,Number(u.get('n'))||36))
    });
    if(r.view==='all'&&!r.q&&['item','appendix','art'].includes(r.kind))r.kind='';
    return r;
  }
  function hash(r){
    const p=new URLSearchParams();
    if(r.view!=='home')p.set('v',r.view);
    if(r.cycle)p.set('c',r.cycle);
    if(r.kind)p.set('k',r.kind);
    if(r.mode)p.set('layout',r.mode);
    if(r.illustrated)p.set('img','1');
    if(r.limit>36)p.set('n',r.limit);
    if(r.q)p.set('q',r.q);
    if(r.entry)p.set('entry',r.entry);
    if(r.stage)p.set('stage',r.stage);
    if(r.entry&&r.find)p.set('find',r.find);
    if(r.entry&&r.anchor){
      p.set('at',r.anchor);
      p.set('rev',records.revision);
      if(r.place)p.set('place',r.place);
    }
    if(r.entry&&r.from)p.set('from',r.from);
    return '#'+(p.toString()||'home');
  }
  const readingEdge=()=>($('.reader-head')?.getBoundingClientRect().bottom||0)+32;
  function nodeAt(id,place){
    if(place){
      const nodes=all('.article [data-place]').filter(el=>el.dataset.place===place);
      if(nodes.length===1)return nodes[0];
    }
    const el=id&&document.getElementById(id);
    return el&&el.closest('.article')?el:null;
  }
  function position(){
    const edge=readingEdge();
    const el=all('.article [data-pos],.article [data-toc]').filter(p=>p.getBoundingClientRect().top<=edge+1).at(-1);
    return el&&{anchor:el.id,delta:edge-el.getBoundingClientRect().top,place:el.dataset.place};
  }
  // The controls, type size and inline notes can change paragraph heights.
  function reflow(){
    const before=active&&position();
    const opened=all('.article details').map(el=>el.open);
    render(scrollY);
    all('.article details').forEach((el,i)=>{if(opened[i])el.open=true});
    const node=before&&document.getElementById(before.anchor);
    if(node)jumpTo(node,before.delta,false);
    remember();
    history.replaceState({...history.state,y:scrollY},'');
  }
  function remember(){
    if(!active||route.find)return;
    const id=ref(active),pos=position(),y=scrollY;
    // A stale tab closing without moving must not rewind the other tab.
    const local=JSON.stringify([id,pos,y]);
    if(local===lastPosition)return;
    lastPosition=local;
    if(prefs.offsets[id]===y&&JSON.stringify(prefs.positions[id])===JSON.stringify(pos))return;
    save(x=>{
      if(pos)x.positions[id]=pos;
      else delete x.positions[id];
      x.offsets[id]=y;
    });
  }
  function visit(next,replace=false,y){
    clearTimeout(searchTimer);clearTimeout(docSearchTimer);clearTimeout(offsetTimer);
    remember();
    if(panel.open)panel.close();
    if(!replace)history.replaceState({...history.state,y:scrollY},'');
    const depth=(history.state?.depth||0)+(replace?0:1);
    history[replace?'replaceState':'pushState']({depth,y},'',hash(next));
    render(y);
  }
  function openLink(d,label,cls='more'){
    if(!d)return '';
    const anchor=d.anchor||'',from=d.origin?.id||d.from||(active?.kind==='item'&&d.blocks?active.id:'');
    const find=d.number||(active?(cls==='neighbour'?route.find:''):route.q);
    return `<a class="${cls}" data-ref="${esc(ref(d))}" data-at="${esc(anchor)}" data-from="${esc(from)}" href="${esc(hash({...route,entry:d.id,stage:d.stage||'',anchor,find,from,place:''}))}">${label}</a>`;
  }
  function starButton(d,long=false){
    const on=prefs.saved.includes(ref(d));
    return `<button type="button" data-star="${esc(ref(d))}" class="star ${long?'':'icon'}" aria-label="${on?'取消收藏':'收藏'}" aria-pressed="${on}">${ico('save',17)}${long?'<span>'+(on?'已收藏':'收藏')+'</span>':''}</button>`;
  }
  function preview(i,width){
    const thumb=i.src.replace(/^assets\/img\//,'assets/thumbs/'+width+'/').replace(/\.(?:jpe?g|png)$/i,'.webp');
    return `src="${esc(thumb)}" data-original="${esc(i.src)}" decoding="async"`;
  }
  // Missing thumbnails must not break an older offline copy of the archive.
  main.addEventListener('error',ev=>{
    const img=ev.target;
    if(img.tagName!=='IMG'||!img.dataset.original)return;
    const src=img.dataset.original;
    delete img.dataset.original;
    img.src=src;
  },true);
  function imageButton(i,cls='large-plate'){
    const src=cls==='small-plate'?preview(i,240):`src="${esc(i.src)}"`;
    return `<button type="button" class="picture ${cls}" data-zoom="${esc(i.src)}" aria-label="放大：${esc(i.caption)}">
      <img loading="lazy" ${src} alt="${esc(i.caption)}">${cls==='small-plate'?'<span>'+esc(i.caption)+'</span>':ico('expand',16)}</button>`;
  }
  function rail(){
    const links=items=>items.map(([v,label,i])=>
      `<a href="${hash(page(v))}" data-view="${v}" ${route.view===v||(route.view==='card'&&v==='catalog')?'aria-current="page"':''}>${ico(i,19)}${label}</a>`).join('');
    return `<a class="brand" href="#home" data-view="home"><img src="argo.svg" alt=""><div>永世侵入<small>奥德赛考据档案馆</small></div></a>
      <nav>${links(nav)}<hr>${links(personal)}</nav><div class="rail-end"><button data-act="options">${ico('adjust')} 阅读与数据</button><small>AEON TRESPASS　 /　 II</small></div>`;
  }

  function theme(){
    document.documentElement.dataset.theme=prefs.dark?'dark':'light';
    document.documentElement.style.setProperty('--reader-size',prefs.size+'px');
    document.body.classList.toggle('sans',prefs.sans);
    $('#theme').innerHTML=ico(prefs.dark?'sun':'moon',20);
    $('#theme').title=prefs.dark?'羊皮纸亮色':'深渊暗色';
  }
  function chrome(){
    theme();
    hint();
    document.body.classList.toggle('in-reader',!!route.entry);
    document.body.classList.toggle('focused',!!route.entry&&prefs.focus);
    $('#rail').innerHTML=rail();
    const range=db.cycles.map(c=>R[c]).join('、');
    const progress=db.cycles.every((x,i)=>x===i+1)?'已开启至 '+R[db.cycles.at(-1)]:'已开启 '+range;
    $('#progress').innerHTML=ico('shield',17)+`<span>${db.full?'全剧透':progress}</span>`+ico('down',14);
    $('#progress').title='调整故事集进度与防剧透';
    $('#progress').classList.toggle('full',db.full);
    if(search.value!==route.q)search.value=route.q;
    $('#erase').hidden=!route.q;
  }
  const titles=['','米诺斯文明的王权、匠人与迷宫','从斯巴达到温泉关，重访英雄与诸神','德尔斐的神谕与烈日下的时间之谜','波斯帝国、巴别塔与永恒的花园','深海、回声与亚特兰蒂斯的记忆'];
  const covers=['','knossos_bull_leaping','thermopylae_david','phaethon_fall_rubens','bruegel_tower_of_babel','delos_terrace_lions'];
  function rowTitle(name,sub,view,cycle=0){
    const target=view==='cross'?'people':view;
    const filter=view==='cross'?'cross':view==='people'?'bio':'';
    const shuffle=cycle?`<button type="button" data-shuffle="${view}" aria-controls="home-${view}" aria-label="${name}，换一批">${ico('refresh',16)}换一批</button>`:'';
    return `<div class="row-title"><h2>${name}</h2><small>${sub}</small>
      <div class="row-actions">${shuffle}<button data-view="${target}" data-kind="${filter}" data-c="${cycle}" class="more">查看全部 ${ico('arrow',16)}</button></div></div>`;
  }
  function label(d){
    return [d.parts?'连读':d.cycle?'卷 '+R[d.cycle]:'全卷',names[d.kind],d.kind==='item'||d.origin?d.code:'',records.completed(prefs,d)?'已读':''].filter(Boolean).join(' · ');
  }
  const heading=d=>d.title.split(/[（(]/)[0].trim()||d.title;
  function tile(d,i,short=false,trail=false){
    const img=i?`<img loading="lazy" ${preview(i,480)} alt="${esc(i.caption)}" class="cover-${esc(i.id)}">`:ico('book',48);
    const title=short?heading(d):trail?d.title.replace(/（故事集 [IV]+ 阶段）$/,''):d.title;
    const small=d.kind==='art'?d.raw.museum:short?(d.en||label(d)):d.source?db.research.describe(d)+' · '+d.source.title:label(d);
    const stages=trail?db.series.get(d.id).filter(part=>part.cycle).map(part=>
      `<span${part.stage===d.stage?' aria-current="step"':''}>${R[part.cycle]}</span>`).join(''):'';
    const caption=trail?`<div class="stage-trail">已开卷 ${stages}</div>`:`<p>${esc(small)}</p>`;
    return `<article class="tile">${openLink(d,`<div class="frame">${img}</div><h3>${esc(title)}</h3>${caption}`,'tile-open')}${starButton(d)}</article>`;
  }

  // Keep each volume's picks while reading, but never carry them into a new visibility scope.
  const homeRows=new Map();
  const homeViews=['people','all','cross','art'];
  const readingKinds=['lore','anthology','card'];
  // Remember only identifiers, never titles or artwork from a previous spoiler scope.
  function lastBatch(c,view,items){
    const name=key+'.home.'+c+'.'+view;
    try{
      if(items)localStorage.setItem(name,JSON.stringify(items.map(({doc})=>doc.id)));
      else return new Set(JSON.parse(localStorage.getItem(name)||'[]'));
    }catch{/* Random draws still work when storage is unavailable. */}
    return new Set();
  }
  const homeRecent=()=>prefs.recent.map(fromRef).filter(d=>d&&d.kind!=='cross').slice(0,3);
  function pickHome(view,c,used,previous){
    const pool=view==='all'
      ?db.normal.filter(d=>d.cycle===c&&readingKinds.includes(d.kind))
      :view==='art'?db.results({view,cycle:c})
      :db.results({view:'people',cycle:c,kind:view==='cross'?'cross':'bio'});
    const skip=previous?new Set(previous.map(({doc})=>doc.id)):lastBatch(c,view);
    const recent=new Set(homeRecent().map(d=>d.id));
    // Different articles can have the same abbreviated title (e.g. 海妖 in volume I).
    const reserved=view==='people'||view==='all'
      ?new Set(db.results({view:'people',cycle:c,kind:'cross'}).map(heading)):new Set();
    const eligible=pool.filter(d=>!skip.has(d.id)&&!recent.has(d.id)&&!reserved.has(heading(d)));
    for(let i=eligible.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [eligible[i],eligible[j]]=[eligible[j],eligible[i]];
    }
    const chosen=[];
    function take(doc){
      if(chosen.some(x=>x.doc===doc))return false;
      const picture=doc.images.find(img=>!used.has(img.src));
      if(!picture)return false;
      used.add(picture.src);
      chosen.push({doc,picture});
      return true;
    }
    // Give each reading category one slot, then fill any gap from the same volume.
    if(view==='all')for(const kind of readingKinds)eligible.some(d=>d.kind===kind&&take(d));
    const limit=view==='all'?3:4;
    for(const doc of eligible){
      if(chosen.length===limit)break;
      take(doc);
    }
    return chosen;
  }
  function homeItems(view,items){
    return items.map(({doc,picture})=>view==='all'?resultRow(doc,[],picture):tile(doc,picture,view==='people',view==='cross')).join('');
  }
  function shuffleHome(view){
    const c=route.cycle||db.cycles.at(-1),rows=homeRows.get(c);
    const used=new Set([rows.cover.raw.src]);
    for(const key of homeViews)for(const {picture} of rows[key])used.add(picture.src);
    const next=pickHome(view,c,used,rows[view]);
    if(next.length<rows[view].length)return toast('本卷暂无更多可更换的词条');
    rows[view]=next;
    lastBatch(c,view,next);
    $('#home-'+view).innerHTML=homeItems(view,next);
  }
  function home(){
    const c=route.cycle||db.cycles.at(-1);
    const vol=window.__ATO_DB__.manifest.cycles[c];
    if(!homeRows.has(c)){
      const cover=db.art.find(a=>a.raw.id===covers[c])||db.art[0];
      const used=new Set([cover.raw.src]),rows={cover};
      for(const view of homeViews){
        rows[view]=pickHome(view,c,used);
        lastBatch(c,view,rows[view]);
      }
      homeRows.set(c,rows);
    }
    const rows=homeRows.get(c),{cover}=rows;
    const buttons=volumes.map(k=>`<button data-volume="${k}" aria-pressed="${c===k}"><b>${R[k]}</b><span>${volume(k)}</span>${db.cycles.includes(k)?'':ico('lock',13)}</button>`).join('');
    const recent=homeRecent();
    return `<section class="feature">
      <img class="mural" src="${esc(cover.raw.src)}" alt="${esc(cover.title)}">
      <div class="intro">
        <div class="kicker"><span>CYCLE ${R[c]}</span> 故事集 ${R[c]}</div>
        <h1>${volume(c)}</h1>
        <div class="latin">${esc(vol.en)}</div>
        <p>${titles[c]}</p>
        <button class="gold" data-view="all" data-c="${c}">浏览本卷 ${ico('arrow',17)}</button>
      </div>
      ${openLink(cover,ico('art',15)+esc(cover.title),'credit')}
    </section>
    <div class="volumes" aria-label="切换故事集">${buttons}</div>
    ${rowTitle('核心人物','PERSONAE','people',c)}
    <div class="portraits" id="home-people" aria-live="polite">${homeItems('people',rows.people)}</div>
    ${rowTitle('考据选读','SELECTED TEXTS','all',c)}
    <div class="rows" id="home-all" aria-live="polite">${homeItems('all',rows.all)}</div>
    ${rowTitle('跨循环词条','ACROSS CYCLES','cross',c)}
    <div class="portraits" id="home-cross" aria-live="polite">${homeItems('cross',rows.cross)}</div>
    ${rowTitle('艺术图录','COLLECTION','art',c)}
    <div class="portraits" id="home-art" aria-live="polite">${homeItems('art',rows.art)}</div>
    ${recent.length?rowTitle('继续阅读','RECENT','recent')+'<div class="recent">'+recent.map(d=>openLink(d,ico('clock',17)+esc(d.title),'resume')).join('')+'</div>':''}`;
  }
  function resultRow(d,terms,picture=d.images[0]){
    const snip=[lib.matchedCode(d,terms),lib.snippet(d,terms)].filter(Boolean).join(' · ');
    const hit=lib.matchSource(d,terms);
    const extra=d.source&&d.source.title!==d.title?`<span class="included">${db.research.describe(d)} · ${highlight(d.source.title,terms)}</span>`:'';
    const info=`<div class="thumb">${picture?`<img loading="lazy" ${preview(picture,240)} alt="">`:ico('book',30)}</div>
      <div class="result-text"><small>${highlight(label(d),terms)}${hit?'　/　'+hit:''}</small>
      <h3>${highlight(d.title,terms)}</h3>${extra}<p>${highlight(snip,terms)}</p></div>`;
    return `<article class="result">${openLink(d,info,'row-link')}${starButton(d)}</article>`;
  }

  function select(key,label,choices,val){
    const list=choices.map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(val)?'selected':''}>${esc(v)}</option>`).join('');
    return `<select data-filter="${key}" aria-label="${label}">${list}</select>`;
  }
  function catalog(rows,terms){
    const m=v=>highlight(v,terms);
    const study=d=>{
      const target=db.research.pagesFor(d,terms)[0];
      if(!target)return '';
      const label=({group:'牌组',background:'背景',meta:'出处'})[target.evidence]||'考据';
      return openLink({...target,from:d.id},label+' '+ico('right',13),'direct-study');
    };
    return `<div class="catalog"><div class="table-head"><span>故事集</span><span>编号</span><span>卡牌名称</span><span>考据与备注</span></div>
      ${rows.map(d=>`<div class="card-row">${openLink(d,`<span>${R[d.cycle]}</span><b>${m(d.code)} ${m(lib.matchedCode(d,terms))}</b>
        <span>${m(d.title)}<small>${m(d.en)}</small></span><span>${m(d.raw.note)}${terms.length?'<small>命中 · '+lib.matchSource(d,terms)+'</small>':''}</span>`,'card-cell')}${study(d)}${starButton(d)}</div>`).join('')}</div>`;
  }
  function currentResults(){
    const {view,cycle,q}=route;
    const terms=lib.termList(q);
    if(view==='saved'||view==='recent')return prefs[view].map(fromRef)
      .filter(d=>d&&db.inCycle(d,cycle)&&lib.matches(d,terms));
    return db.results(route);
  }
  function neighbours(d){
    if(route.view==='recent'||route.view==='saved')return [];
    const list=route.view==='home'
      ?db.results({view:d.kind==='item'?'catalog':d.kind==='cross'||d.kind==='bio'?'people':d.kind,cycle:d.cycle})
      :currentResults();
    let i=list.findIndex(x=>ref(x)===ref(d)&&route.anchor&&x.anchor===route.anchor&&(!route.from||route.from===x.origin?.id));
    if(i<0)i=list.findIndex(x=>ref(x)===ref(d));
    return i<0?[]:[list[i-1],list[i+1]];
  }
  function listing(){
    const {view,cycle,q,kind,mode,illustrated,limit}=route;
    const terms=lib.termList(q);
    const personal=view==='saved'||view==='recent';
    const list=currentResults();
    const filters=[select('cycle','故事集',[[0,'全部已开启卷'],...db.cycles.map(c=>[c,R[c]+' · '+volume(c)])],cycle)];
    const keys=view==='people'?['bio','cross']:view==='all'?Object.keys(names).filter(k=>terms.length||!['art','item','appendix'].includes(k)):[];
    if(keys.length)filters.push(select('kind','分类',[['','全部分类'],...keys.map(k=>[k,names[k]])],kind));
    if(view==='art'){
      const categories=[...new Set(db.art.map(d=>d.raw.category||'其他'))];
      filters.push(select('kind','图录类别',[['','所有类别'],['references','增补图录'],...categories.map(c=>[c,c])],kind));
    }
    if(view==='catalog')filters.push(`<label><input id="has-img" type="checkbox" ${illustrated?'checked':''}> 有图</label>`);
    if(view!=='appendix'&&view!=='art')filters.push(`<button data-act="layout">${ico(mode?'menu':'grid',16)} ${mode?'列表':'画廊'}</button>`);
    const other=view==='catalog'?'card':view==='card'?'catalog':'';
    const more=other?`<button data-view="${other}" data-c="${cycle}" data-keep="1" class="more">${other==='card'?'卡牌考据':'卡牌名录'} ${ico('arrow',16)}</button>`:'';
    const title=q&&view==='all'?'检索结果':view==='catalog'?'卡牌名录':views[view];
    const slice=list.slice(0,limit);
    // Prefer the primary illustration. Avoid repeating a recent thumbnail only
    // when this particular entry has another illustration of its own.
    const recent=[];
    function picture(d){
      const img=d.images.find(i=>!recent.includes(i.src))||d.images[0];
      recent.push(img?.src);
      if(recent.length>4)recent.shift();
      return img;
    }
    const shown=!!terms.length;
    const result= !list.length?`<div class="empty">${ico(personal?'save':'find',35)}
      <h3>${!q&&personal?(view==='saved'?'尚无可见收藏':'尚无可见阅读记录'):'当前范围没有匹配的档案'}</h3>
      <p>${!q&&personal?'浏览档案时可以收藏词条，或在此接着上次的位置阅读。':'可调整关键词、筛选条件或故事集进度。'}</p>
      <button class="plain" data-view="all">浏览全部档案</button></div>`:
      mode||view==='art'?`<div class="gallery${view==='art'?' art-grid':''}">${slice.map(d=>tile(d,picture(d))).join('')}</div>`:
      view==='catalog'?catalog(slice,terms):`<div class="rows">${slice.map(d=>resultRow(d,terms,picture(d))).join('')}</div>`;
    return `<div class="listing"><div class="list-heading"><div><div class="eyebrow">ATO　 /　 ARCHIVE</div>
      <h1>${title} <small>${list.length}</small></h1></div>${more}</div>
      <div class="filters">${filters.join('')}${shown&&view!=='all'?'<button data-act="global">跨栏目搜索</button>':''}
      ${cycle||kind||illustrated?'<button data-act="reset">清除筛选</button>':''}</div>
      ${result}${list.length>limit?`<button class="plain load" data-act="more">加载更多　${limit} / ${list.length}</button>`:''}</div>`;
  }

  function render(y){
    route=parse();
    if(y==null)lastPosition='';
    // 旧的密码附录链接返回目录，保留故事集筛选。
    if(['appendix-10','appendix-15'].includes(route.entry)){
      route=page('appendix',{cycle:route.cycle});
      y=0;
      history.replaceState({...history.state,y},'',hash(route));
    }
    active=route.entry?records.resolveRoute(db,route):null;
    let alternative;
    if(active){
      const {target,alternative:prior}=records.locate(ref(active),route.anchor,route.revision,route.place);
      if(target!==prior)alternative=prior;
      const changed=target!==route.anchor||active.id!==route.entry||active.stage&&active.stage!==route.stage;
      route.anchor=target||records.oldAnchor(route.entry,db);
      route.entry=active.id;
      if(active.stage)route.stage=active.stage;
      if(changed)history.replaceState(history.state,'',hash(route));
    }
    chrome();
    main.className=route.entry?'paper':'container';
    document.title=(active?.title||views[route.view])+' · 永世侵入考据档案馆';
    if(route.entry&&!active){
      main.innerHTML=`<div class="empty">${ico('lock',30)}<h2>档案未开启或不存在</h2>
        <p>外部链接不会改变你的阅读进度。</p><button data-act="progress" class="primary">查看进度</button>
        <button data-act="back" class="plain">返回</button></div>`;
    }else if(active){
      const id=ref(active);
      main.innerHTML=window.archiveReader({lib,db,prefs,esc,highlight,ico,openLink,imageButton,starButton,route,neighbours})(active);
      if(prefs.recent[0]!==id)save(x=>{x.recent=[id,...x.recent.filter(item=>item!==id)].slice(0,100)});
    }else{
      main.innerHTML=(route.view==='home'?home():listing())+
        '<footer>永世侵入：奥德赛　/　考据档案馆 <button data-act="options">资料与图像来源</button></footer>';
    }
    if(alternative&&nodeAt(alternative)){
      const el=nodeAt(route.anchor);
      if(el)el.insertAdjacentHTML('afterbegin',`<button class="more legacy-jump" data-jump="${esc(alternative)}">旧版链接？转到 2.1 对应段落</button>`);
    }
    const target=active&&route.anchor&&(
      route.anchor==='cards'&&$('.source-card.background')||nodeAt(route.anchor,route.place));
    collectMarks(false);
    if(y!=null)window.scrollTo(0,y);
    else if(target){
      const mark=marks.findIndex(m=>target.contains(m)||(target.tagName==='DT'&&target.nextElementSibling?.contains(m)));
      if(mark>=0){hit=mark-1;moveHit(1)}
      else if(route.find&&marks.length&&!fromCardNumber())moveHit(1);
      else jumpTo(target);
    }else if(marks.length)moveHit(1);
    else{
      const key=active&&!route.find?ref(active):'';
      const pos=prefs.positions[key];
      const id=pos?.legacy?records.oldAnchor(pos.legacy,db):pos?.anchor;
      const node=nodeAt(id,pos?.place);
      if(node){
        jumpTo(node,pos.legacy?0:pos.delta,false);
      }else window.scrollTo(0,prefs.offsets[key]||0);
    }
    if(active)syncPosition();
  }
  function expandAncestors(el){
    for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
  }
  function fromCardNumber(){
    const origin=db.byId.get(route.from);
    return origin&&lib.termList(route.find).some(t=>origin.numbers?.has(t)||origin.code?.toLowerCase()===t);
  }
  function jumpTo(el,delta=0,flash=true){
    expandAncestors(el);
    if(el.id==='cards')el.querySelector('details')?.setAttribute('open','');
    window.scrollBy(0,el.getBoundingClientRect().top-readingEdge()+delta);
    if(flash){el.classList.add('landed');setTimeout(()=>el.classList.remove('landed'),2300)}
  }
  function collectMarks(jump=false){
    const hits=all('.article mark');
    const priority=m=>m.closest('#cards,.source-card')?2:m.closest('.meta')?1:0;
    marks=hits.sort((a,b)=>priority(a)-priority(b));
    hit=-1;
    const mEl=$('#matches');
    if(mEl)mEl.textContent=marks.length+' 处';
    for(const b of all('.find-nav [data-step]'))b.disabled=!marks.length;
    if(marks.length&&jump)moveHit(1);
  }
  function runDocSearch(advanceIfSame=false,step=1){
    if(!active)return;
    const docSearch=$('#doc-q');if(!docSearch)return;
    const f=docSearch.value.trim();
    const eraseBtn=$('#doc-erase'), navEl=$('.find-nav');
    if(eraseBtn)eraseBtn.hidden=!docSearch.value;
    if(navEl)navEl.hidden=!f;
    if(f===route.find){
      if(advanceIfSame&&f)moveHit(step);
      return;
    }
    route={...route,find:f,anchor:''};
    history.replaceState({...history.state,y:scrollY},'',hash(route));
    const tmp=document.createElement('div');
    tmp.innerHTML=window.archiveReader({lib,db,prefs,esc,highlight,ico,openLink,imageButton,starButton,route,neighbours})(active);
    const nextReading=tmp.querySelector('.reading'), curReading=main.querySelector('.reading');
    if(nextReading&&curReading)curReading.replaceWith(nextReading);
    collectMarks(!!f);
    syncPosition();
  }
  function moveHit(step){
    if(!marks.length)return;
    marks[hit]?.classList.remove('match');
    hit=(hit+step+marks.length)%marks.length;
    const el=marks[hit];el.classList.add('match');
    expandAncestors(el);
    const note=el.closest('.fn-wrap');
    if(note){note.classList.add('is-open');note.querySelector('button').setAttribute('aria-expanded','true')}
    $('#matches').textContent=(hit+1)+' / '+marks.length;
    el.scrollIntoView({block:'center',inline:'nearest'});
  }
  function syncPosition(){
    const meter=$('#meter');if(!meter)return;
    meter.style.width=Math.min(100,100*(scrollY+innerHeight)/document.documentElement.scrollHeight)+'%';
    const parts=all('.article [data-toc]'),current=parts.filter(p=>p.getBoundingClientRect().top<innerHeight*.38).at(-1)||parts[0];
    for(const a of all('.toc [data-jump]')){
      const on=a.dataset.jump===current?.id;
      if(on!==a.classList.contains('current')){
        a.classList.toggle('current',on);
        if(on){
          const toc=a.parentElement;
          if(a.offsetTop<toc.scrollTop||a.offsetTop+a.offsetHeight>toc.scrollTop+toc.clientHeight)toc.scrollTop=a.offsetTop-toc.clientHeight/3;
        }
      }
    }
  }
  function show(html,style=''){
    panel.className=style;
    panel.innerHTML=`<button data-act="close" class="icon close" aria-label="关闭">${ico('close')}</button>`+html;
    if(!panel.open)panel.showModal();
  }
  function chooseProgress(preselect){
    pending={full:prefs.full,cycles:[...prefs.cycles]};
    if(preselect)pending={full:false,cycles:volumes.filter(c=>c<=preselect)};
    show(`<h2>故事集进度</h2><p>选到哪一卷，就能看到该卷的完整剧情。未勾选的卷仍会隐藏。</p>
      <div class="options">${volumes.map(c=>`<div><label><input type="checkbox" value="${c}" data-unlock> <b>${R[c]}</b>${volume(c)}</label><button class="more" data-upto="${c}">开启至此</button></div>`).join('')}</div>
      <label class="danger"><input type="checkbox" id="full"> 全剧透 · 包含全卷通传与结局</label>
      <div class="actions"><button class="plain" data-act="close">取消</button><button class="primary" data-act="apply">应用进度</button></div>`);
    syncPending();
  }
  function syncPending(){
    for(const el of all('[data-unlock]')){
      el.checked=pending.full||pending.cycles.includes(+el.value);
      el.disabled=pending.full;
    }
    $('#full').checked=pending.full;
    $('#panel [data-act=apply]').disabled=!pending.full&&!pending.cycles.length;
  }

  // A volume change is transactional: don't save the new unlocks until all
  // packs have arrived and the new index is ready. A later choice wins.
  const packs=window.archiveVolumes;
  function loadingPage(html){
    clearTimeout(searchTimer);clearTimeout(docSearchTimer);clearTimeout(offsetTimer);
    db=null;active=null;
    $('#rail').inert=$('#bar').inert=true;
    $('#rail').replaceChildren();
    main.className='container';
    main.innerHTML=html;
    document.title='永世侵入考据档案馆';
  }
  async function openVolumes(choice,mode){
    const local=mode==='apply',version=++loadVersion;
    const target={full:choice.full,cycles:[...choice.cycles]};
    const status=html=>local?show(html,'volume-load'):loadingPage(html);
    retryLoad=null;
    let nextDb;
    try{
      if(!packs.ready(target)){
        status('<div class="loading" role="status">正在加载已开启的故事集…</div>');
        await packs.load(target);
        if(version!==loadVersion||(local&&!panel.open))return;
      }
      nextDb=lib.build(target);
    }catch(error){
      if(version!==loadVersion||(local&&!panel.open))return;
      retryLoad=()=>openVolumes(target,mode);
      status(`<div class="empty" role="alert"><h2>故事集加载失败</h2>
        <p>${esc(error.message)}</p><p>请检查网络或本地文件是否完整。阅读记录已保留。</p>
        <button class="primary" data-act="retry-load">重新加载</button>
        ${local?'<button class="plain" data-act="close">返回原进度</button>':''}</div>`);
      return;
    }
    $('#rail').inert=$('#bar').inert=false;
    db=nextDb;
    homeRows.clear();
    if(local){
      save(x=>Object.assign(x,target));
      const next={...route,cycle:0,kind:'',limit:36};
      if(active&&!db.resolve(active.id,route.stage))Object.assign(next,{entry:'',stage:'',find:'',anchor:'',from:'',place:''});
      visit(next,true);
    }else if(mode==='sync'){
      syncing=true;
      try{render()}finally{syncing=false}
    }else startReading();
  }
  panel.addEventListener('close',()=>{
    if(!panel.open&&panel.classList.contains('volume-load')){
      loadVersion++;retryLoad=null;panel.className='';
      panel.replaceChildren();
    }
  });

  function backupActions(){
    try{
      return [['import','导入前'],['2.7','2.7 升级前'],['2.3','2.3 升级前']].map(([keySuffix,label])=>
        localStorage.getItem(key+'.before-'+keySuffix)
          ?`<button class="plain" data-backup="${keySuffix}">导出${label}备份</button>`:'').join('');
    }catch{return ''}
  }
  function options(reading=false){
    const sizes=[16,17,18,20,22].map(s=>`<option ${prefs.size===s?'selected':''}>${s}</option>`).join('');
    const summary=db.cycles.map(c=>{
      const docs=db.candidates(c),done=docs.filter(d=>records.completed(prefs,d)).length;
      const partial=docs.filter(d=>prefs.chapters[ref(d)]?.length&&!records.completed(prefs,d)).length;
      return `<div><span>卷 ${R[c]} · ${volume(c)}</span><small>${done} / ${docs.length} 篇${partial?' · 在读 '+partial:''}</small></div>`;
    }).join('');
    show(`<h2>阅读设置</h2><div class="options">
      <label>正文字号<select id="size">${sizes}</select></label>
      <label>正文使用黑体<input type="checkbox" data-opt="sans" ${prefs.sans?'checked':''}></label>
      <label>段落与机制收为角标<input type="checkbox" data-opt="cleanReading" ${prefs.cleanReading?'checked':''}></label>
      <label>专注阅读<input type="checkbox" data-opt="focus" ${prefs.focus?'checked':''}></label>
      <label>深渊暗色<input type="checkbox" data-opt="dark" ${prefs.dark?'checked':''}></label></div>
      ${reading?'':`<h3>分卷阅读进度</h3><div class="options counts">${summary}</div><p>按独立文章和人物分卷统计。点章节标题旁的勾可记录本节。</p>
        <h3>本机阅读记录</h3><p>${storageOK?'收藏、已读和位置保存在此浏览器。':'浏览器无法保存本机数据，请在离开前导出。'}导入会合并记录，不会改变防剧透进度。</p>
        <div class="actions"><button class="plain" data-act="export">导出记录</button><button class="plain" data-act="import">导入记录</button>${backupActions()}</div>
        <h3>关于档案</h3><p>沿用原考据档案馆的五卷词条和配图。原型分析属于编者考据，图片为参考作品，并非游戏卡面。打开图录可查看馆藏、许可及原始链接。</p>`}
      <div class="actions"><button data-act="close" class="primary">完成</button></div>`);
  }
  function exportRecords(label=''){
    if(!label)remember();
    let snapshot=prefs;
    if(label){
      try{
        const raw=localStorage.getItem(key+'.before-'+label);
        if(!raw)throw Error();
        const original=JSON.parse(raw);
        snapshot=label==='2.7'&&original?.revision>0?original:normalize(original);
      }catch{toast('无法读取备份，当前记录未改动。');return}
    }
    const {saved,recent,read,offsets,positions,chapters,revision,updatedAt}=snapshot;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:'ato-records-2',revision,updatedAt,saved,recent,read,offsets,positions,chapters})],{type:'application/json'}));
    a.download=label?'ATO-阅读记录-'+(label==='import'?'导入前':label==='2.7'?'2.7升级前':'升级前')+'.json':'ATO-阅读记录.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  $('#import').onchange=async ev=>{
    const file=ev.target.files[0];if(!file)return;
    try{
      if(file.size>3e6)throw Error();
      const data=JSON.parse(await file.text());
      if(data.schema!=='ato-records-2'||!Array.isArray(data.saved))throw Error();
      const x=normalize(data);
      const merged=save(local=>{
        for(const [r,list] of Object.entries(x.chapters))local.chapters[r]=[...new Set([...(local.chapters[r]||[]),...list])];
        for(const field of ['saved','recent','read'])local[field]=[...new Set([...local[field],...x[field]])];
        local.recent=local.recent.slice(0,100);
        for(const field of ['offsets','positions'])local[field]={...x[field],...local[field]};
      },'import');
      if(!merged){panel.close();toast('无法备份当前记录，已取消导入。请先导出记录。');return}
      panel.close();render(scrollY);toast(storageOK?'已合并阅读记录':'仅本页可用，请导出记录');
    }catch{panel.close();toast('请选用此版本导出的阅读记录文件')}
    finally{ev.target.value=''}
  };
  function fullImage(delta){
    if(!slides.length)return;
    slide=(slide+delta+slides.length)%slides.length;
    const i=slides[slide];
    const src=/^https?:\/\//i.test(i.sourceUrl)?`<a href="${esc(i.sourceUrl)}" target="_blank" rel="noreferrer">图片来源 ↗</a>`:'';
    viewer.innerHTML=`<button class="icon close" data-act="close-image" aria-label="关闭原图">${ico('close',24)}</button>
      <img src="${esc(i.src)}" alt="${esc(i.caption)}">
      <div class="image-title"><b>${esc(i.caption)}</b> <span>${slide+1} / ${slides.length}</span>
      <p>${esc(i.museum)}　${window.archiveArtCredit(i,esc)}　${src}</p></div>
      ${slides.length>1?`<button class="icon prev" data-slide="-1" aria-label="上一张">${ico('left',24)}</button>
      <button class="icon next" data-slide="1" aria-label="下一张">${ico('right',24)}</button>`:''}`;
    if(!viewer.open)viewer.showModal();
  }

  function flip(list,id){return list.includes(id)?list.filter(s=>s!==id):[id,...list]}
  function runSearch(){
    const q=search.value.trim();
    if(route.entry){
      if(!q){
        if(route.q){route={...route,q:''};history.replaceState({...history.state,y:scrollY},'',hash(route))}
        $('#erase').hidden=!search.value;
        return;
      }
      visit(page('all',{q}));
    }else{
      const initial=route.view==='home';
      if(initial&&!q)return;
      const kind=!q&&route.view==='all'&&['item','art','appendix'].includes(route.kind)?'':route.kind;
      visit({...route,view:initial?'all':route.view,q,kind,limit:36,mode:q?'':route.mode},!initial);
    }
  }
  async function doAction(action){
    switch(action){
      case 'erase':search.value='';runSearch();search.focus();break;
      case 'erase-doc':{
        const docSearch=$('#doc-q');
        clearTimeout(docSearchTimer);
        if(docSearch){docSearch.value='';docSearch.focus()}
        runDocSearch(false);
        break;
      }
      case 'progress':chooseProgress();break;
      case 'close':panel.close();break;
      case 'close-image':viewer.close();break;
      case 'menu':show(rail(),'drawer');break;
      case 'theme':save(x=>{x.dark=!x.dark});theme();break;
      case 'options':options();break;
      case 'type':options(true);break;
      case 'apply':{
        if(!pending.full&&!pending.cycles.length)return;
        openVolumes({cycles:pending.cycles.length?pending.cycles:prefs.cycles,full:pending.full},'apply');break;
      }
      case 'retry-load':retryLoad?.();break;
      case 'back':
        if(history.state?.depth>0)history.back();
        else visit({...route,entry:'',stage:'',find:'',q:'',anchor:'',from:''},true);
        break;
      case 'focus':save(x=>{x.focus=!x.focus});reflow();break;
      case 'global':visit(page('all',{q:route.q}));break;
      case 'read':save(x=>records.setRead(x,active));render(scrollY);break;
      case 'toc':show('<h2>本页目录</h2><div class="mini-toc">'+$('.toc').innerHTML+'</div>');break;
      case 'more':visit({...route,limit:route.limit+36},true,scrollY);break;
      case 'layout':visit({...route,mode:route.mode?'':'grid'},true,scrollY);break;
      case 'reset':visit(page(route.view,{q:route.q}));break;
      case 'export':exportRecords();break;
      case 'import':$('#import').click();break;
      case 'copy':{
        const pos=position();
        const link=location.href.split('#')[0]+hash(page('home',{entry:active.id,stage:route.stage,anchor:pos?.anchor||route.anchor,place:pos?.place}));
        try{await navigator.clipboard.writeText(link);toast('已复制链接，不含剧透设置')}
        catch{show(`<h2>复制词条链接</h2><input id="link" readonly value="${esc(link)}">`);$('#link').select()}
        break;
      }
    }
  }
  function revealNote(button){
    const el=button.closest('.fn-wrap');
    const open=el.classList.toggle('is-open');
    button.setAttribute('aria-expanded',String(open));
  }

  document.addEventListener('click',ev=>{
    if(ev.target===viewer||ev.target===panel){
      const b=ev.target.getBoundingClientRect();
      if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)ev.target.close();
      return;
    }
    const el=ev.target.closest('a,button');if(!el)return;
    const d=el.dataset;
    if(el.tagName==='A'&&(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey))return;
    if(d.view||d.ref)ev.preventDefault();
    if(d.view){
      if(d.view==='home')homeRows.delete(db.cycles.at(-1));
      visit(page(d.view,{cycle:+d.c||0,kind:d.kind||'',q:d.keep?route.q:''}));
    }
    else if(d.ref) {
      const target=fromRef(d.ref);if(!target)return;
      const adjacent=!!el.closest('.adjacent');
      const find=new URLSearchParams(el.hash.slice(1)).get('find')||'';
      visit({...route,entry:target.id,stage:target.stage||'',find,anchor:d.at||'',from:d.from||'',place:''},adjacent);
    }else if(d.shuffle){
      shuffleHome(d.shuffle);
    }else if(d.volume){
      const c=+d.volume;
      if(db.cycles.includes(c)){homeRows.delete(c);visit(page('home',{cycle:c}),true);}
      else chooseProgress(c);
    }else if(d.upto){pending={cycles:volumes.filter(c=>c<=+d.upto),full:false};syncPending()}
    else if(d.stage)visit({...route,stage:d.stage,anchor:'',from:''},true);
    else if(d.backup)exportRecords(d.backup);
    else if(d.chapter){
      save(x=>records.setRead(x,active,d.chapter));reflow();
    }
    else if(d.star){
      save(x=>{x.saved=flip(x.saved,d.star)});
      if(route.view==='saved'&&!active)render(scrollY);
      else{
        for(const star of all('[data-star]'))if(star.dataset.star===d.star)star.outerHTML=starButton(fromRef(d.star),!star.classList.contains('icon'));
      }
      toast((prefs.saved.includes(d.star)?'已收藏':'已取消收藏')+(storageOK?'':' · 当前浏览器仅临时保存'));
    }else if(d.jump){
      panel.close();const target=document.getElementById(d.jump);
      if(target){
        if(el.classList.contains('legacy-jump'))el.remove();
        jumpTo(target);route={...route,anchor:d.jump,place:target.dataset.place};
        history.replaceState({...history.state,y:scrollY},'',hash(route));
      }
    }
    else if(d.fn)revealNote(el);
    else if(d.note){
      const btn=$('button[data-fn="'+d.note+'"]');
      if(btn){if(btn.getAttribute('aria-expanded')!=='true')revealNote(btn);btn.scrollIntoView({block:'center'});btn.focus({preventScroll:true})}
    }else if(d.step)moveHit(+d.step);
    else if(d.zoom){
      const images=active?.kind==='art'?db.results({view:'art',cycle:route.cycle,kind:route.view==='art'?route.kind:'',q:route.view==='art'?route.q:''}).map(a=>a.raw):active?.images||[];
      slides=images.map(i=>db.plates.get(i.src)||i);
      slide=slides.findIndex(i=>i.src===d.zoom);
      if(slide<0){slides=[db.plates.get(d.zoom)].filter(Boolean);slide=0}
      fullImage(0);
    }else if(d.slide)fullImage(+d.slide);
    else if(d.act)doAction(d.act);
  });
  document.addEventListener('change',ev=>{
    const el=ev.target,field=el.dataset.filter;
    if(field)visit({...route,[field]:field==='cycle'?+el.value:el.value,limit:36});
    else if(el.id==='has-img')visit({...route,illustrated:el.checked,limit:36});
    else if(el.id==='full'){pending.full=el.checked;syncPending()}
    else if(el.hasAttribute('data-unlock')){pending.cycles=volumes.filter(c=>all('[data-unlock]').some(x=>x.checked&&+x.value===c));syncPending()}
    else if(el.id==='size'||el.dataset.opt){
      save(x=>{if(el.id==='size')x.size=+el.value;else x[el.dataset.opt]=el.checked});
      reflow();
    }
  });

  const phone=matchMedia('(max-width:520px)');
  function hint(){search.placeholder=phone.matches?'搜索档案':'搜索人物、卡牌编号、故事段落…'}
  phone.addEventListener('change',hint);hint();
  $('#lookup button').innerHTML=ico('find',20);
  $('.mobile.icon').innerHTML=ico('menu',21);
  $('#erase').innerHTML=ico('close',16);
  $('#lookup').onsubmit=ev=>{ev.preventDefault();clearTimeout(searchTimer);runSearch()};
  search.oninput=ev=>{
    $('#erase').hidden=!search.value;
    if(ev.isComposing)return;
    clearTimeout(searchTimer);
    searchTimer=setTimeout(runSearch,200);
  };
  search.oncompositionend=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(runSearch,200)};
  main.addEventListener('submit',ev=>{
    if(ev.target.id!=='doc-lookup')return;
    ev.preventDefault();clearTimeout(docSearchTimer);runDocSearch(true,1);
  });
  main.addEventListener('input',ev=>{
    if(ev.target.id!=='doc-q')return;
    const eraseBtn=$('#doc-erase');if(eraseBtn)eraseBtn.hidden=!ev.target.value;
    if(ev.isComposing)return;
    clearTimeout(docSearchTimer);
    docSearchTimer=setTimeout(()=>runDocSearch(false),180);
  });
  main.addEventListener('compositionend',ev=>{
    if(ev.target.id!=='doc-q')return;
    clearTimeout(docSearchTimer);
    docSearchTimer=setTimeout(()=>runDocSearch(false),180);
  });
  document.addEventListener('keydown',ev=>{
    if(!db)return;
    if(viewer.open){if(ev.key==='ArrowRight')fullImage(1);else if(ev.key==='ArrowLeft')fullImage(-1);return}
    if(panel.open||ev.isComposing)return;
    const docSearch=$('#doc-q');
    if(ev.target===search){
      if(ev.key==='Escape'){ev.preventDefault();search.blur()}
      return;
    }
    if(docSearch&&ev.target===docSearch){
      if(ev.key==='Escape'){ev.preventDefault();docSearch.blur()}
      else if(ev.key==='Enter'&&ev.shiftKey){ev.preventDefault();clearTimeout(docSearchTimer);runDocSearch(true,-1)}
      return;
    }
    if(ev.target.matches?.('input,textarea,select'))return;
    if(ev.key==='/'&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();const input=docSearch||search;input.focus();input.select()}
    if(ev.key==='Escape'&&route.entry)doAction('back');
  });
  let start=0;
  viewer.ontouchstart=e=>{if(e.touches.length===1)start=e.touches[0].clientX};
  viewer.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-start;
    if(!e.touches.length&&Math.abs(dx)>60)fullImage(dx<0?1:-1);
  };
  history.scrollRestoration='manual';
  // Storage events can arrive after newer writes. Read the current value and
  // never echo a remote render back into storage, or replace this tab's scroll.
  window.addEventListener('storage',ev=>{
    if(ev.key!==key||!storageOK)return;
    try{
      const raw=localStorage.getItem(key);
      if(!raw||raw===lastSaved)return;
      const before=prefs,next=normalize(JSON.parse(raw));
      lastSaved=raw;
      prefs=next;
      const changed=fields=>fields.some(f=>JSON.stringify(before[f])!==JSON.stringify(next[f]));
      const progress=changed(['full','cycles']);
      if(progress){
        if(viewer.open)viewer.close();
        if(panel.open){panel.className='';panel.close()}
        openVolumes(next,'sync');
        return;
      }
      if(!db||(!changed(['saved','read','chapters','size','sans','focus','cleanReading','dark'])
         &&(active||!['recent','home'].includes(route.view)||!changed(['recent']))))return;
      syncing=true;
      const field=document.activeElement;
      const editing=field===search||field.id==='doc-q';
      const value=editing&&field.value,caret=editing&&field.selectionStart;
      const opened=all('.article details').map(el=>el.open);
      const old=active&&position(),id=active&&ref(active);
      render(scrollY);
      if(active&&ref(active)===id){
        all('.article details').forEach((el,i)=>{if(opened[i])el.open=true});
        const node=old&&nodeAt(old.anchor,old.place);
        if(node)jumpTo(node,old.delta,false);
      }
      if(editing){
        const input=document.getElementById(field.id);
        if(input){input.value=value;input.focus({preventScroll:true});input.setSelectionRange(caret,caret)}
      }
    }catch{storageOK=false}finally{syncing=false}
  });
  window.addEventListener('popstate',ev=>{
    if(!db)return;
    clearTimeout(searchTimer);clearTimeout(docSearchTimer);clearTimeout(offsetTimer);
    remember();viewer.close();panel.close();render(ev.state?.y);
  });
  let ticking=false;
  window.addEventListener('scroll',()=>{
    if(active&&!ticking){
      ticking=true;requestAnimationFrame(()=>{syncPosition();ticking=false});
    }
    clearTimeout(offsetTimer);
    offsetTimer=setTimeout(()=>{remember();history.replaceState({...history.state,y:scrollY},'')},180);
  },{passive:true});
  window.addEventListener('pagehide',remember);
  history.replaceState({depth:history.state?.depth||0,y:history.state?.y},'');
  function startReading(){
    // A cached pixel offset may refer to a different font or viewport on reload.
    const initial=parse();
    const resume=initial.entry&&!initial.find&&db.resolve(initial.entry,initial.stage);
    if(resume&&history.state?.y!=null&&prefs.positions[ref(resume)]){
      const pos=prefs.positions[ref(resume)];
      const id=pos.legacy?records.oldAnchor(pos.legacy,db):pos.anchor;
      render(history.state.y);
      const node=nodeAt(id,pos.place);
      if(node)jumpTo(node,pos.delta||0,false);
    }else render(history.state?.y);
  }
  openVolumes(prefs,'startup');
})();
