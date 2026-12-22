(function (global) {
  'use strict';

  const Bazi = (typeof module !== 'undefined' && module.exports)
    ? require('./bazi-engine.js')
    : global.BaziEngine;

  // Strictly excluded fear-mongering expressions
  const FORBIDDEN_TERMS = [
    '血光之災', '孤寡', '短命', '破家', '剋夫', '剋妻', '早夭', '橫死', '牢獄'
  ];

  const DM_ARCHETYPES = {
    甲: {
      core: '參天喬木般的開拓型驅動，重視方向感、原則骨幹與向上成長的空間。',
      shadow: '容易因為堅持「正確道路」而在局部妥協上顯得僵硬，承受過度自我要求。',
      strength: '定錨長線目標、扛起開創專案、成為團隊的穩定脊椎。'
    },
    乙: {
      core: '藤蔓花草般的適應型智慧，擅長借勢連結、軟性滲透與在縫隙中找尋生機。',
      shadow: '容易過度照顧他人期待，或在多重選擇之間耗散核心焦點。',
      strength: '跨界整合、關係維護、靈活調整姿態並維持持久韌性。'
    },
    丙: {
      core: '陽光發散型的影響力特質，天生帶有感染力、表達動能與照亮全域的視野。',
      shadow: '熱情來得快、消耗也快，若缺乏系統收斂，容易陷入高耗能的重複救火。',
      strength: '舞台簡報、品牌發聲、凝聚願景與快速啟動新局。'
    },
    丁: {
      core: '燈火聚光型的洞察力，擅長在細節、人心與暗處裡看見關鍵節點與本質問題。',
      shadow: '內在思慮深、敏感度高，容易對未完成或模糊地帶反覆內耗。',
      strength: '深度研究、策略設計、一對一說服與打造精緻作品。'
    },
    戊: {
      core: '高山城牆般的承載型性格，講求穩定秩序、信用厚重與系統化的風險緩衝。',
      shadow: '啟動新變化前需要較長評估期，偶爾容易把慣性安全感誤認成最佳解。',
      strength: '建立制度、守護底盤、資源統籌與在混亂中提供穩定感。'
    },
    己: {
      core: '田園土壤般的培育型配置，細膩務實、包容度高，善於消化雜訊並轉化為養分。',
      shadow: '習慣替他人承接瑣事，久了容易產生隱性委屈或邊界模糊。',
      strength: '團隊後勤中樞、精細營運、流程優化與育成他人潛力。'
    },
    庚: {
      core: '精鋼鍛造般的決斷力，邏輯直接、行動俐落，面對問題傾向一次切到核心。',
      shadow: '講求效率時語氣偏直，容易忽略對方當下的情緒緩衝需求。',
      strength: '流程改革、攻堅談判、果斷止損與執行高難度指標。'
    },
    辛: {
      core: '珠玉精雕般的審美與標準感，講究質感、精準度、分寸感與專業體面。',
      shadow: '對瑕疵與粗率容忍度低，容易因為過度追求完美而延遲交付。',
      strength: '品質控管、品牌品味、精算分析與高附加價值專業服務。'
    },
    壬: {
      core: '江海奔流般的全局流動性，視野開闊、節奏彈性大，擅長跨區域與多線推進。',
      shadow: '當目標不夠聚焦時，能量容易隨靈感四處分流，難以沉澱出複利。',
      strength: '商業流動、趨勢預判、宏觀佈局與連結異質資源。'
    },
    癸: {
      core: '雨露潤物般的滲透型感知，觀察入微、思維柔軟，擅長在無形中推動改變。',
      shadow: '容易接收過多環境情緒，當邊界未設好時，容易陷入疲乏與猶豫。',
      strength: '心理洞察、內容策展、策略諮詢與細緻的數據／人文分析。'
    }
  };

  const SPOUSE_BRANCH_STYLE = {
    子: '親密需求重視靈魂對話與純粹空間，表面溫和但內心自有一套獨立判斷。',
    丑: '重視可長可久的現實承諾與生活穩定，表達愛意多半靠默默承擔與行動。',
    寅: '關係需要共同成長感與探索張力，欣賞有企圖心、能彼此激發視野的伴侶。',
    卯: '強調相處舒適度、禮貌分寸與情緒美感，偏好不具壓迫感的細膩陪伴。',
    辰: '在意關係中的可靠度與家庭藍圖，偶爾會在責任感與自我空間之間拉鋸。',
    巳: '情感聰明且反應敏捷，容易被有想法、節奏靈動的對象吸引，也需留意溝通留白。',
    午: '互動需要真實溫度與明確回應，重視被看見、被肯定，忌諱長期冷處理。',
    未: '偏向溫厚細水長流，會把體貼藏在細節安排裡，建議適度把真實需求直接說出口。',
    申: '相處講求效率與平等對話，欣賞能一起解決問題、思維清醒的夥伴型關係。',
    酉: '對伴侶的質感、氣場與默契要求清晰，界線清楚、喜歡彼此尊重的成熟互動。',
    戌: '內心注重忠誠與深度信任，建立安全感需要時間，但一旦認定便相當扛責。',
    亥: '包容度高、重視情緒流動與心靈共鳴，需要定期保留獨處時間以避免情緒超載。'
  };

  const ELEMENT_LIFESTYLE = {
    木: {
      env: '多接觸綠植、公園步道、木質調空間與採光通風的書房，讓思緒自然伸展。',
      color: '森林綠、鼠尾草綠、苔蘚綠、溫潤原木色',
      social: '多與成長型、教育型、具有長期視野且情緒溫和的人深度交流。',
      routine: '規律晨間伸展、維持固定就寢時間，善用早上清爽時段做創意與規劃工作。',
      decision: '以「長期複利與成長彈性」作為優先指標，避免短線焦慮驅動的決策。'
    },
    火: {
      env: '選擇明亮、視野開闊、能引入自然陽光的環境，保持工作區清爽有生氣。',
      color: '赤陶紅、暖珊瑚、琥珀橘、米白暖色系',
      social: '多參與能激發表達與創造熱情的場域，靠近行動派與正向回饋清楚的夥伴。',
      routine: '透過間歇運動或戶外曬太陽啟動循環，晚上睡前預留降溫與離線靜心時段。',
      decision: '先寫下核心目標與完成期限，用「公開承諾」推動行動落地，同時預留複盤緩衝。'
    },
    土: {
      env: '偏好結構穩固、收納整齊、帶有陶石與大地肌理的環境，建立安定底盤。',
      color: '燕麥色、卡其棕、暖砂土、深赭石色',
      social: '深耕少數值得信賴、作風務實且講信用的長期合作者與摯友。',
      routine: '重視規律三餐、核心肌力訓練與穩定的生活儀式感，減少高頻作息切換。',
      decision: '運用檢查清單與現金流試算表評估下檔風險，確認邊界後再穩步投入。'
    },
    金: {
      env: '維持桌面極簡、線條俐落、光線清透且噪音低的空間，協助思維迅速收斂。',
      color: '暖金橙、香檳杏、琥珀金、潔淨白色系',
      social: '與邏輯清晰、規則明確、講究交付品質的專業人士互動，果斷斷捨離無效社交。',
      routine: '適合固定節奏的力量訓練與呼吸節律練習，建立明確的工作與休息界線。',
      decision: '導入「二選一框架」與明確停損標準，把模糊焦慮拆解為可執行的條目。'
    },
    水: {
      env: '親近水岸、靜謐咖啡館或低飽和度的簡約空間，並保持空氣流通與適度濕潤。',
      color: '海灣藍、靛青藍、深海藍、霧灰藍',
      social: '連結跨領域、思維開放、具備情報流通能力與同理傾聽特質的對話對象。',
      routine: '重視充足飲水、高品質深層睡眠與游泳／散步等節奏流動型的放鬆活動。',
      decision: '面對重大選擇保留「資訊收集冷卻期」與替代方案 B，不急著在單一情境押注。'
    }
  };

  const ELEMENT_CAREER_TRACKS = {
    木: '教育研發、產品設計、內容策展、生命健康、永續環保、組織成長與文化創意。',
    火: '行銷品牌、媒體傳播、能源科技、社群經營、演說顧問、體驗經濟與AI應用落地。',
    土: '營運管理、建築不動產、供應鏈整合、數據治理、企業內控、資產託管與平台服務。',
    金: '金融風控、法律合規、軟體架構、精密製造、審計精算、外科／復健等高精度專業。',
    水: '國際貿易、數據分析、心理諮商、物流流動、策略研究、旅遊文化與跨界整合。'
  };

  const VARIANT_META = [
    { id: 0, title: '綜合人生戰略視角' },
    { id: 1, title: '職涯商業與財務深度視角' },
    { id: 2, title: '盲派做功與心理動力視角' }
  ];

  function sanitizeForbidden(text) {
    let out = String(text || '');
    for (let i = 0; i < FORBIDDEN_TERMS.length; i++) {
      const term = FORBIDDEN_TERMS[i];
      if (out.includes(term)) {
        out = out.split(term).join('結構性挑戰');
      }
    }
    return out;
  }

  function evaluateElementFavor(el, xiJi) {
    if (xiJi.yongShen.includes(el)) return { level: '用神', score: 2, hint: '高度順風，適宜主動推進' };
    if (xiJi.xiShen.includes(el)) return { level: '喜神', score: 1, hint: '溫和順風，適宜穩健擴張' };
    if (xiJi.jiShen.includes(el)) return { level: '忌神', score: -1, hint: '逆風負荷較高，宜防守減法' };
    return { level: '閒神', score: 0, hint: '中性轉換期，重在調度細節' };
  }

  function resolveLuckSelection(chart, options) {
    const luck = chart.luck;
    let selectedDaYun = null;
    let selectedLiuNian = null;
    let isXiaoYun = false;

    const dyIdx = options && options.selectedDaYunIdx !== undefined
      ? options.selectedDaYunIdx
      : luck.defaultDaYunIdx;
    const lnYear = options && options.selectedLiuNianYear !== undefined
      ? options.selectedLiuNianYear
      : luck.defaultLiuNianYear;

    if (dyIdx === -1 && luck.xiaoYunYears.length > 0) {
      isXiaoYun = true;
      const xy = luck.xiaoYunYears.find((x) => x.year === lnYear) || luck.xiaoYunYears[0];
      selectedDaYun = { label: `小運（${xy.year}年）`, pillar: xy.xiaoYun, startAge: xy.nominalAge, endAge: xy.nominalAge };
      selectedLiuNian = { year: xy.year, nominalAge: xy.nominalAge, pillar: xy.liuNian };
    } else {
      const dyObj = luck.daYun.find((d) => d.index === dyIdx) || luck.daYun[0];
      selectedDaYun = {
        label: `${dyObj.pillar.gz}大運（${dyObj.startAge}–${dyObj.endAge}歲・${dyObj.startYear}–${dyObj.endYear}）`,
        pillar: dyObj.pillar,
        startAge: dyObj.startAge,
        endAge: dyObj.endAge,
        startYear: dyObj.startYear,
        endYear: dyObj.endYear
      };
      selectedLiuNian = dyObj.liuNian.find((l) => l.year === lnYear) || dyObj.liuNian[0];
    }

    return { selectedDaYun, selectedLiuNian, isXiaoYun };
  }

  function generateStrategicReading(chart, analysis, options = {}) {
    const variant = Number(options.variant || 0) % VARIANT_META.length;
    const meta = VARIANT_META[variant];
    const hourUnknown = Boolean(chart.input.hourUnknown);
    const dmStem = chart.pillars.day.stem;
    const dmBranch = chart.pillars.day.branch;
    const dmEl = chart.pillars.day.stemElement;
    const dmArch = DM_ARCHETYPES[dmStem];
    const xiJi = analysis.xiJi;
    const strength = analysis.strength;
    const tiaoHou = analysis.tiaoHou;
    const geju = analysis.geju;
    const primaryEl = xiJi.yongShen[0] || dmEl;
    const secondaryEl = xiJi.xiShen[0] || primaryEl;

    const { selectedDaYun, selectedLiuNian } = resolveLuckSelection(chart, options);
    const sixInter = Bazi.getSixPillarInteractions(chart, selectedDaYun.pillar, selectedLiuNian.pillar);
    const luckTriggers = sixInter.stemItems.concat(sixInter.branchItems).filter((it) => it.scope === 'luck');
    const natalInteractions = chart.interactions.stemItems.concat(chart.interactions.branchItems);

    const unknownCaveat = hourUnknown
      ? '【盤面說明】本次為「時辰不詳」三柱分析，解讀聚焦於年、月、日主軸與大運流年節奏，不臆測晚年與時柱細節。'
      : '';

    // Dimension 1: 核心人格與出廠配置
    const dim1Paragraphs = [];
    if (unknownCaveat) dim1Paragraphs.push(unknownCaveat);
    if (variant === 0) {
      dim1Paragraphs.push(
        `你的出廠配置以「${dmStem}${dmEl}」為核心作業系統：${dmArch.core}日坐「${dmBranch}（${chart.pillars.day.hidden[0].tenGodFull}）」，意味著你在私領域與壓力下最常啟動的內核模式，是${SPOUSE_BRANCH_STYLE[dmBranch]}`
      );
      dim1Paragraphs.push(
        `從格局與能量結構來看，主軸屬於「${geju.title}」（${geju.basis}），${geju.note}目前日主判斷為「${strength.strengthLevel}」（生扶 ${strength.supportPct}% vs 剋洩耗 ${strength.drainPct}%），在氣候調候上為「${tiaoHou.climate}」——${tiaoHou.note}`
      );
    } else if (variant === 1) {
      dim1Paragraphs.push(
        `若把這張命盤視為一份「個人能力白皮書」，你的「${dmStem}${dmEl}」核心優勢在於：${dmArch.strength}依${geju.basis}判為「${geju.title}」，可作為理解處事風格的參考。`
      );
      dim1Paragraphs.push(
        `${dmArch.shadow}生扶佔 ${strength.supportPct}%，剋洩耗佔 ${strength.drainPct}%。${tiaoHou.note}`
      );
    } else {
      const mMain = chart.pillars.month.hidden[0].tenGodFull;
      dim1Paragraphs.push(
        `從盲派「體用做功」的角度看，你以「${dmStem}${dmEl}」日主與印比為體，以月令「${mMain}」及財官食傷為外部對話的舞台。${dmArch.core}`
      );
      dim1Paragraphs.push(
        `心理動力層面上，${dmArch.shadow}配合「${geju.title}」的驅動，你往往在解決具體問題與建立秩序感時最能獲得內在踏實。${tiaoHou.note}`
      );
    }
    if (geju.schoolNote) dim1Paragraphs.push(geju.schoolNote);
    if (strength.borderlineNote && analysis.alternativeXiJi) {
      const alt = analysis.alternativeXiJi;
      dim1Paragraphs.push(`${strength.borderlineNote}。另一種取法為用神「${alt.yongShen.join('、')}」、喜神「${alt.xiShen.join('、')}」、忌神「${alt.jiShen.join('、')}」。${alt.reasoning}`);
    }
    if (natalInteractions.length > 0) {
      const sample = natalInteractions.slice(0, 3).map((x) => x.detail).join('、');
      dim1Paragraphs.push(
        `原局存在「${sample}」的結構互動。轉譯到現代心理學語言，這代表你的內在同時運轉著多套價值需求——並非矛盾缺陷，而是能同時理解不同立場的切換能力；只要辨識觸發情境，就能把拉扯轉化成彈性。`
      );
    } else {
      dim1Paragraphs.push('原局干支互動清純穩定，內在衝突與耗損較低，優勢在於一旦確立方向就能穩定推進；同時也需適時借重外部挑戰維持進化速度。');
    }

    // Dimension 2: 事業定位與財富密碼
    const wealthScore = chart.pillars.hour
      ? [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour]
      : [chart.pillars.year, chart.pillars.month, chart.pillars.day];
    const tgCounts = {};
    wealthScore.forEach((p) => {
      if (p.role !== 'day') tgCounts[p.mainStar] = (tgCounts[p.mainStar] || 0) + 1;
      p.hidden.forEach((h) => {
        tgCounts[h.tenGodFull] = (tgCounts[h.tenGodFull] || 0) + 0.5;
      });
    });
    const hasOutput = (tgCounts['食神'] || 0) + (tgCounts['傷官'] || 0) >= 1;
    const hasWealth = (tgCounts['正財'] || 0) + (tgCounts['偏財'] || 0) >= 1;
    const hasOffice = (tgCounts['正官'] || 0) + (tgCounts['七殺'] || 0) >= 1;

    const wealthEngine = hasOutput && hasWealth
      ? '「輸出轉現引擎」：靠專業作品、產品服務、表達力或技術交付把洞察轉為現金流。'
      : (hasOffice
        ? '「信用平台引擎」：適合在具備制度規模的平台、專案領導或高門檻專業中放大單位時間價值。'
        : '「系統積累引擎」：重視資產穩定配置、知識複利與長期合作口碑，避免高槓桿短線博弈。');

    const roleAdvice = (geju.tags.includes('食神生財') || geju.tags.includes('傷官生財'))
      ? '最適合擔任「從 0 到 1 產品／內容／業務創價者」，讓市場直接為你的專業產出定價。'
      : (geju.tags.includes('殺印相生') || geju.tags.includes('官印相生'))
        ? '適合「策略幕僚、專案負責、知識型管理或制度建立者」，在複雜局勢中將混亂整理為可執行方案。'
        : `可圍繞「${geju.mainPattern}」核心定位，選擇能放大你長線優勢的角色，而非單純迎合短期熱點。`;

    const dim2Paragraphs = [
      `你的財富生成主引擎屬於${wealthEngine}${roleAdvice}`,
      `依喜用五行「${xiJi.yongShen.join('、')}」與輔助「${xiJi.xiShen.join('、')}」轉譯為現代商業賽道，優先關注：${ELEMENT_CAREER_TRACKS[primaryEl]}${secondaryEl !== primaryEl ? `其次也可結合：${ELEMENT_CAREER_TRACKS[secondaryEl]}` : ''}`,
      variant === 1
        ? `財務風控（行為經濟學視角）：特別留意「過度自信偏誤」與「沉沒成本謬誤」。建議建立雙帳戶制度——生活現金流與成長型資產分離，並為每次大額投資或轉職設定明確的停損與驗證里程碑，讓「${xiJi.jiShen.join('、')}」代表的消耗風險鎖定在可控邊界內。`
        : `行為經濟學提醒：決策時請定期檢視是否因「損失厭惡」而錯過升級機會，或因「從眾效應」投入自己並不熟悉的標的。將財務目標寫成可量化的季度指標，能大幅發揮這張命盤的長線複利。`
    ];

    // Dimension 3: 親密關係與社交邊界
    const dBranchInter = natalInteractions.filter((it) => it.pillars.includes('日柱'));
    const dim3Paragraphs = [
      `日支（配偶宮）坐「${dmBranch}」，顯示你在親密關係與核心合作中的依附節奏：${SPOUSE_BRANCH_STYLE[dmBranch]}`,
      dBranchInter.length > 0
        ? `日柱參與了「${dBranchInter.slice(0, 2).map((x) => x.detail).join('、')}」，代表關係裡容易出現觀點磨合或節奏調整的課題。與其追求「永遠意見一致」，更重要的是建立清晰的溝通協議：把需求講具體、把底線講明白，避免在累積情緒後突然抽離或爆發。`
        : '日支結構相對平穩，你在關係中具備穩定的安全感與陪跑能力。需要留意的是別因為習慣維持和平而壓抑細微不滿，定期進行「情緒對帳」會讓親密感更有生命力。',
      `社交邊界建議：你最適合「低內耗、高互信」的關係篩選原則。面對消耗能量、只談情緒卻不願共同解決問題的互動，適度調降投入比重；將有限心力保留給價值觀對齊、尊重彼此獨立空間的伴侶與夥伴。`
    ];

    // Dimension 4: 時代週期與大運流年節奏（宜／忌）
    const dyStemEval = selectedDaYun.pillar ? evaluateElementFavor(selectedDaYun.pillar.stemElement, xiJi) : null;
    const dyBrEval = selectedDaYun.pillar ? evaluateElementFavor(selectedDaYun.pillar.branchElement, xiJi) : null;
    const lnStemEval = evaluateElementFavor(selectedLiuNian.pillar.stemElement, xiJi);
    const lnBrEval = evaluateElementFavor(selectedLiuNian.pillar.branchElement, xiJi);

    const netScore = (dyStemEval ? dyStemEval.score : 0)
      + (dyBrEval ? dyBrEval.score : 0)
      + lnStemEval.score + lnBrEval.score;

    let climatePhase = '結構換檔期（穩中有動）';
    let yiList = [];
    let jiList = [];

    if (netScore >= 2) {
      climatePhase = '順風擴張期（主動推進）';
      yiList = [
        '放大核心作品或專案能見度，主動爭取跨部門主導與談判籌碼',
        '適度配置學習投資與長期資本，驗證可複製的商業模式',
        '主動結識同頻且層級互補的合作夥伴，拓展高品質人脈網絡'
      ];
      jiList = [
        '避免因順風產生僥倖心理而忽略合約細節與現金流緩衝',
        '避免戰線開得過寬，一次只聚焦 1–2 項高槓桿主線任務',
        '避免透支睡眠與恢復時間，保持輸出品質的續航力'
      ];
    } else if (netScore <= -2) {
      climatePhase = '逆風蓄力期（防守優化）';
      yiList = [
        '做減法與流程瘦身，清理低回報專案、冗餘訂閱與高內耗社交',
        '優先修補底盤：深化專業認證、健康體能與穩健緊急預備金',
        '將重大決策改為「小步試錯」，先做 MVP 驗證再決定是否放大'
      ];
      jiList = [
        '避免在情緒焦慮或外界催促下進行高槓桿投資與衝動轉職',
        '避免把全部安全感押注於單一客戶、單一專案或口頭承諾',
        '避免過度自我歸責；天氣轉涼不是你能力變差，而是適合整裝的季節'
      ];
    } else {
      climatePhase = '平穩調校期（整固升級）';
      yiList = [
        '維持雙軌節奏：穩住主業現金流，同時撥出固定比例探索副線驗證',
        '針對「' + xiJi.yongShen.join('、') + '」相關能力做系統性補給與專案累積',
        '盤點過去一年的投入產出比，為下一個換運節點預先卡位'
      ];
      jiList = [
        '避免在資訊不足時倉促終止原本穩健的合作關係',
        '避免長期停留在舒適區只重複熟悉動作，錯過結構升級視窗',
        '避免忽略身體微訊號與情緒疲勞的早期提醒'
      ];
    }

    const luckTriggerText = luckTriggers.length > 0
      ? `六柱動態引動：「${luckTriggers.slice(0, 4).map((x) => x.detail).join('、')}」，象徵今年在對應生活領域（如職涯位置、合約財務、人際合作或環境移動）容易出現外部事件觸發與重新排序，宜主動掌握主導權而非被動因應。`
      : '六柱干支呈現平順銜接，沒有劇烈外部對沖，適合按部就班執行年度里程碑。';

    const dim4Intro = `當前檢視週期：${selectedDaYun.label} × ${selectedLiuNian.year} ${selectedLiuNian.pillar.gz}流年（虛歲 ${selectedLiuNian.nominalAge} 歲）。整體氣象屬於「${climatePhase}」。${dyStemEval ? `大運干支五行（${selectedDaYun.pillar.stemElement}${selectedDaYun.pillar.branchElement}）對原局偏向「${dyStemEval.level}／${dyBrEval.level}」；` : ''}流年干支（${selectedLiuNian.pillar.stemElement}${selectedLiuNian.pillar.branchElement}）偏向「${lnStemEval.level}／${lnBrEval.level}」。`;

    // Dimension 5: 五行能量調頻建議
    const envGuide = ELEMENT_LIFESTYLE[primaryEl];
    const auxGuide = ELEMENT_LIFESTYLE[secondaryEl];
    const dim5Items = [
      { key: '環境', text: envGuide.env },
      { key: '色彩', text: `日常穿搭、桌面或筆記工具優先融入「${envGuide.color}」${secondaryEl !== primaryEl ? `，搭配點綴「${auxGuide.color}」` : ''}，作為視覺與心理的錨定提醒。` },
      { key: '社交', text: envGuide.social },
      { key: '作息', text: envGuide.routine },
      { key: '決策', text: envGuide.decision }
    ];

    const reading = {
      variant,
      variantTitle: meta.title,
      generatedAt: new Date().toISOString(),
      luckContext: {
        daYunLabel: selectedDaYun.label,
        liuNianLabel: `${selectedLiuNian.year} ${selectedLiuNian.pillar.gz}（${selectedLiuNian.nominalAge}歲）`,
        climatePhase,
        selectedDaYunIdx: options.selectedDaYunIdx !== undefined ? options.selectedDaYunIdx : chart.luck.defaultDaYunIdx,
        selectedLiuNianYear: selectedLiuNian.year
      },
      summaryBanner: sanitizeForbidden(
        '八字是你的出廠配置與時代天氣預報，不是人生判決書；看懂氣候，才能主動配置資源與節奏。'
      ),
      dimensions: [
        {
          id: 1,
          title: '核心人格與出廠配置',
          paragraphs: dim1Paragraphs.map(sanitizeForbidden)
        },
        {
          id: 2,
          title: '事業定位與財富密碼',
          paragraphs: dim2Paragraphs.map(sanitizeForbidden)
        },
        {
          id: 3,
          title: '親密關係與社交邊界',
          paragraphs: dim3Paragraphs.map(sanitizeForbidden)
        },
        {
          id: 4,
          title: '時代週期與大運流年節奏',
          paragraphs: [sanitizeForbidden(dim4Intro), sanitizeForbidden(luckTriggerText)],
          yi: yiList.map(sanitizeForbidden),
          ji: jiList.map(sanitizeForbidden)
        },
        {
          id: 5,
          title: '五行能量調頻建議',
          paragraphs: [
            `以喜用核心「${xiJi.yongShen.join('、')}」與輔助「${xiJi.xiShen.join('、')}」為調頻軸線，將命理轉化為每天做得到的生活習慣：`,
            ...(xiJi.tiaoHouOverride || xiJi.conflict ? [xiJi.reasoning] : [])
          ].map(sanitizeForbidden),
          items: dim5Items.map((it) => ({ key: it.key, text: sanitizeForbidden(it.text) }))
        }
      ]
    };

    return reading;
  }

  function formatReadingAsText(chart, analysis, reading) {
    const lines = [];
    const nameLabel = chart.input.name ? `${chart.input.name}｜` : '';
    lines.push(`【八字戰略解盤】${nameLabel}${chart.display.genderLabel}`);
    lines.push(`西曆：${chart.display.solarStr}（${chart.input.tzId}／${chart.display.ziRuleLabel}）`);
    lines.push(`農曆：${chart.display.lunarStr}`);
    lines.push(`四柱：${chart.display.eightCharStr}`);
    lines.push(`格局：${analysis.geju.title}｜${analysis.strength.strengthLevel}`);
    lines.push(`喜用：用神 ${analysis.xiJi.yongShen.join('、')}／喜神 ${analysis.xiJi.xiShen.join('、')}／忌神 ${analysis.xiJi.jiShen.join('、')}`);
    lines.push(`檢視週期：${reading.luckContext.daYunLabel} × ${reading.luckContext.liuNianLabel}`);
    lines.push(`視角：${reading.variantTitle}`);
    lines.push('');
    lines.push(reading.summaryBanner);
    lines.push('');

    for (let i = 0; i < reading.dimensions.length; i++) {
      const dim = reading.dimensions[i];
      lines.push(`■ ${dim.id}. ${dim.title}`);
      (dim.paragraphs || []).forEach((p) => lines.push(p));
      if (dim.yi && dim.yi.length) {
        lines.push('【宜】');
        dim.yi.forEach((item) => lines.push(`・${item}`));
      }
      if (dim.ji && dim.ji.length) {
        lines.push('【忌】');
        dim.ji.forEach((item) => lines.push(`・${item}`));
      }
      if (dim.items && dim.items.length) {
        dim.items.forEach((it) => lines.push(`・${it.key}：${it.text}`));
      }
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  const Interpreter = {
    FORBIDDEN_TERMS,
    VARIANT_META,
    generateStrategicReading,
    formatReadingAsText
  };

  global.BaziInterpreter = Interpreter;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Interpreter;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
