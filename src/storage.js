(function (global) {
  'use strict';

  const Bazi = (typeof module !== 'undefined' && module.exports)
    ? require('./bazi-engine.js')
    : global.BaziEngine;
  const STORAGE_KEY = 'bazi_advisor_records_v1';
  let memoryFallback = [];

  function hasLocalStorage() {
    try {
      const k = '__bazi_probe__';
      global.localStorage.setItem(k, '1');
      global.localStorage.removeItem(k);
      return true;
    } catch (_) {
      return false;
    }
  }

  function readRaw() {
    if (!hasLocalStorage()) return memoryFallback.slice();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return memoryFallback.slice();
    }
  }

  function writeRaw(records) {
    memoryFallback = records.slice();
    if (!hasLocalStorage()) return false;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (_) {
      return false;
    }
  }

  function genId() {
    return `bz_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function listRecords() {
    return readRaw().sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  }

  function getRecord(id) {
    return readRaw().find((r) => r.id === id) || null;
  }

  function needsRecalc(record) {
    if (!record?.chart) return false;
    const version = record.chart.rulesVersion;
    if (typeof version !== 'string' || !version) return true;
    const parts = version.split('.').map(Number);
    const current = Bazi.RULES_VERSION.split('.').map(Number);
    for (let i = 0; i < current.length; i++) {
      if (parts[i] !== current[i]) return parts[i] < current[i];
    }
    return false;
  }

  function saveNewRecord({ name, note, input, chart, analysis, reading }) {
    const now = Date.now();
    const record = {
      id: genId(),
      name: (name && name.trim()) ? name.trim() : `${chart.display.solarShort} ${chart.pillars.day.gz}命盤`,
      note: (note || '').trim(),
      createdAt: now,
      updatedAt: now,
      input,
      chart,
      analysis,
      reading
    };
    const records = readRaw();
    records.unshift(record);
    writeRaw(records);
    return record;
  }

  function updateRecord(id, patch) {
    const records = readRaw();
    const idx = records.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const prev = records[idx];
    const next = Object.assign({}, prev, patch, {
      id: prev.id,
      createdAt: prev.createdAt,
      updatedAt: Date.now()
    });
    if (patch.name !== undefined) {
      next.name = patch.name.trim() || prev.name;
    }
    if (patch.note !== undefined) {
      next.note = patch.note.trim();
    }
    if (next.chart && next.chart.input) {
      next.chart = { ...next.chart, input: { ...next.chart.input, name: next.name } };
    }
    records[idx] = next;
    writeRaw(records);
    return next;
  }

  function deleteRecord(id) {
    const records = readRaw().filter((r) => r.id !== id);
    writeRaw(records);
    return records;
  }

  function searchRecords(query) {
    const all = listRecords();
    const q = String(query || '').trim().toLowerCase();
    if (!q) return all;
    return all.filter((r) => {
      const hay = [
        r.name,
        r.note,
        r.chart && r.chart.display ? r.chart.display.solarStr : '',
        r.chart && r.chart.display ? r.chart.display.solarShort : '',
        r.chart && r.chart.display ? r.chart.display.lunarStr : '',
        r.chart && r.chart.display ? r.chart.display.eightCharStr : '',
        r.analysis && r.analysis.geju ? r.analysis.geju.title : ''
      ].filter(isString).join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function exportRecordsJson() {
    return JSON.stringify({
      version: 1,
      exportedAt: new Date().toISOString(),
      records: listRecords()
    }, null, 2);
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function isString(value) {
    return typeof value === 'string';
  }

  function isList(value, isItem) {
    return Array.isArray(value) && value.every(isItem);
  }

  function isPillar(value) {
    return isObject(value) && isString(value.gz) &&
      Number.isInteger(value.stemIdx) && value.stemIdx >= 0 && value.stemIdx < Bazi.STEMS.length &&
      Number.isInteger(value.branchIdx) && value.branchIdx >= 0 && value.branchIdx < Bazi.BRANCHES.length &&
      value.stem === Bazi.STEMS[value.stemIdx] && value.branch === Bazi.BRANCHES[value.branchIdx] &&
      isString(value.label) && value.hidden?.length > 0 && isList(value.hidden, isObject) &&
      isList(value.shensha, isString);
  }

  function hasPillars(value) {
    return isObject(value) && ['day', 'month', 'year'].every((key) => isPillar(value[key])) &&
      (value.hour == null || isPillar(value.hour));
  }

  function isLuckYear(value, pillarKey) {
    return isObject(value) && Number.isSafeInteger(value.year) && Number.isFinite(Date.UTC(value.year + 1, 0, 1)) &&
      Number.isFinite(value.nominalAge) &&
      isPillar(value[pillarKey]);
  }

  function isChart(value) {
    if (!isObject(value) || !hasPillars(value.pillars)) return false;
    const { input, display, luck, interactions, wangXiang, timeCorrection, alternative } = value;
    return isObject(input) && [input.year, input.month, input.day].every(Number.isInteger) &&
      Number.isFinite(input.tzOffsetMinutes) && isObject(display) && isString(display.solarShort) &&
      isString(display.ziRuleLabel) && isObject(luck) && luck.daYun?.length > 0 &&
      isList(luck.daYun, (item) => isObject(item) && Number.isInteger(item.index) && isPillar(item.pillar) &&
        [item.startYear, item.endYear, item.startAge, item.endAge].every(Number.isFinite) &&
        item.liuNian?.length > 0 && isList(item.liuNian, (year) => isLuckYear(year, 'pillar'))) &&
      isList(luck.xiaoYunYears, (item) => isLuckYear(item, 'liuNian') && (item.xiaoYun == null || isPillar(item.xiaoYun))) &&
      isObject(interactions) && isList(interactions.stemItems, isObject) && isList(interactions.branchItems, isObject) &&
      isList(wangXiang, isObject) && (timeCorrection == null || isObject(timeCorrection)) &&
      (alternative == null || (isObject(alternative) && isObject(timeCorrection) &&
        hasPillars(alternative.pillars) && isObject(alternative.timeCorrection)));
  }

  function isXiJi(value) {
    return isObject(value) &&
      ['yongShen', 'xiShen', 'jiShen', 'xianShen'].every((key) => isList(value[key], isString));
  }

  function isAnalysis(value) {
    if (!isObject(value)) return false;
    const { elements, strength, geju, tiaoHou, xiJi, alternativeXiJi } = value;
    return isObject(elements) && isList(elements.items, isObject) && isList(elements.missing, isString) &&
      isObject(strength) && ['deLing', 'deDi', 'deShi'].every((key) => isObject(strength[key])) &&
      isObject(geju) && isList(geju.tags, isString) && isObject(tiaoHou) && isXiJi(xiJi) &&
      (alternativeXiJi == null || isXiJi(alternativeXiJi));
  }

  function isReading(value) {
    return value == null || (isObject(value) && isObject(value.luckContext) &&
      isList(value.dimensions, (item) => isObject(item) &&
        ['paragraphs', 'yi', 'ji'].every((key) => item[key] == null || isList(item[key], isString)) &&
        (item.items == null || isList(item.items, isObject))));
  }

  function importRecordsJson(jsonText) {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_) {
      return { ok: false, error: 'JSON 格式錯誤，無法匯入' };
    }
    const incoming = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : null);
    if (!incoming) {
      return { ok: false, error: '找不到有效的記錄陣列' };
    }
    const existing = readRaw();
    const byId = new Map(existing.map((r) => [r.id, r]));
    let added = 0;
    let skipped = 0;
    for (const item of incoming) {
      if (!isObject(item) || !isChart(item.chart) || !isAnalysis(item.analysis) || !isReading(item.reading)) {
        skipped++;
        continue;
      }
      const { chart, analysis, reading } = item;
      const id = isString(item.id) && item.id ? item.id : genId();
      const name = isString(item.name) ? item.name : chart.display.solarShort + ' 命盤';
      const note = isString(item.note) ? item.note : '';
      if (!byId.has(id)) added++;
      byId.set(id, {
        id, name, note, chart, analysis, reading,
        input: isObject(item.input) ? item.input : chart.input,
        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0,
        updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : 0
      });
    }
    const merged = Array.from(byId.values()).sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );
    writeRaw(merged);
    return { ok: true, added, skipped, total: merged.length };
  }

  const Storage = {
    STORAGE_KEY,
    listRecords,
    getRecord,
    needsRecalc,
    saveNewRecord,
    updateRecord,
    deleteRecord,
    searchRecords,
    exportRecordsJson,
    importRecordsJson
  };

  global.BaziStorage = Storage;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Storage;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
