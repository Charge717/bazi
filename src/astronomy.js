(function (global) {
  'use strict';

  const RAD = Math.PI / 180;
  const MS_PER_DAY = 86400000;
  const JD_UNIX_EPOCH = 2440587.5;
  const UTC8_OFFSET_DAYS = 8 / 24;

  const SOLAR_TERM_NAMES = [
    '小寒', '大寒', '立春', '雨水', '驚蟄', '春分',
    '清明', '穀雨', '立夏', '小滿', '芒種', '夏至',
    '小暑', '大暑', '立秋', '處暑', '白露', '秋分',
    '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
  ];

  const SOLAR_TERM_DEGS = [
    285, 300, 315, 330, 345, 0,
    15, 30, 45, 60, 75, 90,
    105, 120, 135, 150, 165, 180,
    195, 210, 225, 240, 255, 270
  ];

  const LUNAR_MONTH_CN = [
    '', '正月', '二月', '三月', '四月', '五月', '六月',
    '七月', '八月', '九月', '十月', '冬月', '臘月'
  ];

  const LUNAR_DAY_CN = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];

  const WEEKDAY_CN = ['日', '一', '二', '三', '四', '五', '六'];

  const L0_TERMS = [
    [175347046, 0, 0],
    [3341656, 4.6692568, 6283.0758500],
    [34894, 4.62610, 12566.15170],
    [3497, 2.7441, 5753.3849],
    [3418, 2.8289, 3.5231],
    [3136, 3.6277, 77713.7715],
    [2676, 4.4181, 7860.4194],
    [2343, 6.1352, 3930.2097],
    [1324, 0.7425, 11506.7698],
    [1273, 2.0371, 529.6910],
    [1199, 1.1096, 1577.3435],
    [990, 5.233, 5884.927],
    [902, 2.045, 26.298],
    [857, 3.508, 398.149],
    [780, 1.179, 5223.694],
    [753, 2.533, 5507.553],
    [505, 4.583, 18849.228],
    [492, 4.205, 775.523],
    [357, 2.920, 0.067],
    [317, 5.849, 11790.629],
    [284, 1.899, 796.298],
    [271, 0.315, 10977.079],
    [243, 0.345, 5486.778],
    [206, 4.806, 2544.314],
    [205, 1.869, 5573.143],
    [202, 2.458, 6069.777],
    [156, 0.833, 213.299],
    [132, 3.411, 2942.463],
    [126, 1.083, 20.775],
    [115, 0.645, 0.980],
    [103, 0.636, 4694.003],
    [102, 0.976, 15720.839],
    [102, 4.267, 7.114],
    [99, 6.21, 2146.17],
    [98, 0.68, 155.42],
    [86, 5.98, 161000.69],
    [85, 1.30, 6275.96],
    [85, 3.67, 71430.70],
    [80, 1.81, 17260.15],
    [79, 3.04, 12036.46],
    [75, 1.76, 5088.63],
    [74, 3.50, 3154.69],
    [74, 4.68, 801.82],
    [70, 0.83, 9437.76],
    [62, 3.98, 8827.39],
    [61, 1.82, 7084.90],
    [57, 2.78, 6286.60],
    [56, 4.39, 14143.50],
    [56, 3.47, 6279.55],
    [52, 0.19, 12139.55],
    [52, 1.33, 1748.02],
    [51, 0.28, 5856.48],
    [49, 0.49, 1194.45],
    [41, 5.37, 8429.24],
    [41, 2.40, 19651.05],
    [39, 6.17, 10447.39],
    [37, 6.04, 10213.29],
    [37, 2.57, 1059.38],
    [36, 1.71, 2352.87],
    [36, 1.78, 6812.77],
    [33, 0.59, 17789.85],
    [30, 0.44, 83996.85],
    [30, 2.74, 1349.87],
    [25, 3.16, 4690.48]
  ];

  const L1_TERMS = [
    [628331966747, 0, 0],
    [206059, 2.678235, 6283.075850],
    [4303, 2.6351, 12566.1517],
    [425, 1.590, 3.523],
    [119, 5.796, 26.298],
    [109, 2.966, 1577.344],
    [93, 2.59, 18849.23],
    [72, 1.14, 529.69],
    [68, 1.87, 398.15],
    [67, 4.41, 5507.55],
    [59, 2.89, 5223.69],
    [56, 2.17, 155.42],
    [45, 0.40, 796.30],
    [36, 0.47, 775.52],
    [29, 2.65, 7.11],
    [21, 5.34, 0.98],
    [19, 1.85, 5486.78],
    [19, 4.97, 213.30],
    [17, 2.99, 6275.96],
    [16, 0.03, 2544.31],
    [16, 1.43, 2146.17],
    [15, 1.21, 10977.08],
    [12, 2.83, 1748.02],
    [12, 3.26, 5088.63],
    [12, 5.27, 1194.45],
    [12, 2.08, 4694.00],
    [11, 0.77, 553.57],
    [10, 1.30, 6286.60],
    [10, 4.24, 1349.87],
    [9, 2.70, 242.73],
    [9, 5.64, 951.72],
    [8, 5.30, 2352.87],
    [6, 2.65, 9437.76],
    [6, 4.67, 4690.48]
  ];

  const L2_TERMS = [
    [52919, 0, 0],
    [8720, 1.0721, 6283.0758],
    [309, 0.867, 12566.152],
    [27, 0.05, 3.52],
    [16, 5.19, 26.30],
    [16, 3.68, 155.42],
    [10, 0.76, 18849.23],
    [9, 2.06, 77713.77],
    [7, 0.83, 775.52],
    [5, 4.66, 1577.34],
    [4, 1.03, 7.11],
    [4, 3.44, 5573.14],
    [3, 5.14, 796.30],
    [3, 6.05, 5507.55],
    [3, 1.19, 242.73],
    [3, 6.12, 529.69],
    [3, 0.31, 398.15],
    [3, 2.28, 553.57],
    [2, 4.38, 5223.69],
    [2, 3.75, 0.98]
  ];

  const L3_TERMS = [
    [289, 5.844, 6283.076],
    [35, 0, 0],
    [17, 5.49, 12566.15],
    [3, 5.20, 155.42],
    [1, 4.72, 3.52],
    [1, 5.30, 18849.23],
    [1, 5.97, 242.73]
  ];

  const L4_TERMS = [
    [114, 3.142, 0],
    [8, 4.13, 6283.08],
    [1, 3.84, 12566.15]
  ];

  const L5_TERMS = [
    [1, 3.14, 0]
  ];

  const solarTermCache = new Map();
  const solarTermsYearCache = new Map();
  const suiCache = new Map();

  function norm360(x) {
    return ((x % 360) + 360) % 360;
  }

  function sumSeries(terms, tau) {
    let s = 0;
    for (let i = 0; i < terms.length; i++) {
      s += terms[i][0] * Math.cos(terms[i][1] + terms[i][2] * tau);
    }
    return s;
  }

  // Espenak & Meeus polynomial approximations for Delta T (TT - UT, seconds)
  function deltaT(year) {
    if (year >= 2005 && year < 2050) {
      const t = year - 2000;
      return 62.92 + 0.32217 * t + 0.005589 * t * t;
    }
    if (year >= 1986 && year < 2005) {
      const t = year - 2000;
      return 63.86 + 0.3345 * t - 0.060374 * t * t
        + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5;
    }
    if (year >= 1961 && year < 1986) {
      const t = year - 1975;
      return 45.45 + 1.067 * t - (t * t) / 260 - (t ** 3) / 718;
    }
    if (year >= 1941 && year < 1961) {
      const t = year - 1950;
      return 29.07 + 0.407 * t - (t * t) / 233 + (t ** 3) / 2547;
    }
    if (year >= 1920 && year < 1941) {
      const t = year - 1920;
      return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3;
    }
    if (year >= 1900 && year < 1920) {
      const t = year - 1900;
      return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
    }
    if (year >= 2050 && year <= 2150) {
      return -20 + 32 * ((year - 1820) / 100) ** 2 - 0.5628 * (2150 - year);
    }
    const u = (year - 1820) / 100;
    return -20 + 32 * u * u;
  }

  // Apparent solar ecliptic longitude (degrees) using VSOP87D + FK5 + nutation + aberration
  function sunApparentLon(jde) {
    const tau = (jde - 2451545.0) / 365250.0;
    const L = (
      sumSeries(L0_TERMS, tau)
      + sumSeries(L1_TERMS, tau) * tau
      + sumSeries(L2_TERMS, tau) * tau * tau
      + sumSeries(L3_TERMS, tau) * tau ** 3
      + sumSeries(L4_TERMS, tau) * tau ** 4
      + sumSeries(L5_TERMS, tau) * tau ** 5
    ) / 1e8;

    let theta = norm360(L / RAD + 180.0);
    const T = tau * 10;
    // FK5 system conversion (Meeus Ch. 25, eq. 25.9)
    theta -= 0.09033 / 3600.0;

    // Nutation in longitude (Meeus Ch. 22)
    const omega = norm360(125.04452 - 1934.136261 * T) * RAD;
    const Ls = norm360(280.4665 + 36000.7698 * T) * RAD;
    const Lm = norm360(218.3165 + 481267.8813 * T) * RAD;
    const dPsi = (
      -17.20 * Math.sin(omega)
      - 1.32 * Math.sin(2 * Ls)
      - 0.23 * Math.sin(2 * Lm)
      + 0.21 * Math.sin(2 * omega)
    ) / 3600.0;

    // Aberration (Meeus Ch. 25: -20.4898" / R)
    const M = norm360(357.52911 + 35999.05029 * T) * RAD;
    const R = 1.00014 - 0.01671 * Math.cos(M) - 0.00014 * Math.cos(2 * M);
    const aber = -20.4898 / (3600.0 * R);

    return norm360(theta + dPsi + aber);
  }

  function getEquationOfTimeMinutes(utcMs) {
    const instant = new Date(utcMs);
    const year = instant.getUTCFullYear();
    const yearFraction = (utcMs - Date.UTC(year, 0, 1)) / (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1));
    const jde = JD_UNIX_EPOCH + utcMs / MS_PER_DAY + deltaT(year + yearFraction) / 86400;
    const T = (jde - 2451545.0) / 36525;
    const meanLon = norm360(280.4664567 + 36000.76982779 * T + 0.0003032028 * T ** 2);
    const lon = sunApparentLon(jde) * RAD;
    const meanObliquity = (23 + (26 + (21.448 - 46.815 * T - 0.00059 * T ** 2 + 0.001813 * T ** 3) / 60) / 60) * RAD;
    const rightAscension = Math.atan2(Math.cos(meanObliquity) * Math.sin(lon), Math.cos(lon)) / RAD;
    // Meeus: mean solar longitude minus apparent right ascension, with aberration.
    // Mean obliquity and omitting the separate nutation term affect this by under 2 seconds.
    return (norm360(meanLon - 0.0057183 - rightAscension + 180) - 180) * 4;
  }

  // Returns UT Julian Day for a given Gregorian year and solar ecliptic longitude target (0..345 step 15)
  function findSolarTermJD(year, targetDeg) {
    const deg = norm360(targetDeg);
    const key = `${year}:${deg}`;
    if (solarTermCache.has(key)) return solarTermCache.get(key);

    const degOffset = norm360(deg - 285);
    const approxDayOfYear = 5 + (degOffset * 365.2422) / 360;
    let jde = (Date.UTC(year, 0, 1) / MS_PER_DAY + JD_UNIX_EPOCH) + approxDayOfYear;

    for (let i = 0; i < 14; i++) {
      let diff = sunApparentLon(jde) - deg;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      if (Math.abs(diff) < 1e-8) break;
      jde -= diff * (365.2422 / 360);
    }

    const dt = deltaT(year + approxDayOfYear / 365.25);
    const jdUT = jde - dt / 86400.0;
    solarTermCache.set(key, jdUT);
    return jdUT;
  }

  function jdUTToUtcMs(jdUT) {
    return Math.round(((jdUT - JD_UNIX_EPOCH) * MS_PER_DAY) / 1000) * 1000;
  }

  function jdUTToDayNumUTC8(jdUT) {
    return Math.floor(jdUT - JD_UNIX_EPOCH + UTC8_OFFSET_DAYS);
  }

  function getSolarTermsForYear(year) {
    if (solarTermsYearCache.has(year)) return solarTermsYearCache.get(year);
    const list = [];
    for (let i = 0; i < 24; i++) {
      const jdUT = findSolarTermJD(year, SOLAR_TERM_DEGS[i]);
      list.push({
        index: i,
        name: SOLAR_TERM_NAMES[i],
        deg: SOLAR_TERM_DEGS[i],
        isJie: i % 2 === 0,
        year,
        jdUT,
        utcMs: jdUTToUtcMs(jdUT)
      });
    }
    solarTermsYearCache.set(year, list);
    return list;
  }

  // Meeus Ch. 49 True New Moon JDE (all 25 primary + 14 planetary terms)
  function newMoonJDE(k) {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const T4 = T3 * T;

    const jde = 2451550.09766
      + 29.530588861 * k
      + 0.00015437 * T2
      - 0.000000150 * T3
      + 0.00000000073 * T4;

    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const M = norm360(2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * RAD;
    const Mp = norm360(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * RAD;
    const F = norm360(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * RAD;
    const O = norm360(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * RAD;

    const corr = -0.40720 * Math.sin(Mp)
      + 0.17241 * E * Math.sin(M)
      + 0.01608 * Math.sin(2 * Mp)
      + 0.01039 * Math.sin(2 * F)
      + 0.00739 * E * Math.sin(Mp - M)
      - 0.00514 * E * Math.sin(Mp + M)
      + 0.00208 * E * E * Math.sin(2 * M)
      - 0.00111 * Math.sin(Mp - 2 * F)
      - 0.00057 * Math.sin(Mp + 2 * F)
      + 0.00056 * E * Math.sin(2 * Mp + M)
      - 0.00042 * Math.sin(3 * Mp)
      + 0.00042 * E * Math.sin(M + 2 * F)
      + 0.00038 * E * Math.sin(M - 2 * F)
      - 0.00024 * E * Math.sin(2 * Mp - M)
      - 0.00017 * Math.sin(O)
      - 0.00007 * Math.sin(Mp + 2 * M)
      + 0.00004 * Math.sin(2 * Mp - 2 * F)
      + 0.00004 * Math.sin(3 * M)
      + 0.00003 * Math.sin(Mp + M - 2 * F)
      + 0.00003 * Math.sin(2 * Mp + 2 * F)
      - 0.00003 * Math.sin(Mp + M + 2 * F)
      + 0.00003 * Math.sin(Mp - M + 2 * F)
      - 0.00002 * Math.sin(Mp - M - 2 * F)
      - 0.00002 * Math.sin(3 * Mp + M)
      + 0.00002 * Math.sin(4 * Mp);

    const A1 = norm360(299.77 + 0.107408 * k - 0.009173 * T2) * RAD;
    const A2 = norm360(251.88 + 0.016321 * k) * RAD;
    const A3 = norm360(251.83 + 26.651886 * k) * RAD;
    const A4 = norm360(349.42 + 36.412478 * k) * RAD;
    const A5 = norm360(84.66 + 18.206239 * k) * RAD;
    const A6 = norm360(141.74 + 53.303771 * k) * RAD;
    const A7 = norm360(207.14 + 2.453732 * k) * RAD;
    const A8 = norm360(154.84 + 7.306860 * k) * RAD;
    const A9 = norm360(34.52 + 27.261239 * k) * RAD;
    const A10 = norm360(207.19 + 0.121824 * k) * RAD;
    const A11 = norm360(291.34 + 1.844379 * k) * RAD;
    const A12 = norm360(161.72 + 24.198154 * k) * RAD;
    const A13 = norm360(239.56 + 25.513099 * k) * RAD;
    const A14 = norm360(331.55 + 3.592518 * k) * RAD;

    const plan = 0.000325 * Math.sin(A1)
      + 0.000165 * Math.sin(A2)
      + 0.000164 * Math.sin(A3)
      + 0.000126 * Math.sin(A4)
      + 0.000110 * Math.sin(A5)
      + 0.000062 * Math.sin(A6)
      + 0.000060 * Math.sin(A7)
      + 0.000056 * Math.sin(A8)
      + 0.000047 * Math.sin(A9)
      + 0.000042 * Math.sin(A10)
      + 0.000040 * Math.sin(A11)
      + 0.000037 * Math.sin(A12)
      + 0.000035 * Math.sin(A13)
      + 0.000023 * Math.sin(A14);

    return jde + corr + plan;
  }

  function newMoonDayUTC8(k) {
    const jde = newMoonJDE(k);
    const approxYear = 2000 + (k + 0.5) / 12.3685;
    const jdUT = jde - deltaT(approxYear) / 86400.0;
    return jdUTToDayNumUTC8(jdUT);
  }

  // GB/T 33661-2017 Sui builder: from Winter Solstice of (year - 1) to Winter Solstice of (year)
  function buildSui(year) {
    if (suiCache.has(year)) return suiCache.get(year);

    const ws0Day = jdUTToDayNumUTC8(findSolarTermJD(year - 1, 270));
    const ws1Day = jdUTToDayNumUTC8(findSolarTermJD(year, 270));

    let k = Math.floor((year - 1 - 2000 + 11.5 / 12) * 12.3685);
    while (newMoonDayUTC8(k + 1) <= ws0Day) k++;
    while (newMoonDayUTC8(k) > ws0Day) k--;

    const months = [];
    let kk = k;
    while (true) {
      const d0 = newMoonDayUTC8(kk);
      const d1 = newMoonDayUTC8(kk + 1);
      if (d0 > ws1Day) break;
      months.push({ k: kk, startDay: d0, days: d1 - d0 });
      kk++;
    }

    const numBetween = months.length - 1;
    let leapIdx = -1;
    if (numBetween === 13) {
      // Exact Zhongqi days in UTC+8 between ws0 and ws1
      const zqDays = [];
      for (let m = 1; m <= 11; m++) {
        const deg = norm360(270 + m * 30);
        zqDays.push(jdUTToDayNumUTC8(findSolarTermJD(year, deg)));
      }
      for (let i = 1; i <= 12; i++) {
        const s = months[i].startDay;
        const e = s + months[i].days;
        const hasZQ = zqDays.some((d) => d >= s && d < e);
        if (!hasZQ) {
          leapIdx = i;
          break;
        }
      }
    }

    let curM = 11;
    let curY = year - 1;
    const res = [];
    for (let i = 0; i < numBetween; i++) {
      if (i === leapIdx) {
        res.push({
          lYear: curY,
          lMonth: curM,
          isLeap: true,
          startDay: months[i].startDay,
          days: months[i].days
        });
      } else {
        if (i > 0) {
          curM++;
          if (curM === 13) {
            curM = 1;
            curY++;
          }
        }
        res.push({
          lYear: curY,
          lMonth: curM,
          isLeap: false,
          startDay: months[i].startDay,
          days: months[i].days
        });
      }
    }

    suiCache.set(year, res);
    return res;
  }

  function getLunarYearMonths(lYear) {
    const s1 = buildSui(lYear);
    const s2 = buildSui(lYear + 1);
    return s1.concat(s2).filter((m) => m.lYear === lYear);
  }

  function getLunarLeapMonth(lYear) {
    const leap = getLunarYearMonths(lYear).find((m) => m.isLeap);
    return leap ? leap.lMonth : 0;
  }

  function getLunarMonthDays(lYear, lMonth, isLeap) {
    const found = getLunarYearMonths(lYear).find(
      (m) => m.lMonth === lMonth && m.isLeap === Boolean(isLeap)
    );
    return found ? found.days : 0;
  }

  function formatLunarCn(lYear, lMonth, lDay, isLeap) {
    const monthStr = (isLeap ? '閏' : '') + (LUNAR_MONTH_CN[lMonth] || `${lMonth}月`);
    const dayStr = LUNAR_DAY_CN[lDay] || `${lDay}日`;
    return `${lYear}年${monthStr}${dayStr}`;
  }

  function solarToLunar(year, month, day) {
    const dayNum = Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
    const pool = buildSui(year).concat(buildSui(year + 1));
    let match = null;
    for (let i = 0; i < pool.length; i++) {
      const m = pool[i];
      if (dayNum >= m.startDay && dayNum < m.startDay + m.days) {
        match = m;
        break;
      }
    }
    if (!match) {
      const prev = buildSui(year - 1);
      for (let i = 0; i < prev.length; i++) {
        const m = prev[i];
        if (dayNum >= m.startDay && dayNum < m.startDay + m.days) {
          match = m;
          break;
        }
      }
    }
    if (!match) return null;

    const lDay = dayNum - match.startDay + 1;
    const cnMonth = (match.isLeap ? '閏' : '') + LUNAR_MONTH_CN[match.lMonth];
    const cnDay = LUNAR_DAY_CN[lDay];
    const fullCn = formatLunarCn(match.lYear, match.lMonth, lDay, match.isLeap);
    return {
      lYear: match.lYear,
      lMonth: match.lMonth,
      lDay,
      isLeap: match.isLeap,
      monthDays: match.days,
      cnYear: `${match.lYear}年`,
      cnMonth,
      cnDay,
      fullCn
    };
  }

  function lunarToSolar(lYear, lMonth, lDay, isLeap) {
    if (!Number.isInteger(lYear) || lYear < 1900 || lYear > 2100) return null;
    if (!Number.isInteger(lMonth) || lMonth < 1 || lMonth > 12) return null;
    if (!Number.isInteger(lDay) || lDay < 1 || lDay > 30) return null;

    const months = getLunarYearMonths(lYear);
    const match = months.find((m) => m.lMonth === lMonth && m.isLeap === Boolean(isLeap));
    if (!match || lDay > match.days) return null;

    const dayNum = match.startDay + lDay - 1;
    const d = new Date(dayNum * MS_PER_DAY);
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    return {
      year,
      month,
      day,
      weekday: d.getUTCDay(),
      weekdayCn: `星期${WEEKDAY_CN[d.getUTCDay()]}`,
      monthDays: match.days
    };
  }

  function isLeapGregorianYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function daysInGregorianMonth(y, m) {
    if (m === 2) return isLeapGregorianYear(y) ? 29 : 28;
    if (m === 4 || m === 6 || m === 9 || m === 11) return 30;
    if (m >= 1 && m <= 12) return 31;
    return 0;
  }

  function parseStrictInt(raw) {
    if (typeof raw === 'number') return Number.isInteger(raw) ? raw : NaN;
    const s = String(raw == null ? '' : raw).trim();
    if (!/^-?\d+$/.test(s)) return NaN;
    return parseInt(s, 10);
  }

  function validateTimeFields(hourRaw, minuteRaw, hourUnknown) {
    if (hourUnknown) {
      return { ok: true, hour: 12, minute: 0 };
    }
    const hour = parseStrictInt(hourRaw);
    const minute = parseStrictInt(minuteRaw);
    if (Number.isNaN(hour)) return { ok: false, error: '請輸入出生小時（0–23）' };
    if (hour < 0 || hour > 23) return { ok: false, error: '小時須為 0 至 23（24 小時制）' };
    if (Number.isNaN(minute)) return { ok: false, error: '請輸入出生分鐘（0–59）' };
    if (minute < 0 || minute > 59) return { ok: false, error: '分鐘須為 0 至 59' };
    return { ok: true, hour, minute };
  }

  function validateGregorianDate(yRaw, mRaw, dRaw, hRaw, minRaw, hourUnknown) {
    const year = parseStrictInt(yRaw);
    const month = parseStrictInt(mRaw);
    const day = parseStrictInt(dRaw);

    if (Number.isNaN(year)) return { ok: false, error: '請輸入西曆年份（1900–2100）' };
    if (year < 1900 || year > 2100) return { ok: false, error: '西曆年份須介於 1900 至 2100 年' };
    if (Number.isNaN(month)) return { ok: false, error: '請輸入西曆月份（1–12）' };
    if (month < 1 || month > 12) return { ok: false, error: '月份須為 1 至 12' };

    const maxDays = daysInGregorianMonth(year, month);
    if (Number.isNaN(day)) return { ok: false, error: '請輸入出生日期' };
    if (day < 1) return { ok: false, error: '日期須大於或等於 1' };
    if (day > maxDays) {
      return { ok: false, error: `${year}年${month}月只有${maxDays}天` };
    }

    const timeRes = validateTimeFields(hRaw, minRaw, hourUnknown);
    if (!timeRes.ok) return timeRes;

    const lunar = solarToLunar(year, month, day);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return {
      ok: true,
      year,
      month,
      day,
      hour: timeRes.hour,
      minute: timeRes.minute,
      weekdayCn: `星期${WEEKDAY_CN[weekday]}`,
      lunar
    };
  }

  function validateLunarDate(yRaw, mRaw, dRaw, isLeap, hRaw, minRaw, hourUnknown) {
    const lYear = parseStrictInt(yRaw);
    const lMonth = parseStrictInt(mRaw);
    const lDay = parseStrictInt(dRaw);
    const leapFlag = Boolean(isLeap);

    if (Number.isNaN(lYear)) return { ok: false, error: '請輸入農曆年份（1900–2100）' };
    if (lYear < 1900 || lYear > 2100) return { ok: false, error: '農曆年份須介於 1900 至 2100 年' };
    if (Number.isNaN(lMonth)) return { ok: false, error: '請輸入農曆月份（1–12）' };
    if (lMonth < 1 || lMonth > 12) return { ok: false, error: '月份須為 1 至 12' };

    const actualLeap = getLunarLeapMonth(lYear);
    if (leapFlag) {
      if (actualLeap === 0) {
        return { ok: false, error: `${lYear}年無閏月` };
      }
      if (actualLeap !== lMonth) {
        return { ok: false, error: `${lYear}年沒有閏${lMonth}月（該年閏${actualLeap}月）` };
      }
    }

    const maxDays = getLunarMonthDays(lYear, lMonth, leapFlag);
    if (Number.isNaN(lDay)) return { ok: false, error: '請輸入農曆日期' };
    if (lDay < 1) return { ok: false, error: '日期須大於或等於 1' };
    if (lDay > maxDays) {
      return {
        ok: false,
        error: `${lYear}年農曆${leapFlag ? '閏' : ''}${lMonth}月只有${maxDays}天`
      };
    }

    const timeRes = validateTimeFields(hRaw, minRaw, hourUnknown);
    if (!timeRes.ok) return timeRes;

    const solar = lunarToSolar(lYear, lMonth, lDay, leapFlag);
    if (!solar) {
      return { ok: false, error: '查無對應西曆日期，請確認農曆輸入' };
    }
    if (solar.year < 1900 || solar.year > 2100) {
      return { ok: false, error: '換算後西曆年份超出 1900–2100 範圍' };
    }

    return {
      ok: true,
      lYear,
      lMonth,
      lDay,
      isLeap: leapFlag,
      hour: timeRes.hour,
      minute: timeRes.minute,
      monthDays: maxDays,
      lunarCn: formatLunarCn(lYear, lMonth, lDay, leapFlag),
      solar
    };
  }

  function formatPad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateInOffset(utcMs, tzOffsetMinutes, includeSeconds) {
    const shifted = new Date(utcMs + tzOffsetMinutes * 60000);
    const y = shifted.getUTCFullYear();
    const m = formatPad2(shifted.getUTCMonth() + 1);
    const d = formatPad2(shifted.getUTCDate());
    const hh = formatPad2(shifted.getUTCHours());
    const mm = formatPad2(shifted.getUTCMinutes());
    if (includeSeconds) {
      const ss = formatPad2(shifted.getUTCSeconds());
      return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
    }
    return `${y}-${m}-${d} ${hh}:${mm}`;
  }

  function formatSolarShort(year, month, day) {
    return `${year}/${formatPad2(month)}/${formatPad2(day)}`;
  }

  function formatSolarDateTime(year, month, day, hour, minute, hourUnknown) {
    const dateStr = `${year}年${month}月${day}日`;
    if (hourUnknown) return `${dateStr}（時辰不詳）`;
    return `${dateStr} ${formatPad2(hour)}:${formatPad2(minute)}`;
  }

  const Astronomy = {
    SOLAR_TERM_NAMES,
    SOLAR_TERM_DEGS,
    LUNAR_MONTH_CN,
    LUNAR_DAY_CN,
    WEEKDAY_CN,
    deltaT,
    sunApparentLon,
    getEquationOfTimeMinutes,
    findSolarTermJD,
    getSolarTermsForYear,
    newMoonJDE,
    buildSui,
    getLunarYearMonths,
    getLunarLeapMonth,
    getLunarMonthDays,
    formatLunarCn,
    solarToLunar,
    lunarToSolar,
    isLeapGregorianYear,
    daysInGregorianMonth,
    validateGregorianDate,
    validateLunarDate,
    formatDateInOffset,
    formatSolarShort,
    formatSolarDateTime,
    jdUTToUtcMs,
    jdUTToDayNumUTC8
  };

  global.BaziAstronomy = Astronomy;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Astronomy;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
