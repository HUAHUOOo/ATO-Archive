// Reused citation parsing and contextual plate placement from the original archive.
window.ArchiveTypography = function(state, escHtml, highlightText) {
  const CLASSICAL_AUTHORS = /(?:荷马|赫西俄德|保萨尼亚斯|希罗多德|修昔底德|色诺芬|柏拉图|亚里士多德|维吉尔|奥维德|欧里庇得斯|索福克勒斯|埃斯库罗斯|普鲁塔克|狄奥多罗斯|阿波罗尼奥斯|阿波罗多洛斯|琉善|卢奇安|品达|斯特拉波|塔西佗|西塞罗|老普林尼|阿里斯托芬|第欧根尼·拉尔修|欧斯塔修斯|埃利安|法埃德鲁斯|马洛礼|圣经|新约|旧约|出埃及记|士师记|民数记|使徒行传|帕雷|拉马钱德兰|加缪|叶芝|博尔赫斯|达尔文|林奈|拉马克|雪莱|福柯|边沁|马克思|坎贝尔|莱姆|梅尔维尔|皮科|阿尔伯蒂|勃朗宁|贝克尔|赫伯特|丹·布朗|庵野秀明)/;
  const CLASSICAL_WORKS = /《(?:伊利亚特|奥德赛|神谱|工作与时日|希腊志|希腊史|地理志|历史丛书|历史|书库|变形记|埃涅阿斯纪|阿尔戈英雄纪|长征记|雅典政制|名哲言行录|荷马注疏|忒修斯传|梭伦传|克拉苏传|图斯库路姆辩论|蛙|云|海伦|美狄亚|克里提亚斯篇|蒂迈欧篇|申辩篇|杂记|梦境，或公鸡|论绘画|论人的尊严|快乐的科学|西西弗斯神话|资本论|物种起源|自然系统|动物哲学|弗兰肯斯坦|沙之书|巴别图书馆|达·芬奇密码|二次降临|空心人|索拉里斯星|无名之城|猴爪|白鲸|沙丘|拒斥死亡|规训与惩罚|千面英雄|论自然|俄狄浦斯在科罗诺斯|诗学|形而上学|理想国|会饮篇|斐多篇|自然史|博物志|神曲|失乐园|浮士德|新约·[^》]+|旧约·[^》]+)》/;
  const CLASSICAL_WORK_END = new RegExp(CLASSICAL_WORKS.source + "\\s*$");
  const YEAR_4D = /^(?:1[4-9]\d\d|20[0-2]\d)(?:\s*[–—\-]\s*(?:1[4-9]\d\d|20[0-2]\d))?$/;
  const ATO_STRONG_MARKER = /(?:[ABCDEZ][A-Z]\d{4}|M\d{3}|主线|支线|段落|枢纽|内部之旅|\bIO\b|\bHub\b|R&R|航标|休整|余波|尾声|矩阵|秘密牌库|消失点|棱角真理|螺旋的秘密|破碎图案|C[1-5](?:\.5)?(?:\s|《|\d|$)|Story\s*\d[AB]|原书\s*p\.|故事书\s*p\.)/i;
  const NARRATIVE_VERB_BLOCK = /(?:是|将|与其|获得|失去|扣除|消耗|因为|之后|可以|揭示|证明|发现|为了|记其|象征|授出|原型|映照|致敬|暗喻|呼应|亦暗|均涉|破冰|失乐园|称|载|言|述|说|写|提|谓|指|曰|惨死|逝于|进入|占优|不低于|衔接|选择|相信|标记|放置|加入|改为|拥有|比较|随后|令|使|记录|潜入|冲入|钉住|传出|获于|承接|开凿|熔穿|赠予|搭配)/;

  function isClassicalOrYearRef(s, prevContext = "") {
    if (/\b1[0-4]\d\d[ab]\d*/i.test(s)) return true;
    if (/(?:[0-9IVX]+\.\d+|(?<!\d)\d{1,3}:\d{1,3}|卷[一二三四五六七八九十百]+|第?\s*\d+(?:\s*[–—\-、]\s*\d+)*\s*[行节首章])/.test(s) && !ATO_STRONG_MARKER.test(s)) return true;
    if ((CLASSICAL_AUTHORS.test(s) || CLASSICAL_WORKS.test(s)) && (!ATO_STRONG_MARKER.test(s) || /(?:称|载|言|记|述|说|写|提|谓|指|曰|\d+\.\d+)/.test(s))) return true;
    if (/(?:公元|世纪|\d\s*年|《\d{4}\s|[12]\d{3}\s*[–—-]\s*[12]\d{3}\s*年)/.test(s)) return true;
    if (YEAR_4D.test(s)) return true;
    if (prevContext && CLASSICAL_WORK_END.test(prevContext) && /^[1-9]\d{2,4}(?:\s*[–—\-、,，]\s*[1-9]\d{2,4})*$/.test(s)) return true;
    return false;
  }

  function isPureCitationBundle(s, prevContext = "") {
    if (!s || s.length > 110 || /[「」『』“”"。！？]/.test(s)) return false;
    if (/(?:如果|倘若|若|一旦|只要|否则|当.+时|条件|风味|故事集.+已标|但|从而|因而)/.test(s)) return false;
    if (isClassicalOrYearRef(s, prevContext)) return false;
    if (NARRATIVE_VERB_BLOCK.test(s)) return false;

    const rawParts = s.split(/[；;，,、→&＋+]|\s+(?:与|和|及|或|以及)\s+|(?<=[\dA-Za-z》αβΩ])(?:与|和|及|或|以及)(?=[\dA-Za-zC《主支段枢内航休余尾秘卡矩标原故p])/i)
      .map(x => x.trim()).filter(Boolean);
    if (!rawParts.length) return false;

    let hasStrong = false;
    let hasNode = false;
    for (let p of rawParts) {
      let hadLead = false;
      const leadRe = /^(?:见|详见|参见|另见|转至|跳转|翻至|联动|附|含|亦见|对应|源自|出处|出自|编号|标下|标注|标|划去|圈出|未标|已标)\s*/;
      while (leadRe.test(p)) {
        const lm = p.match(leadRe);
        if (/^(?:标注|标下|标|划去|圈出|未标|已标|联动)/.test(lm[0])) hadLead = true;
        p = p.slice(lm[0].length).trim();
      }
      if (!p) return false;

      // A1: 4-5 digit paragraph / slash / range (with optional ATO prefix)
      const mPara = p.match(/^((?:(?:C[1-5](?:\.5)?|Story\s*\d[AB]|《(?:消失点|棱角真理|螺旋的秘密|破碎图案|螺旋|尾声[^》]*)》|主线|支线|段落|尾声|余波|正传|秘密序幕|剧情)\s*)*)(\d{4,5})(?:\s*(?:[–—\-\/]|至)\s*\d{2,5})*$/i);
      if (mPara) {
        const prefix = mPara[1].trim();
        const firstNum = mPara[2];
        if (!prefix && /^(?:1[4-9]\d\d|20[0-2]\d)$/.test(firstNum)) return false;
        hasStrong = true;
        continue;
      }

      // A2: Card codes / Memory codes / Slash deck codes
      if (/^(?:(?:C[1-5](?:\.5)?\s*)?(?:装备卡|剧情卡|线索卡|科技卡|探索卡|创伤卡|状态卡|旧忆卡?|神之形态卡|记忆卡|梦境卡|诅咒卡|盟友卡|秘宝卡|卡牌|科技|装备|线索|探索|创伤|状态|旧忆)\s*)*(?:[ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{2,4})*|M\d{3}(?:\s*[–—\-\/]\s*M?\d{3})*|\d{1,2}\/\d{2,3}(?:\s*[–—\-]\s*\d{2,3})*)$/i.test(p)) {
        hasStrong = true;
        continue;
      }

      // A3: Nodes (枢纽/内部之旅/IO/Hub/R&R/航标/秘密牌库/C1.5《书名》)
      if (/^(?:C[1-5](?:\.5)?\s*)?(?:《(?:消失点|棱角真理|螺旋的秘密|破碎图案|螺旋|尾声[^》]*)》\s*)?(?:枢纽|内部之旅|IO|Hub|R&R|休整(?:冒险)?|航标(?:探查)?|尾声|余波|秘密牌库|卡牌|支线|主线)\s*(?:[αβΩ]\s*)?\d{1,3}(?:\s*(?:的\s*)?(?:[–—\-\/·]\s*\d{1,4}|\d{1,2}[-–—]\d{1,2}|[αβΩ]篇?))*(?:\s*《[^》]{1,24}》)?(?:\s*\d{4,5}(?:\s*[–—\-\/]\s*\d{2,5})*)?$/i.test(p)) {
        hasStrong = true;
        hasNode = true;
        continue;
      }
      if (/^(?:C[1-5](?:\.5)?\s*)?《(?:消失点|棱角真理|螺旋的秘密|破碎图案|螺旋|尾声[^》]*)》\s*(?:\d{1,2}[-–—]\d{1,2}|\d{1,5}(?:\s*[–—\-\/]\s*\d{2,5})*)$/i.test(p)) {
        hasStrong = true;
        hasNode = true;
        continue;
      }

      // A4: Page refs
      if (/^(?:(?:原书|故事书|规则书|剧本)\s*)?p\.\s*\d+(?:\s*[–—\-]\s*\d+)?$/i.test(p)) {
        hasStrong = true;
        continue;
      }

      // A5: Matrix codes (strictly 1-2 digits to avoid museum E440)
      if (/^(?:(?:C[1-5](?:\.5)?\s*)?矩阵码?\s*)?[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?(?:\s*[\/&–—\-]\s*(?:[A-Z]{1,2})?\d{1,2}(?:=[A-Z0-9]+)?)?$/.test(p)) {
        if (hadLead || /矩阵/.test(p) || rawParts.length === 1) hasStrong = true;
        continue;
      }
      if (/^(?:矩阵\s*)?C[1-5](?:\.5)?\s+[A-Z](?:\s*[/／]\s*[A-Z])?$/.test(p)) {
        hasStrong = true;
        continue;
      }

      // A6: Hub subsection (7-8) or node continuation number (e.g. 内部之旅 2、5、8)
      if (/^\d{1,2}[-–—]\d{1,2}$/.test(p) && rawParts.length > 1) {
        continue;
      }
      if (hasNode && /^\d{1,3}(?:\s*《[^》]{1,24}》)?$/.test(p)) {
        continue;
      }

      return false;
    }
    return hasStrong;
  }

  function isCitationOrMech(inner, prevContext = "") {
    const s = String(inner || '').trim();
    if (!s || s.length > 110 || /[「」『』“”"。！？]/.test(s) ||
       /(?:如果|倘若|若|一旦|只要|否则|当.+时|条件|风味|故事集.+已标|但|从而|因而)/.test(s)) return false;
    // Never collapse narrative just because it mentions an effect, a historical year or a classical work.
    if (isClassicalOrYearRef(s, prevContext)) return false;
    if (isPureCitationBundle(s, prevContext)) return true;
    if (s.length > 62) return false;
    const ref = /^(?:见|详见|参见|另见|转至|跳转|翻至|(?:原书|故事书)\s*p\.|p\.\s*\d|段落|枢纽|主线|支线|休整|余波|旧忆|航标|内部之旅|尾声|剧情卡|线索卡|装备卡|秘密牌库|卡牌|C[1-5](?:\.5)?(?:\s|《)|Hub\b|IO\b|R&R\b|《(?:消失点|棱角真理|螺旋的秘密|破碎图案|螺旋|尾声[^》]*)》\s*\d)/i;
    if (ref.test(s) && /\d/.test(s) && !NARRATIVE_VERB_BLOCK.test(s)) return true;
    if (/^(?:标注|标|标下|划去|圈出|矩阵码?)?\s*[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?(?:\s*[、\/或与和&–—-]\s*(?:[A-Z]{1,2})?\d{1,2})*$/.test(s)) return true;
    if (/^(?:[ABCDEZ][A-Z]\d{4}|M\d{3})\s+[^，；]{2,36}$/.test(s)) return true;
    if (/^\d{4,5}(?:\s*(?:[–—\-\/、→,，]|至)\s*\d{4,5})*(?:[，、]\s*标\s*[A-Z]{1,2}\d{1,2})?$/.test(s)) return !YEAR_4D.test(s.match(/^\d{4,5}/)[0]);
    if (/^\d{1,2}\/\d{2,3}$/.test(s)) return true;
    return /^(?:获得|失去|消耗|扣除|获|得)?\s*[+＋\-−±]?\s*\d+\s*(?:点|个|名)?(?:船体|船员|正字|旧忆|末日|绝望|希望|仇恨|力量|防御|命运|资源|威胁|阿尔戈号命运)$/.test(s);
  }

  function classifyParenNote(inner, prevContext = "") {
    const s = String(inner || "").trim();
    if (!s || isClassicalOrYearRef(s, prevContext)) return { fold: false };
    // Smart-split card-code + Chinese entity name: e.g. "DJ2269 波斯立柱重头锤" -> keep "波斯立柱重头锤", fold "卡牌 DJ2269"!
    const mCardCn = s.match(/^([ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{4})*)\s+([\u4e00-\u9fff《》·\s\-/·]{2,36})$/);
    if (mCardCn && !isCitationOrMech(mCardCn[2], prevContext)) {
      return { fold: true, keepPrefix: mCardCn[2].trim(), note: `卡牌 ${mCardCn[1].trim()}` };
    }
    // Smart-split bilingual + citation: e.g. "Primal Fear，EM2620" -> keep "Primal Fear", fold citation!
    const m = s.match(/^([A-Za-z][A-Za-z0-9\s'’:\-&/.]{1,42}?)\s*[，,；;]\s*(.+)$/);
    if (m && !isCitationOrMech(m[1], prevContext) && isCitationOrMech(m[2], prevContext)) {
      return { fold: true, keepPrefix: m[1].trim(), note: m[2].trim() };
    }
    if (!isCitationOrMech(s, prevContext)) return { fold: false };
    return { fold: true, keepPrefix: "", note: s };
  }

  function stripCitationsForSnippet(raw) {
    if (!state.cleanReading) return raw;
    return String(raw||'').replace(/（([^（）]{1,110})）/g,(all,s)=>isCitationOrMech(s)?'':all);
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

  function renderSafeRefsOnly(seg, terms, tokens) {
    if (!seg) return;
    const safeRe = /(?<![A-Za-z0-9])(?:[ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{2,4})*|M\d{3}(?:\s*[–—\-\/]\s*M?\d{3})*|\d{1,2}\/\d{3}(?:[–—\-]\d{3})?)(?![A-Za-z0-9])|(?<![A-Za-z])(?:(?:原书|故事书)\s*)?p\.\s*\d+(?:\s*[–—\-]\s*\d+)?|(?<!公元前?\s*)(?<!约\s*)(?<!第\s*)(?<!\d[.,])\b\d{4,5}(?:[–—\-\/→＋+、]\d{4,5})*\b(?!\s*(?:年|年代|世纪|《|名|人|位|张|次|天|日|夜|万|千|百|米|尺|吨|斤|艘|座|枚|份|个|余|多|倍|行|节|卷|章|℃|°|\.\d))/gi;
    let last = 0;
    let m;
    while ((m = safeRe.exec(seg)) !== null) {
      let chunk = seg.slice(last, m.index);
      const tok = m[0];
      const before = seg.slice(0, m.index);
      // A location after 在/于 is part of the sentence, not a detachable note.
      if (/(?<![不早晚近])[在于]\s*$/.test(before) && /^(?:\d{4,5}|[A-Z]{2}\d{4}|M\d{3}|(?:原书|故事书)?\s*p\.)/i.test(tok)) continue;
      // BCE protection without blocking 终战前 0208 / 战前 0198
      if (/(?<![战终会死事])前\s*$/.test(before) && /^[1-9]\d{3}/.test(tok)) continue;
      // Classical work + line numbers protection
      if (CLASSICAL_WORK_END.test(before) && /^[1-9]\d{3}/.test(tok)) continue;
      // Unified 1400-2029 year protection
      const firstNumMatch = tok.match(/^(\d{4,5})/);
      if (firstNumMatch) {
        const n4 = firstNumMatch[1];
        if (
          /^(?:1[4-9]\d\d|20[0-2]\d)$/.test(n4) &&
          !/→\d{4,5}/.test(tok) &&
          !/(?:段落|主线|支线|枢纽|见|详见|参见|转至|跳转|翻至|尾声|余波|正传|进入|呼应|衔接)\s*$/.test(before)
        ) continue;
      }
      chunk = chunk.replace(/[ \t]+$/, "");
      if (chunk) tokens.push({ type: "html", raw: chunk, val: highlightText(chunk, terms) });
      let label = tok.trim();
      let isCard = false;
      if (/^\d{4,5}/.test(label)) label = `段落 ${label}`;
      else if (/^[ABCDEZ][A-Z]\d{4}/i.test(label)) {
        label = `卡牌 ${label}`;
        isCard = true;
      }
      tokens.push({ type: "fn", note: label, srcKind: isCard ? "bare-card" : "bare" });
      last = safeRe.lastIndex;
      if (seg[last] === " " && /[\u4e00-\u9fff]/.test(seg[last + 1] || "")) {
        last += 1;
      }
    }
    const tail = seg.slice(last);
    if (tail) tokens.push({ type: "html", raw: tail, val: highlightText(tail, terms) });
  }

  function renderInnerParenSafeRefs(openP, inner, closeP, terms, tokens, prevContext) {
    const unquoted = inner.replace(/“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/g, "");
    const isClassicalLineRange =
      prevContext && CLASSICAL_WORK_END.test(prevContext) && /^[1-9]\d{2,4}(?:\s*[–—\-、,，]\s*[1-9]\d{2,4})*$/.test(inner);
    const hasSafeAtoRef =
      ATO_STRONG_MARKER.test(unquoted) ||
      /(?<!\d[.,])\b(?:0\d{3}|20[3-9]\d|[2-9]\d{3}|\d{5})\b/.test(unquoted) ||
      /(?<![A-Za-z])(?:(?:原书|故事书)\s*)?p\.\s*\d+/i.test(unquoted);
    if (
      /^(?:如果|倘若)/.test(unquoted) ||
      /^风味文[：:]/.test(unquoted) ||
      /(?:主线|旧忆)\s*(?:\d{4}|M\d{3})[^，。；]*授出/.test(unquoted) ||
      isClassicalLineRange ||
      (isClassicalOrYearRef(inner, prevContext) && !hasSafeAtoRef)
    ) {
      const full = openP + inner + closeP;
      tokens.push({ type: "html", raw: full, val: highlightText(full, terms) });
      return;
    }
    tokens.push({ type: "html", raw: openP, val: highlightText(openP, terms) });
    const innerRe = /((?:(?:C[1-5](?:\.5)?\s*)?(?:内部之旅|\bIO|枢纽|\bHub|休整(?:冒险)?|\bR&R|航标(?:探查)?)\s*\d{1,3}(?:\s*(?:\d{1,2}[-–—]\d{1,2}|Ω))?|\b(?:[ABCDEZ][A-Z]\d{4})))\s*(《[^》]{1,40}》|〈[^〉]{1,40}〉)|《[^》]*》|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"/g;
    let last = 0;
    let im;
    while ((im = innerRe.exec(inner)) !== null) {
      let gap = inner.slice(last, im.index);
      if (im[1] !== undefined) {
        gap = gap.replace(/(?<=[\u4e00-\u9fff])[ \t]+$/, "");
        renderSafeRefsOnly(gap, terms, tokens);
        tokens.push({ type: "html", raw: im[2], val: highlightText(im[2], terms) });
        const refTok = im[1].trim();
        const note = /^[ABCDEZ][A-Z]\d{4}$/.test(refTok) ? `卡牌 ${refTok}` : refTok;
        tokens.push({ type: "fn", note, srcKind: "node-book" });
      } else {
        renderSafeRefsOnly(gap, terms, tokens);
        tokens.push({ type: "html", raw: im[0], val: highlightText(im[0], terms) });
      }
      last = innerRe.lastIndex;
    }
    renderSafeRefsOnly(inner.slice(last), terms, tokens);
    tokens.push({ type: "html", raw: closeP, val: highlightText(closeP, terms) });
  }

  function renderBareSegmentTokens(seg, terms, tokens) {
    if (!seg) return;
    const bareRe =
      /(?:[，；]\s*(?:不论胜负[，,]\s*战后皆获[^。！？]{4,68}|(?:并|则|且|随即|战后(?:皆|可)?)?(?:获|获得|失去|扣除|消耗|得)\s*(?:[+＋\-−±]\s*\d+\s*(?:名|份|个|点|张|格|骰)?\s*(?:末日|船体|正字|旧忆|绝望|命运|希望|仇恨|恐惧|力量|防御|速度|护甲|纪念碑|誓约|威胁|神浆|资源|船员|陌路人|阿尔戈号命运|世界倾向|[\u4e00-\u9fff]{1,6})?|\d+\s*(?:名|份|个|点|张|船员|资源|纪念碑|末日|船体|正字|旧忆|绝望|命运|希望|陌路人)[\u4e00-\u9fff]{0,6}|秘密牌库\s*\d+|(?:盟友)?线索卡|(?:双面)?(?:装备|武器)卡|科技卡|探索卡|神之形态卡|【[^】]+】(?:与稀有资源【[^】]+】)?)(?:[、，]\s*(?:若无【[^】]+】则获\s*\d+\s*份|[+＋\-−±]\s*\d+[^，。；！？、]{1,18}|(?:将《[^》]+》)?矩阵\s*[A-Z]\d+\s*标(?:为)?\s*[A-Z0-9]+|旧忆卡【[^】]+】|及\s*\d+\s*名[^，。；！？]{1,14}))*|(?:并|则)?(?:将《[^》]+》)?(?:矩阵\s*[A-Z]\d+\s*标(?:为)?\s*[A-Z0-9]+|标(?:下|注)(?:矩阵码)?\s*[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?|写入[^，。；]{0,6}矩阵\s*[A-Z]\d+|划去\s*[A-Z]{1,2}\d{1,2}|圈出\s*[A-Z]{1,2}\d{1,2})|(?:并)?(?:转至|跳转|翻至)\s*\d{4,5}(?:[–—\-\/]\d{4,5})*)|携【[^】]{1,18}】特性|(?<=[，；：])\s*于\s*\d{4,5}(?:[–—\-\/]\d{4,5})*(?!\s*(?:年|年代|世纪|万|千|米|名|人|艘|座|枚|份|个|余|多|倍|行|节|卷|章|℃|°|\.\d))\s*|(?<![有无凭含若需])(?:标下|划去|圈出)\s*[A-Z]{1,2}\d{1,2}(?:=[A-Z0-9]+)?|\b(?:[ABCDEZ][A-Z]\d{4}(?:\s*[–—\-\/]\s*(?:[ABCDEZ][A-Z])?\d{4})*|M\d{3}(?:\/M?\d{3})*|\d{1,2}\/\d{3}(?:[–—\-]\d{3})?)\b|(?:原书|故事书)\s*p\.\s*\d+(?:\s*[–—\-]\s*\d+)?|(?<!公元前?\s*)(?<!约\s*)(?<!第\s*)(?<!\d[.,])\b\d{4,5}(?:[–—\-\/→＋+、]\d{4,5})*\b(?!\s*(?:年|年代|世纪|《|名|人|位|张|次|天|日|夜|万|千|百|米|尺|吨|斤|艘|座|枚|份|个|余|多|倍|行|节|卷|章|℃|°|\.\d))|(?:命运|意志|绝望|力量|防御|速度|等级)\s*\d+\+|(?:未标|已标|标注|矩阵码)\s*[A-Z]{1,2}\d{1,2})/g;
    let last = 0;
    let m;
    while ((m = bareRe.exec(seg)) !== null) {
      let chunk = seg.slice(last, m.index);
      const tok = m[0];
      const before = seg.slice(0, m.index);
      // A location after 在/于 is part of the sentence, not a detachable note.
      if (/(?<![不早晚近])[在于]\s*$/.test(before) && /^(?:\d{4,5}|[A-Z]{2}\d{4}|M\d{3}|(?:原书|故事书)\s*p\.)/.test(tok)) continue;
      // BCE year protection without blocking 终战前 0208 / 战前 0198
      if (/(?<![战终会死事])前\s*$/.test(before) && /^[1-9]\d{3}/.test(tok)) continue;
      // Classical work + line numbers protection
      if (CLASSICAL_WORK_END.test(before) && /^[1-9]\d{3}/.test(tok)) continue;
      // Unified 1400-2029 year protection (covers both bare digits and 于 \d{4})
      const firstNumMatch = tok.match(/^(?:于\s*)?(\d{4,5})/);
      if (firstNumMatch) {
        const n4 = firstNumMatch[1];
        if (
          /^(?:1[4-9]\d\d|20[0-2]\d)$/.test(n4) &&
          !/→\d{4,5}/.test(tok) &&
          !/(?:段落|主线|支线|枢纽|见|详见|参见|转至|跳转|翻至|尾声|余波|正传|进入|呼应|衔接)\s*$/.test(before)
        ) continue;
      }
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
      if (/^\d{4,5}/.test(label)) label = `段落 ${label}`;
      else if (/^于\s*\d{4,5}/.test(label)) label = `段落 ${label.replace(/^于\s*/, "")}`;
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
    const re = /((?:(?:C[1-5](?:\.5)?\s*)?(?:内部之旅|\bIO|枢纽|\bHub|休整(?:冒险)?|\bR&R|航标(?:探查)?)\s*\d{1,3}(?:\s*(?:\d{1,2}[-–—]\d{1,2}|Ω))?|\b(?:[ABCDEZ][A-Z]\d{4})))\s*(《[^》]{1,40}》|〈[^〉]{1,40}〉)|《[^》]*》|“[^”]*”|「[^」]*」|『[^』]*』|"[^"]*"|（([^（）]{1,220})）|\(([^()]{1,120})\)/g;
    const tokens = [];
    let lastIdx = 0;
    let m;
    while ((m = re.exec(textBundled)) !== null) {
      let gap = textBundled.slice(lastIdx, m.index);
      if (m[1] !== undefined) {
        gap = gap.replace(/(?<=[\u4e00-\u9fff])[ \t]+$/, "");
        renderBareSegmentTokens(gap, terms, tokens);
        tokens.push({ type: "html", raw: m[2], val: highlightText(m[2], terms) });
        const refTok = m[1].trim();
        const note = /^[ABCDEZ][A-Z]\d{4}$/.test(refTok) ? `卡牌 ${refTok}` : refTok;
        tokens.push({ type: "fn", note, srcKind: "node-book" });
      } else {
        renderBareSegmentTokens(gap, terms, tokens);
        const isParen = m[3] !== undefined || m[4] !== undefined;
        if (!isParen) {
          tokens.push({ type: "html", raw: m[0], val: highlightText(m[0], terms) });
        } else {
          const openP = m[3] !== undefined ? "（" : "(";
          const closeP = m[3] !== undefined ? "）" : ")";
          const inner = m[3] !== undefined ? m[3] : m[4];
          const prevContext = textBundled.slice(Math.max(0, m.index - 40), m.index);
          const res = classifyParenNote(inner, prevContext);
          if (!res.fold) {
            renderInnerParenSafeRefs(openP, inner, closeP, terms, tokens, prevContext);
          } else {
            if (res.keepPrefix) {
              const kp = `${openP}${res.keepPrefix}${closeP}`;
              tokens.push({ type: "html", raw: kp, val: highlightText(kp, terms) });
            }
            tokens.push({ type: "fn", note: res.note, srcKind: "paren" });
          }
        }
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

  // Option A for quote excerpts: preserve leading 〔0001〕典籍段标 and literary text,
  // folding only parenthetical original-book page references like （原书 p.23–24）.
  function renderQuoteParagraph(raw, terms, notesArr) {
    if (!state.cleanReading) {
      return highlightText(raw, terms);
    }
    const text = String(raw || "");
    const re = /(?:（(原书\s*p\.\s*\d+(?:\s*[–—\-]\s*\d+)?)）|\((原书\s*p\.\s*\d+(?:\s*[–—\-]\s*\d+)?)\))(〕)?/gi;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      out += highlightText(text.slice(last, m.index), terms);
      const noteText = (m[1] || m[2]).trim();
      if (m[3]) out += highlightText(m[3], terms);
      out += makeFootnoteHtml(noteText, terms, notesArr);
      last = re.lastIndex;
    }
    out += highlightText(text.slice(last), terms);
    return out;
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
      // v2.6 Wave 1: expanded stems for v2.1-v2.5 reference plates & high-miss lore plates
      ["ouroboros", "衔尾蛇"], ["ouroboros", "螺旋"], ["ouroboros", "循环"], ["ouroboros", "旋涡"], ["ouroboros", "时间线"],
      ["cerberus", "刻耳柏洛斯"], ["cerberus", "迷仔"], ["cerberus", "迷宝"], ["cerberus", "三头犬"],
      ["argonauts", "阿尔戈"], ["argonauts", "伊阿宋"], ["argonauts", "阿波罗尼奥斯"],
      ["trireme", "三列桨"], ["trireme", "战舰"], ["trireme", "战船"], ["trireme", "舰队"],
      ["marathon", "马拉松"], ["marathon", "米太亚德"],
      ["parthenon", "帕特农"], ["parthenon", "雅典"], ["parthenon", "卫城"],
      ["medea", "美狄亚"], ["phaethon", "法厄同"], ["phaethon", "太阳车"], ["phaethon", "坠落"],
      ["chimera", "奇美拉"], ["chimera", "嵌合体"],
      ["talos", "塔罗斯"], ["talos", "青铜巨人"], ["talos", "自动机"], ["talos", "雕像机械"],
      ["boreas", "玻瑞阿斯"], ["boreas", "波瑞阿斯"], ["boreas", "北风"], ["boreas", "波拉"], ["boreas", "北方乐土"],
      ["pandora", "厄尔庇斯"], ["pandora", "希望"],
      ["sirens", "海妖"], ["zarathustra", "尼采"], ["cyclops", "波吕斐摩斯"],
      ["colossus", "罗得"], ["colossus", "巨像"], ["colossus", "赫利俄斯"],
      ["pergamon", "巨人"], ["pergamon", "神战"], ["pergamon", "堤丰"],
      ["mentor", "老祭司"], ["mentor", "导师"], ["mentor", "门托耳"],
      ["hesiod", "赫西俄德"], ["hesiod", "神谱"],
      ["cycladic", "基克拉泽斯"],
      ["tower_of_winds", "第五风"], ["tower_of_winds", "八风"], ["tower_of_winds", "波拉"],
      ["gordian", "戈耳狄俄斯"], ["gordian", "亚历山大"], ["gordian", "米达斯"],
      ["ziggurat", "塔庙"], ["ziggurat", "乌尔"], ["ziggurat", "高塔"],
      ["triton", "特里同"], ["triton", "波塞冬"], ["triton", "海神"],
      ["artemis", "阿尔忒弥斯"], ["heracles", "赫拉克勒斯"],
      ["asclepius", "阿斯克勒庇俄斯"], ["asclepius", "医神"],
      ["school_of_athens", "雅典学院"], ["school_of_athens", "柏拉图"], ["school_of_athens", "亚里士多德"], ["school_of_athens", "哲学"],
      ["laocoon", "拉奥孔"], ["mycenae", "迈锡尼"],
      ["epidaurus", "剧场"], ["epidaurus", "悲剧"], ["epidaurus", "喜剧"],
      ["tragedy_masks", "面具"], ["tragedy_masks", "剧场"], ["tragedy_masks", "悲剧"],
      ["phaistos", "斐斯托斯"], ["phaistos", "费斯托斯"],
      ["delos", "提洛"], ["delos_chart", "基克拉泽斯"], ["delos_chart", "海域"],
      ["blake_ancient", "布莱克"], ["blake_ancient", "创世"],
      ["corpus_hermeticum", "赫尔墨斯"], ["corpus_hermeticum", "特里斯墨吉斯忒斯"], ["corpus_hermeticum", "三重伟大"],
      ["hanging_gardens", "空中花园"], ["hanging_gardens", "伊赖姆"], ["hanging_gardens", "花园"],
      ["eleusinian", "厄琉息斯"], ["eleusinian", "盖亚"], ["eleusinian", "德墨忒尔"],
      ["minotaur_watts", "迷宫"], ["atlas", "泰坦"],
      ["thermopylae", "列奥尼达"], ["thermopylae", "斯巴达"],
      ["plato_timaeus", "蒂迈欧"], ["plato_timaeus", "亚特兰蒂斯"],
      ["odyssey_papyrus", "荷马"], ["odyssey_papyrus", "奥德修斯"],
      ["knossos_bull_leaping", "克诺索斯"], ["knossos_bull_leaping", "米诺斯"], ["knossos_bull_leaping", "公牛"],
      ["isis_horus", "托勒密"],
      ["kamares", "陶瓮"], ["kamares", "陶缸"], ["kamares", "细颈瓶"],
      ["granary", "库房"], ["granary", "粮仓"], ["granary", "储藏"], ["granary", "储存"],
      ["chigi", "重装"], ["chigi", "步兵"], ["chigi", "百夫长"],
      ["armorer", "工匠"], ["armorer", "军工"], ["armorer", "锻造"],
      ["sparta_taygetus", "水闸"], ["sparta_taygetus", "瀑布"], ["sparta_taygetus", "河谷"],
      ["omphalos", "内堂"], ["omphalos", "德尔斐"],
      ["juror", "陪审"], ["juror", "申辩"], ["juror", "答辩"],
      ["barley", "口粮"], ["barley", "大麦"],
      ["lydia", "金母鸡"], ["lydia", "金子"], ["lydia", "货币"], ["lydia", "黄金"],
      ["heron_steam", "引擎"],
      ["chernobyl", "切尔诺贝利"],
      ["meketre", "挖船"], ["meketre", "船模"], ["meketre", "战船"],
      ["pompeii", "冰封"], ["pompeii", "活化石"],
      ["boxer", "拳套"], ["boxer", "拳手"], ["boxer", "拳击"],
      ["dendra", "登德拉"], ["dendra", "陶缸护甲"],
      ["triskeles", "三曲"],
      ["athens_silver", "贸易"], ["athens_silver", "银币"],
      ["athens_propylaea", "柱门"], ["athens_propylaea", "山门"],
      // v2.6 Wave 2: 12 P0 reference plates
      ["akrotiri_flotilla", "新港"], ["akrotiri_flotilla", "航路"], ["akrotiri_flotilla", "船队"], ["akrotiri_flotilla", "靠岸"],
      ["greek_sage_bust", "索福克勒斯"],
      ["pygmalion", "皮格马利翁"], ["pygmalion", "雕像"],
      ["persian_djinn", "灯神"], ["persian_djinn", "半灯神"], ["persian_djinn", "镇尼"],
      ["ajax_great", "大埃阿斯"], ["ajax_great", "刀疤脸"], ["ajax_great", "埃阿斯"],
      ["erinyes", "厄里倪厄斯"], ["erinyes", "复仇女神"], ["erinyes", "艾尔瑞厄"],
      ["roman_decimation", "十一抽杀律"], ["roman_decimation", "十分之一"], ["roman_decimation", "军纪"],
      ["sparta_corinth_mine", "采石场"], ["sparta_corinth_mine", "黑劳士"], ["sparta_corinth_mine", "奴隶营"],
      ["sosias_cup", "老兵"], ["sosias_cup", "马卡里奥斯"], ["sosias_cup", "英布鲁斯"], ["sosias_cup", "战友"], ["sosias_cup", "帕特洛克罗斯"], ["sosias_cup", "疗伤"],
      ["pandora_pithos", "潘多拉之瓶"], ["pandora_pithos", "陶瓮"], ["pandora_pithos", "Pithos"],
      ["helen_of_troy", "海伦"], ["helen_of_troy", "塞莱娜"], ["helen_of_troy", "伊利昂"],
      ["delphi_apollo_kylix", "侍僧"], ["delphi_apollo_kylix", "祭司"], ["delphi_apollo_kylix", "德玛斯"], ["delphi_apollo_kylix", "神庙"],
      // v2.6 Wave 4: 10 P1 reference plates & overflow-split stems
      ["icarus", "伊卡洛斯"], ["icarus_ship", "坠落"], ["icarus_ship", "战船"], ["delos_lions", "基克拉泽斯"], ["delos_lions", "纳克索斯"],
      ["harpy_monument", "鹰身妖"], ["harpy_monument", "鹰身女妖"], ["harpy_monument", "哈耳庇"], ["harpy_monument", "羽翼"],
      ["charon_lekythos", "卡戎"], ["charon_lekythos", "奥波勒斯"], ["charon_lekythos", "渡冥"], ["charon_lekythos", "冥币"], ["charon_lekythos", "生死关头"], ["charon_lekythos", "塔纳托斯"],
      ["cadmus_dragon", "斯巴托伊"], ["cadmus_dragon", "龙牙"], ["cadmus_dragon", "卡德摩斯"], ["cadmus_dragon", "播种"], ["cadmus_dragon", "地生人"],
      ["phalaris_brazen", "法拉里斯"], ["phalaris_brazen", "铜牛"], ["phalaris_brazen", "佩里洛斯"],
      ["archimedes_machines", "阿基米德"], ["archimedes_machines", "叙拉古"], ["archimedes_machines", "聚光"], ["archimedes_machines", "螺线"], ["archimedes_machines", "弧光"],
      ["argo_building", "阿尔戈"], ["argo_building", "阿耳戈斯"], ["argo_building", "造船"], ["argo_building", "船首"], ["argo_building", "圣橡"],
      ["hippodamus_miletus", "希波达莫斯"], ["hippodamus_miletus", "米利都"], ["hippodamus_miletus", "网格"], ["hippodamus_miletus", "生态城"], ["hippodamus_miletus", "乌托邦"], ["hippodamus_miletus", "规划"],
      ["bathysphere", "深海球"], ["bathysphere", "海沟"], ["bathysphere", "阿波格诺西斯"], ["bathysphere", "深潜"], ["bathysphere", "下潜"], ["bathysphere", "深海"],
      ["chaeronea_lion", "喀罗尼亚"], ["chaeronea_lion", "底比斯圣队"], ["chaeronea_lion", "皮尔"], ["chaeronea_lion", "六百"], ["chaeronea_lion", "勇士"], ["chaeronea_lion", "老兵"], ["chaeronea_lion", "战士"],
      ["excalibur_stone", "石中剑"], ["excalibur_stone", "亚瑟"], ["excalibur_stone", "拔出"], ["excalibur_stone", "凡人意志"], ["excalibur_stone", "人类意志"]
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
    'cross-argo-advisors@1':{alcibiades_portrait:0,socrates_death_david:1,ares_ludovisi:1,school_of_athens:2,agrippa_bust_louvre:3},
    'cross-argo-advisors@2':{alcibiades_portrait:0,alexandria_map:0,heron_steam:0,sparta_leonidas_statue:0,socrates_death_david:1,ares_ludovisi:1,asclepius_statue:1,agrippa_bust_louvre:2},
    'cross-argo-advisors@master':{alcibiades_portrait:0,socrates_death_david:1,school_of_athens:2,agrippa_bust_louvre:3,asclepius_statue:4},
    'cross-symmachy@2':{marathon_helmet:0,aristides_ostrakon:1,athenian_owl_tetradrachm:1,socrates_death_david:1,thermopylae_david:-1},
    'cross-theseus-trio@1':{ariadne_thread:0,ariadne_sleeping:0,minotaur_theseus_vase:0,dionysus_exekias_cup:0,theseus_combat:1,theseus_statue:1},
    'cross-theseus-trio@master':{ariadne_sleeping:2,minotaur_theseus_vase:2,theseus_statue:0},
    'cross-daedalus-icarus@3':{daedalus_icarus:0,pythia_oracle_collier:0,antikythera_mechanism:1,minotaur_watts:1,parthenon_acropolis:1},
    'cross-titanx-medea@5':{medea_sandys:0,medea_boyvin:0,ouroboros_chrysopoeia:1},
    'cross-ancient-peoples@5':{medinet_sea:0,atlantis_kircher_map:1,plato_timaeus_ms:1},
    'cross-pandora@master':{pandora_pithos_vase:0,scheherazade_1001_nights:1,bruegel_tower_of_babel:1},
    'cross-argo-nemesis@master':{nemesis_durer:0,odysseus_argos_dog:0,argo_building_relief:1,trireme_lenormant:1},
    'cross-bora@master':{boreas_oreithyia_vase:0,tower_of_winds:1},
    'cross-midas@master':{midas_poussin:0,gordian_knot:0}
  };
  const pins={
    'c4-lore-8_1':{ur_board:'DC2104 皇家游戏',vitruvian_man:'DC2105 愿望面纱',ur_rules:'芬克尔',behistun_inscription:'贝希斯敦铭文'},
    'c1-lore-8_3':{antikythera_mechanism:'安提基特拉机械',heron_steam:'AJ0235 汽转球',knossos_labyrinth_stater:'AI0364'},
    'c1-lore-8_2':{linear_a_hagia:'AA0046',linear_b_tablet:'AA0046',linear_a_tablet:'AA0046'},
    'c5-lore-7_1':{monolith_2001:'库布里克',goya_sleep_of_reason:'戈雅',delos_chart:'提洛'},
    'c5-bio-048':{leviathan_blake:'利维坦',ares_ludovisi:'阿瑞斯与阿佛洛狄忒'},
    'c5-bio-049':{black_smoker_vent:'黑烟',argonauts_vase:'金羊',medusa_caravaggio:'海怪',ceto_andromeda:'海怪'},
    'c1-anth-010':{apollo_twins:'提洛同盟'},
    'c1-bio-047':{dodona_lead:'活体圣船'},
    'c1-study-01':{granary:'收取贡品的信号',meketre_boat:'吸引努比亚人和罗德岛人',kamares_jar:'将器物送到受礼者面前',athens_silver:'三档贸易方案'},
    'c1-study-02':{granary:'宫殿西侧的库房',kamares_jar:'双耳细颈瓶碎了一地'},
    'c2-bio-006':{sosias_cup_bandage:'藏匿疗伤'},
    'c2-bio-051':{chigi_hoplites:'普拉提亚决战'},
    'c2-lore-8_1':{armorer:'古典军工的演进梯度',helmet_green:'全副武装的战争柱门'},
    'c2-card-003':{kamares_jar:'宽腹螺旋纹巨型陶瓮'},
    'c2-study-01':{sparta_taygetus_eurotas:'第一大瀑布'},
    'c3-lore-8_6':{omphalos_whole:'皮提亚的内堂'},
    'c3-study-01':{delphi_apollo_kylix:'来道谢的侍僧',geometric_ship:'离港图景'},
    'c3-study-05':{athens_propylaea:'满是人的广场',juror_ballots:'旁观者纷纷开口',socrates_death_david:'《申辩篇》'},
    'c4-bio-016':{ur_board:'乌尔王陵',ur_rules:'后世泥板'},
    'c4-bio-021':{babylon_contract:'一纸甜蜜契约'},
    'c4-bio-026':{qanat:'风力供水塔'},
    'c4-bio-052':{ishtar_gate_babylon:'伊什塔尔城门',persepolis_ruins:'波斯波利斯'},
    'c4-anth-014':{lydia_gold:'资本体系'},
    'c4-study-04':{lydia_gold:'金母鸡'},
    'c5-bio-051':{delos_chart:'基克拉泽斯保护国',trireme_olympias:'千帆同行',trireme_lenormant:'古典地中海史诗'},
    'cross-old-priest@master':{sirens_odysseus_vase:'海妖预警'},
    'cross-sisyphus@4':{heron_steam:'永劫引擎苦役'},
    'cross-sisyphus@master':{heron_steam:'第二台轰鸣引擎'},
    'cross-hands-below@3':{pompeii_street:'一城被冰封'},
    'cross-hands-below@4':{meketre_boat:'在沙里挖船'},
    'c1-bio-015':{themis_justice:'美誉与荣光'},
    'c1-bio-037':{zeus_olympia:'达耳达诺斯'},
    'c2-bio-034':{cassandra_troy:'特洛伊'},
    'c4-anth-013':{bruegel_tower_of_babel:'这座塔早已倒塌'},
    'c5-bio-045':{prometheus_rubens:'严令禁止的好奇心'},
    'cross-titanx-medea@4':{ouroboros_chrysopoeia:'《消失点》'},
    'cross-titanx-medea@5':{medea_boyvin:'欧里庇得斯'},
    'cross-titanx-medea@master':{medea_boyvin:'欧里庇得斯'},
    'cross-gaia@4':{hanging_gardens_babylon:'最贫瘠的沙漠里生长'},
    'cross-ambrosia-kratos@master':{trinitite_glass:'米特拉裂变'},
    'cross-moirai-obol@5':{family_grave:'有限生命的最终契约'},
    'cross-moirai-obol@master':{grave_oil:'古希腊丧葬古礼'}
  };
  // Secondary manuscripts/context plates should not outrank the entry's primary subject when sharing a slot.
  const genericSupport=new Set([
    'odyssey_papyrus','hesiod_theogony_ms','plato_timaeus_ms','corpus_hermeticum_ms',
    'epidaurus_theater','school_of_athens','argonauts_vase','virgil_muses','homer_bust'
  ]);
  const titleStop=new Set([
    '神话','史诗','古希腊','古典','希腊','哲学','历史','战争','英雄','悲剧','戏剧','文明','帝国','神庙','雕塑','故事','手稿','纸莎草','陶瓶','雕像','浮雕','壁画','艺术'
  ]);
  function buildInlinePlatePlan(slots,images,profile,docTitle=''){
    const plan=new Map();
    const list=(images||[]).map((im,idx)=>({im,idx,owner:owners[profile]?.[im.id],pin:pins[profile]?.[im.id]}))
      .filter(x=>x.owner!==-1);
    const titleLow=String(docTitle||'').toLowerCase();
    // Place pinned plates first, then the lead cover plate (idx===0), then remaining plates so lead subjects anchor naturally without piling up in the prototype paragraph.
    const order=[...list].sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(a.idx===0?0:1)-(b.idx===0?0:1)||a.idx-b.idx);
    const multi=list.length>=2;
    for(const {im,idx,owner,pin} of order){
      const needles=extractPlateNeedles(im);
      const titleHit=!!titleLow&&needles.some(n=>n.length>=2&&!titleStop.has(n)&&titleLow.includes(n.toLowerCase()));
      const isLead=idx===0;
      const leadBoost=(isLead?16:(idx===1?2:0))+(titleHit?10:0)-(!isLead&&!titleHit&&genericSupport.has(im.id)?4:0);
      let target,bestPick=-Infinity,bestRank=0;
      for(const slot of slots){
        if(owner!=null&&slot.block!==owner)continue;
        const lower=slot.text.toLowerCase();
        const hits=needles.filter(n=>lower.includes(n.toLowerCase()));
        const direct=!!(pin&&slot.text.includes(pin));
        if(owner==null&&!hits.length&&!direct)continue;
        const base=Math.min(3,hits.length)*5+(slot.priority||1);
        const isProse=slot.key==='body'||slot.key==='card0'||slot.key==='study';
        // Let the lead cover plate anchor onto the main narrative where it matches instead of crowding into the final prototype paragraph, and gently spread plates away from already-occupied slots.
        const spread=(!direct&&isLead&&multi&&isProse&&hits.length?4:0)+(!direct&&plan.has(slot.id)?-4:0);
        const pick=(direct?1000+(/^card/.test(slot.key)?25:0):0)+base+spread;
        const rank=(direct?1000:0)+leadBoost+base;
        if(pick>bestPick){bestPick=pick;bestRank=rank;target=slot.id}
      }
      if(!target)continue;
      if(!plan.has(target))plan.set(target,[]);
      plan.get(target).push({im,score:bestRank,idx});
    }
    for(const group of plan.values())group.sort((a,b)=>b.score-a.score||a.idx-b.idx);
    return plan;
  }


  return { prose: renderProseParagraphWithFootnotes, quote: renderQuoteParagraph, excerpt: stripCitationsForSnippet, plan: buildInlinePlatePlan };
};
