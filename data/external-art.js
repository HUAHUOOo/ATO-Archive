/* The art registry is independent of the currently loaded volumes.
   Card-specific overrides use the printed code within its own cycle. */
window.archiveIllustrations = function(db) {
  'use strict';
  const cards = {
    "1:AA0019": ["bent_pyramid_dahshur","对应配套设施“歪斜金字塔”的折线轮廓。"],
    "1:AA0041": ["athens_propylaea"],
    "1:AA0043": ["linear_a_hagia","米诺斯文明的文字实物。"],
    "1:AA0046": ["linear_a_hagia","米诺斯文明的文字实物。"],
    "1:AD0123": ["ariadne_thread"],
    "1:AI0361–0371": ["knossos_labyrinth_stater","对应本组的迷宫与迷阵地形。"],
    "1:AJ0169": ["sirens_odysseus_vase"],
    "1:AJ0173": ["sirens_odysseus_vase"],
    "1:AJ0202": ["chigi_hoplites","留意队列中的吹管乐手。"],
    "1:AJ0235": ["heron_steam"],
    "1:AJ0245": ["knossos_bull_rhyton","对照米诺斯牛首造型。"],
    "1:AJ0247": ["knossos_labyrinth_stater","比较“迷阵”意象与钱币背面纹样。"],
    "1:AJ0259": ["knossos_labyrinth_stater","比较“迷阵”意象与钱币背面纹样。"],
    "1:AJ0281": ["ariadne_thread"],
    "1:AP0391": ["amalthea_goat"],
    "2:BA1021": ["greek_tragedy_masks"],
    "2:BA1027": ["sparta_taygetus_eurotas"],
    "2:BA1038": ["athens_propylaea"],
    "2:BC1184": ["sparta_taygetus_eurotas"],
    "2:BI0691–0700": ["sparta_taygetus_eurotas","对照斯巴达河谷和远处的泰格托斯山。"],
    "2:BJ0847": ["asclepius_statue","医神手里的单蛇杖是辨认这位神祇的线索。"],
    "2:BJ0860": ["holy_lance_vienna","对照维也纳帝国宝库所藏“圣枪／朗基努斯之枪”。"],
    "2:BJ0864": ["chakram_met","对照印度投掷环刃查克拉（Chakram）。"],
    "2:BJ0901": ["chigi_hoplites"],
    "2:BJ0903": ["gastraphetes_kotsanas","对照古希腊公元前 4 世纪机械腹弩复原实物。"],
    "2:BJ0925": ["katar_push_dagger","对照印度双框式卡塔尔拳刃（Katar）。"],
    "2:BJ0944": ["chimera_arezzo","对照奇美拉的狮首。"],
    "2:BP0710": ["theatre_masks"],
    "3:CA1569": ["delphi_temple_apollo","比较圆庙的柱廊与基座。图中遗迹属于雅典娜圣域。"],
    "3:CA1589": ["darwin_origin_1859","对应设施“达尔文军械库”的命名。"],
    "3:CA1590": ["lamarck_zoologie_1809","对应设施“拉马克熔炉”的命名。"],
    "3:CB1674": ["delphi_temple_apollo","比较圆庙的柱廊与基座。图中遗迹属于雅典娜圣域。"],
    "3:CG1273": ["shakespeare_folio","对照莎士比亚作品的早期印本，并非引文本页。"],
    "3:CI1311": ["pompeii_street","以保存下来的庞贝街景对照“时间冻结”的意象。"],
    "3:CJ1431": ["sirens_waterhouse"],
    "3:CJ1435": ["sirens_odysseus_vase"],
    "3:CJ1516": ["katar_push_dagger","对照印度双框式卡塔尔拳刃构型。"],
    "3:CJ9993": ["sword_of_damocles","对照悬于王座之上的“达摩克利斯之剑”。"],
    "3:CP1322": ["nyx_selene","对应副题“倪克斯的帷幕”中的黑夜女神。"],
    "4:DA2204": ["cuneiform_tablet"],
    "4:DB2114": ["polyphemus_eleusis"],
    "4:DC2103": ["babylon_contract"],
    "4:DC2104": ["ur_board"],
    "4:DC2105": ["vitruvian_man"],
    "4:DH2062": ["alexandria_map","希帕提娅生活的城市及周边水系。"],
    "4:DJ2269": ["persepolis_bull_capital"],
    "4:DJ2328": ["ishtar_gate_babylon","尼布甲尼撒二世时期的巴比伦城门。"],
    "4:DJ2359": ["ur_golden_lyre","古代近东的里拉琴，注意琴身前方的牛首。"],
    "4:DJ9992": ["doomsday_clock_dial","对照《原子科学家公报》象征全球灾难倒计时的“末日时钟”。"],
    "4:DQ2051": ["trinitite_glass","1945 年“三位一体”核试验熔融沙漠石英而成的淡绿色核玻璃标本。"],
    "4:ZJ2997": ["sword_of_damocles","对照西塞罗所记“达摩克利斯之剑”王权悬剑寓言。"],
    "4:ZJ2998": ["atlantis_kircher_map","基歇尔笔下的亚特兰蒂斯。"],
    "5:Argo-01": ["kintsugi_cup"],
    "5:EA2751": ["kintsugi_cup"],
    "5:EA2788": ["greek_tragedy_masks"],
    "5:EB2689": ["black_smoker_vent"],
    "5:EC3204": ["phaistos_disc","对照文字沿螺旋排列的形式，不作为释读依据。"],
    "5:EC3205": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3206": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3207": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3208": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3209": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3210": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:ED2662": ["monolith_2001","对照库布里克《2001：太空漫游》黑色石碑意象。"],
    "5:EJ2391": ["oxygen_destroyer_prop","1954 年《哥斯拉》水中氧气破坏装置实拍道具，对照重剑护笼内的剖分球体与压力表。"],
    "5:EJ2848": ["carmagnolle_diving_suit","对照早期重型潜水服的耐压结构。"],
    "5:EJ2886": ["black_smoker_vent"],
    "5:EJ2902": ["carmagnolle_diving_suit"],
    "5:EJ2968": ["theatre_masks","对照古典戏剧面具的夸张表情。"],
    "5:EJ2976": ["jabberwock_tenniel","对照刘易斯·卡罗尔《炸脖龙》中斩杀怪兽的“斩脖利剑（Vorpal Blade）”。"],
    "5:EJ2979": ["urumi_whip_sword","对照南亚古武柔钢多刃鞭剑（Urumi）。"],
    "5:EQ2639": ["oxygen_destroyer_prop","对应副标题“氧气摧毁者”，源自 1954 年《哥斯拉》芹泽博士装置。"]
  };
  // Suppress only the specific weak pairing, not a future replacement image.
  const excluded = {
    "trireme_lenormant": ["1:AJ0171","1:AJ0175","1:AJ0177","1:AJ0179","1:AJ0181","1:AJ0185","1:AJ0187","1:AJ0189","1:AJ0191","1:AJ0193","1:AJ0195"],
    "pergamon_gigantomachy": ["1:AJ0215","1:AJ0217","1:AJ0219","1:AJ0222","1:AJ0224","1:AJ0228","1:AJ0230","1:AJ0241","1:AJ0257"],
    "minotaur_theseus_vase": ["1:AJ0237","1:AJ0239","1:AJ0243","1:AJ0249","1:AJ0251","1:AJ0260"],
    "hermes_statue": ["1:AJ0273","1:AJ0274","2:BJ0965","3:CJ1476"],
    "sparta_leonidas_statue": ["2:BA1023","2:BA1024","2:BA1029","2:BA1036","2:BA1039","2:BA1042","2:BA1044","2:BA1045","2:BB1215","2:BC1192","2:BC1193","2:BC1200","2:BC1201","2:BC1202","2:BM0678–0690","4:DA2199","5:C5-TITAN-04"],
    "cyclops_polyphemus_vase": ["2:BJ0849","2:BJ0851","2:BJ0904","2:BJ0921","2:BJ0923","2:BJ0925","2:BJ0927","2:BJ0940","2:BJ0941","2:BC1191","2:BD0634","2:泰坦（BA0998 解锁）"],
    "greek_tragedy_masks": ["2:BJ0858","2:BJ0942","2:BJ0943","2:BJ0954","2:BJ0955","2:BJ0956","2:BJ0957","2:BJ0958","2:BJ0959","3:CJ1502","3:CJ1503","4:DJ2361","4:DJ2362","4:DJ2363","4:DJ2366","4:DJ2367","4:DJ2368","4:DJ2369","4:DJ2382","4:DJ2383","4:DJ2384","4:ZJ2997","4:ZJ2999","4:ZJ3000","5:EJ2966","5:EJ2972","5:EJ2975","5:EJ2976","5:EJ2977","1:C1-TITAN-SKYSEER"],
    "mycenae_lion_gate": ["2:BJ0950","3:CJ1535"],
    "nietzsche_portrait": ["3:CJ1389","3:CJ1391","3:CJ1393","3:CJ1395","3:CJ1397","3:CJ1399","3:CJ1401","3:CJ1403","3:CJ1405","3:CJ1407"],
    "delphi_temple_apollo": ["3:CJ1421","3:CJ1429","3:CJ1433","3:CJ1439","3:CB1650","3:CB1651"],
    "helios_chariot": ["3:CJ1447","3:CJ1448","3:CJ1481","3:CJ1482","3:CJ1483","3:CJ1485","3:CJ1505","3:CJ1518","3:CJ1519","3:CJ1521","3:CJ1523","3:CJ1525"],
    "daedalus_icarus": ["3:CJ1458","3:CJ1460","3:CJ1462","3:CJ1506","3:CJ1508","3:CJ1510","3:CJ1512","3:CJ1514","3:CJ1517","4:DJ2231"],
    "midas_poussin": ["3:CJ1539","4:DJ2276","4:DJ2286","4:DJ2290","4:DJ2339","4:DJ2370"],
    "hanging_gardens_babylon": ["4:DJ2280","4:DJ2282","4:DJ2284","4:DJ2304","4:DJ2306","4:DJ2308","4:DJ2315","4:DJ2317","4:DJ2321","4:DJ2355"],
    "ishtar_gate_babylon": ["4:DJ2325","4:DJ2327","4:DJ2337","4:DJ2341","4:DJ2356","4:DJ2380"],
    "kabbalah_tree_kircher": ["4:DJ2326"],
    "persepolis_ruins": ["4:DJ2329","4:DJ2330"],
    "pandora_waterhouse": ["4:DJ2335","4:DJ2336","4:DJ2345","4:DJ2353","5:EJ2961"],
    "manticore_bestiary": ["4:DJ2338","4:DJ2358","4:DJ2360","4:DJ2371","4:DJ2372","4:DJ2373"],
    "bruegel_tower_of_babel": ["4:DJ2351","5:EJ2795","5:EJ2797","5:EJ2799","5:EJ2801","5:EJ2803","5:EJ2806","5:EJ2807","5:EJ2809","5:EJ2817","5:EJ2821","5:EJ2823","5:EJ2835","5:EJ2978","5:EJ2980"],
    "medusa_caravaggio": ["5:EJ2791","5:EJ2842","5:EJ2844","5:EJ2866","5:EJ2948","5:EJ2950","5:EJ2952","5:EJ2969","5:EJ2970"],
    "atlantis_kircher_map": ["5:EJ2846","5:EJ2850","5:EJ2878","5:EJ2880","5:EJ2894","5:EJ2896","5:EJ2898","5:EJ2916","5:EJ2932","5:EJ2934","5:EJ2936"],
    "delos_terrace_lions": ["5:EJ2920","5:EJ2924","1:C1-SP-BLACKBEAK"],
    "jason_golden_fleece": ["5:EJ2981","5:EJ2990","5:EJ2991"],
    "hokusai_great_wave": ["5:Argo-02","5:Argo-04"]
  };

  const plates = new Map();
  for(const plate of Object.values(db.images)){
    const licence=plate.license||'';
    const m=licence.match(/^CC (BY(?:-SA)?) ([\d.]+)(?: ([a-z]+))?$/);
    const licenseUrl=m?'https://creativecommons.org/licenses/'+m[1].toLowerCase()+'/'+m[2]+'/'+(m[3]?m[3]+'/':''):
      licence==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'';
    plates.set(plate.id,{...plate,licenseUrl});
  }

  function entry(b, key) {
    return (b.images||[]).map(({id,matchReason})=>{
      const plate=plates.get(id);
      if(!plate)throw Error('Unknown illustration: '+(key||b.id)+' / '+id);
      return {...plate,matchReason:plate.matchReason||matchReason};
    });
  }
  function card(k) {
    const key=k.cycle+':'+k.code;
    const legacy=k.imageId||k.img?.split('/').pop().split('.')[0];
    if(!cards[key]&&(!legacy||excluded[legacy]?.includes(key)))return [];
    const [id,context]=cards[key]||[legacy];
    const plate=plates.get(id);
    if(!plate)throw Error('Unknown illustration: '+key+' / '+id);
    return [{...plate,context}];
  }
  return {entry,card};
};

window.archiveArtCredit = function(i,format) {
  const text=format(i.license||'');
  const link=i.licenseUrl?'<a href="'+i.licenseUrl+'" target="_blank" rel="noreferrer">'+text+' ↗</a>':text;
  const collection=i.collectionUrl?'<a href="'+i.collectionUrl+'" target="_blank" rel="noreferrer">馆方资料 ↗</a>':'';
  return [i.credit&&('作品或图像署名：'+format(i.credit)),link,collection].filter(Boolean).join(' · ');
};
