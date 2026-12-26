// The archive still selects whole entries, stages and spoiler-only variants.
// Here we only project mixed-volume passages, before indexing and rendering.
window.archiveVisibleData = function (db, cycles, full) {
  "use strict";
  const open = new Set(cycles);
  if (full || [1,2,3,4,5].every(c => open.has(c))) return db;

  // Scope edits to a source ID and a visible field. Keep paragraph positions,
  // quote text, duplicate card codes, illustrations and alternate editions intact.
  const rules = new Map();
  if (open.has(1) && (!open.has(2) || !open.has(3))) {
    const materials = [[1,'迷宫','虚无'],[2,'开掘','血汗'],[3,'恶咒','轮回']]
      .filter(([c]) => open.has(c));
    const codes = materials.map(([c]) => 'C'+c).join('、');
    const names = materials.map(([,name]) => name).join('/');
    const imagery = materials.map(([,name,theme]) => '“'+name+'之'+theme+'”').join('与');
    const materialsList = s => s.replace('C1–C3',codes).replace('迷宫/开掘/恶咒',names);
    rules.set('c1-lore-8_8', {
      meta: materialsList,
      bodyParas: s => s.replace('故事集 I 至 III 升华材料体系','升华材料体系')
        .replace('跨越前三部战役的','')
        .replace(/；故事集 (III|II) [^；。]+/g, (part,roman) =>
          open.has(roman === 'II' ? 2 : 3) ? part : ''),
      adaptation: s => s.replace('三大升华材料','升华材料')
        .replace('“迷宫之虚无”“开掘之血汗”与“恶咒之轮回”',imagery)
    });
    rules.set('card-1-C1-TITAN-SKYSEER', {note: materialsList});
  }
  if (!open.has(2)) {
    rules.set('cross-trismegistus@1', {
      bodyParas: s => s.replace('“赫尔墨斯·特里斯墨吉斯忒斯”之名尚未正式揭晓，但这位','一位')
        .replace('这道悬念直指后续循环将要浮现的“三重伟大者”。','')
    });
    rules.set('cross-nietzschean@5', {
      bodyParas: s => s.replace('早已陨落于拉科尼亚的前代宿敌','前代宿敌')
    });
  }
  if (!open.has(5)) {
    rules.set('appendix-13', {
      intro: s => s.replace('、分支事件与终战传承','与分支事件'),
      headers: s => s.replace('本卷剧情回响与跨卷收束','本卷剧情回响'),
      rows: s => s.replace(/，并在故事集 V 终战[^。]+/,'')
        .replace('；同时，故事集 IV 全部七位经净化离队的','；故事集 IV 的离队者包括七位经净化的')
        .replace(/一同汇入故事集 V 终战[^。]+/,'')
    });
    rules.set('cross-sisyphus@3', {
      bodyParas: s => s.replace('，详见跨卷专题《美狄亚、泰坦 X 与〈消失点〉》','')
    });
  }

  // Optional retrospectives when reading out of order. Events and rules
  // actually narrated in the current volume still belong to that volume.
  if (!open.has(3)) {
    rules.set('c4-bio-040', {
      bodyParas: s => s.replace('因前批次阿尔戈英雄已在故事集 III 烈日领地全员壮烈殉职，','')
    });
    rules.set('c4-bio-015b', {
      bodyParas: s => s.replace(/在故事集 III 亲眼目睹[^。]+之后，/,'')
        .replace('，成为弑神余波在波斯荒漠滋生的最幽暗回响','')
    });
    rules.set('cross-helios@4', {
      bodyParas: s => s.replace('即便太阳神赫利俄斯已于德尔斐炽焰宫陨落、烈日领域崩毁坠海，残存的狂热信徒仍将','太阳神赫利俄斯的狂热信徒将')
    });
    rules.set('c4-card-037', {
      sections: s => s.replace('，直连故事集 III 赫利俄斯王座崩碎坠落波斯的因果。','')
        .replace('破碎王座连结着德尔斐太阳的崩塌，','')
    });
    rules.set('c4-lore-8_5', {
      bodyParas: s => s.replace('的阿尔戈号刚刚逃离故事集 III 德尔斐烈日崩溃的废墟','')
        .replace('赫利俄斯陨落后残存的','')
        .replace('德尔斐战后残留的伊卡洛斯羽毛骨片','焦灼羽翼骨片'),
      prototype: s => s.replace('伊卡洛斯羽毛骨片','焦灼羽翼骨片'),
      adaptation: s => s.replace('在叙事上充当了故事集 III 与故事集 IV 的物质脐带：德尔斐的太阳虽然熄灭，阿尔戈人却不得不把那轮崩碎烈日的余烬','记录了船队初入波斯时的技术转折：阿尔戈人把日石与余烬')
    });
    rules.set('c4-lore-9_6', {
      bodyParas: s => s.replace('，与故事集 III 烈日后裔存在跨卷幻忆联动','')
        .replace('以故事集 III 陨落太阳神的徘徊残影','以太阳神的徘徊残影'),
      prototype: s => s.replace('德尔斐太阳陨落后将波斯荒漠','那场将波斯荒漠')
    });
  }
  if (!open.has(4)) {
    rules.set('cross-pharos-ciphers@3', {
      branchNotes: s => s.startsWith('故事集 III 航标 5：') ?
        '故事集 III 航标 5：按持有的故事集结算成功效果，失败时获得 1 末日。' : s
    });
    rules.set('cross-old-priest@5', {
      bodyParas: s => s.replace('虽已于故事集 IV 末章病逝，老祭司奥德修斯的幽魂与罪孽却','老祭司奥德修斯的往事与罪孽')
    });
    rules.set('c5-lore-9_6', {
      prototype: s => s.replace('既收束故事集 IV 塞勒涅巴别疯魔塔坠落后的月蚀余波，也','')
    });
  }

  // The new dossiers can be opened out of order, e.g. V without I–IV.
  // Keep this volume's account; trim only editorial callbacks to closed volumes.
  if (!open.has(1)) {
    // The Cretan sources share the first bookmark with the Delphi arrival.
    const withoutCrete=s=>s.replace('C1 主线 0041、8005；','');
    rules.set('cross-helios@3', {
      meta: withoutCrete, citations: withoutCrete,
      bodyParas: s=>s.replace(/^在克里特岛，赫利俄斯[^\n]*\n直到德尔斐的/,'在德尔斐的')
    });
    rules.set('cross-prometheus-heracles@2', {
      adaptation: s => s.replace('这一从仰望英雄到质询英雄的视角转换，恰好与第一卷中拆解神庙正史、直视断链巨枷的精神线索一脉相承。',
        '读者的视角也由仰望英雄转向了质询英雄。')
    });
    rules.set('cross-cryptex-spartoi@2', {
      bodyParas: s => s.replace('故事集 I 埋下的','').replace('前卷所获黑血藏秘筒','黑血藏秘筒')
    });
    rules.set('cross-pharos-ciphers@2', {
      bodyParas: s => s.replace('前卷零碎的亚历山大港残影','亚历山大港的残影'),
      adaptation: s => s.replace('打破了前卷仍偏重神话异文校勘的叙事尺度','采用了不同的叙事尺度')
    });
    rules.set('cross-exploration-motifs@2', {
      bodyParas: s => s.replace('前卷尚属零星惊悚插曲的两张暗影探索卡迅速演变为','两张暗影探索卡带来了')
    });
    rules.set('cross-moirai-obol@2', {
      adaptation: s => s.replace('脱离了故事集 I 的哲学独白，转而在','在')
    });
    rules.set('cross-polyphemos@2', {
      bodyParas: s => s.replace('故事集 I 中老祭司“独眼巨人偏爱拉科尼亚风光”的轻描淡写，在故事集 II 揭开了',
        '故事集 II 揭开了独眼巨人在拉科尼亚的')
    });
    rules.set('cross-pharos-ciphers@5', {
      bodyParas: s => s.replace('自故事集 I 沿用至今的','').replace('沿用前卷航标破译法','用航标破译法')
        .replace(/如果说前几卷的《航标探查》[^，]+，那么踏入/,'踏入')
    });
  }
  if (!open.has(3)) {
    rules.set('cross-exploration-motifs@4', {
      bodyParas: s => s.replace('虽未沿用前卷的《间谍网络》名目，却把','把')
    });
  }
  if (![1,2,3,4].every(c=>open.has(c))) {
    rules.set('cross-exploration-motifs@5', {
      bodyParas: s => s.replace('走过克里特迷宫、拉科尼亚废墟、寒冰德尔斐与波斯沙海，','')
        .replace('将前卷的《间谍网络》演化为', part => open.has(3) ? part : '将谍报战写成了'),
      adaptation: s => open.has(1) ? s : s.replace('从故事集 I 危机四伏的荒野探索，到故事集 V 深海牌堆里的','借故事集 V 深海牌堆里的')
    });
  }
  if (!open.has(4)) {
    rules.set('cross-olympians-pantheon@5', {
      meta: s => s.replace('，承接故事集 IV 波斯往事','')
    });
  }
  // In the following lists each explicit volume clause stands on its own.
  const volume = {I:1, II:2, III:3, IV:4};
  const previous = (list, separator) => list.split(separator)
    .filter(part => open.has(volume[part.match(/^故事集 ([IV]+) /)?.[1]])).join(separator);
  const from = (list, ending, otherwise='') => {
    const kept = previous(list,'、');
    return kept ? '从'+kept+ending : otherwise;
  };
  if (!open.has(1) || !open.has(4)) {
    rules.set('cross-moirai-obol@5', {
      adaptation: s => s.replace(/从(故事集 I [^，。]+)，直到终章/, (_,list) => from(list,'，直到','在')+'终章')
    });
  }
  if (!open.has(1) || !open.has(2) || !open.has(4)) {
    rules.set('cross-polyphemos@5', {
      meta: s => s.replace(/终结自(故事集 I [^，。]+?) 延续至今的千年诅咒/, (_,list) => {
        const kept = previous(list,'、');
        return kept ? '终结自'+kept+' 延续至今的千年诅咒' : '终结千年诅咒';
      }),
      bodyParas: s => s.replace('，承接故事集 II 拉科尼亚新局', part => open.has(2) ? part : '')
        .replace('老祭司奥德修斯', part => open.has(4) ? part : '老祭司')
        .replace('当年在波斯荒原万里追猎老祭司的', part => open.has(4) ? part : ''),
      citations: s => open.has(2) ? s : s.replace('，承接故事集 II',''),
      adaptation: s => s.replace(/从(故事集 I [^。]+?)，直至故事集 V/, (_,list) =>
        from(list.replace('，经','、'),'，直至')+'故事集 V')
    });
  }
  if (![1,2,3,4].every(c=>open.has(c))) {
    rules.set('cross-ambrosia-kratos@5', {
      bodyParas: s => s.replace('贯穿前四卷的神浆','神浆')
        .replace(/从(故事集 I [^，。]+)，到故事集 V/, (_,list) => from(list,'，到','随着')+'故事集 V')
    });
    rules.set('cross-nymph-taxonomy@5', {
      bodyParas: s => s.replace('走完前四卷的自然精魂、机械工程、抽象哲思与炼金矿物四个层级，','')
        .replace('然而一如前卷所示，','然而')
        .replace(/(故事集 I 扎根于[^。]+?)，最终在故事集 V/, (_,list) => {
          const kept=previous(list,'，');
          return (kept ? kept+'，最终在' : '在')+'故事集 V';
        })
    });
  }

  function mapText(value, edit) {
    return Array.isArray(value) ? value.map(v => mapText(v, edit)) : typeof value==='string' ? edit(value) : value;
  }
  function project(source, id = source.id) {
    const edits = rules.get(id);
    if (!edits) return source;
    const out = {...source};
    for (const [field,edit] of Object.entries(edits)) {
      if (source[field]==null) continue;
      out[field] = field === 'sections'
        ? source.sections.map(s => ({...s, paras: s.paras.map(edit)}))
        : mapText(source[field], edit);
    }
    // Folded notes are part of the searchable text and can repeat a passage.
    for (const key of ['branchNotes','evidenceNotes']) if (source[key]?.length) {
      out[key] = mapText(source[key], text => Object.values(edits).reduce((s,edit)=>edit(s),text));
    }
    return out;
  }
  const visible = {...db, cycles:{...db.cycles}};
  for (const c of open) {
    visible.cycles[c] = db.cycles[c].map(e => project(e));
  }
  visible.cardCatalog = db.cardCatalog.map(k => project(k, 'card-'+k.cycle+'-'+k.code));
  visible.appendices = db.appendices.map(a => open.has(a.cycle) ? project(a) : a);
  visible.crossProfiles = db.crossProfiles.map(p => {
    const stages = {...p.stages};
    for (const c of open) {
      const id = p.id+'@'+c, stage = stages[c];
      if (!stage || !rules.has(id)) continue;
      stages[c] = {...stage, blocks: stage.blocks.map(b => project(b,id))};
      // V names Achilles in IO 91; the additional name is disclosed in II.
      if (id === 'cross-nietzschean@5' && !open.has(2)) {
        stages[c].safeAliases = stage.safeAliases.filter(s=>s!=='利格戎');
      }
    }
    return {...p,stages};
  });
  return visible;
};
