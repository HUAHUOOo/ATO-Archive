// Reused citation parsing and contextual plate placement from the original archive.
window.ArchiveTypography = function(state, escHtml, highlightText) {
  function isCitationOrMech(inner) {
    const s=String(inner||'').trim();
    if(!s||s.length>62||/[「」『』“”"。！？]/.test(s)||
       /(?:如果|倘若|若|一旦|只要|否则|当.+时|条件|风味|故事集.+已标|但|从而|因而)/.test(s))return false;
    // Never collapse narrative just because it mentions an effect, a historical year or a book.
    if(/(?:公元|世纪|\d\s*年|《\d{4}\s|[12]\d{3}\s*[–—-]\s*[12]\d{3}\s*年)/.test(s))return false;
    const ref=/^(?:见|详见|参见|另见|转至|跳转|翻至|原书\s*p\.|段落|枢纽|主线|支线|休整|余波|旧忆|航标|内部之旅|尾声|剧情卡|线索卡|装备卡|秘密牌库|卡牌|C[1-5](?:\.5)?\s|Hub|IO|R&R|《[^》]+》\s*\d)/i;
    if(ref.test(s)&&/\d/.test(s)&&!/(?:是|将|与其|获得|因为|之后|可以|揭示|证明|发现|为了|记其|象征|授出|原型|映照|致敬|暗喻|呼应)/.test(s))return true;
    if(/^(?:标注|标|标下|划去|圈出|矩阵码?)?\s*[A-Z]{1,2}\d{1,4}(?:=[A-Z0-9]+)?(?:\s*[、\/或与和&–—-]\s*(?:[A-Z]{1,2})?\d{1,4})*$/.test(s))return true;
    if(/^(?:[ABCDEZ][A-Z]\d{4}|M\d{3})\s+[^，；]{2,36}$/.test(s))return true;
    if(/^\d{4,5}(?:\s*(?:[–—\-\/、→,，]|至)\s*\d{4,5})*(?:[，、]\s*标\s*[A-Z]{1,2}\d{1,2})?$/.test(s))return !/^(?:1[5-9]|20)\d\d$/.test(s);
    if(/^\d{1,2}\/\d{2,3}$/.test(s))return true;
    return /^(?:获得|失去|消耗|扣除|获|得)?\s*[+＋\-−±]?\s*\d+\s*(?:点|个|名)?(?:船体|船员|正字|旧忆|末日|绝望|希望|仇恨|力量|防御|命运|资源|威胁|阿尔戈号命运)$/.test(s);
  }

  function classifyParenNote(inner) {
    const s = String(inner || "").trim();
    if (!isCitationOrMech(s)) return { fold: false };
    // Smart-split card-code + Chinese entity name: e.g. "DJ2269 波斯立柱重头锤" -> keep "波斯立柱重头锤", fold "卡牌 DJ2269"!
    const mCardCn = s.match(/^([ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{4})*)\s+([\u4e00-\u9fff《》·\s\-/·]{2,36})$/);
    if (mCardCn && !isCitationOrMech(mCardCn[2])) {
      return { fold: true, keepPrefix: mCardCn[2].trim(), note: `卡牌 ${mCardCn[1].trim()}` };
    }
    // Smart-split bilingual + citation: e.g. "Tidal Fleet，主线 0020..." -> keep "Tidal Fleet", fold citation!
    const m = s.match(/^([A-Za-z][A-Za-z0-9\s'’:\-&/.]{1,42}?)\s*[，,；;]\s*(.+)$/);
    if (m && !isCitationOrMech(m[1]) && isCitationOrMech(m[2])) {
      return { fold: true, keepPrefix: m[1].trim(), note: m[2].trim() };
    }
    return { fold: true, keepPrefix: "", note: s };
  }

  function stripCitationsForSnippet(raw) {
    if (!state.cleanReading) return raw;
    return String(raw||'').replace(/（([^（）]{1,62})）/g,(all,s)=>isCitationOrMech(s)?'':all);
  }

  function makeFootnoteHtml(noteText, terms, notesArr) {
    const n = notesArr.length + 1;
    notesArr.push({ idx: n, text: noteText });
    const lowerNote = noteText.toLowerCase();
    const isHit = terms && terms.length > 0 && terms.some((t) => lowerNote.includes(t));
    return `<span class="fn-wrap${isHit ? " is-open" : ""}"><button type="button" class="fn-ref${
      isHit ? " is-hit" : ""
    }" data-fn="${n}" title="${escHtml(noteText)}" aria-label="展开注记 ${n}" aria-expanded="${
      isHit ? "true" : "false"
    }">${n}</button><span class="fn-inline">${highlightText(noteText, terms)}</span></span>`;
  }

  function renderBareSegmentTokens(seg, terms, tokens) {
    if (!seg) return;
    const bareRe =
      /(?:[，；]\s*(?:不论胜负[，,]\s*战后皆获[^。！？]{4,68}|(?:并|则|且|随即|战后(?:皆|可)?)?(?:获|获得|失去|扣除|消耗|得)\s*(?:[+＋\-−±]\s*\d+\s*(?:名|份|个|点|张|格|骰)?\s*(?:末日|船体|正字|旧忆|绝望|命运|希望|仇恨|恐惧|力量|防御|速度|护甲|纪念碑|誓约|威胁|神浆|资源|船员|陌路人|阿尔戈号命运|世界倾向|[\u4e00-\u9fff]{1,6})?|\d+\s*(?:名|份|个|点|张|船员|资源|纪念碑|末日|船体|正字|旧忆|绝望|命运|希望|陌路人)[\u4e00-\u9fff]{0,6}|秘密牌库\s*\d+|(?:盟友)?线索卡|(?:双面)?(?:装备|武器)卡|科技卡|探索卡|神之形态卡|【[^】]+】(?:与稀有资源【[^】]+】)?)(?:[、，]\s*(?:若无【[^】]+】则获\s*\d+\s*份|[+＋\-−±]\s*\d+[^，。；！？、]{1,18}|(?:将《[^》]+》)?矩阵\s*[A-Z]\d+\s*标(?:为)?\s*[A-Z0-9]+|旧忆卡【[^】]+】|及\s*\d+\s*名[^，。；！？]{1,14}))*|(?:并|则)?(?:将《[^》]+》)?(?:矩阵\s*[A-Z]\d+\s*标(?:为)?\s*[A-Z0-9]+|标(?:下|注)(?:矩阵码)?\s*[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?|写入[^，。；]{0,6}矩阵\s*[A-Z]\d+|划去\s*[A-Z]{1,2}\d{1,2}|圈出\s*[A-Z]{1,2}\d{1,2})|(?:并)?(?:转至|跳转|翻至)\s*\d{4}(?:[–—\-\/]\d{4})*)|携【[^】]{1,18}】特性|(?<=[，；：])\s*于\s*\d{4}(?:[–—\-\/]\d{4})*\s*|(?<![有无凭含若需])(?:标下|划去|圈出)\s*[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?|\b(?:[ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{4})*|M\d{3}(?:\/M?\d{3})*|\d{1,2}\/\d{3}(?:[–—\-]\d{3})?)\b|(?<!公元前?\s*)(?<!前\s*)(?<!约\s*)(?<!第\s*)\b\d{4}(?:[–—\-\/→＋+、]\d{4})*\b(?!\s*(?:年|世纪|《|名|人|位|张|次|天|日|夜|万|千|百|米|尺|吨|斤))|(?:命运|意志|绝望|力量|防御|速度|等级)\s*\d+\+|(?:未标|已标|标注|矩阵码)\s*[A-Z]{1,2}\d{1,2})/g;
    let last = 0;
    let m;
    while ((m = bareRe.exec(seg)) !== null) {
      let chunk = seg.slice(last, m.index);
      const tok = m[0];
      // A location after 在/于 is part of the sentence, not a detachable note.
      if (/(?<![不早晚近])[在于]\s*$/.test(chunk) && /^(?:\d{4,5}|[A-Z]{2}\d{4})/.test(tok)) continue;
      if (/^(?:1[5-9]|20)\d\d/.test(tok)&&!/(?:段落|主线|枢纽|见|转至|跳转|尾声|余波)\s*$/.test(chunk))continue;
      if (tok.length>36||/[「“《【]/.test(tok)||/不论胜负|若无/.test(tok))continue;
      if (/^(?:(?:命运|意志|绝望|力量|防御|速度|等级)\s*\d+\+|(?:未标|已标|标注|矩阵码)\s*[A-Z]{1,2}\d{1,2})$/.test(tok)) {
        if (chunk) tokens.push({ type: "html", raw: chunk, val: highlightText(chunk, terms) });
        tokens.push({ type: "html", raw: tok, val: `<span class="mech-subtle">${highlightText(tok, terms)}</span>` });
        last = bareRe.lastIndex;
        continue;
      }
      chunk = chunk.replace(/[ \t]+$/, "");
      if (chunk) tokens.push({ type: "html", raw: chunk, val: highlightText(chunk, terms) });
      let label = tok.replace(/^[，；\s]+/, "").trim();
      let isCard = false;
      if (/^\d{4}/.test(label)) label = `段落 ${label}`;
      else if (/^于\s*\d{4}/.test(label)) label = `段落 ${label.replace(/^于\s*/, "")}`;
      else if (/^[ABCDEZ][A-Z]\d{4}/.test(label)) {
        label = `卡牌 ${label}`;
        isCard = true;
      }
      tokens.push({ type: "fn", note: label, srcKind: isCard ? "bare-card" : "bare" });
      last = bareRe.lastIndex;
      if (seg[last] === " " && /[\u4e00-\u9fff]/.test(seg[last + 1] || "")) {
        last += 1;
      }
    }
    const tail = seg.slice(last);
    if (tail) tokens.push({ type: "html", raw: tail, val: highlightText(tail, terms) });
  }

  function joinMergedNotes(noteA, connRaw, noteB) {
    if (noteA.includes(noteB)) return noteA;
    if (noteB.includes(noteA)) return noteB;
    const c = (connRaw || "").trim();
    // Strip redundant leading prefix ("卡牌 " / "段落 ") on noteB when noteA shares the same prefix
    let b = noteB;
    if (/^卡牌\s+/.test(noteA) && /^卡牌\s+/.test(b)) b = b.replace(/^卡牌\s+/, "");
    else if (/^段落\s+/.test(noteA) && /^段落\s+/.test(b)) b = b.replace(/^段落\s+/, "");
    if (!c) return `${noteA}；${b}`;
    if (/^[–—\-\/／、，,→]$/.test(c)) {
      const sep = c === "/" || c === "→" ? ` ${c} ` : c;
      return `${noteA}${sep}${b}`;
    }
    return `${noteA} ${c} ${b}`;
  }

  function shouldMergeConnector(prevHtmlRaw, connRaw, nextHtmlRaw, fnA, fnB) {
    const c = (connRaw || "").trim();
    if (!c) return true;
    // Range / slash / arrow / plus connectors between two footnotes ALWAYS merge (e.g. [1]–[2], [1]/[2], [1] → [2])
    if (/^(?:[–—\-\/／→&＋+]|至)$/.test(c)) return true;
    // Conjunction connectors ("与", "和", "及", "或", "、", "以及") between two footnotes:
    // ONLY keep visible if it actually connects TWO visible nouns (noun + [fnA] + 与/、 + [fnB(leading card code)] + noun)
    if (/^(?:与|和|及|或|、|以及)$/.test(c)) {
      const prevTrim = (prevHtmlRaw || "").replace(/[ \t]+$/, "");
      const nextTrim = (nextHtmlRaw || "").replace(/^[ \t]+/, "");
      // Does prevHtml end with a visible entity name (not punctuation, preposition, or generic intro verb)?
      const prevEndsNoun =
        /(?:[\u4e00-\u9fffA-Za-z0-9]|》|”|」|』|）|\))$/.test(prevTrim) &&
        !/(?:在|于|为|将|把|对|向|自|从|由|据|经|凭|以|按|见|含|及|与|和|或|即|乃|称|如|读|核验|直读|结合|收集|解锁|获得|破解|研读|查看|详见|代码|编号|段落|卡牌|主线|枢纽\s*\d*|休整|余波|尾声|内部之旅|航标探查|的|之|中|上|里|内|下|前|后)$/.test(
          prevTrim
        );
      // Does nextHtml begin with a visible entity name (not punctuation, verb, or postposition)?
      const nextStartsNoun =
        /^(?:《|【|“|「|[\u4e00-\u9fffA-Za-z])/.test(nextTrim) &&
        !/^(?:中|内|里|上|下|时|后|前|处|则|均|皆|亦|并|且|又|仍|更|就|便|可|能|将|把|被|由|于|在|向|从|为|是|有|无|得|获|成|构|揭|展|显|呈|惊|透|述|记|写|载|印|铭|刻|铸|生|发|引|直|互|共|全|一|两|三|四|五|六|七|八|九|十|这|那|其|此|该|各|每|所|而|但|却|若|如|当|因|故|以|对|同|及|与|和|或)/.test(
          nextTrim
        );
      // If BOTH sides have visible entity names AND fnB is a bare leading card code (e.g. "熔铸黄金贯头衣[2]、[3]外置托架全身防护服"), keep the connector visible!
      if (prevEndsNoun && nextStartsNoun && fnB && fnB.srcKind === "bare-card") {
        return false;
      }
      return true;
    }
    return false;
  }

  function renderProseParagraphWithFootnotes(raw, terms, notesArr) {
    if (!state.cleanReading) {
      return highlightText(raw, terms);
    }
    const text = String(raw || "");
    const textBundled = text;
    const re = /《[^》]*》|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|（([^（）]{1,220})）|\(([^()]{1,120})\)/g;
    const tokens = [];
    let lastIdx = 0;
    let m;
    while ((m = re.exec(textBundled)) !== null) {
      renderBareSegmentTokens(textBundled.slice(lastIdx, m.index), terms, tokens);
      const inner = m[1] !== undefined ? m[1] : m[2];
      const res = inner===undefined ? {fold:false} : classifyParenNote(inner);
      if (!res.fold) {
        tokens.push({ type: "html", raw: m[0], val: highlightText(m[0], terms) });
      } else {
        if (res.keepPrefix) {
          const kp = `（${res.keepPrefix}）`;
          tokens.push({ type: "html", raw: kp, val: highlightText(kp, terms) });
        }
        tokens.push({ type: "fn", note: res.note, srcKind: "paren" });
      }
      lastIdx = re.lastIndex;
    }
    renderBareSegmentTokens(textBundled.slice(lastIdx), terms, tokens);

    // Pass 1: drop empty html tokens
    const compact = tokens.filter((tk) => tk.type !== "html" || tk.raw !== "");

    // Pass 2: merge adjacent footnotes AND connector-bridged footnote chains (e.g. "[1] 与 [2]", "[1]–[2]", "[1]/[2]/[3]") into ONE single footnote!
    const merged = [];
    let i = 0;
    while (i < compact.length) {
      const tk = compact[i];
      if (tk.type !== "fn") {
        merged.push(tk);
        i++;
        continue;
      }
      let acc = { type: "fn", note: tk.note, srcKind: tk.srcKind };
      i++;
      while (i < compact.length) {
        if (compact[i].type === "fn") {
          acc.note = joinMergedNotes(acc.note, "", compact[i].note);
          i++;
        } else if (
          compact[i].type === "html" &&
          i + 1 < compact.length &&
          compact[i + 1].type === "fn" &&
          shouldMergeConnector(
            merged.length && merged[merged.length - 1].type === "html" ? merged[merged.length - 1].raw : "",
            compact[i].raw,
            i + 2 < compact.length && compact[i + 2].type === "html" ? compact[i + 2].raw : "",
            acc,
            compact[i + 1]
          )
        ) {
          acc.note = joinMergedNotes(acc.note, compact[i].raw, compact[i + 1].note);
          i += 2;
        } else {
          break;
        }
      }
      merged.push(acc);
    }

    return merged
      .map((tk) => (tk.type === "fn" ? makeFootnoteHtml(tk.note, terms, notesArr) : tk.val))
      .join("");
  }

  function extractPlateNeedles(im) {
    const raw = [];
    if (im.matchReason) {
      const cleaned = im.matchReason
        .replace(/^原型关联[：:]/, "")
        .replace(/(?:命名原型|真名原型|哲学原型|神话原型|受罚原型|原型揭晓|母题|传统|阶段|原型|终局|古典文献|纸莎草残卷|远征|精神|赐福)/g, " ");
      cleaned.split(/[\/、，,\s]+/).forEach((tok) => {
        const t = tok.trim();
        if (t.length >= 2) raw.push(t);
      });
    }
    // Also extract title tokens inside 《...》 from caption as backup anchors
    const cap = im.caption || "";
    const bookMatches = cap.match(/《([^》]{2,12})》/g) || [];
    bookMatches.forEach((bm) => {
      const inner = bm.slice(1, -1);
      if (inner.length >= 2) raw.push(inner);
    });
    // Add high-signal proper nouns from plate id / caption
    const extraHints = [
      ["achilles", "阿喀琉斯"], ["nietzsche", "尼采"], ["zarathustra", "查拉图斯特拉"],
      ["odysseus", "奥德修斯"], ["sirens", "塞壬"], ["odyssey", "奥德赛"],
      ["sisyphus", "西西弗斯"], ["minotaur", "米诺陶"], ["ariadne", "阿里阿德涅"],
      ["theseus", "忒修斯"], ["poseidon", "波塞冬"], ["atlantis", "亚特兰蒂斯"],
      ["helios", "赫利俄斯"], ["apollo", "阿波罗"], ["medusa", "美杜莎"],
      ["babel", "巴别"], ["midas", "米达斯"], ["manticore", "蝎狮"],
      ["jason", "伊阿宋"], ["pandora", "潘多拉"], ["scheherazade", "山鲁佐德"],
      ["hermes", "赫耳墨斯"], ["hermes", "赫尔墨斯"], ["emerald", "翠玉录"],
      ["zahhak", "达哈卡"], ["lovecraft", "洛夫克拉夫特"], ["lovecraft", "克苏鲁"],
      ["bikini", "氧气摧毁者"], ["bikini", "哥斯拉"], ["sparta", "斯巴达"],
      ["thermopylae", "温泉关"], ["delphi", "德尔斐"], ["pythia", "皮提亚"],
      ["plato", "柏拉图"], ["socrates", "苏格拉底"], ["alcibiades", "阿尔西比亚德斯"],
      ["knossos", "克诺索斯"], ["minoan", "米诺斯"], ["daedalus", "代达罗斯"],
      ["daedalus", "第达罗斯"], ["zeus", "宙斯"], ["hera", "赫拉"],
      ["athena", "雅典娜"], ["ares", "阿瑞斯"], ["hephaestus", "赫菲斯托斯"],
      ["hephaestus", "赫淮斯托斯"], ["dionysus", "狄俄尼索斯"], ["orpheus", "俄耳甫斯"],
      ["eleusin", "厄琉息斯"], ["persephone", "珀耳塞福涅"], ["nemesis", "涅墨西斯"],
      ["themis", "忒弥斯"], ["moirai", "摩伊赖"], ["moirai", "摩伊拉"],
      ["hecate", "赫卡忒"], ["typhon", "堤丰"], ["cyclops", "独眼巨人"], ["cyclops", "无眼巨人"],
      ["prometheus", "普罗米修斯"], ["atlas", "阿特拉斯"], ["gilgamesh", "吉尔伽美什"],
      ["ishtar", "巴比伦"], ["persepolis", "波斯"], ["isis_temple", "托勒密"],
      ["dostoevsky", "陀思妥耶夫斯基"], ["dostoevsky", "宗教大法官"],
      ["antikythera", "安提基特拉"], ["heron_steam", "汽转球"],
      ["greek_fire", "希腊火"], ["skylitzes", "拜占庭"], ["agrippa", "阿格里帕"], ["agrippa", "阿格莉法"],
      ["diogenes", "第欧根尼"], ["meroe", "阿曼尼瑞娜斯"], ["meroe", "库施"], ["augustus", "奥古斯都"],
      ["bull_rhyton", "牛首"], ["bull_rhyton", "角杯"], ["owl_tetradrachm", "猫头鹰"],
      ["mnemosyne", "谟涅摩叙涅"], ["mnemosyne", "幻忆"], ["goya", "理性的沉睡"], ["goya", "戈雅"],
      ["hammurabi", "汉谟拉比"], ["hammurabi", "法典"], ["behistun", "贝希斯敦"], ["behistun", "大流士"],
      ["croesus", "克罗伊索斯"], ["judgement_of_paris", "金苹果"], ["judgement_of_paris", "帕里斯"],
    ];
    // A few old filenames refer to the wrong monument or figure.
    const idLow = ({delphi_temple_apollo:"delphi_tholos",minotaur_theseus_vase:"minotaur",
      theseus_statue:"theseus_minotaur",greek_hoplite_vase:"gladiator"}[im.id] || im.id || "").toLowerCase();
    extraHints.forEach(([frag, cn]) => {
      if (idLow.includes(frag)) raw.push(cn);
    });
    return [...new Set(raw)];
  }

  // A multi-person profile may mention several of its subjects in the same paragraph.
  // Explicit ownership wins over the automatic text score; -1 means context only.
  const owners={
    'cross-argo-advisors@1':{alcibiades_portrait:0,socrates_death_david:1,ares_ludovisi:1,school_of_athens:2,cassandra_troy:-1,agrippa_bust_louvre:3},
    'cross-argo-advisors@2':{alcibiades_portrait:0,alexandria_map:0,heron_steam:0,sparta_leonidas_statue:0,socrates_death_david:1,ares_ludovisi:1,asclepius_statue:1,agrippa_bust_louvre:2},
    'cross-argo-advisors@master':{alcibiades_portrait:0,socrates_death_david:1,school_of_athens:2,agrippa_bust_louvre:3,asclepius_statue:4},
    'cross-symmachy@2':{marathon_helmet:0,aristides_ostrakon:1,athenian_owl_tetradrachm:1,socrates_death_david:1,thermopylae_david:-1},
    'cross-theseus-trio@1':{ariadne_thread:0,ariadne_sleeping:0,minotaur_theseus_vase:0,dionysus_exekias_cup:0,theseus_combat:1,theseus_statue:1},
    'cross-theseus-trio@master':{ariadne_sleeping:2,minotaur_theseus_vase:2,theseus_statue:0},
    'cross-daedalus-icarus@3':{daedalus_icarus:0,pythia_oracle_collier:0,antikythera_mechanism:1,minotaur_watts:1,parthenon_acropolis:1},
    'cross-titanx-medea@5':{medea_sandys:0,ouroboros_chrysopoeia:1},
    'cross-ancient-peoples@5':{medinet_sea:0,atlantis_kircher_map:1,plato_timaeus_ms:1},
    'cross-pandora@master':{pandora_waterhouse:0,scheherazade_1001_nights:1,bruegel_tower_of_babel:1},
    'cross-argo-nemesis@master':{nemesis_durer:0,odysseus_argos_dog:0,argonauts_vase:1,trireme_lenormant:1},
    'cross-bora@master':{boreas_oreithyia_vase:0,tower_of_winds:1},
    'cross-midas@master':{midas_poussin:0,gordian_knot:0}
  };
  const pins={
    'c4-lore-8_1':{ur_board:'DC2104 皇家游戏',vitruvian_man:'DC2105 愿望面纱',ur_rules:'芬克尔',behistun_inscription:'贝希斯敦铭文'},
    'c1-lore-8_3':{antikythera_mechanism:'安提基特拉机械',heron_steam:'AJ0235 汽转球',knossos_labyrinth_stater:'AI0364'},
    'c1-lore-8_2':{linear_a_hagia:'AA0046',linear_b_tablet:'AA0046',linear_a_tablet:'AA0046'},
    'c5-lore-7_1':{monolith_2001:'库布里克',goya_sleep_of_reason:'戈雅',delos_chart:'提洛'},
    'c5-bio-048':{leviathan_blake:'利维坦',ares_ludovisi:'阿瑞斯与阿佛洛狄忒'},
    'c5-bio-049':{black_smoker_vent:'黑烟',argonauts_vase:'金羊',medusa_caravaggio:'海怪',ceto_andromeda:'海怪'}
  };
  function buildInlinePlatePlan(slots,images,profile){
    const plan=new Map();
    for(const im of images||[]){
      const owner=owners[profile]?.[im.id],pin=pins[profile]?.[im.id];
      if(owner===-1)continue;
      const needles=extractPlateNeedles(im);
      let target,score=0;
      for(const slot of slots){
        if(owner!=null&&slot.block!==owner)continue;
        const lower=slot.text.toLowerCase();
        const hits=needles.filter(n=>lower.includes(n.toLowerCase()));
        const direct=pin&&slot.text.includes(pin);
        if(owner==null&&!hits.length&&!direct)continue;
        const n=(direct?100+(/^card/.test(slot.key)?25:0):0)+Math.min(3,hits.length)*5+(slot.priority||1);
        if(n>score){score=n;target=slot.id}
      }
      if(!target)continue;
      if(!plan.has(target))plan.set(target,[]);
      plan.get(target).push({im,score});
    }
    for(const group of plan.values())group.sort((a,b)=>b.score-a.score);
    return plan;
  }


  return { prose: renderProseParagraphWithFootnotes, excerpt: stripCitationsForSnippet, plan: buildInlinePlatePlan };
};
