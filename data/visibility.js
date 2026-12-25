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
      sections: s => s.replace('，直连故事集 III 赫利俄斯王座崩碎坠落波斯的因果！','')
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
      bodyParas: s => s.replace('，与故事集 III 烈日后裔 Lv.4/7 存在跨卷幻忆联动','')
        .replace('以故事集 III 陨落太阳神的徘徊残影','以太阳神的徘徊残影'),
      prototype: s => s.replace('德尔斐太阳陨落后将波斯荒漠','那场将波斯荒漠')
    });
  }
  if (!open.has(4)) {
    rules.set('cross-old-priest@5', {
      bodyParas: s => s.replace('虽已于故事集 IV 末章病逝，老祭司奥德修斯的幽魂与罪孽却','老祭司奥德修斯的往事与罪孽')
    });
    rules.set('c5-lore-9_6', {
      prototype: s => s.replace('既收束故事集 IV 塞勒涅巴别疯魔塔坠落后的月蚀余波，也','')
    });
  }

  function mapText(value, edit) {
    return Array.isArray(value) ? value.map(v => mapText(v, edit)) : edit(value);
  }
  function project(source, id = source.id) {
    const edits = rules.get(id);
    if (!edits) return source;
    const out = {...source};
    for (const [field,edit] of Object.entries(edits)) {
      out[field] = field === 'sections'
        ? source.sections.map(s => ({...s, paras: s.paras.map(edit)}))
        : mapText(source[field], edit);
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
