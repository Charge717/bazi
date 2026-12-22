(function (global) {
  'use strict';

  const Astronomy = (typeof module !== 'undefined' && module.exports)
    ? require('./astronomy.js')
    : global.BaziAstronomy;
  const BirthTime = (typeof module !== 'undefined' && module.exports)
    ? require('./birth-time.js')
    : global.BaziBirthTime;

  const RULES_VERSION = '2.0.0';
  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const ANIMALS = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];

  const ELEMENT_LIST = ['木', '火', '土', '金', '水'];
  const ELEMENT_CSS_KEY = {
    木: 'wood',
    火: 'fire',
    土: 'earth',
    金: 'metal',
    水: 'water'
  };

  const STEM_ELEMENTS = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水'];
  const BRANCH_ELEMENTS = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水'];

  // Hidden stems ordered 本氣 → 中氣 → 餘氣 (stem indices)
  const HIDDEN_STEMS = [
    [9],          // 子: 癸
    [5, 9, 7],    // 丑: 己 癸 辛
    [0, 2, 4],    // 寅: 甲 丙 戊
    [1],          // 卯: 乙
    [4, 1, 9],    // 辰: 戊 乙 癸
    [2, 6, 4],    // 巳: 丙 庚 戊
    [3, 5],       // 午: 丁 己
    [5, 3, 1],    // 未: 己 丁 乙
    [6, 8, 4],    // 申: 庚 壬 戊
    [7],          // 酉: 辛
    [4, 7, 3],    // 戌: 戊 辛 丁
    [8, 0]        // 亥: 壬 甲
  ];

  // Weights for 藏干 inside a branch (本氣 / 中氣 / 餘氣)
  const HIDDEN_WEIGHTS = {
    1: [1.0],
    2: [0.7, 0.3],
    3: [0.6, 0.25, 0.15]
  };

  const NAYIN_30 = [
    '海中金', '爐中火', '大林木', '路旁土', '劍鋒金',
    '山頭火', '澗下水', '城頭土', '白蠟金', '楊柳木',
    '泉中水', '屋上土', '霹靂火', '松柏木', '長流水',
    '沙中金', '山下火', '平地木', '壁上土', '金箔金',
    '覆燈火', '天河水', '大驛土', '釵釧金', '桑柘木',
    '大溪水', '沙中土', '天上火', '石榴木', '大海水'
  ];

  const CHANGSHENG_NAMES = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絕', '胎', '養'];
  // 火土同宮, 陽順陰逆: 甲亥順, 乙午逆, 丙戊寅順, 丁己酉逆, 庚巳順, 辛子逆, 壬申順, 癸卯逆
  const CHANGSHENG_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];

  const TEN_GOD_NAMES = [
    { full: '比肩', short: '比' },
    { full: '劫財', short: '劫' },
    { full: '食神', short: '食' },
    { full: '傷官', short: '傷' },
    { full: '偏財', short: '才' },
    { full: '正財', short: '財' },
    { full: '七殺', short: '殺' },
    { full: '正官', short: '官' },
    { full: '偏印', short: '梟' },
    { full: '正印', short: '印' }
  ];

  // Hour branch time windows (local 24-hour clock)
  const HOUR_RANGES = [
    '23:00–00:59', '01:00–02:59', '03:00–04:59', '05:00–06:59',
    '07:00–08:59', '09:00–10:59', '11:00–12:59', '13:00–14:59',
    '15:00–16:59', '17:00–18:59', '19:00–20:59', '21:00–22:59'
  ];

  const TIMEZONES = [
    { id: 'UTC+8', label: 'UTC+8 台北／香港／北京／新加坡', offset: 480 },
    { id: 'UTC+9', label: 'UTC+9 東京／首爾', offset: 540 },
    { id: 'UTC+9:30', label: 'UTC+9:30 阿德萊德／達爾文', offset: 570 },
    { id: 'UTC+10', label: 'UTC+10 雪梨／墨爾本', offset: 600 },
    { id: 'UTC+11', label: 'UTC+11 所羅門群島', offset: 660 },
    { id: 'UTC+12', label: 'UTC+12 奧克蘭／斐濟', offset: 720 },
    { id: 'UTC+13', label: 'UTC+13 薩摩亞／湯加', offset: 780 },
    { id: 'UTC+14', label: 'UTC+14 基里巴斯', offset: 840 },
    { id: 'UTC+7', label: 'UTC+7 曼谷／雅加達／胡志明市', offset: 420 },
    { id: 'UTC+6:30', label: 'UTC+6:30 仰光', offset: 390 },
    { id: 'UTC+6', label: 'UTC+6 達卡／阿拉木圖', offset: 360 },
    { id: 'UTC+5:30', label: 'UTC+5:30 印度／斯里蘭卡', offset: 330 },
    { id: 'UTC+5', label: 'UTC+5 伊斯蘭馬巴德／塔什干', offset: 300 },
    { id: 'UTC+4', label: 'UTC+4 杜拜／阿布達比', offset: 240 },
    { id: 'UTC+3:30', label: 'UTC+3:30 德黑蘭', offset: 210 },
    { id: 'UTC+3', label: 'UTC+3 莫斯科／伊斯坦堡／利雅德', offset: 180 },
    { id: 'UTC+2', label: 'UTC+2 開羅／雅典／約翰尼斯堡', offset: 120 },
    { id: 'UTC+1', label: 'UTC+1 巴黎／柏林／羅馬／蘇黎世', offset: 60 },
    { id: 'UTC+0', label: 'UTC+0 倫敦／都柏林／里斯本', offset: 0 },
    { id: 'UTC-1', label: 'UTC-1 亞速群島', offset: -60 },
    { id: 'UTC-2', label: 'UTC-2 南喬治亞', offset: -120 },
    { id: 'UTC-3', label: 'UTC-3 聖保羅／布宜諾斯艾利斯', offset: -180 },
    { id: 'UTC-3:30', label: 'UTC-3:30 紐芬蘭', offset: -210 },
    { id: 'UTC-4', label: 'UTC-4 聖地牙哥／哈利法克斯', offset: -240 },
    { id: 'UTC-5', label: 'UTC-5 紐約／多倫多／波士頓', offset: -300 },
    { id: 'UTC-6', label: 'UTC-6 芝加哥／墨西哥城', offset: -360 },
    { id: 'UTC-7', label: 'UTC-7 丹佛／鳳凰城', offset: -420 },
    { id: 'UTC-8', label: 'UTC-8 洛杉磯／舊金山／溫哥華', offset: -480 },
    { id: 'UTC-9', label: 'UTC-9 安克拉治', offset: -540 },
    { id: 'UTC-10', label: 'UTC-10 檀香山', offset: -600 },
    { id: 'UTC-11', label: 'UTC-11 中途島', offset: -660 },
    { id: 'UTC-12', label: 'UTC-12 貝克島', offset: -720 }
  ];

  // Classic 10-stem x 12-month-branch order for 旺相休囚死
  // Element indices: 0 木, 1 火, 2 土, 3 金, 4 水
  const ELEMENT_IDX = { 木: 0, 火: 1, 土: 2, 金: 3, 水: 4 };
  const SEASON_WANG_ELEMENT = [
    4, // 子: 水旺
    2, // 丑: 土旺
    0, // 寅: 木旺
    0, // 卯: 木旺
    2, // 辰: 土旺
    1, // 巳: 火旺
    1, // 午: 火旺
    2, // 未: 土旺
    3, // 申: 金旺
    3, // 酉: 金旺
    2, // 戌: 土旺
    4  // 亥: 水旺
  ];

  // Five-element generation cycle: 木(0)->火(1)->土(2)->金(3)->水(4)->木(0)
  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function getGzIndex(stemIdx, branchIdx) {
    if (mod(stemIdx, 2) !== mod(branchIdx, 2)) return -1;
    // Solve x ≡ stemIdx (mod 10), x ≡ branchIdx (mod 12)
    return mod(6 * stemIdx - 5 * branchIdx, 60);
  }

  function getGzByIndex(idx) {
    const i = mod(idx, 60);
    return { stemIdx: i % 10, branchIdx: i % 12 };
  }

  function getNayin(stemIdx, branchIdx) {
    const gz = getGzIndex(stemIdx, branchIdx);
    if (gz < 0) return '';
    return NAYIN_30[Math.floor(gz / 2)];
  }

  function getChangSheng(stemIdx, branchIdx) {
    const start = CHANGSHENG_START[stemIdx];
    const isYang = stemIdx % 2 === 0;
    const offset = isYang ? mod(branchIdx - start, 12) : mod(start - branchIdx, 12);
    return CHANGSHENG_NAMES[offset];
  }

  function getTenGod(dmStemIdx, targetStemIdx) {
    const dmEl = Math.floor(dmStemIdx / 2);
    const tEl = Math.floor(targetStemIdx / 2);
    const rel = mod(tEl - dmEl, 5); // 0 同我, 1 我生, 2 我剋, 3 剋我, 4 生我
    const samePol = (dmStemIdx % 2) === (targetStemIdx % 2);
    const idx = rel * 2 + (samePol ? 0 : 1);
    return TEN_GOD_NAMES[idx];
  }

  function getKongWang(stemIdx, branchIdx) {
    const xunStart = mod(branchIdx - stemIdx, 12);
    const b1 = mod(xunStart - 2, 12);
    const b2 = mod(xunStart - 1, 12);
    return {
      indices: [b1, b2],
      text: `${BRANCHES[b1]}${BRANCHES[b2]}`
    };
  }

  function getTimezoneInfo(offsetMinutes) {
    const found = TIMEZONES.find((t) => t.offset === offsetMinutes);
    if (found) return found;
    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absSeconds = Math.round(Math.abs(offsetMinutes) * 60);
    const h = Math.floor(absSeconds / 3600);
    const m = Math.floor(absSeconds / 60) % 60;
    const s = absSeconds % 60;
    const id = `UTC${sign}${h}${m || s ? ':' + String(m).padStart(2, '0') : ''}${s ? ':' + String(s).padStart(2, '0') : ''}`;
    return { id, label: id, offset: offsetMinutes };
  }

  function get12JieTimeline(baziYear) {
    // Starts at 立春(baziYear) through 小寒(baziYear+1), ending at 立春(baziYear+1)
    const t0 = Astronomy.getSolarTermsForYear(baziYear);
    const t1 = Astronomy.getSolarTermsForYear(baziYear + 1);
    const list = [];
    // indices 2,4,6,8,10,12,14,16,18,20,22 in t0 (11 Jie: 立春..大雪)
    for (let i = 2; i <= 22; i += 2) {
      list.push(t0[i]);
    }
    // 小寒(baziYear+1) = t1[0]
    list.push(t1[0]);
    // 立春(baziYear+1) = t1[2] (closing boundary)
    list.push(t1[2]);
    return list;
  }

  function getAdjacentJie(birthUTC, approxYear) {
    const pool = []
      .concat(Astronomy.getSolarTermsForYear(approxYear - 1).filter((t) => t.isJie))
      .concat(Astronomy.getSolarTermsForYear(approxYear).filter((t) => t.isJie))
      .concat(Astronomy.getSolarTermsForYear(approxYear + 1).filter((t) => t.isJie))
      .sort((a, b) => a.utcMs - b.utcMs);

    let prev = pool[0];
    let next = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i++) {
      if (pool[i].utcMs <= birthUTC) {
        prev = pool[i];
      } else {
        next = pool[i];
        break;
      }
    }
    return { prevJie: prev, nextJie: next };
  }

  function buildPillarObject(role, label, stemIdx, branchIdx, dmStemIdx, gender, dayKongWangIndices) {
    const hiddenIndices = HIDDEN_STEMS[branchIdx];
    const hidden = hiddenIndices.map((hsIdx) => {
      const tg = getTenGod(dmStemIdx, hsIdx);
      return {
        stemIdx: hsIdx,
        stem: STEMS[hsIdx],
        element: STEM_ELEMENTS[hsIdx],
        tenGodFull: tg.full,
        tenGodShort: tg.short
      };
    });

    const isDay = role === 'day';
    const stemTG = isDay
      ? { full: gender === 'female' ? '元女' : '元男', short: '元' }
      : getTenGod(dmStemIdx, stemIdx);

    const kw = getKongWang(stemIdx, branchIdx);
    return {
      role,
      label,
      stemIdx,
      branchIdx,
      stem: STEMS[stemIdx],
      branch: BRANCHES[branchIdx],
      gz: `${STEMS[stemIdx]}${BRANCHES[branchIdx]}`,
      gzIdx: getGzIndex(stemIdx, branchIdx),
      stemElement: STEM_ELEMENTS[stemIdx],
      branchElement: BRANCH_ELEMENTS[branchIdx],
      mainStar: stemTG.full,
      mainStarShort: stemTG.short,
      hidden,
      nayin: getNayin(stemIdx, branchIdx),
      xingYun: getChangSheng(dmStemIdx, branchIdx),
      ziZuo: getChangSheng(stemIdx, branchIdx),
      kongWang: kw.text,
      kongWangIndices: kw.indices,
      isKongWang: Array.isArray(dayKongWangIndices) && dayKongWangIndices.indexOf(branchIdx) >= 0,
      shensha: []
    };
  }

  // Non-fear-mongering traditional Shensha table
  const TIANYI_MAP = [
    [1, 7], // 甲 丑未
    [0, 8], // 乙 子申
    [11, 9], // 丙 亥酉
    [11, 9], // 丁 亥酉
    [1, 7], // 戊 丑未
    [0, 8], // 己 子申
    [1, 7], // 庚 丑未
    [6, 2], // 辛 午寅
    [3, 5], // 壬 卯巳
    [3, 5]  // 癸 卯巳
  ];
  const TAIJI_MAP = [
    [0, 6], [0, 6], [3, 9], [3, 9], [4, 10, 1, 7], [4, 10, 1, 7],
    [2, 11], [2, 11], [5, 8], [5, 8]
  ];
  const WENCHANG_MAP = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3]; // 甲巳乙午丙戊申丁己酉庚亥辛子壬寅癸卯
  const GUOYIN_MAP = [10, 11, 1, 2, 1, 2, 4, 5, 7, 8];
  const FUXING_MAP = [[2, 0], [1, 3], [2, 0], [11], [8], [7], [6], [5], [4], [1, 3]];
  const LUSHEN_MAP = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const YANGREN_MAP = { 0: 3, 2: 6, 4: 6, 6: 9, 8: 0 }; // 五陽刃
  const JINYU_MAP = [4, 5, 7, 8, 7, 8, 10, 11, 1, 2];
  const TIANCHU_MAP = [5, 6, 5, 6, 8, 9, 11, 0, 2, 3];
  const HONGYAN_MAP = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];
  const KUIGANG_GZ = new Set([getGzIndex(4, 10), getGzIndex(6, 4), getGzIndex(6, 10), getGzIndex(8, 4)]);
  const XUETANG_MAP = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  const CIGUAN_MAP = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  // 月支起天德 (returns { stem?: idx, branch?: idx })
  const TIANDE_BY_MONTH = [
    { branch: 5 },   // 子: 巳
    { stem: 6 },     // 丑: 庚
    { stem: 3 },     // 寅: 丁
    { branch: 8 },   // 卯: 申
    { stem: 8 },     // 辰: 壬
    { stem: 7 },     // 巳: 辛
    { branch: 11 },  // 午: 亥
    { stem: 0 },     // 未: 甲
    { stem: 9 },     // 申: 癸
    { branch: 2 },   // 酉: 寅
    { stem: 2 },     // 戌: 丙
    { stem: 1 }      // 亥: 乙
  ];
  // 月支起月德 (stem index)
  const YUEDE_BY_MONTH = [8, 6, 2, 0, 8, 6, 2, 0, 8, 6, 2, 0];
  // 三合局: 申子辰->0, 亥卯未->1, 寅午戌->2, 巳酉丑->3
  function sanheGroup(b) {
    if (b === 8 || b === 0 || b === 4) return 0; // 水局
    if (b === 11 || b === 3 || b === 7) return 1; // 木局
    if (b === 2 || b === 6 || b === 10) return 2; // 火局
    return 3; // 巳酉丑 金局
  }
  const JIANGXING_BY_GROUP = [0, 3, 6, 9];
  const HUAGAI_BY_GROUP = [4, 7, 10, 1];
  const YIMA_BY_GROUP = [2, 5, 8, 11];
  const TAOHUA_BY_GROUP = [9, 0, 3, 6];
  const JIESHA_BY_GROUP = [5, 8, 11, 2];
  const WANGSHEN_BY_GROUP = [11, 2, 5, 8];
  const HONGLUAN_MAP = [3, 2, 1, 0, 11, 10, 9, 8, 7, 6, 5, 4]; // 年支起紅鸞
  const TIANXI_MAP = HONGLUAN_MAP.map((b) => mod(b + 6, 12));

  function computeShenshaForPillars(pillars, refPillars) {
    // refPillars: { year, month, day }
    const yS = refPillars.year.stemIdx;
    const yB = refPillars.year.branchIdx;
    const mB = refPillars.month.branchIdx;
    const dS = refPillars.day.stemIdx;
    const dB = refPillars.day.branchIdx;

    const yGrp = sanheGroup(yB);
    const dGrp = sanheGroup(dB);
    const td = TIANDE_BY_MONTH[mB];
    const ydStem = YUEDE_BY_MONTH[mB];

    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      if (!p) continue;
      const b = p.branchIdx;
      const s = p.stemIdx;
      const stars = [];
      const add = (name) => {
        if (stars.indexOf(name) < 0) stars.push(name);
      };

      if (TIANYI_MAP[dS].includes(b) || TIANYI_MAP[yS].includes(b)) add('天乙貴人');
      if (TAIJI_MAP[dS].includes(b) || TAIJI_MAP[yS].includes(b)) add('太極貴人');
      if (WENCHANG_MAP[dS] === b || WENCHANG_MAP[yS] === b) add('文昌貴人');
      if (GUOYIN_MAP[dS] === b || GUOYIN_MAP[yS] === b) add('國印貴人');
      if ((td.stem !== undefined && s === td.stem) || (td.branch !== undefined && b === td.branch)) add('天德貴人');
      if (s === ydStem) add('月德貴人');
      if (FUXING_MAP[dS].includes(b) || FUXING_MAP[yS].includes(b)) add('福星貴人');
      if (XUETANG_MAP[dS] === b || XUETANG_MAP[yS] === b) add('學堂');
      if (CIGUAN_MAP[dS] === b || CIGUAN_MAP[yS] === b) add('詞館');
      if (LUSHEN_MAP[dS] === b) add('祿神');
      if (YANGREN_MAP[dS] !== undefined && YANGREN_MAP[dS] === b) add('羊刃');
      if (JINYU_MAP[dS] === b) add('金輿');
      if (JIANGXING_BY_GROUP[yGrp] === b || JIANGXING_BY_GROUP[dGrp] === b) add('將星');
      if (HUAGAI_BY_GROUP[yGrp] === b || HUAGAI_BY_GROUP[dGrp] === b) add('華蓋');
      if (YIMA_BY_GROUP[yGrp] === b || YIMA_BY_GROUP[dGrp] === b) add('驛馬');
      if (TAOHUA_BY_GROUP[yGrp] === b || TAOHUA_BY_GROUP[dGrp] === b) add('桃花');
      if (HONGLUAN_MAP[yB] === b) add('紅鸞');
      if (TIANXI_MAP[yB] === b) add('天喜');
      if (HONGYAN_MAP[dS] === b) add('紅豔');
      if (KUIGANG_GZ.has(p.gzIdx)) add('魁罡');
      if (TIANCHU_MAP[dS] === b) add('天廚');
      if (JIESHA_BY_GROUP[yGrp] === b || JIESHA_BY_GROUP[dGrp] === b) add('劫煞');
      if (WANGSHEN_BY_GROUP[yGrp] === b || WANGSHEN_BY_GROUP[dGrp] === b) add('亡神');

      p.shensha = stars;
    }
  }

  // Stem & Branch interactions reusable for 4-pillar and 6-pillar analysis
  const STEM_COMBINE = [
    [0, 5, '甲己合土'],
    [1, 6, '乙庚合金'],
    [2, 7, '丙辛合水'],
    [3, 8, '丁壬合木'],
    [4, 9, '戊癸合火']
  ];
  const STEM_CLASH = [
    [0, 6, '甲庚沖'],
    [1, 7, '乙辛沖'],
    [2, 8, '丙壬沖'],
    [3, 9, '丁癸沖']
  ];
  const BRANCH_LIUHE = [
    [0, 1, '子丑合土'],
    [2, 11, '寅亥合木'],
    [3, 10, '卯戌合火'],
    [4, 9, '辰酉合金'],
    [5, 8, '巳申合水'],
    [6, 7, '午未合火土']
  ];
  const BRANCH_SANHE = [
    { branches: [8, 0, 4], center: 0, full: '申子辰三合水局', half: '半合水局', gong: '拱水局' },
    { branches: [11, 3, 7], center: 3, full: '亥卯未三合木局', half: '半合木局', gong: '拱木局' },
    { branches: [2, 6, 10], center: 6, full: '寅午戌三合火局', half: '半合火局', gong: '拱火局' },
    { branches: [5, 9, 1], center: 9, full: '巳酉丑三合金局', half: '半合金局', gong: '拱金局' }
  ];
  const BRANCH_SANHUI = [
    { branches: [2, 3, 4], text: '寅卯辰三會木局' },
    { branches: [5, 6, 7], text: '巳午未三會火局' },
    { branches: [8, 9, 10], text: '申酉戌三會金局' },
    { branches: [11, 0, 1], text: '亥子丑三會水局' }
  ];
  const BRANCH_LIUCHONG = [
    [0, 6, '子午沖'],
    [1, 7, '丑未沖'],
    [2, 8, '寅申沖'],
    [3, 9, '卯酉沖'],
    [4, 10, '辰戌沖'],
    [5, 11, '巳亥沖']
  ];
  const BRANCH_LIUHAI = [
    [0, 7, '子未害'],
    [1, 6, '丑午害'],
    [2, 5, '寅巳害'],
    [3, 4, '卯辰害'],
    [8, 11, '申亥害'],
    [9, 10, '酉戌害']
  ];
  const SELF_XING = [4, 6, 9, 11]; // 辰午酉亥

  function analyzeInteractions(pillarList) {
    const active = pillarList.filter(Boolean);
    const stemItems = [];
    const branchItems = [];
    const isLuckRole = (role) => role === 'dayun' || role === 'liunian';

    const makeScope = (involved) => involved.some((p) => isLuckRole(p.role)) ? 'luck' : 'natal';

    // Stems pairwise
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const scope = makeScope([a, b]);
        const pairLabel = `${a.label}${b.label}`;

        for (let k = 0; k < STEM_COMBINE.length; k++) {
          const [s1, s2, txt] = STEM_COMBINE[k];
          if ((a.stemIdx === s1 && b.stemIdx === s2) || (a.stemIdx === s2 && b.stemIdx === s1)) {
            stemItems.push({ type: '合', text: txt, detail: `${pairLabel}${txt}`, pillars: [a.label, b.label], scope });
          }
        }
        for (let k = 0; k < STEM_CLASH.length; k++) {
          const [s1, s2, txt] = STEM_CLASH[k];
          if ((a.stemIdx === s1 && b.stemIdx === s2) || (a.stemIdx === s2 && b.stemIdx === s1)) {
            stemItems.push({ type: '沖', text: txt, detail: `${pairLabel}${txt}`, pillars: [a.label, b.label], scope });
          }
        }
      }
    }

    // Branches pairwise: 六合, 六沖, 六害, 自刑, 子卯刑
    const seenSanheHalf = new Set();
    const pairXingSeen = new Set();

    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const scope = makeScope([a, b]);
        const pairLabel = `${a.label}${b.label}`;

        for (let k = 0; k < BRANCH_LIUHE.length; k++) {
          const [b1, b2, txt] = BRANCH_LIUHE[k];
          if ((a.branchIdx === b1 && b.branchIdx === b2) || (a.branchIdx === b2 && b.branchIdx === b1)) {
            branchItems.push({ type: '合', text: txt, detail: `${pairLabel}${txt}`, pillars: [a.label, b.label], scope });
          }
        }
        for (let k = 0; k < BRANCH_LIUCHONG.length; k++) {
          const [b1, b2, txt] = BRANCH_LIUCHONG[k];
          if ((a.branchIdx === b1 && b.branchIdx === b2) || (a.branchIdx === b2 && b.branchIdx === b1)) {
            branchItems.push({ type: '沖', text: txt, detail: `${pairLabel}${txt}`, pillars: [a.label, b.label], scope });
          }
        }
        for (let k = 0; k < BRANCH_LIUHAI.length; k++) {
          const [b1, b2, txt] = BRANCH_LIUHAI[k];
          if ((a.branchIdx === b1 && b.branchIdx === b2) || (a.branchIdx === b2 && b.branchIdx === b1)) {
            branchItems.push({ type: '害', text: txt, detail: `${pairLabel}${txt}`, pillars: [a.label, b.label], scope });
          }
        }
        if ((a.branchIdx === 0 && b.branchIdx === 3) || (a.branchIdx === 3 && b.branchIdx === 0)) {
          branchItems.push({ type: '刑', text: '子卯相刑', detail: `${pairLabel}子卯相刑`, pillars: [a.label, b.label], scope });
        }
        if (a.branchIdx === b.branchIdx && SELF_XING.includes(a.branchIdx)) {
          const br = BRANCHES[a.branchIdx];
          branchItems.push({ type: '刑', text: `${br}${br}自刑`, detail: `${pairLabel}${br}${br}自刑`, pillars: [a.label, b.label], scope });
        }
      }
    }

    // 三合局 / 半合 / 拱局
    for (let k = 0; k < BRANCH_SANHE.length; k++) {
      const sh = BRANCH_SANHE[k];
      const present = sh.branches.map((br) => active.filter((p) => p.branchIdx === br));
      const count = present.filter((arr) => arr.length > 0).length;
      if (count === 3) {
        const involved = present.map((arr) => arr[0]);
        branchItems.push({
          type: '三合',
          text: sh.full,
          detail: `${involved.map((p) => p.label).join('')}${sh.full}`,
          pillars: involved.map((p) => p.label),
          scope: makeScope(involved)
        });
      } else if (count === 2) {
        const twoBranches = sh.branches.filter((br, idx) => present[idx].length > 0);
        const key = twoBranches.slice().sort().join(',');
        if (!seenSanheHalf.has(key)) {
          seenSanheHalf.add(key);
          const involved = [
            active.find((p) => p.branchIdx === twoBranches[0]),
            active.find((p) => p.branchIdx === twoBranches[1])
          ];
          const hasCenter = twoBranches.includes(sh.center);
          const txt = `${BRANCHES[twoBranches[0]]}${BRANCHES[twoBranches[1]]}${hasCenter ? sh.half : sh.gong}`;
          branchItems.push({
            type: '合',
            text: txt,
            detail: `${involved[0].label}${involved[1].label}${txt}`,
            pillars: involved.map((p) => p.label),
            scope: makeScope(involved)
          });
        }
      }
    }

    // 三會局
    for (let k = 0; k < BRANCH_SANHUI.length; k++) {
      const sh = BRANCH_SANHUI[k];
      const present = sh.branches.map((br) => active.filter((p) => p.branchIdx === br));
      if (present.every((arr) => arr.length > 0)) {
        const involved = present.map((arr) => arr[0]);
        branchItems.push({
          type: '三會',
          text: sh.text,
          detail: `${involved.map((p) => p.label).join('')}${sh.text}`,
          pillars: involved.map((p) => p.label),
          scope: makeScope(involved)
        });
      }
    }

    // 寅巳申三刑 & 丑戌未三刑
    const triXingSets = [
      { branches: [2, 5, 8], fullText: '寅巳申三刑', pairMap: { '2,5': '寅巳刑', '5,8': '巳申刑', '2,8': '寅申刑' } },
      { branches: [1, 10, 7], fullText: '丑戌未三刑', pairMap: { '1,10': '丑戌刑', '7,10': '戌未刑', '1,7': '丑未刑' } }
    ];
    for (let k = 0; k < triXingSets.length; k++) {
      const tx = triXingSets[k];
      const present = tx.branches.filter((br) => active.some((p) => p.branchIdx === br));
      if (present.length === 3) {
        const involved = tx.branches.map((br) => active.find((p) => p.branchIdx === br));
        branchItems.push({
          type: '刑',
          text: tx.fullText,
          detail: `${involved.map((p) => p.label).join('')}${tx.fullText}`,
          pillars: involved.map((p) => p.label),
          scope: makeScope(involved)
        });
      } else if (present.length === 2) {
        const key = present.slice().sort((a, b) => a - b).join(',');
        if (!pairXingSeen.has(key) && tx.pairMap[key]) {
          pairXingSeen.add(key);
          const involved = present.map((br) => active.find((p) => p.branchIdx === br));
          const txt = tx.pairMap[key];
          branchItems.push({
            type: '刑',
            text: txt,
            detail: `${involved.map((p) => p.label).join('')}${txt}`,
            pillars: involved.map((p) => p.label),
            scope: makeScope(involved)
          });
        }
      }
    }

    return { stemItems, branchItems };
  }

  function getWangXiang(monthBranchIdx) {
    const wangElIdx = SEASON_WANG_ELEMENT[monthBranchIdx];
    const states = [
      { idx: wangElIdx, state: '旺', desc: '當令最旺' },
      { idx: mod(wangElIdx + 1, 5), state: '相', desc: '得令次旺' },
      { idx: mod(wangElIdx + 4, 5), state: '休', desc: '退氣休養' },
      { idx: mod(wangElIdx + 3, 5), state: '囚', desc: '受制偏弱' },
      { idx: mod(wangElIdx + 2, 5), state: '死', desc: '耗洩最弱' }
    ];
    return states.map((s) => ({
      element: ELEMENT_LIST[s.idx],
      cssKey: ELEMENT_CSS_KEY[ELEMENT_LIST[s.idx]],
      state: s.state,
      desc: s.desc
    }));
  }

  function getLiuYue(liuNianYear, liuNianStemIdx, dmStemIdx, tzOffsetMinutes) {
    const timeline = get12JieTimeline(liuNianYear);
    const firstMonthStem = ((liuNianStemIdx % 5) * 2 + 2) % 10;
    const months = [];
    for (let i = 0; i < 12; i++) {
      const stemIdx = (firstMonthStem + i) % 10;
      const branchIdx = (2 + i) % 12;
      const jie = timeline[i];
      const d = new Date(jie.utcMs + tzOffsetMinutes * 60000);
      const dateStr = `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
      const stemTG = getTenGod(dmStemIdx, stemIdx);
      const branchMainStem = HIDDEN_STEMS[branchIdx][0];
      const branchTG = getTenGod(dmStemIdx, branchMainStem);
      months.push({
        index: i,
        stemIdx,
        branchIdx,
        stem: STEMS[stemIdx],
        branch: BRANCHES[branchIdx],
        gz: `${STEMS[stemIdx]}${BRANCHES[branchIdx]}`,
        stemElement: STEM_ELEMENTS[stemIdx],
        branchElement: BRANCH_ELEMENTS[branchIdx],
        stemTenGodShort: stemTG.short,
        branchTenGodShort: branchTG.short,
        jieName: jie.name,
        jieDateStr: dateStr,
        jieFullStr: Astronomy.formatDateInOffset(jie.utcMs, tzOffsetMinutes, false)
      });
    }
    return months;
  }

  function addCalendarDelta(year, month, day, addYears, addMonths, addDays) {
    const totalMonths = (year * 12 + (month - 1)) + addYears * 12 + addMonths;
    const targetY = Math.floor(totalMonths / 12);
    const targetM = mod(totalMonths, 12) + 1;
    const maxD = Astronomy.daysInGregorianMonth(targetY, targetM);
    const clampedD = Math.min(day, maxD);
    const baseMs = Date.UTC(targetY, targetM - 1, clampedD) + addDays * 86400000;
    const d = new Date(baseMs);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate()
    };
  }

  function calculateLuckCycles(birthInfo, pillars, birthUTC, adjJie, gender, tzOffsetMinutes) {
    const yStem = pillars.year.stemIdx;
    const mGzIdx = pillars.month.gzIdx;
    const dmStem = pillars.day.stemIdx;
    const dayKW = pillars.day.kongWangIndices;
    const hourGzIdx = pillars.hour ? pillars.hour.gzIdx : -1;

    const isForward = gender === 'male' ? (yStem % 2 === 0) : (yStem % 2 === 1);
    const targetJie = isForward ? adjJie.nextJie : adjJie.prevJie;
    const diffMs = Math.abs(targetJie.utcMs - birthUTC);
    const diffDays = diffMs / 86400000;

    // 3 days = 1 year, 1 day = 4 months, 1/4 day (6 hrs) = 1 month = 30 days -> 1 day = 120 luck days
    let startYears = Math.floor(diffDays / 3);
    const remAfterYears = diffDays - startYears * 3;
    let startMonths = Math.floor(remAfterYears * 4);
    const remAfterMonths = remAfterYears - startMonths / 4;
    let startDays = Math.round(remAfterMonths * 120);

    if (startDays >= 30) {
      startMonths += Math.floor(startDays / 30);
      startDays %= 30;
    }
    if (startMonths >= 12) {
      startYears += Math.floor(startMonths / 12);
      startMonths %= 12;
    }

    const startDate = addCalendarDelta(
      birthInfo.year, birthInfo.month, birthInfo.day,
      startYears, startMonths, startDays
    );
    const startAgeNominal = startDate.year - birthInfo.year + 1;

    const dirLabel = isForward ? '順排' : '逆排';
    const jieTimeStr = Astronomy.formatDateInOffset(targetJie.utcMs, tzOffsetMinutes, false);
    const diffDaysStr = diffDays.toFixed(2);
    const summaryText = `出生後 ${startYears} 年 ${startMonths} 個月 ${startDays} 天起運（${dirLabel}，距${isForward ? '後' : '前'}節「${targetJie.name}」${diffDaysStr} 天），約 ${startDate.year} 年 ${startDate.month} 月（虛歲 ${startAgeNominal} 歲）交運。`;

    // XiaoYun (小運): birthYear up to startDate.year - 1 (at least 0 entries if starting right away)
    const xiaoYunYears = [];
    const preYearsCount = Math.max(0, startDate.year - birthInfo.year);
    for (let i = 0; i < preYearsCount; i++) {
      const yr = birthInfo.year + i;
      const age = i + 1;
      const lnGzIdx = mod(yr - 4, 60);
      const lnGz = getGzByIndex(lnGzIdx);
      let xyPillar = null;
      if (hourGzIdx >= 0) {
        const xyGzIdx = mod(hourGzIdx + (isForward ? age : -age), 60);
        const xyGz = getGzByIndex(xyGzIdx);
        xyPillar = buildPillarObject('dayun', '小運', xyGz.stemIdx, xyGz.branchIdx, dmStem, gender, dayKW);
        computeShenshaForPillars([xyPillar], pillars);
      }
      const lnPillar = buildPillarObject('liunian', '流年', lnGz.stemIdx, lnGz.branchIdx, dmStem, gender, dayKW);
      computeShenshaForPillars([lnPillar], pillars);
      xiaoYunYears.push({
        year: yr,
        nominalAge: age,
        xiaoYun: xyPillar,
        liuNian: lnPillar
      });
    }

    // 8 DaYun steps (八步大運)
    const daYun = [];
    for (let step = 1; step <= 8; step++) {
      const dyGzIdx = mod(mGzIdx + (isForward ? step : -step), 60);
      const dyGz = getGzByIndex(dyGzIdx);
      const dyPillar = buildPillarObject('dayun', '大運', dyGz.stemIdx, dyGz.branchIdx, dmStem, gender, dayKW);
      computeShenshaForPillars([dyPillar], pillars);

      const sYear = startDate.year + (step - 1) * 10;
      const eYear = sYear + 9;
      const sAge = sYear - birthInfo.year + 1;
      const eAge = sAge + 9;

      const liuNian = [];
      for (let k = 0; k < 10; k++) {
        const yr = sYear + k;
        const lnGzIdx = mod(yr - 4, 60);
        const lnGz = getGzByIndex(lnGzIdx);
        const lnPillar = buildPillarObject('liunian', '流年', lnGz.stemIdx, lnGz.branchIdx, dmStem, gender, dayKW);
        computeShenshaForPillars([lnPillar], pillars);
        liuNian.push({
          year: yr,
          nominalAge: sAge + k,
          pillar: lnPillar
        });
      }

      daYun.push({
        index: step - 1,
        step,
        startYear: sYear,
        endYear: eYear,
        startAge: sAge,
        endAge: eAge,
        pillar: dyPillar,
        liuNian
      });
    }

    // Pre-pick default active luck cycle matching current year (2026) or first available
    const currentYear = new Date().getUTCFullYear();
    let defaultDaYunIdx = 0;
    let defaultLiuNianYear = daYun[0].startYear;
    if (xiaoYunYears.some((x) => x.year === currentYear)) {
      defaultDaYunIdx = -1;
      defaultLiuNianYear = currentYear;
    } else {
      const foundDy = daYun.find((d) => currentYear >= d.startYear && currentYear <= d.endYear);
      if (foundDy) {
        defaultDaYunIdx = foundDy.index;
        defaultLiuNianYear = currentYear;
      }
    }

    return {
      isForward,
      dirLabel,
      startYears,
      startMonths,
      startDays,
      startCalendarYear: startDate.year,
      startCalendarMonth: startDate.month,
      startCalendarDay: startDate.day,
      startAgeNominal,
      targetJieName: targetJie.name,
      targetJieTimeStr: jieTimeStr,
      diffDays: Number(diffDaysStr),
      summaryText,
      xiaoYunYears,
      daYun,
      defaultDaYunIdx,
      defaultLiuNianYear
    };
  }

  function buildNatalPillars(yearStemIdx, yearBranchIdx, monthStemIdx, monthBranchIdx, localDayNum, localHour, hourUnknown, ziRule, gender) {
    const isZi23 = !hourUnknown && localHour === 23;
    const rollover = isZi23 && ziRule === '23' ? 1 : 0;
    const dayGzIdx = mod(localDayNum + 17 + rollover, 60);
    const dayStemIdx = dayGzIdx % 10;
    const dayBranchIdx = dayGzIdx % 12;
    const dayKW = getKongWang(dayStemIdx, dayBranchIdx).indices;

    let hourPillar = null;
    if (!hourUnknown) {
      const hourBranchIdx = Math.floor(((localHour + 1) % 24) / 2);
      const hourStemIdx = ((dayStemIdx % 5) * 2 + hourBranchIdx) % 10;
      hourPillar = buildPillarObject('hour', '時柱', hourStemIdx, hourBranchIdx, dayStemIdx, gender, dayKW);
    }

    const pillars = {
      year: buildPillarObject('year', '年柱', yearStemIdx, yearBranchIdx, dayStemIdx, gender, dayKW),
      month: buildPillarObject('month', '月柱', monthStemIdx, monthBranchIdx, dayStemIdx, gender, dayKW),
      day: buildPillarObject('day', '日柱', dayStemIdx, dayBranchIdx, dayStemIdx, gender, dayKW),
      hour: hourPillar
    };
    computeShenshaForPillars(Object.values(pillars), pillars);
    return pillars;
  }

  function formatEightChars(pillars) {
    return `${pillars.year.gz} ${pillars.month.gz} ${pillars.day.gz} ${pillars.hour?.gz || '??'}`;
  }

  function calculateBazi(input) {
    const {
      year,
      month,
      day,
      hour = 12,
      minute = 0,
      hourUnknown = false,
      gender = 'male',
      tzOffsetMinutes = 480,
      ziRule = '23',
      inputMode = 'solar',
      name = '',
      placeId,
      longitude,
      useTrueSolar = false,
      useDst = true
    } = input;

    const effHour = hourUnknown ? 12 : hour;
    const effMin = hourUnknown ? 0 : minute;

    const timeCorrection = placeId ? BirthTime.resolveBirthTime(input) : null;
    const civilMs = Date.UTC(year, month - 1, day, effHour, effMin);
    const birthUTC = timeCorrection ? timeCorrection.utcMs : civilMs - tzOffsetMinutes * 60000;
    const displayOffsetMinutes = timeCorrection ? timeCorrection.utcOffsetMinutes : tzOffsetMinutes;

    // Year pillar: strictly bounded by 立春 of Gregorian year
    const lichunThisYear = Astronomy.getSolarTermsForYear(year)[2];
    const baziYear = birthUTC < lichunThisYear.utcMs ? year - 1 : year;
    const yearStemIdx = mod(baziYear - 4, 10);
    const yearBranchIdx = mod(baziYear - 4, 12);

    // Month pillar: strictly bounded by 12 節 starting at 立春(baziYear)
    const jieTimeline = get12JieTimeline(baziYear);
    let mOffset = 0;
    for (let i = 0; i < 12; i++) {
      if (birthUTC >= jieTimeline[i].utcMs && birthUTC < jieTimeline[i + 1].utcMs) {
        mOffset = i;
        break;
      }
    }
    const monthBranchIdx = (2 + mOffset) % 12;
    const monthStemIdx = ((yearStemIdx % 5) * 2 + 2 + mOffset) % 10;

    const localDayNum = (correction) => Math.floor((correction?.correctedLocalMs ?? Date.UTC(year, month - 1, day)) / 86400000);
    const localHour = (correction) => correction ? new Date(correction.correctedLocalMs).getUTCHours() : effHour;
    const natalPillars = (correction) => buildNatalPillars(
      yearStemIdx, yearBranchIdx, monthStemIdx, monthBranchIdx,
      localDayNum(correction), localHour(correction), hourUnknown, ziRule, gender
    );
    const pillars = natalPillars(timeCorrection);
    const isLateZi = !hourUnknown && localHour(timeCorrection) === 23 && ziRule === '0';
    const interactions = analyzeInteractions(Object.values(pillars).reverse());
    const eightCharStr = formatEightChars(pillars);
    let alternative = null;
    if (timeCorrection) {
      const otherTime = BirthTime.resolveBirthTime({ ...input, useTrueSolar: !useTrueSolar });
      const otherPillars = natalPillars(otherTime);
      const otherEightChars = formatEightChars(otherPillars);
      if (eightCharStr !== otherEightChars) {
        alternative = {
          pillars: otherPillars,
          eightCharStr: otherEightChars,
          timeCorrection: otherTime,
          explanation: `以${otherTime.useTrueSolar ? '真太陽時' : '標準時間'}排盤，日柱或時柱因校正後時間不同而改變。`
        };
      }
    }

    const lunar = Astronomy.solarToLunar(year, month, day);
    const tzInfo = getTimezoneInfo(displayOffsetMinutes);
    const adjJie = getAdjacentJie(birthUTC, year);
    const luck = calculateLuckCycles(
      { year, month, day, hour: effHour, minute: effMin },
      pillars,
      birthUTC,
      adjJie,
      gender,
      displayOffsetMinutes
    );

    const wangXiang = getWangXiang(monthBranchIdx);
    const currentJie = jieTimeline[mOffset];
    const nextJieInMonth = jieTimeline[mOffset + 1];

    return {
      rulesVersion: RULES_VERSION,
      input: {
        year,
        month,
        day,
        hour: hourUnknown ? null : effHour,
        minute: hourUnknown ? null : effMin,
        hourUnknown: Boolean(hourUnknown),
        gender,
        tzOffsetMinutes,
        tzLabel: tzInfo.label,
        tzId: tzInfo.id,
        ziRule,
        inputMode,
        name,
        ...(placeId ? { placeId, longitude, useTrueSolar, useDst } : {})
      },
      display: {
        solarStr: Astronomy.formatSolarDateTime(year, month, day, effHour, effMin, hourUnknown),
        solarShort: Astronomy.formatSolarShort(year, month, day),
        lunarStr: lunar ? lunar.fullCn : '',
        animal: ANIMALS[yearBranchIdx],
        genderLabel: gender === 'female' ? '坤造（女）' : '乾造（男）',
        ziRuleLabel: ziRule === '23' ? '23:00 換日' : '0:00 換日',
        isLateZi,
        eightCharStr,
        currentJieName: currentJie.name,
        currentJieTimeStr: Astronomy.formatDateInOffset(currentJie.utcMs, displayOffsetMinutes, false),
        nextJieName: nextJieInMonth.name,
        nextJieTimeStr: Astronomy.formatDateInOffset(nextJieInMonth.utcMs, displayOffsetMinutes, false)
      },
      birthUTC,
      timeCorrection,
      alternative,
      baziYear,
      lunar,
      pillars,
      interactions,
      luck,
      wangXiang
    };
  }

  // Validate four-pillar combinations (陰陽配對、五虎遁、五鼠遁)
  function validateFourPillars(params) {
    const {
      yearStem, yearBranch,
      monthStem, monthBranch,
      dayStem, dayBranch,
      hourStem, hourBranch,
      hourUnknown = false
    } = params;

    const errors = [];

    const checkYY = (label, s, b) => {
      if (mod(s, 2) !== mod(b, 2)) {
        errors.push(`${label}「${STEMS[s]}${BRANCHES[b]}」干支陰陽不配（陽干只配陽支、陰干只配陰支），此組合不存在`);
      }
    };

    checkYY('年柱', yearStem, yearBranch);
    checkYY('月柱', monthStem, monthBranch);
    checkYY('日柱', dayStem, dayBranch);
    if (!hourUnknown) {
      checkYY('時柱', hourStem, hourBranch);
    }

    // 五虎遁: 年干起月干
    const mOffset = mod(monthBranch - 2, 12);
    const expectedMonthStem = ((yearStem % 5) * 2 + 2 + mOffset) % 10;
    if (monthStem !== expectedMonthStem) {
      errors.push(
        `月干「${STEMS[monthStem]}${BRANCHES[monthBranch]}」不符五虎遁，${STEMS[yearStem]}年${BRANCHES[monthBranch]}月應為「${STEMS[expectedMonthStem]}${BRANCHES[monthBranch]}」，此組合不存在`
      );
    }

    // 五鼠遁: 日干起時干
    if (!hourUnknown) {
      const expectedHourStem = ((dayStem % 5) * 2 + hourBranch) % 10;
      if (hourStem !== expectedHourStem) {
        errors.push(
          `時干「${STEMS[hourStem]}${BRANCHES[hourBranch]}」不符五鼠遁，${STEMS[dayStem]}日${BRANCHES[hourBranch]}時應為「${STEMS[expectedHourStem]}${BRANCHES[hourBranch]}」，此組合不存在`
        );
      }
    }

    return {
      ok: errors.length === 0,
      errors
    };
  }

  function formatHourMinuteFromOffset(utcMs, tzOffsetMinutes) {
    const d = new Date(utcMs + tzOffsetMinutes * 60000);
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  }

  // Reverse lookup candidate Gregorian birth dates matching Four Pillars (1900–2100)
  function searchDatesByFourPillars(params) {
    const {
      yearStem, yearBranch,
      monthStem, monthBranch,
      dayStem, dayBranch,
      hourStem = 0, hourBranch = 0,
      hourUnknown = false,
      tzOffsetMinutes = 480,
      ziRule = '23',
      gender = 'male'
    } = params;

    const validation = validateFourPillars(params);
    if (!validation.ok) {
      return { ok: false, errors: validation.errors, candidates: [] };
    }

    const yearGzIdx = getGzIndex(yearStem, yearBranch);
    const dayGzIdx = getGzIndex(dayStem, dayBranch);
    const mOffset = mod(monthBranch - 2, 12);
    const tzMs = tzOffsetMinutes * 60000;
    const candidates = [];

    for (let baziYear = 1899; baziYear <= 2101; baziYear++) {
      if (mod(baziYear - 4, 60) !== yearGzIdx) continue;

      const jieTimeline = get12JieTimeline(baziYear);
      const segStartUTC = jieTimeline[mOffset].utcMs;
      const segEndUTC = jieTimeline[mOffset + 1].utcMs;

      // Local dates overlapping [segStartUTC, segEndUTC)
      const startLocalDayNum = Math.floor((segStartUTC + tzMs) / 86400000) - 1;
      const endLocalDayNum = Math.floor((segEndUTC + tzMs) / 86400000) + 1;

      for (let localDayNum = startLocalDayNum; localDayNum <= endLocalDayNum; localDayNum++) {
        const dtObj = new Date(localDayNum * 86400000);
        const y = dtObj.getUTCFullYear();
        const m = dtObj.getUTCMonth() + 1;
        const d = dtObj.getUTCDate();
        if (y < 1900 || y > 2100) continue;

        const baseDayGzIdx = mod(localDayNum + 17, 60);
        const localMidUTC = localDayNum * 86400000 - tzMs;

        // Gather candidate UTC windows on this calendar day
        const windows = [];
        if (hourUnknown) {
          if (baseDayGzIdx === dayGzIdx) {
            windows.push([localMidUTC, localMidUTC + 86400000, '時辰不詳']);
          }
        } else if (hourBranch === 0) {
          if (ziRule === '23') {
            // 00:00-00:59 uses today's day pillar; 23:00-23:59 uses next day's pillar
            if (baseDayGzIdx === dayGzIdx) {
              windows.push([localMidUTC, localMidUTC + 3600000, '早子時 00:00–00:59']);
            }
            if (mod(baseDayGzIdx + 1, 60) === dayGzIdx) {
              windows.push([localMidUTC + 23 * 3600000, localMidUTC + 24 * 3600000, '夜子時 23:00–23:59（23:00換日）']);
            }
          } else {
            // 0:00換日: both 00:00-00:59 and 23:00-23:59 share today's day pillar
            if (baseDayGzIdx === dayGzIdx) {
              windows.push([localMidUTC, localMidUTC + 3600000, '早子時 00:00–00:59']);
              windows.push([localMidUTC + 23 * 3600000, localMidUTC + 24 * 3600000, '晚子時 23:00–23:59（0:00換日）']);
            }
          }
        } else if (baseDayGzIdx === dayGzIdx) {
          const startH = hourBranch * 2 - 1;
          windows.push([
            localMidUTC + startH * 3600000,
            localMidUTC + (startH + 2) * 3600000,
            `${BRANCHES[hourBranch]}時 ${HOUR_RANGES[hourBranch]}`
          ]);
        }

        for (let w = 0; w < windows.length; w++) {
          const [wStart, wEnd, rawRangeLabel] = windows[w];
          const intStart = Math.max(wStart, segStartUTC);
          const intEnd = Math.min(wEnd, segEndUTC);
          if (intStart >= intEnd) continue;

          // Pick safe midpoint inside valid intersection
          let pickUTC = Math.floor((intStart + intEnd) / 2);
          if (hourUnknown) {
            const noonUTC = localMidUTC + 12 * 3600000;
            if (noonUTC >= segStartUTC && noonUTC < segEndUTC) {
              pickUTC = noonUTC;
            }
          }
          const pickLocal = new Date(pickUTC + tzMs);
          const pY = pickLocal.getUTCFullYear();
          const pM = pickLocal.getUTCMonth() + 1;
          const pD = pickLocal.getUTCDate();
          const pH = hourUnknown ? 12 : pickLocal.getUTCHours();
          const pMin = hourUnknown ? 0 : pickLocal.getUTCMinutes();

          // Self-verify by calling calculateBazi
          const verify = calculateBazi({
            year: pY,
            month: pM,
            day: pD,
            hour: pH,
            minute: pMin,
            hourUnknown,
            gender,
            tzOffsetMinutes,
            ziRule,
            inputMode: 'bazi'
          });

          const matchY = verify.pillars.year.stemIdx === yearStem && verify.pillars.year.branchIdx === yearBranch;
          const matchM = verify.pillars.month.stemIdx === monthStem && verify.pillars.month.branchIdx === monthBranch;
          const matchD = verify.pillars.day.stemIdx === dayStem && verify.pillars.day.branchIdx === dayBranch;
          const matchH = hourUnknown
            || (verify.pillars.hour
              && verify.pillars.hour.stemIdx === hourStem
              && verify.pillars.hour.branchIdx === hourBranch);
          if (!matchY || !matchM || !matchD || !matchH) continue;

          const clipped = intStart > wStart || intEnd < wEnd;
          let timeRangeStr = rawRangeLabel;
          let jieNote = '';
          if (clipped && !hourUnknown) {
            const endDisplayMs = intEnd - 60000;
            timeRangeStr = `${formatHourMinuteFromOffset(intStart, tzOffsetMinutes)}–${formatHourMinuteFromOffset(Math.max(intStart, endDisplayMs), tzOffsetMinutes)}`;
            jieNote = intStart > wStart
              ? `節氣「${jieTimeline[mOffset].name}」交節後`
              : `節氣「${jieTimeline[mOffset + 1].name}」交節前`;
          } else if (clipped && hourUnknown) {
            jieNote = intStart > wStart
              ? `${jieTimeline[mOffset].name} ${formatHourMinuteFromOffset(segStartUTC, tzOffsetMinutes)} 後`
              : `${jieTimeline[mOffset + 1].name} ${formatHourMinuteFromOffset(segEndUTC, tzOffsetMinutes)} 前`;
          }

          const lunar = Astronomy.solarToLunar(pY, pM, pD);
          candidates.push({
            id: `${pY}-${pM}-${pD}-${pH}-${pMin}-${hourUnknown ? 'u' : hourBranch}-${w}`,
            year: pY,
            month: pM,
            day: pD,
            hour: hourUnknown ? null : pH,
            minute: hourUnknown ? null : pMin,
            hourUnknown,
            solarDateStr: `${pY}年${pM}月${pD}日`,
            lunarDateStr: lunar ? lunar.fullCn : '',
            timeRangeStr,
            jieNote,
            sortKey: intStart
          });
        }
      }
    }

    candidates.sort((a, b) => a.sortKey - b.sortKey);
    return {
      ok: true,
      errors: [],
      candidates
    };
  }

  function getSixPillarInteractions(chart, daYunPillar, liuNianPillar) {
    const list = [];
    if (chart.pillars.hour) list.push(chart.pillars.hour);
    list.push(chart.pillars.day, chart.pillars.month, chart.pillars.year);
    if (daYunPillar) list.push(daYunPillar);
    if (liuNianPillar) list.push(liuNianPillar);
    return analyzeInteractions(list);
  }

  const BaziEngine = {
    RULES_VERSION,
    STEMS,
    BRANCHES,
    ANIMALS,
    ELEMENT_LIST,
    ELEMENT_CSS_KEY,
    ELEMENT_IDX,
    STEM_ELEMENTS,
    BRANCH_ELEMENTS,
    HIDDEN_STEMS,
    HIDDEN_WEIGHTS,
    NAYIN_30,
    CHANGSHENG_NAMES,
    HOUR_RANGES,
    TIMEZONES,
    LUSHEN_MAP,
    YANGREN_MAP,
    mod,
    getGzIndex,
    getGzByIndex,
    getNayin,
    getChangSheng,
    getTenGod,
    getKongWang,
    getTimezoneInfo,
    getWangXiang,
    getLiuYue,
    computeShenshaForPillars,
    analyzeInteractions,
    getSixPillarInteractions,
    calculateBazi,
    validateFourPillars,
    searchDatesByFourPillars
  };

  global.BaziEngine = BaziEngine;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BaziEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
