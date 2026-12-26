/* The art registry is independent of the currently loaded volumes.
   Card-specific overrides use the printed code within its own cycle. */
window.archiveIllustrations = function(db) {
  'use strict';
  const cards = {
    "1:AB0105": ["dendra_panoply","看登德拉青铜甲的护颈和叠片，比较一套青铜重甲怎样保护身体。这里展示的是迈锡尼实物，并非传说中青铜民族的遗物。"],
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
    "1:AP0389": ["heron_steam","对照亚历山大港希罗的汽转球，呼应神力引擎意象。"],
    "1:AP0390": ["eleusis_relief","对照厄琉息斯大浮雕中的大地与谷物神祇传统，呼应副题“盖亚栖所”。"],
    "1:AP0391": ["amalthea_goat"],
    "1:AP0393": ["poseidon_artemision","阿尔忒弥斯岬出水的青铜神像抬臂欲掷，手中器物已经遗失。宙斯的雷霆与波塞冬的三叉戟是两种不同的复原方案。"],
    "2:BA1012": ["apollo_urania","看画面中阿波罗与缪斯如何以奏乐相连，再看卡名为何把一门主炮称作“第13缪斯”。"],
    "2:BB1237": ["armorer","铜像把制作头盔的工匠和他手中的器物同时保留下来，可与铸造厂的用途对读。"],
    "3:CT1329": ["moirai_fates","帕福斯《阿喀琉斯初浴》镶嵌画里的命运三女神在英雄降生时便已到场。"],
    "1:AU0563 / AR0522–0541 / AS0543–0560": ["knossos_labyrinth_stater","对照克诺索斯银币上的方形迷宫纹样，呼应领首卫域的迷阵建筑原型。"],
    "2:BA0993": ["gastraphetes_kotsanas","对应设施“斯巴达军械库”产出的古希腊机械腹弩。"],
    "2:BA1009": ["triskeles_coin","对照叙拉古钱币上的三曲腿纹（Triskelion）。"],
    "2:BA1021": ["theatre_masks"],
    "2:BA1027": ["sparta_taygetus_eurotas"],
    "2:BA1038": ["athens_propylaea"],
    "2:BB1246": ["triskeles_coin","对照古希腊三曲腿纹，呼应三曲盘神经系统意象。"],
    "2:BC1184": ["sparta_taygetus_eurotas"],
    "2:BI0691–0700": ["sparta_taygetus_eurotas","对照斯巴达河谷和远处的泰格托斯山。"],
    "2:BJ0827": ["knossos_labyrinth_stater","对照克诺索斯银币背面的方形迷宫纹样。"],
    "2:BJ0831": ["knossos_labyrinth_stater","对照克诺索斯银币背面的方形迷宫纹样。"],
    "2:BJ0835": ["knossos_labyrinth_stater","对照克诺索斯银币背面的方形迷宫纹样。"],
    "2:BJ0841": ["prize_jar","对照泛雅典娜节奖品双耳细颈瓶（Amphora）的器形。"],
    "2:BJ0847": ["asclepius_statue","医神手里的单蛇杖是辨认这位神祇的线索。"],
    "2:BJ0858": ["bent_pyramid_dahshur","对照古埃及代赫舒尔曲折金字塔。"],
    "2:BJ0860": ["holy_lance_vienna","对照维也纳帝国宝库所藏“圣枪／朗基努斯之枪”。"],
    "2:BJ0864": ["chakram_met","对照印度投掷环刃查克拉（Chakram）。"],
    "2:BJ0896": ["priam_cameo","鞋名并列两位对手的名字。浮雕取材于决斗之后，普里阿摩斯向阿喀琉斯请求领回赫克托耳的遗体。"],
    "2:BJ0901": ["chigi_hoplites"],
    "2:BJ0903": ["gastraphetes_kotsanas","对照古希腊公元前 4 世纪机械腹弩复原实物。"],
    "2:BJ0925": ["katar_push_dagger","对照印度双框式卡塔尔拳刃（Katar）。"],
    "2:BJ0944": ["chimera_arezzo","对照奇美拉的狮首。"],
    "2:BP0709": ["euclid_oxyrhynchus","对照俄克喜林库斯纸莎草《几何原本》残片，呼应副题“无尽书页”。"],
    "2:BP0710": ["theatre_masks"],
    "3:CA1569": ["delphi_temple_apollo","比较圆庙的柱廊与基座。图中遗迹属于雅典娜圣域。"],
    "3:CA1585": ["delphi_aigeus_themis","对照德尔斐神谕问神饮杯，呼应超时间流神谕者观察研究。"],
    "3:CA1586": ["omphalos_whole","对照德尔斐阿波罗神庙内堂的翁法洛斯圣石。"],
    "3:CA1587": ["pythia_oracle_collier","对照德尔斐神谕女祭司传统，呼应预言制造厂活体研究线。"],
    "3:CA1588": ["harpy_monument_xanthos","对照古典鹰身女妖浮雕意象，对应伊卡洛斯鹰身妖观察研究。"],
    "3:CA1589": ["darwin_origin_1859","对应设施“达尔文军械库”的命名。"],
    "3:CA1590": ["lamarck_zoologie_1809","对应设施“拉马克熔炉”的命名。"],
    "3:CB1674": ["delphi_temple_apollo","比较圆庙的柱廊与基座。图中遗迹属于雅典娜圣域。"],
    "3:CC1558": ["pharos_alexandria","对照亚历山大港法罗斯灯塔复原图。"],
    "3:CD1257": ["icarus_diamantini","对照迪亚曼蒂尼《伊卡洛斯的坠落》，呼应剧情卡“伊卡洛斯的恳求”。"],
    "3:CF1269": ["cadmus_dragon_spartoi","对照戈尔齐乌斯《变形记》版画中卡德摩斯拔牙播撒、武装地生人斯巴托伊破土而出的典故，呼应跨卷计数卡《播种》。"],
    "3:CG1273": ["shakespeare_folio","对照莎士比亚作品的早期印本，并非引文本页。"],
    "3:CI1310": ["pompeii_street","以凝固瞬间的庞贝古街对照时间锋意象。"],
    "3:CI1311": ["pompeii_street","以保存下来的庞贝街景对照“时间冻结”的意象。"],
    "3:CJ1431": ["sirens_waterhouse"],
    "3:CJ1435": ["sirens_odysseus_vase"],
    "3:CJ1516": ["katar_push_dagger","对照印度双框式卡塔尔拳刃构型。"],
    "3:CJ1527": ["icarus_diamantini","对照《伊卡洛斯的坠落》中的凌空飞行意象，呼应“伊卡洛斯之运”。"],
    "3:CJ1528": ["icarus_ship","对照武装帆船上空坠海的伊卡洛斯画作，呼应“伊卡洛斯之坠”。"],
    "3:CJ9993": ["sword_of_damocles","对照悬于王座之上的“达摩克利斯之剑”。"],
    "3:CP1321": ["pandora_waterhouse","对照潘多拉启匣神话，呼应副题“无法满足的秘密”。"],
    "3:CP1322": ["nyx_selene","对应副题“倪克斯的帷幕”中的黑夜女神。"],
    "3:CP1324": ["pandora_waterhouse","对照潘多拉魔盒底留存的希望（Elpis）传统。"],
    "3:CP1325": ["antikythera_mechanism","对照古希腊安提基特拉青铜齿轮计算装置。"],
    "3:CR1712": ["harpy_monument_xanthos","对照鹰身女妖顶级掠食者意象。"],
    "3:CR1713": ["harpy_monument_xanthos","对照鹰身女妖利爪意象。"],
    "3:CS1732": ["harpy_monument_xanthos","对照鹰身女妖羽翼螺旋形态。"],
    "3:CU1678": ["harpy_monument_xanthos","对照大英博物馆藏克桑托斯“鹰身女妖墓”浮雕中的展翅鸟身女灵意象。"],
    "3:CX1679": ["harpy_monument_xanthos","对照鹰身女妖羽翼形态演变意象。"],
    "3:CX1681": ["harpy_monument_xanthos","对照鹰身女妖羽翼掠食意象，对应伊卡洛斯鹰身妖掠食形态。"],
    "3:HARPY-TR6+": ["harpy_monument_xanthos","对照鹰身女妖猛禽掠食意象。"],
    "3:HYPERTIME_ORACLE": ["pythia_oracle_collier","对照德尔斐神谕女祭司皮提亚的预言神格意象。"],
    "3:TRAUMA-C3": ["charon_lekythos","对照雅典白底葬礼油瓶上的冥河渡夫卡戎，呼应“死亡标记 / 生死关头”与渡冥银币传统。"],
    "4:DA2172": ["persian_djinn_miniature","对照波斯《先知传》细密画中的镇尼（Djinn）传统，呼应灯神资金储备。"],
    "4:DA2178": ["persian_djinn_miniature","对照波斯细密画中的镇尼形象，呼应半灯神观察研究。"],
    "4:DA2179": ["persian_djinn_miniature","对照波斯细密画中的镇尼形象，呼应半灯神解剖研究。"],
    "4:DA2180": ["persian_djinn_miniature","对照波斯细密画中的镇尼形象，呼应半灯神活体研究。"],
    "4:DA2191": ["gastraphetes_kotsanas","腹弩复原品展示了弩臂、箭槽和上弦装置。它靠弓臂蓄力，与扭力弩炮的动力结构不同。"],
    "4:DJ2374": ["zahhak_shahnameh","达哈卡之名可对读《列王纪》的扎哈克。细密画讲的是求医情节，不能据此复原外袍形制。"],
    "4:DC2092": ["bruegel_tower_of_babel","勃鲁盖尔把城镇压缩在塔脚。对比屋顶、城墙与塔层的尺度，便能体会地平线上高塔带来的压迫感。"],
    "4:DC2575": ["bruegel_tower_of_babel","沿外墙的坡道逐层往上看：塔尖还开着缺口，攀登似乎永远没有终点。"],
    "4:DA2200": ["daric_archer","对照阿契美尼德波斯大流克金币，呼应帝国货币化机制。"],
    "4:DA2204": ["cuneiform_tablet"],
    "4:DB2114": ["polyphemus_eleusis"],
    "4:DC2103": ["babylon_contract","右为财产分割契约，左为保护契约的泥封外壳。可以对照古巴比伦人记录交易的方式。"],
    "4:DC2104": ["ur_board"],
    "4:DC2105": ["vitruvian_man"],
    "4:DC2107": ["pandora_pithos_vase","对照米诺斯巨型储藏陶瓮（Pithos）实物，呼应赫西俄德原典“潘多拉之瓶”非方盒之本义。"],
    "4:DD2081": ["great_game_cartoon","对照 1878 年“大博弈”漫画与“帝国坟场”历史语境。"],
    "4:DE2084": ["pandora_pithos_vase","对照古典巨型陶瓮（Pithos）意象，呼应末日卡“潘多拉之瓶”。"],
    "4:DG2060": ["scheherazade_1001_nights","对照《一千零一夜》说书人山鲁佐德的延命叙事传统。"],
    "4:DH2062": ["alexandria_map","希帕提娅生活的城市及周边水系。"],
    "4:DJ2269": ["persepolis_bull_capital"],
    "4:DJ2328": ["ishtar_gate_babylon","尼布甲尼撒二世时期的巴比伦城门。"],
    "4:DJ2359": ["ur_golden_lyre","古代近东的里拉琴，注意琴身前方的牛首。"],
    "4:DJ9992": ["doomsday_clock_dial","对照《原子科学家公报》象征全球灾难倒计时的“末日时钟”。"],
    "4:DQ2051": ["trinitite_glass","1945 年“三位一体”核试验熔融沙漠石英而成的淡绿色核玻璃标本。"],
    "4:DU2434": ["persian_djinn_miniature","对照波斯细密画中的众镇尼（迪夫）形象，呼应四臂神灯原初骇物“半灯神”。"],
    "4:DZ2581": ["persian_djinn_miniature","对照波斯细密画中的镇尼伟力意象，呼应半灯神全局愿望“化沙为硅”。"],
    "4:DZ2582": ["persian_djinn_miniature","对照波斯细密画中的镇尼伟力意象，呼应半灯神全局愿望“化沙为海”。"],
    "4:ZJ2573": ["athena_parthenos","对照古典雅典娜埃癸斯神盾造型。"],
    "4:ZJ2997": ["sword_of_damocles","对照西塞罗所记“达摩克利斯之剑”王权悬剑寓言。"],
    "4:ZJ2998": ["atlantis_kircher_map","基歇尔笔下的亚特兰蒂斯。"],
    "4:ZJ2999": ["poseidon_artemision","可把神像张开的双臂想象成投掷三叉戟的动作。投掷物已经遗失，神像也可能表现宙斯。"],
    "4:阵营卡#亚里士多德党": ["school_of_athens","对照拉斐尔《雅典学院》中的亚里士多德及其学派形象。"],
    "5:Argo-01": ["kintsugi_cup"],
    "5:EA2732": ["delos_chart","对照提洛斯与基克拉泽斯历史海图，呼应基克拉泽斯保护国群岛疆域。"],
    "5:EA2751": ["kintsugi_cup"],
    "5:EA2752": ["carmagnolle_diving_suit","对照早期重型潜水服的供氧与耐压结构。"],
    "5:EA2763": ["argo_building_relief","对照大英博物馆藏坎帕纳陶土浮雕《建造阿尔戈号》，对应船体与船员重建。"],
    "5:EA2777": ["bathysphere_1930","对照 1934 年人类首次百米级深海球载人下潜，呼应科技卡“进阶下潜”。"],
    "5:EA2778": ["bathysphere_1930","对照 1934 年深海球狭小耐压舱起吊现场，呼应科技卡“狭窄空间导航”。"],
    "5:EA2779": ["bathysphere_1930","对照 1934 年深海球创纪录深潜，呼应科技卡“超级下潜”。"],
    "5:EA2787": ["eleusis_relief","对照厄琉息斯大地母神浮雕传统。"],
    "5:EA2788": ["theatre_masks"],
    "5:EB2679": ["delos_chart","对照基克拉泽斯海域历史海图，呼应保护国舰队巡弋航线。"],
    "5:EB2689": ["black_smoker_vent"],
    "5:EB2706": ["hippodamus_miletus_plan","对照米利都正交网格规划平面图，呼应“未完工的生态城”。"],
    "5:EC3204": ["phaistos_disc","对照文字沿螺旋排列的形式，不作为释读依据。"],
    "5:EC3205": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3206": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3207": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3208": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3209": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:EC3210": ["delos_chart","这组地图碎片共用一幅历史海图，供对照岛屿方位。"],
    "5:ED2662": ["monolith_2001","对照库布里克《2001：太空漫游》黑色石碑意象。"],
    "5:EI2604": ["hippodamus_miletus_plan","对照古希腊米利都希波达莫斯式正交网格规划平面图，呼应“生态城（3×3 地形卡）”的理性几何城邦构型。"],
    "5:EI2607": ["bathysphere_1930","对照 1934 年比布与巴顿“深海球”耐压舱深潜实景，呼应高压绝域地形卡“海沟”。"],
    "5:EJ2391": ["oxygen_destroyer_prop","1954 年《哥斯拉》水中氧气破坏装置实拍道具，对照重剑护笼内的剖分球体与压力表。"],
    "5:EJ2848": ["carmagnolle_diving_suit","对照早期重型潜水服的耐压结构。"],
    "5:EJ2886": ["black_smoker_vent"],
    "5:EJ2902": ["carmagnolle_diving_suit"],
    "5:EJ2968": ["theatre_masks","对照古典戏剧面具的夸张表情。"],
    "5:EJ2976": ["jabberwock_tenniel","对照刘易斯·卡罗尔《炸脖龙》中斩杀怪兽的“斩脖利剑（Vorpal Blade）”。"],
    "5:EJ2946": ["black_smoker_vent","深海热液喷口上方，富含微粒的热液形成一股黑色羽流。此图用来理解武器所借用的自然现象。"],
    "5:EJ2979": ["urumi_whip_sword","斯里兰卡柔剑的演示可帮助理解柔刃在挥动时的轨迹，不能用来认定武器的产地。"],
    "5:EJ2990": ["pharos_alexandria","对照亚历山大港法罗斯灯塔，呼应深渊光学灯塔意象。"],
    "5:EQ2638": ["carmagnolle_diving_suit","对照早期重型常压潜水服，呼应副题“最终下潜”。"],
    "5:EQ2639": ["oxygen_destroyer_prop","对应副标题“氧气摧毁者”，源自 1954 年《哥斯拉》芹泽博士装置。"],
    "5:EU3144": ["ouroboros_chrysopoeia","对照炼金术手稿中的衔尾蛇与“万物归一”铭文，呼应泰坦 X 的时空闭环。"]
  };
  // Suppress only the specific weak pairing, not a future replacement image.
  const excluded = {
    "atlas_farnese": ["1:AJ0199","2:BJ0891","2:BB1231","2:BB1232","3:CB1675","5:EJ2840","5:EJ2974"],
    "hesiod_theogony_ms": ["3:CB1671"],
    "trireme_lenormant": ["1:AJ0171","1:AJ0175","1:AJ0177","1:AJ0179","1:AJ0181","1:AJ0185","1:AJ0187","1:AJ0189","1:AJ0191","1:AJ0193","1:AJ0195"],
    "pergamon_gigantomachy": ["1:AJ0215","1:AJ0217","1:AJ0219","1:AJ0222","1:AJ0224","1:AJ0228","1:AJ0230","1:AJ0241","1:AJ0257"],
    "minotaur_theseus_vase": ["1:AJ0237","1:AJ0239","1:AJ0243","1:AJ0249","1:AJ0251","1:AJ0260"],
    "hermes_statue": ["1:AJ0273","1:AJ0274","2:BJ0965","3:CJ1476"],
    "sparta_leonidas_statue": ["2:BA1023","2:BA1024","2:BA1029","2:BA1036","2:BA1039","2:BA1042","2:BA1044","2:BA1045","2:BB1229 / BB1230","2:BC1192","2:BC1193","2:BC1200","2:BC1201","2:BC1202","2:BM0678–0690","2:拉科尼亚阵营（含 C2.5）","4:DA2199","5:C5-TITAN-04"],
    "cyclops_polyphemus_vase": ["2:BJ0849","2:BJ0851","2:BJ0904","2:BJ0921","2:BJ0923","2:BJ0927","2:BJ0940","2:BJ0941","2:BC1191","2:BD0634","2:泰坦（BA0998 解锁）"],
    "greek_tragedy_masks": ["2:BJ0942","2:BJ0943","2:BJ0954","2:BJ0955","2:BJ0956","2:BJ0957","2:BJ0958","2:BJ0959","3:CJ1502","3:CJ1503","4:DJ2361","4:DJ2362","4:DJ2363","4:DJ2366","4:DJ2367","4:DJ2368","4:DJ2369","4:DJ2382","4:DJ2383","4:DJ2384","4:ZJ3000","5:EJ2966","5:EJ2972","5:EJ2975","5:EJ2977","1:C1-TITAN-SKYSEER"],
    "mycenae_lion_gate": ["3:CJ1535"],
    "nietzsche_portrait": ["3:CJ1389","3:CJ1391","3:CJ1393","3:CJ1397","3:CJ1399","3:CJ1401","3:CJ1403","3:CJ1405","3:CJ1407"],
    "delphi_temple_apollo": ["3:CJ1421","3:CJ1429","3:CJ1433","3:CJ1439","3:CB1650","3:CB1651","3:CB1658","3:CC1557","3:CW1547"],
    "helios_chariot": ["3:CJ1447","3:CJ1448","3:CJ1481","3:CJ1482","3:CJ1483","3:CJ1485","3:CJ1505","3:CJ1518","3:CJ1519","3:CJ1521","3:CJ1523","3:CJ1525"],
    "daedalus_icarus": ["3:CJ1458","3:CJ1460","3:CJ1462","3:CJ1506","3:CJ1508","3:CJ1510","3:CJ1512","3:CJ1514","3:CJ1517","3:CC1561","4:DJ2231"],
    "midas_poussin": ["3:CJ1539","4:DJ2276","4:DJ2286","4:DJ2290","4:DJ2339","4:DJ2370"],
    "hanging_gardens_babylon": ["4:DJ2280","4:DJ2282","4:DJ2284","4:DJ2304","4:DJ2306","4:DJ2308","4:DJ2315","4:DJ2317","4:DJ2321","4:DJ2355"],
    "ishtar_gate_babylon": ["4:DJ2325","4:DJ2327","4:DJ2337","4:DJ2341","4:DJ2356","4:DJ2380"],
    "persepolis_ruins": ["4:DA2173","4:DJ2329","4:DJ2330","4:帝国阶层"],
    "pandora_waterhouse": ["4:DJ2335","4:DJ2336","4:DJ2345","4:DJ2353","5:EJ2961"],
    "manticore_bestiary": ["4:DJ2338","4:DJ2358","4:DJ2360","4:DJ2371","4:DJ2372","4:DJ2373"],
    "faravahar_ahura_mazda": ["4:DH2064"],
    "bruegel_tower_of_babel": ["4:DJ2351","5:EJ2795","5:EJ2797","5:EJ2799","5:EJ2801","5:EJ2803","5:EJ2806","5:EJ2807","5:EJ2809","5:EJ2817","5:EJ2821","5:EJ2823","5:EJ2835","5:EJ2978","5:EJ2980"],
    "medusa_caravaggio": ["5:EJ2791","5:EJ2842","5:EJ2844","5:EJ2866","5:EJ2948","5:EJ2950","5:EJ2952","5:EJ2969","5:EJ2970"],
    "atlantis_kircher_map": ["5:EA2734","5:EA2735","5:EA2736","5:EA2766","5:EA2782","5:EA2784","5:EB2681","5:EB2692","5:EB2693","5:EB2697","5:EB2698","5:EB2699","5:EB2701","5:EB2704","5:EB2705","5:EB2710","5:EJ2846","5:EJ2850","5:EJ2876","5:EJ2878","5:EJ2880","5:EJ2892","5:EJ2894","5:EJ2896","5:EJ2898","5:EJ2916","5:EJ2932","5:EJ2934","5:EJ2936"],
    "delos_terrace_lions": ["5:EJ2920","5:EJ2924","1:C1-SP-BLACKBEAK"],
    "jason_golden_fleece": ["5:EJ2981","5:EJ2991"],
    "moirai_fates": ["5:EA2733","5:EJ2908","5:EJ2910","5:EJ2912"],
    "nemesis_durer": ["5:EB2675","5:EB2718","5:EJ2986"]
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
    const namedKey=k.nameCn?key+'#'+k.nameCn:'';
    const override=(namedKey&&cards[namedKey])||cards[key];
    const legacy=k.imageId||k.img?.split('/').pop().split('.')[0];
    if(!override&&(!legacy||excluded[legacy]?.includes(key)))return [];
    const [id,context]=override||[legacy];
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
