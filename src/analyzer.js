(function (global) {
  'use strict';

  const Bazi = (typeof module !== 'undefined' && module.exports)
    ? require('./bazi-engine.js')
    : global.BaziEngine;

  const {
    STEMS, BRANCHES, ELEMENT_LIST, ELEMENT_CSS_KEY, STEM_ELEMENTS, HIDDEN_STEMS,
    LUSHEN_MAP, YANGREN_MAP, mod
  } = Bazi;

  // Element generation & control cycles: 0 木, 1 火, 2 土, 3 金, 4 水
  const EL_MOTHER = [4, 0, 1, 2, 3]; // 生我 (印)
  const EL_CHILD = [1, 2, 3, 4, 0];  // 我生 (食傷)
  const EL_WEALTH = [2, 3, 4, 0, 1]; // 我剋 (財)
  const EL_OFFICE = [3, 4, 0, 1, 2]; // 剋我 (官殺)

  // 《窮通寶鑑》優先序，資料依寅至丑排列，查詢以子為索引 0。
  const TIAOHOU_TABLE = [
    '丙癸 庚丙丁戊己 庚丁壬 癸丁庚 癸丁庚 癸丁庚 庚丁壬 庚丁丙 庚甲丁壬癸 庚丁丙戊 丁庚丙 丁庚丙', // 甲
    '丙癸 丙癸 癸丙戊 癸 癸丙 癸丙 丙癸己 癸丙丁 癸辛 丙戊 丙 丙', // 乙
    '壬庚 壬己 壬甲 壬庚癸 壬庚 壬庚 壬戊 壬癸 甲壬 甲戊庚壬 壬戊己 壬甲', // 丙
    '甲庚 庚甲 甲庚 甲庚 壬庚癸 甲壬庚 甲庚丙戊 甲庚丙戊 甲庚戊 甲庚 甲庚 甲庚', // 丁
    '丙甲癸 丙甲癸 甲丙癸 甲丙癸 壬甲丙 癸丙甲 丙癸甲 丙癸 甲丙癸 甲丙 丙甲 丙甲', // 戊
    '丙庚甲 甲癸丙 丙癸甲 癸丙 癸丙 癸丙 丙癸 丙癸 甲丙癸 丙甲戊 丙甲戊 丙甲戊', // 己
    '戊甲壬丙丁 丁甲庚丙 甲丁壬癸 壬戊丙丁 壬癸 丁甲 丁甲 丁甲丙 甲壬 丁丙 丁甲丙 丙丁甲', // 庚
    '己壬庚 壬甲 壬甲 壬甲癸 壬己癸 壬庚甲 壬甲戊 壬甲 壬甲 壬丙 丙戊壬甲 丙壬戊己', // 辛
    '庚丙戊 戊辛庚 甲庚 壬辛庚癸 癸庚辛 辛甲 戊丁 甲庚 甲丙 戊丙庚 戊丙 丙丁甲', // 壬
    '辛丙 庚辛 丙辛甲 辛 庚辛壬癸 庚辛壬癸 丁 辛丙 辛甲壬癸 庚辛戊丁 丙辛 丙丁' // 癸
  ].map((row) => {
    const fromYin = row.split(' ').map((cell) => Array.from(cell));
    return fromYin.slice(-2).concat(fromYin.slice(0, -2));
  });

  // 調候白話說明沿用寅至丑的順序。
  const TIAOHOU_NOTES = [
    [ // 甲
      ['餘寒', '初春寒意未退，丙火照耀暖局，癸水潤根生機。'],
      ['溫和', '仲春木旺，庚金疏枝定型，丙火助發才華。'],
      ['溫濕', '季春土重，庚金疏木、丁火引秀，壬水調潤。'],
      ['偏燥', '初夏漸熱，癸水滋潤根基為先，丁火洩秀次之。'],
      ['炎燥', '午月火旺，先取癸水降燥，再取丁火洩秀，庚金可輔助生水。'],
      ['炎燥', '未月土燥，先取癸水潤土護根，再取丁火洩秀。'],
      ['涼肅', '初秋金氣漸盛，先取庚金修整枝幹，再取丁火調和金氣。'],
      ['肅殺', '仲秋金旺，先取庚金修整木勢，再取丁火溫護。'],
      ['燥涼', '季秋土燥，庚金定局、丁火鍛金，壬癸潤木。'],
      ['寒濕', '初冬寒水，庚金劈木引丁火，暖局通陽。'],
      ['寒凝', '冬木寒凍，先用丁火暖局解凍，佐庚金修剪成材。'],
      ['寒濕', '臘月冰霜，丁火驅寒為急，庚金相濟方顯棟樑。']
    ],
    [ // 乙
      ['餘寒', '初春寒輕，丙火催暖，癸水滋葉，陽和自榮。'],
      ['溫和', '仲春花木向榮，丙火宣明、癸水潤澤相得。'],
      ['溫濕', '季春濕土，癸水潤根、丙火照葉，生機暢達。'],
      ['偏燥', '初夏枝葉易乾，取癸水滋養葉與根。'],
      ['炎燥', '炎夏花木畏旱，癸水急潤為要，忌燥土重重。'],
      ['炎燥', '未月火土俱燥，癸水通潤，丙火酌用。'],
      ['涼肅', '初秋金氣收斂，丙火溫護兼癸水潤葉，順勢而成。'],
      ['肅殺', '仲秋金旺，癸水化金生木，丙火暖局制銳。'],
      ['燥涼', '深秋土燥，癸水潤根，辛金修整枝蔓。'],
      ['寒濕', '冬木畏寒，專喜丙火高照，戊土培基穩流。'],
      ['寒凝', '子月寒，取丙火照暖生發。'],
      ['寒濕', '丑月冰土覆芽，取丙火解凍。']
    ],
    [ // 丙
      ['餘寒', '初春陽升，壬水映照、庚金生源，氣象寬闊。'],
      ['溫和', '仲春木盛，壬水映日，己土護根防木過亢。'],
      ['溫濕', '季春濕氣蓄水，壬水調濟，甲木疏土助焰。'],
      ['偏熱', '初夏火盛，急取壬水調候降溫，庚金發水源。'],
      ['炎燥', '盛夏烈日，專賴壬水濟熱，庚金源源不絕。'],
      ['炎燥', '季夏餘暑，壬水降燥，庚金生水為佳。'],
      ['涼肅', '秋日餘輝，壬水映象，戊土防洪保光。'],
      ['涼肅', '酉月先取壬水映日，再取癸水調潤。'],
      ['燥涼', '深秋土厚晦火，先用甲木疏土，再取壬水引輝。'],
      ['寒濕', '初冬寒水當權，甲木引火生旺，戊土築堤防洩。'],
      ['寒凝', '冬陽遇寒水，壬水輔映顯格局，戊土節水穩盤。'],
      ['寒濕', '寒土掩光，壬水引輝，甲木生火破陰寒。']
    ],
    [ // 丁
      ['餘寒', '春初木濕，甲木佐薪、庚金裁木，光華自顯。'],
      ['溫和', '仲春木旺，庚金裁木為柴，方利丁火發揮。'],
      ['溫濕', '季春濕土，甲木疏土引焰，庚金相濟。'],
      ['偏燥', '初夏火旺，甲木續燃，庚金兼調財源與平衡。'],
      ['炎燥', '盛夏炎極，壬水調候防燥，庚金生源。'],
      ['炎燥', '季夏餘熱，先取甲木續薪，再取壬水潤燥。'],
      ['涼肅', '初秋金重，甲木為本、庚金開路，火煉成器。'],
      ['肅殺', '仲秋財旺，甲木印星護身，庚金引財。'],
      ['燥涼', '深秋戌土收光，甲木破晦，庚金相佐。'],
      ['寒濕', '初冬水重，專用甲木引火，庚金劈木相生。'],
      ['寒凝', '冬夜燭火，甲木為薪不熄，庚金劈甲引燃。'],
      ['寒濕', '凍土寒凝，甲庚並用，引火通明。']
    ],
    [ // 戊
      ['餘寒', '初春寒未盡，丙火照暖、甲木疏土、癸水潤澤。'],
      ['溫和', '仲春木剋土，丙火通關化殺，甲木有序成林。'],
      ['溫濕', '季春厚土，甲木疏導流通，丙火照亮，癸水微潤。'],
      ['偏燥', '巳月土漸燥，先取甲木疏土，再取丙火照土，癸水酌量滋潤。'],
      ['炎燥', '盛夏焦土，急需壬水潤澤解渴，甲木疏通地氣。'],
      ['炎燥', '季夏燥熱，癸水降燥為主，甲木通流。'],
      ['涼肅', '初秋金氣泄土，丙火暖土蓄氣，癸水潤生。'],
      ['涼肅', '仲秋金盛，丙火照暖並護身，癸水潤澤。'],
      ['燥涼', '深秋厚燥之土，甲木疏解、癸水滋潤、丙火調溫。'],
      ['寒濕', '初冬水寒，先取甲木疏土，再取丙火暖局。'],
      ['寒凝', '冬土凍結，先用丙火解凍回溫，甲木疏通生機。'],
      ['寒濕', '臘月冰原，丙火暖土為先，甲木破板結。']
    ],
    [ // 己
      ['餘寒', '初春餘寒，先取丙火溫土，再取庚金，甲木酌量疏土。'],
      ['溫和', '仲春木盛，甲木正官清透、癸水潤土，秩序分明。'],
      ['溫濕', '季春濕土厚重，丙火照暖防潮，癸水靈動。'],
      ['偏燥', '初夏田乾，首取癸水滋潤，丙火適量。'],
      ['炎燥', '盛夏酷暑，癸水救旱為急，忌火土層層堆疊。'],
      ['炎燥', '季夏餘暑，癸水潤土保收成，金水相濟更佳。'],
      ['涼肅', '初秋收斂，丙火暖局、癸水潤泥，孕育內涵。'],
      ['涼肅', '仲秋金氣旺洩，丙火補陽、癸水靈動。'],
      ['燥涼', '深秋燥土，甲木疏土、丙火照暖、癸水微潤。'],
      ['寒濕', '初冬寒濕，丙火暖田為首，戊土或甲木穩局。'],
      ['寒凝', '寒冬田園，非丙火不能解凍播種，甲木助通。'],
      ['寒濕', '冰封濕土，專取丙火驅寒回春，甲木疏氣。']
    ],
    [ // 庚
      ['餘寒', '初春金氣微弱，先取戊土生金，再取甲木疏土，壬水與丙丁火可酌用。'],
      ['溫和', '仲春財旺，丁火煉金、甲木引薪，氣勢清朗。'],
      ['溫濕', '季春濕土易埋金，甲木疏土、丁火煉器。'],
      ['偏燥', '初夏火鍛漸過，壬水淬火潤金，戊土制水適中。'],
      ['炎燥', '盛夏火炎熔金，急取壬癸水降溫護身，顯銳利本色。'],
      ['炎燥', '季夏燥土，丁火煉金、甲木引火，仍喜微水潤澤。'],
      ['涼肅', '初秋剛金成勢，丁火鍛鍊成器，甲木助火生輝。'],
      ['肅殺', '仲秋金旺，丁火鑄器、甲木為薪，鋒芒歸於有序。'],
      ['燥涼', '深秋厚土，甲木疏土免埋金，壬水淘洗顯光。'],
      ['寒濕', '初冬金寒水冷，丁火煉器、丙火暖局，生機盎然。'],
      ['寒凝', '冬金冷脆，取丁火溫鍛、甲木引焰，丙火暖局。'],
      ['寒濕', '寒土埋金，丙火解凍、丁火冶煉，甲木疏土。']
    ],
    [ // 辛
      ['餘寒', '初春餘寒，先取己土培金，再取壬水淘洗，庚金輔助。'],
      ['溫和', '仲春木盛，壬水淘金顯秀，甲木疏導防濁。'],
      ['溫濕', '季春土厚，壬水洗玉、甲木疏土，忌土重埋金。'],
      ['偏燥', '初夏火氣升騰，先取壬水護玉降溫，再取甲木疏導。'],
      ['炎燥', '盛夏炎威，專賴壬水潤護淘洗，癸水亦可救急。'],
      ['炎燥', '季夏餘燥，壬水洗耀、庚金助水，氣韻澄明。'],
      ['涼肅', '初秋金強，壬水淘洗洩秀，甲木引流成章。'],
      ['肅殺', '仲秋珠玉最清，專喜壬水映輝，忌火土雜亂。'],
      ['燥涼', '深秋燥土易埋，先用壬水淘洗，甲木疏通。'],
      ['寒濕', '初冬寒水，壬水淘金、丙火照暖，金水相涵。'],
      ['寒凝', '寒冬珠玉，先取丙火照暖，再取戊土培金。'],
      ['寒濕', '凍土掩玉，丙火解凍、壬水淘洗，清亮出眾。']
    ],
    [ // 壬
      ['餘寒', '初春水源初發，庚金發源、丙火暖局，生生不息。'],
      ['溫和', '仲春木洩水氣，先取戊土定界，再取辛金補充水源。'],
      ['溫濕', '季春土旺截水，甲木疏土、庚金發源，水流暢通。'],
      ['偏燥', '初夏水氣漸耗，先取壬水幫身，再取辛金發源。'],
      ['炎燥', '盛夏水氣易耗，先取癸水滋源，再取庚金生水。'],
      ['炎燥', '季夏燥土，辛金發源、甲木疏土，清泉自湧。'],
      ['涼肅', '初秋源旺，戊土定流向，丁火調和氣候。'],
      ['肅殺', '仲秋金旺水清，甲木洩秀顯才華，戊土酌用。'],
      ['燥涼', '深秋土厚，甲木疏土防堵，丙火暖局生姿。'],
      ['寒濕', '初冬水旺，戊土導流築堤，丙火溫陽為急。'],
      ['寒凝', '冬水泛寒，戊土築堤防洪，丙火照暖解凍。'],
      ['寒濕', '冰寒之水，先取丙火回暖，再取丁火佐暖，甲木輔助疏通。']
    ],
    [ // 癸
      ['餘寒', '初春餘寒，辛金發源、丙火照暖，滋潤萬物。'],
      ['溫和', '仲春木旺洩水，庚辛發源生扶，平衡為上。'],
      ['溫濕', '季春濕土，丙火暖局、辛金發源，清透有神。'],
      ['偏燥', '初夏火盛，取辛金滋養水源。'],
      ['炎燥', '盛夏酷熱，庚辛源源生水為急，壬癸比助為佳。'],
      ['炎燥', '季夏燥土，庚辛金滋潤通源，忌火土逼乾。'],
      ['涼肅', '初秋水足，取丁火溫局。'],
      ['肅殺', '仲秋金白水清，辛金續源、丙火輕暖為宜。'],
      ['燥涼', '深秋燥土，辛金滋潤發源，甲木疏通。'],
      ['寒濕', '初冬水旺天寒，先取庚金生水，再取辛金。'],
      ['寒凝', '寒冬雨露，丙火解凍回春，辛金滋源不絕。'],
      ['寒濕', '冰原寒極，非丙火無以融冰，氣脈自通。']
    ]
  ];

  const TOMB_MONTHS = [4, 10, 1, 7];
  const EXTREME_CLIMATE_MONTHS = [11, 0, 1, 5, 6, 7];
  const BORDERLINE_NOTE = '強弱臨界，各家判斷可能不同';

  function getElIndexOfStem(stemIdx) {
    return Math.floor(stemIdx / 2);
  }

  function computeElementDistribution(chart) {
    const active = chart.pillars.hour
      ? [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
      : [chart.pillars.year, chart.pillars.month, chart.pillars.day];

    const rawCounts = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const weighted = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };

    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      rawCounts[p.stemElement] += 1;
      rawCounts[p.branchElement] += 1;

      // Stems = 12 pts; Month branch = 45 pts total distributed by hidden weights; other branches = 18 pts total
      weighted[p.stemElement] += 12;
      const hidden = HIDDEN_STEMS[p.branchIdx];
      const weights = Bazi.HIDDEN_WEIGHTS[hidden.length];
      const branchTotal = p.role === 'month' ? 45 : 18;
      for (let h = 0; h < hidden.length; h++) {
        const el = STEM_ELEMENTS[hidden[h]];
        weighted[el] += branchTotal * weights[h];
      }
    }

    const totalWeight = ELEMENT_LIST.reduce((acc, el) => acc + weighted[el], 0);
    const items = ELEMENT_LIST.map((el) => ({
      element: el,
      cssKey: ELEMENT_CSS_KEY[el],
      rawCount: rawCounts[el],
      weightedScore: Math.round(weighted[el] * 10) / 10,
      pct: Math.round((weighted[el] / totalWeight) * 1000) / 10
    }));

    // Ensure percentages sum to exactly 100.0
    const pctSum = items.reduce((acc, it) => acc + it.pct, 0);
    const diff = Math.round((100 - pctSum) * 10) / 10;
    if (diff !== 0) {
      let maxIdx = 0;
      for (let i = 1; i < items.length; i++) {
        if (items[i].pct > items[maxIdx].pct) maxIdx = i;
      }
      items[maxIdx].pct = Math.round((items[maxIdx].pct + diff) * 10) / 10;
    }

    const missing = items.filter((it) => it.rawCount === 0).map((it) => it.element);
    const strongest = items.slice().sort((a, b) => b.pct - a.pct)[0];
    const weakest = items.slice().sort((a, b) => a.pct - b.pct)[0];

    return {
      totalChars: active.length * 2,
      items,
      rawCounts,
      weighted,
      totalWeight,
      missing,
      strongest,
      weakest
    };
  }

  function analyzeStrength(chart, dist) {
    const dmStem = chart.pillars.day.stemIdx;
    const dmElIdx = getElIndexOfStem(dmStem);
    const dmEl = ELEMENT_LIST[dmElIdx];
    const motherElIdx = EL_MOTHER[dmElIdx];
    const motherEl = ELEMENT_LIST[motherElIdx];
    const monthBranch = chart.pillars.month.branchIdx;
    const monthMainStem = HIDDEN_STEMS[monthBranch][0];
    const monthMainElIdx = getElIndexOfStem(monthMainStem);

    // 1. 得令 (Month command)
    const wxRow = chart.wangXiang.find((w) => w.element === dmEl);
    const seasonState = wxRow ? wxRow.state : '休';
    let deLingStatus = '失令';
    if (seasonState === '旺' || seasonState === '相') {
      deLingStatus = '得令';
    } else if (monthMainElIdx === dmElIdx || monthMainElIdx === motherElIdx) {
      deLingStatus = '得令';
    } else {
      const mHidden = HIDDEN_STEMS[monthBranch];
      const hasDmInMonth = mHidden.some((s) => getElIndexOfStem(s) === dmElIdx);
      const hasMotherInMonth = mHidden.some((s) => getElIndexOfStem(s) === motherElIdx);
      if (hasDmInMonth || hasMotherInMonth) {
        deLingStatus = '部分得令';
      }
    }

    // 2. 得地 (Branch roots)
    const active = chart.pillars.hour
      ? [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
      : [chart.pillars.year, chart.pillars.month, chart.pillars.day];
    const rootDetails = [];
    let deDiScore = 0;
    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      const hidden = HIDDEN_STEMS[p.branchIdx];
      for (let h = 0; h < hidden.length; h++) {
        const hElIdx = getElIndexOfStem(hidden[h]);
        if (hElIdx === dmElIdx) {
          const grade = h === 0 ? '強根' : (h === 1 ? '中根' : '微根');
          const pts = (p.role === 'month' ? 14 : 9) * (h === 0 ? 1 : (h === 1 ? 0.6 : 0.35));
          deDiScore += pts;
          rootDetails.push(`${p.label.replace('柱', '')}支${p.branch}${grade}`);
        } else if (hElIdx === motherElIdx && h === 0) {
          deDiScore += p.role === 'month' ? 8 : 5;
          rootDetails.push(`${p.label.replace('柱', '')}支${p.branch}印根`);
        }
      }
    }
    const deDiStatus = rootDetails.length === 0 ? '失地' : (deDiScore >= 14 ? '得地' : '淺根');

    // 3. 得勢 (Stems + total support ratio excluding DM stem itself)
    const supportStems = [];
    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      if (p.role === 'day') continue;
      const sElIdx = getElIndexOfStem(p.stemIdx);
      if (sElIdx === dmElIdx || sElIdx === motherElIdx) {
        supportStems.push(`${p.label.replace('柱', '')}干${p.stem}(${p.mainStarShort})`);
      }
    }
    const adjSupportWeight = (dist.weighted[dmEl] - 12) + dist.weighted[motherEl];
    const adjTotalWeight = dist.totalWeight - 12;
    const supportRatio = adjSupportWeight / adjTotalWeight;
    const supportPct = Math.round(supportRatio * 100);
    const supportWeight = Math.round(adjSupportWeight * 100);
    const totalWeight = Math.round(adjTotalWeight * 100);
    const borderline = 100 * supportWeight >= 45 * totalWeight && 100 * supportWeight <= 55 * totalWeight;
    const drainPct = 100 - supportPct;
    const deShiStatus = supportStems.length >= 2 || supportPct >= 50
      ? '得勢'
      : (supportStems.length === 1 ? '稍有助勢' : '孤勢');

    let strengthLevel = '中和偏強';
    let strengthKey = 'balanced_strong';
    if (supportPct >= 78 && deDiScore >= 16) {
      strengthLevel = '極旺（專旺傾向）';
      strengthKey = 'extreme_strong';
    } else if (supportPct >= 58 || (supportPct >= 50 && deLingStatus === '得令')) {
      strengthLevel = '身強';
      strengthKey = 'strong';
    } else if (supportPct >= 48) {
      strengthLevel = '中和偏強';
      strengthKey = 'balanced_strong';
    } else if (supportPct >= 38) {
      strengthLevel = '中和偏弱';
      strengthKey = 'balanced_weak';
    } else if (supportPct <= 18 && rootDetails.filter((r) => !r.includes('印根')).length === 0) {
      strengthLevel = '極弱（從格傾向）';
      strengthKey = 'extreme_weak';
    } else {
      strengthLevel = '身弱';
      strengthKey = 'weak';
    }

    const summary = `日主「${STEMS[dmStem]}${dmEl}」生於${BRANCHES[monthBranch]}月（${seasonState}），${deLingStatus}、${deDiStatus}、${deShiStatus}；生扶（印比）佔比 ${supportPct}%、剋洩耗佔比 ${drainPct}%。${borderline ? BORDERLINE_NOTE + '。' : ''}`;

    return {
      dmStem: STEMS[dmStem],
      dmElement: dmEl,
      seasonState,
      deLing: { status: deLingStatus, detail: `${BRANCHES[monthBranch]}月（${seasonState}）` },
      deDi: { status: deDiStatus, detail: rootDetails.length ? rootDetails.slice(0, 4).join('、') : '地支無本氣通根' },
      deShi: { status: deShiStatus, detail: supportStems.length ? supportStems.join('、') : '天干無印比幫身' },
      supportPct,
      drainPct,
      strengthLevel,
      strengthKey,
      borderline,
      borderlineNote: borderline ? BORDERLINE_NOTE : null,
      summary
    };
  }

  function analyzeTiaoHou(chart) {
    const dmStem = chart.pillars.day.stemIdx;
    const mBranch = chart.pillars.month.branchIdx;
    const stems = TIAOHOU_TABLE[dmStem][mBranch];
    const [primary, secondary = null] = stems;
    const [climate, note] = TIAOHOU_NOTES[dmStem][mod(mBranch - 2, 12)];

    const active = chart.pillars.hour
      ? [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
      : [chart.pillars.year, chart.pillars.month, chart.pillars.day];

    const stemChars = new Set(active.map((p) => p.stem));
    const hiddenChars = new Set();
    active.forEach((p) => p.hidden.forEach((h) => hiddenChars.add(h.stem)));

    const checkStem = (st) => {
      if (stemChars.has(st)) return '透干';
      if (hiddenChars.has(st)) return '藏支';
      return '缺';
    };

    const pStatus = checkStem(primary);
    const sStatus = secondary ? checkStem(secondary) : null;
    const primaryEl = STEM_ELEMENTS[STEMS.indexOf(primary)];
    const secondaryEl = secondary ? STEM_ELEMENTS[STEMS.indexOf(secondary)] : null;

    let statusText = '原局待補';
    if (pStatus === '透干') statusText = '原局已透調候';
    else if (pStatus === '藏支') statusText = '調候暗藏地支';
    else if (sStatus === '透干') statusText = '次調候已透干';

    return {
      stems: stems.slice(),
      primary,
      primaryEl,
      primaryStatus: pStatus,
      secondary,
      secondaryEl,
      secondaryStatus: sStatus,
      climate,
      statusText,
      note
    };
  }

  function getMonthPattern(dmStem, mBranch, nonDayStems) {
    const schoolNote = ((dmStem === 4 && [5, 6].includes(mBranch)) || (dmStem === 5 && mBranch === 6))
      ? '此月令本氣為印，另有流派以印格論。'
      : null;
    if (LUSHEN_MAP[dmStem] === mBranch) {
      return { mainPattern: '建祿格', basis: '月支為日主之祿', schoolNote };
    }
    if (YANGREN_MAP[dmStem] === mBranch) {
      return { mainPattern: '月刃格（陽刃格）', basis: '陽干月支為刃', schoolNote };
    }

    const hidden = HIDDEN_STEMS[mBranch];
    const monthGods = hidden.map((stem) => Bazi.getTenGod(dmStem, stem).full);
    const isPeer = (god) => god === '比肩' || god === '劫財';
    const revealed = monthGods.findIndex((god, i) => !isPeer(god) && nonDayStems.includes(hidden[i]));
    if (revealed >= 0) {
      const basis = ['月令本氣透干', '月令中氣透干', '月令餘氣透干'][revealed];
      return { mainPattern: `${monthGods[revealed]}格`, basis, schoolNote };
    }

    const isTomb = TOMB_MONTHS.includes(mBranch);
    if (isTomb && hidden.some((stem) => nonDayStems.includes(stem) && Bazi.getTenGod(dmStem, stem).full === '劫財')) {
      return { mainPattern: '月劫格', basis: '雜氣月劫財透干', schoolNote };
    }
    if (isPeer(monthGods[0])) {
      const basis = isTomb ? '雜氣月、月令無用神，另取他柱財官食煞' : '月令本氣為劫財';
      return { mainPattern: '月劫格', basis, schoolNote };
    }
    return { mainPattern: `${monthGods[0]}格`, basis: '月令本氣（未透）', schoolNote };
  }

  function detectGeJu(chart, strength, dist) {
    const dmStem = chart.pillars.day.stemIdx;
    const dmElIdx = getElIndexOfStem(dmStem);
    const mPillar = chart.pillars.month;
    const mBranch = mPillar.branchIdx;
    const mHidden = HIDDEN_STEMS[mBranch];

    const active = chart.pillars.hour
      ? [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
      : [chart.pillars.year, chart.pillars.month, chart.pillars.day];

    const nonDayStems = active.filter((p) => p.role !== 'day').map((p) => p.stemIdx);

    const { mainPattern, basis, schoolNote } = getMonthPattern(dmStem, mBranch, nonDayStems);

    // 外格為量化判斷的傾向，保留依月令判定的主格。
    let outerPattern = null;
    if (strength.strengthKey === 'extreme_strong') {
      const specialNames = ['曲直仁壽格', '炎上格', '稼穡格', '從革格', '潤下格'];
      outerPattern = specialNames[dmElIdx];
    } else if (strength.strengthKey === 'extreme_weak') {
      const childEl = ELEMENT_LIST[EL_CHILD[dmElIdx]];
      const wealthEl = ELEMENT_LIST[EL_WEALTH[dmElIdx]];
      const officeEl = ELEMENT_LIST[EL_OFFICE[dmElIdx]];
      const maxOther = [
        { name: '從兒格', val: dist.weighted[childEl] },
        { name: '從財格', val: dist.weighted[wealthEl] },
        { name: '從殺格', val: dist.weighted[officeEl] }
      ].sort((a, b) => b.val - a.val)[0];
      if (maxOther.val >= dist.totalWeight * 0.35) {
        outerPattern = maxOther.name;
      }
    }

    if (outerPattern) outerPattern += '傾向';

    // Detect compound structures across visible stems & month main
    const tgSet = new Set(nonDayStems.map((s) => Bazi.getTenGod(dmStem, s).full));
    // Include month main qi
    tgSet.add(Bazi.getTenGod(dmStem, mHidden[0]).full);

    const has = (...names) => names.some((n) => tgSet.has(n));
    const tags = [];
    if (has('正官') && has('正印', '偏印')) tags.push('官印相生');
    if (has('七殺') && has('正印', '偏印')) tags.push('殺印相生');
    if (has('食神') && has('七殺')) tags.push('食神制殺');
    if (has('傷官') && has('正印', '偏印')) tags.push('傷官配印');
    if (has('食神') && has('正財', '偏財')) tags.push('食神生財');
    if (has('傷官') && has('正財', '偏財')) tags.push('傷官生財');
    if (has('正財', '偏財') && has('正官')) tags.push('財官雙美');
    if (has('劫財', '比肩') && has('正財', '偏財') && strength.supportPct >= 55) tags.push('比劫爭財');

    const title = outerPattern ? `${mainPattern}（兼見${outerPattern}）` : mainPattern;
    const noteMap = {
      正官格: '講究規則、秩序與信用，適合在成熟體系或制度清晰的專業環境累積聲望。',
      七殺格: '具備危機意識與突破動能，越在高壓與變動場景中越能展現執行張力。',
      正印格: '重視理解力、知識沉澱與安全邊界，擅長透過深度學習建立長線護城河。',
      偏印格: '直覺敏銳、切入視角獨特，適合非線性研究、策略分析與小眾深耕賽道。',
      食神格: '講究品質與內在愉悅，擅長透過專業輸出、內容創作或工藝打磨累積口碑。',
      傷官格: '思維跳躍、表達欲強且對低效零容忍，適合創新、產品定義與變革型角色。',
      正財格: '務實穩健、對成本收益敏感，擅長長期複利與現金流管理。',
      偏財格: '機會雷達敏銳、資源調度靈活，適合商業開發、專案整合與多元配置。',
      建祿格: '自我驅動力強、不喜依賴他方，適合獨立負責專案、專業執業或創業實幹。',
      '月刃格（陽刃格）': '意志果決、抗壓韌性極高，關鍵在於把高強度動能導入明確規則與目標。',
      月劫格: '社交張力與競爭意識鮮明，適合團隊作戰、資源協作與目標導向環境。'
    };

    const gejuNote = noteMap[mainPattern] + (outerPattern ? '原局氣勢集中，可兼參外格傾向。' : '');

    return {
      mainPattern,
      outerPattern,
      title,
      basis,
      schoolNote,
      tags,
      note: gejuNote
    };
  }

  function analyzeXiJi(chart, strength, tiaoHou, dist) {
    const dmElIdx = getElIndexOfStem(chart.pillars.day.stemIdx);
    const mother = ELEMENT_LIST[EL_MOTHER[dmElIdx]];
    const self = ELEMENT_LIST[dmElIdx];
    const child = ELEMENT_LIST[EL_CHILD[dmElIdx]];
    const wealth = ELEMENT_LIST[EL_WEALTH[dmElIdx]];
    const office = ELEMENT_LIST[EL_OFFICE[dmElIdx]];

    let yong = [];
    let xi = [];
    let ji = [];
    let reasoning = '';

    if (strength.strengthKey === 'extreme_strong') {
      // 專旺順勢: 印比食傷為喜用, 官殺忌
      yong = [child];
      xi = [self, mother];
      ji = [office];
      reasoning = '原局氣勢極旺、呈現專旺傾向，宜順其旺勢以「食傷」疏導輸出、印比輔助，避開強行對抗主勢的官殺壓力。';
    } else if (strength.strengthKey === 'extreme_weak') {
      // 從格順勢: 取原局最旺的異黨順勢
      const dominant = [
        { el: child, val: dist.weighted[child] },
        { el: wealth, val: dist.weighted[wealth] },
        { el: office, val: dist.weighted[office] }
      ].sort((a, b) => b.val - a.val)[0].el;
      yong = [dominant];
      xi = [child, wealth, office].filter((e) => e !== dominant);
      ji = [mother, self];
      reasoning = '原局日主無根極弱、呈現從格傾向，建議評估順勢策略，優先借重局中主導的資源與舞台（財官食傷）。';
    } else if (strength.strengthKey === 'strong' || strength.strengthKey === 'balanced_strong') {
      // 身強喜洩耗剋
      const scored = [
        { el: office, score: 10 },
        { el: child, score: 9 },
        { el: wealth, score: 8 }
      ];
      scored.forEach((item) => {
        if (dist.rawCounts[item.el] === 0) item.score += 1.5;
      });
      scored.sort((a, b) => b.score - a.score);
      yong = [scored[0].el];
      xi = [scored[1].el, scored[2].el];
      ji = [mother, self];
      reasoning = `按偏強扶抑，取「${yong.join('、')}」疏導平衡，以「${xi.join('、')}」輔助。`;
    } else {
      // 身弱喜生扶
      const scored = [
        { el: mother, score: 10 },
        { el: self, score: 9 }
      ];
      scored.forEach((item) => {
        if (dist.rawCounts[item.el] === 0) item.score += 1.5;
      });
      scored.sort((a, b) => b.score - a.score);
      yong = [scored[0].el];
      xi = [scored[1].el];
      ji = [office, wealth, child];
      reasoning = `按偏弱扶抑，取「${yong.join('、')}」補足生扶，以「${xi.join('、')}」輔助。`;
    }

    let tiaoHouOverride = false;
    let conflict = null;
    const primaryEl = tiaoHou.primaryEl;
    if (ji.includes(primaryEl)) {
      if (EXTREME_CLIMATE_MONTHS.includes(chart.pillars.month.branchIdx)) {
        ji = ji.filter((el) => el !== primaryEl);
        xi.push(primaryEl);
        tiaoHouOverride = true;
        reasoning += `調候首選「${primaryEl}」列入喜神，調候為急，適量即可。`;
      } else {
        conflict = `扶抑將「${primaryEl}」列為忌神，調候則首取「${primaryEl}」，此處以扶抑為主。`;
        reasoning += conflict;
      }
    }

    const used = new Set(yong.concat(xi, ji));
    const xian = ELEMENT_LIST.filter((e) => !used.has(e));

    return {
      yongShen: yong,
      xiShen: xi,
      xianShen: xian,
      jiShen: ji,
      tiaoHouOverride,
      conflict,
      reasoning
    };
  }

  function analyzeChart(chart) {
    const elements = computeElementDistribution(chart);
    const strength = analyzeStrength(chart, elements);
    const tiaoHou = analyzeTiaoHou(chart);
    const xiJi = analyzeXiJi(chart, strength, tiaoHou, elements);
    let alternativeXiJi = null;
    if (strength.borderline) {
      const isWeak = strength.strengthKey === 'balanced_weak' || strength.strengthKey === 'weak';
      const strengthKey = isWeak ? 'balanced_strong' : 'balanced_weak';
      alternativeXiJi = analyzeXiJi(chart, { strengthKey }, tiaoHou, elements);
    }
    const geju = detectGeJu(chart, strength, elements);

    return {
      elements,
      strength,
      tiaoHou,
      xiJi,
      alternativeXiJi,
      geju
    };
  }

  const Analyzer = {
    TIAOHOU_TABLE,
    analyzeChart,
    computeElementDistribution,
    analyzeStrength,
    analyzeTiaoHou,
    analyzeXiJi,
    detectGeJu
  };

  global.BaziAnalyzer = Analyzer;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Analyzer;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
