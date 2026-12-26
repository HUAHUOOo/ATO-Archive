window.archiveReader = function({lib,db,prefs,esc,highlight,ico,openLink,imageButton,starButton,route,neighbours=()=>[]}){
  const {romans:R,names}=lib;
  const findQuery=route.find??route.q??'';
  const terms=lib.termList(findQuery);
  const mark=t=>highlight(t,terms);
  const type=window.ArchiveTypography(prefs,esc,highlight);
  const notes=[], contents=[],pictures=new Set();
  let recordKey,evidence,originNumber;
  const text=t=>type.prose(t,terms,notes);
  const quoteText=t=>type.quote(t,terms,notes);
  // A heading-based locator survives paragraph insertions. Keep the numbered
  // DOM ID too, as a fallback for repeated headings and editorial rewrites.
  function place(section,line){
    const key=section.replace(/^b\d+-/,'');
    const label=line.match(/^【([^】]{2,120})】/)?.[1]||line.replace(/\s/g,'').slice(0,50);
    let n=0;
    for(const ch of label)n=(Math.imul(31,n)+ch.codePointAt(0))>>>0;
    return key+'-'+n.toString(36);
  }
  function section(label,html,cls='',key='',depth=0,children=[]){
    if(!html)return '';
    const id=key||'part-'+(contents.length+1);
    const chapter=/^(?:v\d-)?b\d+-(?:body|quote|proto|adapt|study|card\d+)$/.test(id);
    const done=chapter&&(prefs.read.includes(recordKey)||!!prefs.chapters?.[recordKey]?.includes(id));
    contents.push({id,label,depth,chapter,done},...children);
    const toggle=chapter?`<button class="read-chapter" data-chapter="${id}" aria-pressed="${done}" title="${done?'撤销本节已读':'标记本节已读'}" aria-label="${esc(label)} · ${done?'撤销本节已读':'标记本节已读'}">${ico('check',14)}</button>`:'';
    return `<section id="${id}" data-toc class="part ${cls}"><h2>${mark(label)}${toggle}</h2>${html}</section>`;
  }
  function media(i){
    if(pictures.has(i.src))return '';
    pictures.add(i.src);
    const note=i.context||i.contextNote;
    const context=note?`<span class="art-context">${mark(note)}</span>`:'';
    return `<figure class="plate">${imageButton(i)}<figcaption><strong>${mark(i.caption)}</strong>${mark(i.museum)} ${openLink(db.art.find(d=>d.images[0].src===i.src),'图录与出处')}${context}</figcaption></figure>`;
  }
  function strip(images,label='更多图像'){
    const figs=images.map(media).join('');
    if(!figs)return '';
    return `<details class="plates" ${figs.includes('<mark>')?'open':''}><summary>${label} · ${images.length} 张</summary><div>${figs}</div></details>`;
  }
  function narrative(d,prefix=''){
    const {sections,slots,nested}=window.archivePassages(d,prefix);
    const profile=db.research.ref(d);
    const topics=db.research.byPage.get(profile)||[];
    const outer=prefix?1:0;
    const plan=type.plan(slots,d.images,profile,(d.title||'')+' '+(d.en||''));
    const html=sections.map(s=>{
      const children=[];
      const depth=outer+(nested&&s.key!=='body'?1:0);
      let body='';
      if(s.key==='meta'){
        const info=(s.b.meta||[]).map(([k,v],j)=>`<dt id="${s.id}-p${j}" data-pos>${mark(k)}</dt><dd>${mark(v)}</dd>`).join('');
        body=(info?`<dl>${info}</dl>`:'')+s.ls.filter(x=>typeof x==='string').map(t=>`<p>${mark(t)}</p>`).join('');
        const branch=s.b.branchNotes||[],basis=s.b.evidenceNotes||[];
        if(branch.length){
          const rows=branch.map(t=>`<li>${mark(t)}</li>`).join('');
          const scope=branch.some(t=>t.startsWith('旧版索引｜'))?'<small>「旧版索引」摘自档案馆 2.6 的段号与抉择记录，供定位用，具体结算以故事书为准。</small>':'';
          body+=`<details class="branch-notes" ${rows.includes('<mark>')?'open':''}><summary>分支条件与索引 · ${branch.length}</summary>${scope}<ul>${rows}</ul></details>`;
        }
        const sources=(s.b.sources||[]).filter(([,url])=>/^https:\/\//i.test(url));
        const badge=kind=>kind?`<span class="evidence-tag" data-basis="${esc(kind)}">${mark(kind)}</span>`:'';
        if(basis.length||sources.some(row=>row[2])){
          body+='<div class="basis"><details><summary>考据依据 · 如何读这些标签</summary>'+
            '<p>原典明确：所指情节或说法见于原作。史实对照：对照文物、遗址、研究或史料。文学互文：比较两个作品的意象或结构。推测关联：尚无直接依据的解读。</p>'+
            '<p>标签只说明这条材料能支持什么，不代表游戏作者已确认原型。未标注的链接仅供延伸阅读。</p></details>'+
            basis.map(([kind,line])=>`<p>${badge(kind)}${mark(line)}</p>`).join('')+'</div>';
        }
        if(sources.length)body+='<div class="study-sources"><strong>原典与外部资料</strong><ul>'+
          sources.map(([title,url,kind])=>`<li>${badge(kind)}<a href="${esc(url)}" target="_blank" rel="noreferrer">${mark(title)} ↗</a></li>`).join('')+'</ul></div>';
      }else{
        if(s.key==='body'&&d.kind==='cross'){
          const aliases=[s.b.titleCn!==s.title&&s.b.titleCn,s.b.titleEn].filter(t=>t&&t!==d.title&&t!==d.en);
          if(aliases.length)body+=`<div class="block-title">${aliases.map(mark).join(' · ')}</div>`;
        }
        body+=s.ls.map((t,j)=>{
          const id=s.id+'-p'+j;
          const lead=t.match(/^【([^】]{2,120})】/);
          const topic=topics.find(row=>prefix+row.anchor===id&&row.source.kind!=='card');
          const title=lead?.[1]||topic?.title;
          const sub=title&&(s.key==='body'||s.key==='study'||s.key==='card0');
          if(sub)children.push({id,label:title,depth:depth+1});
          const name=title?`<strong class="lead">${mark(title)}</strong>`:'';
          // An old merged title may no longer occur verbatim in the prose.
          // Only expose the alias when it explains a current search result.
          const alias=topic&&title!==topic.title&&terms.some(q=>
            topic.title.toLowerCase().includes(q)&&!t.toLowerCase().includes(q))
            ?`<div class="aliases">匹配专题：${mark(topic.title)}</div>`:'';
          const implied=originNumber&&evidence?.anchor===id&&!t.toLowerCase().includes(originNumber)
            &&['combined','range','group'].includes(evidence.evidence);
          const number=implied?`<div class="aliases">${db.research.describe(evidence)} · ${mark(originNumber.toUpperCase())}</div>`:'';
          const raw=lead?t.slice(lead[0].length):t;
          const imgs=(plan.get(id)||[]).map(p=>p.im).filter(i=>!pictures.has(i.src));
          const figs=imgs.slice(0,1).map(media).join('')+strip(imgs.slice(1),'同主题图像');
          // A revised passage can have several paragraphs sharing one stable bookmark.
          const rendered=s.prose?raw.split('\n').map(line=>{
            const heading=line.match(/^【([^】]{2,120})】/);
            return heading?`<strong class="lead">${mark(heading[1])}</strong>${text(line.slice(heading[0].length))}`:text(line);
          }).join('</p><p>'):s.key==='quote'?quoteText(raw):mark(raw);
          return `<div id="${id}" data-pos data-place="${place(s.id,t)}" ${sub?'data-toc':''}>${name}${alias}${number}<p>${rendered}</p></div>${figs}`;
        }).join('');
      }
      return section(s.title,body,s.style,s.id,depth,children);
    }).join('');
    const remaining=strip(d.images.filter(i=>!pictures.has(i.src)),'延伸图像');
    const returnList=(d.returning||[]).map(r=>`<p><b>故事集 ${R[r.cycle]} · ${mark(r.entity)}</b>　${text(r.summary)}</p>`).join('');
    const aliases=[d.subtitle,...(d.alias||[])].filter(Boolean);
    return html+remaining+section('后续经历',returnList,'',prefix+'return',outer)+(aliases.length?`<p class="aliases">${aliases.map(mark).join(' · ')}</p>`:'');
  }
  function timeline(d){
    const stages=db.series.get(d.id).filter(s=>s.stage!=='master');
    return `<div class="timeline">
      <div>${stages.map(s=>`<button data-stage="${s.stage}" aria-pressed="${d.stage===s.stage}">故事集 ${R[s.cycle]}</button>`).join('')}</div>
      <div><button data-stage="through" aria-pressed="${d.stage==='through'}">连读已开启卷</button>
      ${db.full?`<button data-stage="master" aria-pressed="${d.stage==='master'}">全卷通传</button>`:`<button data-act="progress">${ico('lock',14)} 全卷通传</button>`}</div></div>`;
  }
  function refs(items,searchable=false){
    const fmt=searchable?mark:esc;
    return items.map(r=>openLink(r,`<small>${r.cycle?'卷 '+R[r.cycle]:'全卷'} · ${fmt(r.reason||r.code||names[r.kind])}</small><span>${fmt(r.title)}${searchable&&r.en?'<em>'+fmt(r.en)+'</em>':''}</span>${ico('right',14)}`,'ref-row')).join('');
  }
  function appendix(a){
    return `<p>${mark(a.intro)}</p><div class="sheet" tabindex="0"><table>
      <thead><tr>${a.headers.map(h=>`<th>${mark(h)}</th>`).join('')}</tr></thead>
      <tbody>${a.rows.map(row=>`<tr>${row.map(t=>`<td>${mark(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function content(d){
    if(d.kind==='cross')return timeline(d)+(d.parts?d.parts.map(x=>section('故事集 '+R[x.cycle]+' · '+lib.volume(x.cycle),
      `<h3>${mark(x.title)}</h3><p class="aliases">${mark(x.en)}</p>`,'cycle-heading','vol-'+x.cycle)+narrative(x,'v'+x.cycle+'-')).join(''):narrative(d));
    if(d.kind==='appendix')return appendix(d.raw);
    if(d.kind==='art'){
      const a=d.raw;
      const credit=`<h2>${mark(a.category||'馆藏资料')}</h2><p>${mark(a.museum)}</p><p class="art-credit">${window.archiveArtCredit(a,mark)}</p>`;
      const note=a.contextNote?`<p class="art-context">${mark(a.contextNote)}</p>`:'';
      return imageButton(a,'art-full')+note+credit+sourceLink(a)+section('关联考据与卡牌',refs(a.refs));
    }
    if(d.kind==='item'){
      const k=d.raw,[target,...others]=db.research.pagesFor(d,terms);
      const code=lib.matchedCode(d,terms);
      const group=mark(k.group);
      return `<p class="caption">${group}</p>${code?'<p>本组包含 '+mark(code)+'</p>':''}<p>${mark(k.note)}</p>
        ${target?section(target.specific?'主考据':db.research.describe(target),refs([target]),'main-ref','primary'):''}
        ${d.images.map(media).join('')}${section('另见',refs(others),'','others')}`;
    }
    return narrative(d);
  }
  function sourceLink(i){
    return /^https?:\/\//i.test(i.sourceUrl)?`<a class="more" href="${esc(i.sourceUrl)}" target="_blank" rel="noreferrer">查阅图像来源 ↗</a>`:'';
  }

  return function renderReader(d){
    recordKey=db.research.ref(d);
    const related=d.blocks?db.related(d):[];
    const cards=d.blocks?db.research.cardsFor(d):[];
    const origin=cards.find(k=>k.id===route.from);
    const sourceTerms=[...lib.termList(route.q),...terms];
    evidence=origin&&db.research.pagesFor(origin,sourceTerms).find(r=>db.research.ref(r)===db.research.ref(d));
    originNumber=origin&&sourceTerms.find(q=>origin.numbers.has(q));
    const originCode=origin&&lib.matchedCode(origin,sourceTerms);
    const body=content(d);
    const originHits=evidence&&terms.length?[...new Set([origin.en,...origin.lines].filter(l=>l&&terms.some(t=>l.toLowerCase().includes(t))))]:[];
    const originBar=evidence?`<div class="source-card${evidence.specific?'':' background'}">${openLink(origin,mark(origin.code)+(originCode?'（含 '+mark(originCode)+'）':'')+' · '+mark(origin.title)+' '+ico('right',14))}<span>${db.research.describe(evidence)}${evidence.specific?'':' · 未找到单卡专段'}</span>
      ${originHits.length?'<small>'+originHits.map(mark).join(' · ')+'</small>':''}</div>`:'';
    const group=cards.length>8?`<details class="card-links"><summary>查看 ${cards.length} 条名录</summary>${refs(cards,true)}</details>`:refs(cards,true);
    const bottom=section('相关卡牌',group,'','cards')+section('延伸阅读',refs(related),'','related');
    const [prev,next]=neighbours(d);
    const neighbour=(doc,dir)=>doc?openLink(doc,`<span>${dir}</span>${esc(doc.title)}`,'neighbour'):'<div></div>';
    const arrows=prev||next?`<div class="adjacent">${neighbour(prev,'← 上一篇')}${neighbour(next,'下一篇 →')}</div>`:'';
    const chapterCount=contents.filter(x=>x.chapter).length;
    const complete=(!d.parts&&prefs.read.includes(recordKey))||(chapterCount>0&&contents.every(s=>!s.chapter||s.done));
    const meter=chapterCount?`<small class="section-count">已读 ${contents.filter(s=>s.done).length} / ${chapterCount} 节</small>`:'';
    const toc=contents.map(s=>`<button class="depth-${s.depth}" data-jump="${s.id}" title="${esc(s.label)}">${s.done?ico('check',13):''}${esc(s.label)}</button>`).join('');
    const margin=notes.length?`<h4>注记与出处 · ${notes.length}</h4>${notes.map(n=>`<button data-note="${n.idx}"><sup>${n.idx}</sup>${esc(n.text)}</button>`).join('')}`:'';
    const plates=d.kind==='art'?'':d.images.map(i=>imageButton(i,'small-plate')).join('');
    const hits=`<div class="find-bar">
      <form id="doc-lookup" class="doc-search" role="search">
        <button type="submit" class="doc-find-btn" aria-label="在当前词条中查找">${ico('find',16)}</button>
        <input id="doc-q" name="find" type="search" autocomplete="off" maxlength="100" placeholder="在当前词条中查找…" aria-label="在当前词条中查找" value="${esc(findQuery)}">
        <button type="button" id="doc-erase" class="doc-clear" data-act="erase-doc" aria-label="清空本篇查找"${findQuery?'':' hidden'}>${ico('close',14)}</button>
      </form>
      <div class="find-nav"${findQuery?'':' hidden'}>
        <b id="matches"></b>
        <button type="button" data-step="-1" aria-label="上一处">${ico('left',15)}</button>
        <button type="button" data-step="1" aria-label="下一处">${ico('right',15)}</button>
      </div>
    </div>`;
    const tools=`<div class="reader-tools">
      <button data-act="back">${ico('left',16)} 返回</button>
      ${toc?`<button data-act="toc" class="toc-trigger">${ico('menu',16)} 目录</button>`:''}
      <div class="fill"></div>
      ${hits}
      <button data-act="focus" class="desktop" aria-pressed="${prefs.focus}">${ico('expand',16)} ${prefs.focus?'退出专注':'专注'}</button>
      <button data-act="type" aria-label="阅读设置">Aa</button>${starButton(d,true)}
      <button data-act="copy" aria-label="复制链接">${ico('link')}<span>复制链接</span></button>
      </div>`;
    const tag=d.kind==='art'?'馆藏':d.cycle?'故事集 '+R[d.cycle]:d.stage==='master'?'全卷通传':'跨卷';
    return `<div class="reader-head">${tools}<i id="meter"></i></div>
      <div class="reading ${prefs.focus?'focus':''} ${d.kind==='appendix'?'wide':''}">
      <aside class="toc">${toc?'<h4>本页目录</h4>'+meter+toc:''}</aside>
      <article class="article">
      <div class="eyebrow">${tag}　/　${names[d.kind]}　${mark(d.code)}</div>
      <h1>${mark(d.title)}</h1>${d.en?`<div class="subtitle">${mark(d.en)}</div>`:''}
      ${originBar}${body}${bottom}${arrows}
      <div class="article-end"><button class="plain" data-act="back">${ico('left',15)} 返回</button>
        <button class="primary" data-act="read">${ico('check',16)} ${complete?'已读 · 撤销':'标为已读'}</button></div>
      </article>
      <aside class="margin">${plates?`<h4>相关馆藏</h4>${plates}`:''}${margin}</aside></div>`;
  };
};
