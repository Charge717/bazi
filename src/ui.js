(function (global) {
  'use strict';

  const Astronomy = global.BaziAstronomy;
  const Bazi = global.BaziEngine;
  const BirthTime = global.BaziBirthTime;
  const Analyzer = global.BaziAnalyzer;
  const Interpreter = global.BaziInterpreter;
  const Storage = global.BaziStorage;
  const Theme = global.BaziTheme;

  const { STEMS, BRANCHES, STEM_ELEMENTS, BRANCH_ELEMENTS, ELEMENT_CSS_KEY, TIMEZONES } = Bazi;
  const { PLACES, CUSTOM_PLACE_ID, DEFAULT_PLACE_ID } = BirthTime;
  const DISCLAIMER = '傳統命理文化參考，僅供娛樂，不作醫療、法律、投資決策依據。生日資料只存在你的瀏覽器。';
  const MAIN_TABS = { input: '排盤', chart: '命盤', records: '記錄' };
  const INPUT_TABS = { solar: '西曆', lunar: '農曆', bazi: '四柱' };
  const CHART_TABS = { natal: '命盤', detail: '細盤', reading: '解盤' };

  function esc(str) {
    return (['string', 'number', 'boolean'].includes(typeof str) ? String(str) : '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function wxClassByEl(el) {
    return typeof el === 'string' && Object.hasOwn(ELEMENT_CSS_KEY, el) ? 'wx-' + ELEMENT_CSS_KEY[el] : 'wx-earth';
  }

  function renderColoredGz(gz) {
    if (typeof gz !== 'string' || gz.length < 2) return '<span class="panel-subtitle">—</span>';
    const s = gz[0];
    const b = gz[1];
    const sEl = STEM_ELEMENTS[STEMS.indexOf(s)];
    const bEl = BRANCH_ELEMENTS[BRANCHES.indexOf(b)];
    return `<span class="${wxClassByEl(sEl)}">${esc(s)}</span><span class="${wxClassByEl(bEl)}">${esc(b)}</span>`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function renderTabs(group, className, options, current, action, key, label) {
    return `<div class="tabs ${group}-tabs" role="tablist" aria-label="${label}">
      ${Object.entries(options).map(([id, text]) => `
        <button type="button" class="${className}" id="tab-${group}-${id}" role="tab"
          aria-controls="panel-${group}-${id}" aria-selected="${current === id}" tabindex="${current === id ? 0 : -1}"
          data-action="${action}" data-${key}="${id}">${text}</button>`).join('')}
    </div>`;
  }

  function renderTabPanel(group, id, current, content, className = '') {
    const active = id === current;
    return `<div class="${className}" role="tabpanel" id="panel-${group}-${id}" aria-labelledby="tab-${group}-${id}" ${active ? 'tabindex="0"' : 'hidden'}>${active ? content : ''}</div>`;
  }

  // Application State
  const state = {
    mainTab: 'input',      // 'input' | 'chart' | 'records'
    chartSubTab: 'natal',  // 'natal' | 'detail' | 'reading'
    inputMode: 'solar',    // 'solar' | 'lunar' | 'bazi'
    common: {
      name: '',
      gender: 'male',
      hourUnknown: false,
      placeId: DEFAULT_PLACE_ID,
      tzOffsetMinutes: 480,
      longitude: '',
      useTrueSolar: false,
      useDst: true,
      skipSave: false,
      ziRule: '23'
    },
    solar: { year: '1992', month: '8', day: '15', hour: '14', minute: '30' },
    lunar: { year: '1992', month: '7', day: '17', isLeap: false, hour: '14', minute: '30' },
    bazi: {
      yearStem: 8, yearBranch: 8,   // 壬申
      monthStem: 4, monthBranch: 8, // 戊申
      dayStem: 4, dayBranch: 4,     // 戊辰
      hourStem: 5, hourBranch: 7,   // 己未
      candidates: [],
      selectedCandidateId: null,
      hasSearched: false
    },
    activeRecordId: null,
    activeChart: null,
    activeAnalysis: null,
    activeReading: null,
    selectedDaYunIdx: 0,
    selectedLiuNianYear: 2026,
    recordQuery: '',
    modal: null, // { type: 'edit'|'delete'|'import', recordId?: string, text?: string }
    toastMsg: '',
    toastTimer: null,
    themeMode: Theme.initialMode
  };

  function buildOfflineHtml() {
    const scriptEl = document.getElementById('bazi-app-script');
    if (!scriptEl || !document.head) return null;
    return [
      '<!DOCTYPE html>',
      `<html lang="zh-Hant" data-default-theme="${esc(state.themeMode)}">`,
      document.head.outerHTML,
      '<body>',
      '  <div id="app"></div>',
      scriptEl.outerHTML,
      '</body>',
      '</html>'
    ].join('\n') + '\n';
  }

  function downloadStandaloneHtml() {
    const offlineHtml = buildOfflineHtml();
    if (!offlineHtml) {
      showToast('請使用打包後的單檔 HTML 版本執行離線下載');
      return;
    }
    try {
      const blob = new Blob([offlineHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '子平八字排盤.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast('已下載離線版「子平八字排盤.html」');
    } catch (_) {
      showToast('瀏覽器阻擋自動下載，請從右側檔案預覽選單儲存');
    }
  }

  function showToast(msg) {
    state.toastMsg = msg;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    renderToastOnly();
    state.toastTimer = setTimeout(() => {
      state.toastMsg = '';
      renderToastOnly();
    }, 2400);
  }

  function renderToastOnly() {
    let el = document.getElementById('app-toast');
    if (!state.toastMsg) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-toast';
      el.className = 'toast';
      el.setAttribute?.('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = state.toastMsg;
  }

  // Dual-fallback clipboard copy
  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.className = 'clipboard-field';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }

  function getFixedOffsetMinutes() {
    return state.common.placeId === CUSTOM_PLACE_ID
      ? state.common.tzOffsetMinutes
      : BirthTime.getReferenceOffsetMinutes(state.common.placeId);
  }

  function getCustomLongitude() {
    return state.common.longitude.trim() ? Number(state.common.longitude) : NaN;
  }

  function createSnapshot(input) {
    const chart = Bazi.calculateBazi(input);
    const analysis = Analyzer.analyzeChart(chart);
    const reading = Interpreter.generateStrategicReading(chart, analysis);
    return { input, chart, analysis, reading };
  }

  function executeChartAndSave({ year, month, day, hour, minute, hourUnknown, inputMode }) {
    const { placeId, useTrueSolar, useDst, skipSave } = state.common;
    const location = inputMode === 'bazi' ? {} : {
      placeId, useTrueSolar, useDst,
      ...(placeId === CUSTOM_PLACE_ID ? { longitude: getCustomLongitude() } : {})
    };
    const inputPayload = {
      year,
      month,
      day,
      hour: hourUnknown ? 12 : hour,
      minute: hourUnknown ? 0 : minute,
      hourUnknown: Boolean(hourUnknown),
      gender: state.common.gender,
      tzOffsetMinutes: getFixedOffsetMinutes(),
      ziRule: state.common.ziRule,
      inputMode,
      name: state.common.name.trim(),
      ...location
    };

    const snapshot = createSnapshot(inputPayload);
    const { chart, analysis, reading } = snapshot;
    const record = skipSave ? null : Storage.saveNewRecord({ ...snapshot, name: inputPayload.name });
    state.activeRecordId = record?.id ?? null;
    state.activeChart = chart;
    state.activeAnalysis = analysis;
    state.activeReading = reading;
    state.selectedDaYunIdx = chart.luck.defaultDaYunIdx;
    state.selectedLiuNianYear = chart.luck.defaultLiuNianYear;
    state.mainTab = 'chart';
    state.chartSubTab = 'natal';
    renderApp('panel-main-chart');
    showToast(record ? '已排盤並自動儲存至記錄' : '已排盤，未儲存至此裝置');
  }

  // Load saved record snapshot directly without recalculating
  function openSavedRecord(id, message) {
    const rec = Storage.getRecord(id);
    if (!rec) return;
    state.activeRecordId = rec.id;
    state.activeChart = rec.chart;
    state.activeAnalysis = rec.analysis;
    state.activeReading = rec.reading;
    state.selectedDaYunIdx = (rec.reading && rec.reading.luckContext && rec.reading.luckContext.selectedDaYunIdx !== undefined)
      ? rec.reading.luckContext.selectedDaYunIdx
      : (rec.chart.luck ? rec.chart.luck.defaultDaYunIdx : 0);
    state.selectedLiuNianYear = (rec.reading && rec.reading.luckContext && rec.reading.luckContext.selectedLiuNianYear !== undefined)
      ? rec.reading.luckContext.selectedLiuNianYear
      : (rec.chart.luck ? rec.chart.luck.defaultLiuNianYear : 2026);
    state.mainTab = 'chart';
    state.chartSubTab = 'natal';
    renderApp('panel-main-chart');
    showToast(message ?? `已載入「${rec.name}」存檔`);
  }

  function recalcRecord(id) {
    const record = Storage.getRecord(id);
    if (!Storage.needsRecalc(record)) return;
    const input = { ...record.chart.input, ...record.input, name: record.name };
    let snapshot;
    try {
      if (!Number.isInteger(input.year) || !Number.isInteger(input.month) || !Number.isInteger(input.day)) {
        throw new RangeError('存檔缺少出生日期');
      }
      snapshot = createSnapshot(input);
    } catch (_) {
      showToast('存檔出生資料無法重算');
      return;
    }
    Storage.updateRecord(id, snapshot);
    openSavedRecord(id, '已用新規則重算並更新存檔');
  }

  function refreshValidationFeedback() {
    const slot = document.getElementById('live-feedback-slot');
    const submitBtn = document.getElementById('btn-submit-chart');
    if (!slot) return;

    const customLongitude = getCustomLongitude();
    if (state.inputMode !== 'bazi' && state.common.placeId === CUSTOM_PLACE_ID
        && (!Number.isFinite(customLongitude) || Math.abs(customLongitude) > 180)) {
      slot.innerHTML = '<div class="alert-err" role="alert">請輸入 −180 至 180 度的經度。</div>';
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    if (state.inputMode === 'solar') {
      const v = Astronomy.validateGregorianDate(
        state.solar.year, state.solar.month, state.solar.day,
        state.solar.hour, state.solar.minute, state.common.hourUnknown
      );
      if (!v.ok) {
        slot.innerHTML = `<div class="alert-err" role="alert">⚠ ${esc(v.error)}</div>`;
        if (submitBtn) submitBtn.disabled = true;
      } else {
        slot.innerHTML = `
          <div class="preview-ok">
            <span class="preview-label">農曆對照</span>
            <strong>${esc(v.lunar ? v.lunar.fullCn : '—')}</strong>
            <span class="panel-subtitle">${esc(v.weekdayCn)}</span>
          </div>`;
        if (submitBtn) submitBtn.disabled = false;
      }
    } else if (state.inputMode === 'lunar') {
      const v = Astronomy.validateLunarDate(
        state.lunar.year, state.lunar.month, state.lunar.day, state.lunar.isLeap,
        state.lunar.hour, state.lunar.minute, state.common.hourUnknown
      );
      if (!v.ok) {
        slot.innerHTML = `<div class="alert-err" role="alert">⚠ ${esc(v.error)}</div>`;
        if (submitBtn) submitBtn.disabled = true;
      } else {
        slot.innerHTML = `
          <div class="preview-ok">
            <span class="preview-label">換算西曆</span>
            <strong>${v.solar.year}年${v.solar.month}月${v.solar.day}日（${esc(v.solar.weekdayCn)}）</strong>
            <span class="panel-subtitle">本月共 ${v.monthDays} 天</span>
          </div>`;
        if (submitBtn) submitBtn.disabled = false;
      }
    } else {
      const v = Bazi.validateFourPillars({
        yearStem: state.bazi.yearStem, yearBranch: state.bazi.yearBranch,
        monthStem: state.bazi.monthStem, monthBranch: state.bazi.monthBranch,
        dayStem: state.bazi.dayStem, dayBranch: state.bazi.dayBranch,
        hourStem: state.bazi.hourStem, hourBranch: state.bazi.hourBranch,
        hourUnknown: state.common.hourUnknown
      });
      const searchBtn = document.getElementById('btn-search-bazi');
      if (searchBtn) searchBtn.disabled = !v.ok;

      if (!v.ok) {
        slot.innerHTML = `<div class="alert-err" role="alert">${v.errors.map((e) => `<div>⚠ ${esc(e)}</div>`).join('')}</div>`;
      } else {
        slot.innerHTML = `<div class="preview-ok"><span class="preview-label">四柱檢核</span><strong>干支陰陽、五虎遁、${state.common.hourUnknown ? '三柱' : '五鼠遁'}皆正確</strong>，請點擊「反查出生日期」</div>`;
      }

      if (submitBtn) {
        submitBtn.disabled = !(v.ok && state.bazi.selectedCandidateId && state.bazi.candidates.some((c) => c.id === state.bazi.selectedCandidateId));
      }
    }
  }

  function renderInputTab() {
    const mode = state.inputMode;
    const isCustom = state.common.placeId === CUSTOM_PLACE_ID;
    const placeOptions = PLACES.map(({ id, label }) =>
      `<option value="${id}" ${id === state.common.placeId ? 'selected' : ''}>${esc(label)}</option>`
    ).join('');
    const tzOptions = TIMEZONES.map((tz) =>
      `<option value="${tz.offset}" ${tz.offset === state.common.tzOffsetMinutes ? 'selected' : ''}>${esc(tz.label)}</option>`
    ).join('');

    let modeBodyHtml = '';
    if (mode === 'solar') {
      modeBodyHtml = `
        <div class="field-group">
          <div class="field-label">西曆出生日期（請直接輸入數字）</div>
          <div class="date-row">
            <div class="input-unit-wrap">
              <input id="in-s-year" type="text" inputmode="numeric" maxlength="4" class="input-box" placeholder="1992" value="${esc(state.solar.year)}" aria-label="西曆出生年" />
              <span class="unit-tag">年 (1900–2100)</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-s-month" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="8" value="${esc(state.solar.month)}" aria-label="西曆出生月" />
              <span class="unit-tag">月 (1–12)</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-s-day" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="15" value="${esc(state.solar.day)}" aria-label="西曆出生日" />
              <span class="unit-tag">日</span>
            </div>
          </div>
        </div>
        <div class="field-group">
          <div class="field-label">出生時間（24 小時制）</div>
          <div class="time-row">
            <div class="input-unit-wrap">
              <input id="in-s-hour" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="14" value="${esc(state.solar.hour)}" ${state.common.hourUnknown ? 'disabled' : ''} aria-label="出生時" />
              <span class="unit-tag">時 (0–23)</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-s-min" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="30" value="${esc(state.solar.minute)}" ${state.common.hourUnknown ? 'disabled' : ''} aria-label="出生分" />
              <span class="unit-tag">分 (0–59)</span>
            </div>
          </div>
        </div>
        <div id="live-feedback-slot"></div>
      `;
    } else if (mode === 'lunar') {
      modeBodyHtml = `
            <div class="field-group">
          <div class="field-label inline-label">
            <span>農曆出生日期（請直接輸入數字）</span>
            <label class="check-pill compact-check">
              <input id="in-l-leap" type="checkbox" ${state.lunar.isLeap ? 'checked' : ''} />
              閏月
            </label>
          </div>
          <div class="date-row">
            <div class="input-unit-wrap">
              <input id="in-l-year" type="text" inputmode="numeric" maxlength="4" class="input-box" placeholder="1992" value="${esc(state.lunar.year)}" aria-label="農曆出生年" />
              <span class="unit-tag">農曆年</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-l-month" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="7" value="${esc(state.lunar.month)}" aria-label="農曆出生月" />
              <span class="unit-tag">月 (1–12)</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-l-day" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="17" value="${esc(state.lunar.day)}" aria-label="農曆出生日" />
              <span class="unit-tag">日 (1–30)</span>
            </div>
          </div>
        </div>
        <div class="field-group">
          <div class="field-label">出生時間（24 小時制）</div>
          <div class="time-row">
            <div class="input-unit-wrap">
              <input id="in-l-hour" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="14" value="${esc(state.lunar.hour)}" ${state.common.hourUnknown ? 'disabled' : ''} aria-label="農曆出生時" />
              <span class="unit-tag">時 (0–23)</span>
            </div>
            <div class="input-unit-wrap">
              <input id="in-l-min" type="text" inputmode="numeric" maxlength="2" class="input-box" placeholder="30" value="${esc(state.lunar.minute)}" ${state.common.hourUnknown ? 'disabled' : ''} aria-label="農曆出生分" />
              <span class="unit-tag">分 (0–59)</span>
            </div>
          </div>
        </div>
        <div id="live-feedback-slot"></div>
      `;
    } else {
      const renderPillarPicker = (key, title, sIdx, bIdx, disabled) => {
        const sOpts = STEMS.map((st, idx) =>
          `<option value="${idx}" class="${wxClassByEl(STEM_ELEMENTS[idx])}" ${idx === sIdx ? 'selected' : ''}>${st}（${STEM_ELEMENTS[idx]}）</option>`
        ).join('');
        const bOpts = BRANCHES.map((br, idx) =>
          `<option value="${idx}" class="${wxClassByEl(BRANCH_ELEMENTS[idx])}" ${idx === bIdx ? 'selected' : ''}>${br}（${BRANCH_ELEMENTS[idx]}）</option>`
        ).join('');
        return `
          <div class="bazi-pick-card ${disabled ? 'disabled' : ''}">
            <div class="bazi-pick-title">${title}</div>
            <div class="bazi-pick-gz">
              ${disabled
                ? '<span class="panel-subtitle">不詳</span>'
                : `<span class="${wxClassByEl(STEM_ELEMENTS[sIdx])}">${STEMS[sIdx]}</span><span class="${wxClassByEl(BRANCH_ELEMENTS[bIdx])}">${BRANCHES[bIdx]}</span>`
              }
            </div>
            <select id="in-bz-${key}-s" class="bazi-select ${wxClassByEl(STEM_ELEMENTS[sIdx])}" ${disabled ? 'disabled' : ''} aria-label="${title}天干">${sOpts}</select>
            <select id="in-bz-${key}-b" class="bazi-select ${wxClassByEl(BRANCH_ELEMENTS[bIdx])}" ${disabled ? 'disabled' : ''} aria-label="${title}地支">${bOpts}</select>
          </div>
        `;
      };

      const candHtml = state.bazi.hasSearched
        ? (state.bazi.candidates.length === 0
          ? '<div class="preview-ok">1900–2100 年間查無符合此四柱與目前時區／子時換日設定的日期候選。</div>'
          : `
            <div class="candidate-results">
              <div class="field-label">符合的出生日期候選（共 ${state.bazi.candidates.length} 筆，請點選一筆後排盤）</div>
              <div class="candidate-list">
                ${state.bazi.candidates.map((c) => `
                  <button type="button" class="candidate-item" aria-pressed="${state.bazi.selectedCandidateId === c.id}" data-action="select-candidate" data-id="${esc(c.id)}">
                    <span>
                      <strong>${esc(c.solarDateStr)}　<span class="panel-subtitle">${esc(c.timeRangeStr)}</span></strong>
                      <span class="candidate-meta">農曆：${esc(c.lunarDateStr)}${c.jieNote ? `｜${esc(c.jieNote)}` : ''}</span>
                    </span>
                    <span class="badge">${state.bazi.selectedCandidateId === c.id ? '已選' : '選擇'}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          `)
        : '';

      modeBodyHtml = `
        <div class="field-group">
          <div class="field-label">四柱干支選單（左起年柱、月柱、日柱、時柱，反查 1900–2100 年候選日期）</div>
          <div class="bazi-pick-grid">
            ${renderPillarPicker('year', '年柱', state.bazi.yearStem, state.bazi.yearBranch, false)}
            ${renderPillarPicker('month', '月柱', state.bazi.monthStem, state.bazi.monthBranch, false)}
            ${renderPillarPicker('day', '日柱', state.bazi.dayStem, state.bazi.dayBranch, false)}
            ${renderPillarPicker('hour', '時柱', state.bazi.hourStem, state.bazi.hourBranch, state.common.hourUnknown)}
          </div>
        </div>
        <div id="live-feedback-slot"></div>
        <button id="btn-search-bazi" type="button" class="btn-secondary wide-button" data-action="search-bazi">反查符合此四柱的出生日期</button>
        ${candHtml}
      `;
    }

    return `
      <section class="panel" aria-label="出生資料輸入">
        ${renderTabs('mode', 'mode-btn', INPUT_TABS, mode, 'switch-input-mode', 'mode', '輸入方式')}

        <div class="field-group">
          <label for="in-name" class="field-label">命主稱呼（選填，便於記錄管理）</label>
          <input id="in-name" type="text" class="input-box" value="${esc(state.common.name)}" />
        </div>

        ${Object.keys(INPUT_TABS).map((id) => renderTabPanel('mode', id, mode, modeBodyHtml)).join('')}
      </section>

      <section class="panel" aria-label="排盤共同選項">
        <div class="panel-title">
          <h2>共同選項</h2>
          <span class="panel-subtitle">年柱以立春為界・月柱以交節時刻為界</span>
        </div>

        <div class="common-grid">
          <div>
            <div class="field-label">性別</div>
            <div class="seg-toggle">
              <button type="button" class="seg-btn" aria-pressed="${state.common.gender === 'male'}" data-action="set-gender" data-val="male">男（乾造）</button>
              <button type="button" class="seg-btn" aria-pressed="${state.common.gender === 'female'}" data-action="set-gender" data-val="female">女（坤造）</button>
            </div>
          </div>

          <div>
            <div class="field-label">子時換日規則</div>
            <div class="seg-toggle">
              <button type="button" class="seg-btn" aria-pressed="${state.common.ziRule === '23'}" data-action="set-zirule" data-val="23">23:00 換日</button>
              <button type="button" class="seg-btn" aria-pressed="${state.common.ziRule === '0'}" data-action="set-zirule" data-val="0">0:00 換日</button>
            </div>
            <div class="panel-subtitle">
              ${state.common.ziRule === '23'
                ? '23:00–23:59 日柱進次日，時干依隔日五鼠遁。'
                : '23:00–23:59 日柱維持當日，時干依當日五鼠遁。'}
            </div>
          </div>

          <div>
            <label for="in-place" class="field-label">出生地</label>
            <select id="in-place" class="input-box">
              ${placeOptions}
              <option value="${CUSTOM_PLACE_ID}" ${isCustom ? 'selected' : ''}>自訂</option>
            </select>
          </div>
          ${isCustom ? `
            <div>
              <label for="in-tz" class="field-label">時區</label>
              <select id="in-tz" class="input-box">${tzOptions}</select>
            </div>
            ${mode !== 'bazi' ? `
              <div>
                <label for="in-longitude" class="field-label">經度（東經為正，西經為負）</label>
                <input id="in-longitude" type="number" min="-180" max="180" step="any" class="input-box" value="${esc(state.common.longitude)}" />
              </div>` : ''}
          ` : ''}
          ${mode === 'bazi' ? `
            <div class="panel-subtitle">四柱反查採固定時差 ${esc(Bazi.getTimezoneInfo(getFixedOffsetMinutes()).id)}。</div>
          ` : `
            <label class="check-pill">
              <input id="in-true-solar" type="checkbox" ${state.common.useTrueSolar ? 'checked' : ''} />
              使用真太陽時
            </label>
            <label class="check-pill">
              <input id="in-dst" type="checkbox" ${isCustom ? 'disabled' : (state.common.useDst ? 'checked' : '')} />
              校正夏令時間${isCustom ? '（自訂採固定時差）' : ''}
            </label>
          `}

          <label class="check-pill">
            <input id="in-hour-unknown" type="checkbox" ${state.common.hourUnknown ? 'checked' : ''} />
            時辰不詳（僅排年、月、日三柱）
          </label>
          <label class="check-pill">
            <input id="in-skip-save" type="checkbox" ${state.common.skipSave ? 'checked' : ''} />
            不儲存到此裝置
          </label>
        </div>
      </section>

      <button id="btn-submit-chart" type="submit" class="btn-primary wide-button" data-action="submit-chart">
        ${mode === 'bazi' ? '以此候選日期排盤' : '開始排盤'}
      </button>
    `;
  }

  function renderInteractionsHtml(interactions, showScopeBadge) {
    const renderChips = (items) => {
      if (!items.length) return '<span class="panel-subtitle">無明顯互動</span>';
      return items.map((it) => {
        const isClash = it.type === '沖' || it.type === '刑' || it.type === '害';
        const isLuck = showScopeBadge && it.scope === 'luck';
        return `<span class="inter-chip ${isLuck ? 'scope-luck' : ''} ${isClash ? 'type-clash' : ''}">${isLuck ? '歲運・' : ''}${esc(it.detail)}</span>`;
      }).join('');
    };

    return `
      <div class="inter-grid">
        <div>
          <div class="inter-group-title">天干合沖</div>
          <div class="chip-wrap">${renderChips(interactions.stemItems)}</div>
        </div>
        <div>
          <div class="inter-group-title">地支合沖刑害</div>
          <div class="chip-wrap">${renderChips(interactions.branchItems)}</div>
        </div>
      </div>
    `;
  }

  function renderPillarTable(chart, detail) {
    const { pillars } = chart;
    const cols = [
      { title: '時柱', p: pillars.hour },
      { title: '日柱', p: pillars.day, cls: 'col-day' },
      { title: '月柱', p: pillars.month },
      { title: '年柱', p: pillars.year }
    ];
    if (detail) {
      const { daYunTitle, daYunSub, daYunPillar, liuNianObj } = detail;
      cols.push(
        { title: daYunTitle, sub: daYunSub, p: daYunPillar, cls: 'col-luck' },
        { title: '流年', sub: `${liuNianObj.year}・${liuNianObj.nominalAge}歲`, p: liuNianObj.pillar, cls: 'col-luck' }
      );
    }

    const character = (glyph, element, star) => `
      <span class="gz-cell ${wxClassByEl(element)}">
        <span class="gz-big">${esc(glyph)}</span><span class="gz-element">${esc(element)}</span>
      </span>${star ? `<span class="col-sub">${esc(star)}</span>` : ''}`;
    const rows = [
      ['主星', (p) => `<strong>${esc(p.mainStar)}</strong>`],
      ['天干', (p) => character(p.stem, p.stemElement, detail && p.mainStarShort)],
      ['地支', (p) => character(p.branch, p.branchElement, detail && p.hidden[0]?.tenGodShort)],
      ['藏干', (p) => p.hidden.map((h) =>
        `<span class="cell-line"><span class="${wxClassByEl(h.element)}">${esc(h.stem)}<small>${esc(h.element)}</small></span> ${esc(h.tenGodFull || h.tenGodShort)}</span>`
      ).join('')],
      ['納音', (p) => esc(p.nayin)],
      ['星運', (p) => esc(p.xingYun)],
      ['自坐', (p) => esc(p.ziZuo)],
      ['空亡', (p) => esc(p.kongWang) + (p.isKongWang && p.role !== 'day' ? '<span class="col-sub">落空</span>' : '')],
      ['神煞', (p) => p.shensha.map((name) => `<span class="cell-line">${esc(name)}</span>`).join('') || '—']
    ];
    return `
      <table class="bazi-table${detail ? ' detail-table' : ''}" aria-label="${detail ? '細盤六柱' : '四柱命盤'}">
        <thead>
          <tr>
            <th scope="col" class="row-label">${detail ? '六柱' : '四柱'}</th>
            ${cols.map(({ title, sub, cls = '' }) => `<th scope="col" class="${cls}">${esc(title)}${sub ? `<span class="col-sub">${esc(sub)}</span>` : ''}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map(([label, render], index) => `
            <tr class="${index === 1 || index === 2 ? 'character-row' : ''}">
              <th class="row-label" scope="row">${label}</th>
              ${cols.map(({ p, cls = '' }) => `<td class="${cls}">${p ? render(p) : '—'}</td>`).join('')}
            </tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  function renderElementDistribution({ elements }) {
    const items = elements.items.map(({ element, pct, rawCount }) => ({
      element, rawCount, pct: Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0
    }));
    const points = (scale) => items.map((item, index) => {
      const angle = index / items.length * 2 * Math.PI - Math.PI / 2;
      const radius = 76 * scale(item);
      return [(96 + radius * Math.cos(angle)).toFixed(2), (88 + radius * Math.sin(angle)).toFixed(2)];
    });
    const pointList = (coords) => coords.map((point) => point.join(',')).join(' ');
    const outerPct = Math.max(50, Math.ceil(Math.max(...items.map((item) => item.pct)) / 10) * 10);
    const results = points((item) => item.pct / outerPct);
    return `
      <section class="panel element-panel" aria-labelledby="elements-title">
        <div class="panel-title">
          <h2 id="elements-title">五行分布</h2>
          <span class="panel-subtitle">共 ${esc(elements.totalChars)} 字・含藏干加權・圖外圈 ${outerPct}%</span>
        </div>
        <svg class="element-radar" viewBox="-12 -12 216 192" aria-hidden="true" focusable="false">
          ${[0.25, 0.5, 0.75, 1].map((grid) => `<polygon class="radar-grid" points="${pointList(points(() => grid))}"/>`).join('')}
          <polygon class="radar-results" points="${pointList(results)}"/>
          ${results.map(([x, y], index) => `<circle class="${wxClassByEl(items[index].element)}" cx="${x}" cy="${y}" r="3.5"/>`).join('')}
          ${points(() => 1.18).map(([x, y], index) => `<text text-anchor="middle" dominant-baseline="middle"
            class="${wxClassByEl(items[index].element)}" x="${x}" y="${y}">${esc(items[index].element)}</text>`).join('')}
        </svg>
        <ul class="element-list">
          ${items.map(({ element, pct, rawCount }) => `
            <li class="element-row">
              <strong class="${wxClassByEl(element)}">${esc(element)}</strong>
              <svg class="element-bar ${wxClassByEl(element)}" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <rect class="element-track" width="100" height="4"/><rect width="${pct}" height="4"/>
              </svg>
              <span>${esc(rawCount)} 個・${pct}%</span>
            </li>`).join('')}
        </ul>
        ${elements.missing.length ? `<p class="panel-subtitle">原局明字未見：${esc(elements.missing.join('、'))}（可配合藏干與大運參考）</p>` : ''}
      </section>
    `;
  }

  function renderXiJi(xiJi) {
    const labels = { yongShen: '用神', xiShen: '喜神', jiShen: '忌神', xianShen: '閒神' };
    return `<dl class="xiji-list">${Object.entries(labels).map(([key, label]) => `
      <div><dt>${label}</dt><dd>${xiJi[key].map((el) => `<strong class="${wxClassByEl(el)}">${esc(el)}</strong>`).join('、') || '—'}</dd></div>
    `).join('')}</dl>`;
  }

  function renderJudgments(chart, analysis) {
    const { strength, geju, xiJi, tiaoHou, alternativeXiJi } = analysis;
    const { day, month } = chart.pillars;
    const cards = [
      {
        title: '日主強弱',
        split: strength.borderline,
        result: `<p class="judgment-result">${esc(strength.strengthLevel)}</p><p class="panel-subtitle">生扶 ${esc(strength.supportPct)}%・剋洩耗 ${esc(strength.drainPct)}%</p>`,
        rule: 'R4 強弱',
        basis: `<p>${esc(strength.summary)}</p>
          <dl class="basis-list">${[['得令', strength.deLing], ['得地', strength.deDi], ['得勢', strength.deShi]].map(([label, value]) =>
            `<div><dt>${label}</dt><dd>${esc(value.status)}・${esc(value.detail)}</dd></div>`).join('')}</dl>
          <p>月支權重 45、他支 18、天干 12，藏干依本、中、餘氣加權。生扶比 45%–55% 為強弱臨界。</p>`
      },
      {
        title: '格局',
        split: geju.schoolNote,
        result: `<p class="judgment-result">${esc(geju.title)}</p><p class="panel-subtitle">${esc(geju.basis)}</p>`,
        rule: 'R3 格局',
        basis: `<p>日主 ${esc(day.stem)}，月支 ${esc(month.branch)}，月支藏干 ${month.hidden.map((h) => esc(h.stem)).join('、')}。</p>
          <p>先判建祿、月刃，再依月支藏干本、中、餘氣與透干取格。</p>
          <p>${esc(geju.note)}</p>
          ${geju.tags.length ? `<p>原局特徵：${esc(geju.tags.join('、'))}</p>` : ''}
          ${geju.schoolNote ? `<p>${esc(geju.schoolNote)}</p>` : ''}`
      },
      {
        title: '用神／喜忌',
        split: xiJi.conflict || xiJi.tiaoHouOverride,
        result: renderXiJi(xiJi),
        rule: 'R5 喜忌與調候',
        basis: `<p>${esc(xiJi.reasoning)}</p>
          <p>調候（${esc(tiaoHou.climate)}・${esc(tiaoHou.statusText)}）：主調候 ${esc(tiaoHou.primary)}（${esc(tiaoHou.primaryEl)}・${esc(tiaoHou.primaryStatus)}）
            ${tiaoHou.secondary ? `，次調候 ${esc(tiaoHou.secondary)}（${esc(tiaoHou.secondaryEl)}・${esc(tiaoHou.secondaryStatus)}）` : ''}。</p>
          <p>${esc(tiaoHou.note)}</p>
          ${alternativeXiJi ? `<p>R4 強弱臨界的另一種取法</p>${renderXiJi(alternativeXiJi)}<p>${esc(alternativeXiJi.reasoning)}</p>` : ''}`
      }
    ];
    return `
      <section class="panel judgment-panel" aria-labelledby="judgments-title">
        <h2 id="judgments-title">判讀摘要</h2>
        ${cards.map(({ title, split, result, rule, basis }) => `
          <article class="judgment-card">
            <div class="judgment-heading">
              <h3>${title}</h3>
              ${split ? '<span class="school-badge">流派分歧</span>' : ''}
            </div>
            ${result}
            <details class="basis">
              <summary>查看依據<span class="sr-only">（${title}）</span></summary>
              <div class="basis-body"><p class="rule-ref">RULES・${rule}</p>${basis}</div>
            </details>
          </article>`).join('')}
      </section>
    `;
  }

  function resolveActiveDetailLuck({ luck }) {
    if (state.selectedDaYunIdx === -1 && luck.xiaoYunYears.length) {
      const liuNianList = luck.xiaoYunYears.map(({ year, nominalAge, liuNian, xiaoYun }) => ({
        year, nominalAge, pillar: liuNian, xiaoYun
      }));
      const liuNianObj = liuNianList.find((year) => year.year === state.selectedLiuNianYear) || liuNianList[0];
      return {
        idx: -1,
        daYunTitle: '小運',
        daYunPillar: liuNianObj.xiaoYun,
        daYunSub: `${liuNianObj.nominalAge}歲・${liuNianObj.year}`,
        liuNianObj,
        liuNianList
      };
    }
    const cycle = luck.daYun.find((item) => item.index === state.selectedDaYunIdx) || luck.daYun[0];
    return {
      idx: cycle.index,
      daYunTitle: '大運',
      daYunPillar: cycle.pillar,
      daYunSub: `${cycle.startAge}–${cycle.endAge}歲・${cycle.startYear}`,
      liuNianObj: cycle.liuNian.find((item) => item.year === state.selectedLiuNianYear) || cycle.liuNian[0],
      liuNianList: cycle.liuNian
    };
  }

  function renderLuckStrip({ title, id, action, key, items }) {
    return `
      <section class="panel ${id}-panel" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${title}</h2>
        <div class="scroll-strip" data-strip="${id}" role="group" aria-labelledby="${id}-title">
          ${items.map(({ value, pillar, age, year, selected, current, prefix }) => `
            <button type="button" class="luck-pill" data-action="${action}" data-${key}="${esc(value)}" aria-pressed="${selected}"${current ? ' aria-current="date"' : ''}>
              ${current || prefix ? `<span class="luck-pill-meta">${current ? '目前' : ''}${prefix || ''}</span>` : ''}
              <span class="luck-pill-gz">${renderColoredGz(pillar?.gz)}</span>
              <span>${esc(age)}</span><span>${esc(year)}</span>
              ${pillar ? `<span>${esc(pillar.mainStarShort)}${esc(pillar.hidden[0]?.tenGodShort)}</span>` : ''}
            </button>`).join('')}
        </div>
      </section>
    `;
  }

  function renderDaYun({ luck }, detail) {
    const currentYear = new Date().getUTCFullYear();
    const early = luck.xiaoYunYears;
    const items = luck.daYun.map((item) => ({
      value: item.index, pillar: item.pillar, age: `${item.startAge}–${item.endAge}歲`,
      year: `${item.startYear} 起`, selected: detail.idx === item.index,
      current: currentYear >= item.startYear && currentYear <= item.endYear
    }));
    if (early.length) {
      items.unshift({
        value: -1, pillar: early[0].xiaoYun, age: `1–${early.at(-1).nominalAge}歲`,
        year: early[0].year, selected: detail.idx === -1,
        current: early.some(({ year }) => year === currentYear), prefix: '小運'
      });
    }
    return renderLuckStrip({ title: '大運', id: 'dayun', action: 'select-dayun', key: 'idx', items });
  }

  function renderLiuNian({ idx, liuNianObj, liuNianList }) {
    const currentYear = new Date().getUTCFullYear();
    const items = liuNianList.map(({ year, nominalAge, pillar }) => ({
      value: year, year, age: `${nominalAge}歲`, pillar, selected: liuNianObj.year === year,
      current: year === currentYear
    }));
    return renderLuckStrip({ title: idx === -1 ? '流年（起運前）' : '流年', id: 'liunian', action: 'select-liunian', key: 'year', items });
  }

  function renderLiuYue(chart, { liuNianObj }) {
    const offset = chart.timeCorrection?.utcOffsetMinutes ?? chart.input.tzOffsetMinutes;
    const months = Bazi.getLiuYue(liuNianObj.year, liuNianObj.pillar.stemIdx, chart.pillars.day.stemIdx, offset);
    return `
      <section class="panel liuyue-panel" aria-labelledby="liuyue-title">
        <div class="panel-title">
          <h2 id="liuyue-title">流月</h2>
          <span class="panel-subtitle">${esc(liuNianObj.year)} ${esc(liuNianObj.pillar.gz)}・依交節日起算</span>
        </div>
        <div class="liuyue-grid">
          ${months.map((month) => `
            <div class="liuyue-card">
              <div class="panel-subtitle">${esc(month.jieName)} ${esc(month.jieDateStr)}</div>
              <div class="liuyue-gz">${renderColoredGz(month.gz)}</div>
              <div>${esc(month.stemTenGodShort)}${esc(month.branchTenGodShort)}</div>
            </div>`).join('')}
        </div>
      </section>
    `;
  }

  function renderPillarNotes(chart, detail) {
    const interactions = detail
      ? Bazi.getSixPillarInteractions(chart, detail.daYunPillar, detail.liuNianObj.pillar)
      : chart.interactions;
    return `
      <details class="panel chart-notes">
        <summary>${detail ? '細盤六柱提示' : '四柱提示'}<span class="panel-subtitle">交節：${esc(chart.display.currentJieName)} ${esc(chart.display.currentJieTimeStr)}</span></summary>
        ${renderInteractionsHtml(interactions, Boolean(detail))}
        <h3>起運說明</h3>
        <p>${esc(chart.luck.summaryText)}</p>
        <h3>五行旺相休囚死 <small>${esc(chart.pillars.month.branch)}月令</small></h3>
        <div class="wx-state-row">${chart.wangXiang.map(({ element, state }) => `
          <span class="badge ${wxClassByEl(element)}">${esc(element)}・${esc(state)}</span>`).join('')}
        </div>
      </details>
    `;
  }

  function renderReadingSubView(reading) {
    if (!reading) {
      return '<div class="empty-state">尚未產生解盤內容。</div>';
    }

    const dimHtml = reading.dimensions.map((d) => {
      let extra = '';
      if (d.yi && d.ji) {
        extra = `
          <div class="yiji-grid">
            <div class="yiji-box yi">
              <strong>【宜】順勢行動</strong>
              <ul>${d.yi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
            <div class="yiji-box ji">
              <strong>【忌】留意避坑</strong>
              <ul>${d.ji.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
          </div>
        `;
      }
      if (d.items) {
        extra = `
          <div class="tune-list">
            ${d.items.map((it) => `
              <div class="tune-row">
                <span class="tune-key">${esc(it.key)}</span>
                <span>${esc(it.text)}</span>
              </div>
            `).join('')}
          </div>
        `;
      }
      return `
        <article class="dim-card">
          <h3 class="dim-title">${esc(d.title)}</h3>
          ${(d.paragraphs || []).map((p) => `<p class="dim-p">${esc(p)}</p>`).join('')}
          ${extra}
        </article>
      `;
    }).join('');

    return `
      <div class="reading-flow">
        <div class="reading-header">
          <div>
            <h3>現代人生戰略顧問解盤</h3>
            <div class="panel-subtitle">${esc(reading.variantTitle)}｜${esc(reading.luckContext.daYunLabel)} × ${esc(reading.luckContext.liuNianLabel)}</div>
          </div>
          <div class="button-row">
            <button type="button" class="btn-secondary" data-action="copy-reading">複製全文</button>
            <button type="button" class="btn-secondary" data-action="regen-reading">重新生成</button>
          </div>
        </div>
        <p class="reading-banner">${esc(reading.summaryBanner)}</p>
        ${dimHtml}
      </div>
    `;
  }

  function renderFacts(rows) {
    return `<dl class="fact-list">${rows.map(([label, value]) =>
      `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
  }

  function renderTimeCorrection(chart) {
    const { timeCorrection: correction, alternative } = chart;
    const { hour, minute, hourUnknown, tzId } = chart.input;
    const clock = hourUnknown || !Number.isInteger(hour) || !Number.isInteger(minute)
      ? '時辰不詳（以 12:00 估算）' : `${pad2(hour)}:${pad2(minute)}`;
    const minutes = (value) => Number.isFinite(value) ? `${value > 0 ? '+' : ''}${Number(value.toFixed(2))} 分鐘` : '—';
    const mode = (time) => time?.useTrueSolar ? '真太陽時' : '標準時間';
    const longitude = correction?.longitude;
    const degrees = Number.isFinite(longitude) ? `${longitude < 0 ? '西經' : '東經'} ${Number(Math.abs(longitude).toFixed(3))}°` : '';
    const rows = [
      ['鐘面', clock],
      ['夏令／歷史時差', correction?.zone ? (correction.useDst ? minutes(correction.dstMinutes) : '關閉') : '固定時差'],
      ['經度', [degrees, correction?.useTrueSolar ? minutes(correction.longitudeMinutes) : '未套用'].filter(Boolean).join('・')],
      ['均時差', correction?.useTrueSolar ? minutes(correction.equationOfTimeMinutes) : '未套用'],
      ['最後採用', correction ? correction.correctedLocalTime : `${chart.display.solarShort} ${clock}`]
    ];
    return `
      <section class="panel time-panel" aria-labelledby="time-title">
        <div class="panel-title">
          <h2 id="time-title">時間校正</h2>
          <span class="panel-subtitle">${mode(correction)}・${esc(tzId)}</span>
        </div>
        ${renderFacts(rows)}
        ${correction?.ambiguous ? '<p class="panel-subtitle">鐘面時間重複，採第一次。</p>' : ''}
        ${correction?.gap ? '<p class="panel-subtitle">鐘面時間落在撥快空檔，採撥快後時差。</p>' : ''}
        ${correction?.extrapolated ? '<p class="panel-subtitle">超出歷史表年份，採該地最近已知時差。</p>' : ''}
        ${alternative ? `
          <div class="alternative">
            <h3>時柱對照</h3>
            <div class="alternative-grid">
              ${[[correction, chart.pillars, chart.display.eightCharStr],
                  [alternative.timeCorrection, alternative.pillars, alternative.eightCharStr]].map(([time, pillars, eightChars]) => `
                <div>
                  <span class="panel-subtitle">${mode(time)}</span>
                  <strong class="alt-gz">${pillars.hour ? renderColoredGz(pillars.hour.gz) : '時辰不詳'}</strong>
                  <small>${esc(eightChars)}</small>
                  <small>${esc(time.correctedLocalTime)}</small>
                </div>`).join('')}
            </div>
            <p class="panel-subtitle">${esc(alternative.explanation)}</p>
          </div>` : ''}
      </section>
    `;
  }

  function renderChartTab() {
    if (!state.activeChart) {
      return `
        <section class="panel empty-state">
          <p>尚未排盤，請先輸入出生資料或從「記錄」載入存檔。</p>
          <button type="button" class="btn-primary" data-action="go-input">前往排盤</button>
        </section>`;
    }
    const { activeChart: chart, activeAnalysis: analysis, activeReading: reading, chartSubTab: view } = state;
    const rec = state.activeRecordId ? Storage.getRecord(state.activeRecordId) : null;
    const { display, input } = chart;
    const titleName = rec ? rec.name : (input.name || `${display.solarShort} 命盤`);
    const detail = resolveActiveDetailLuck(chart);
    const table = renderPillarTable(chart, view === 'detail' ? detail : null);
    return `
      <div class="chart-layout">
        <div class="profile-column">
          <section class="panel identity-panel" aria-labelledby="identity-title">
            <h2 id="identity-title">命主資訊</h2>
            <div class="identity-head"><strong class="identity-name">${esc(titleName)}</strong><span>${esc(display.genderLabel)}</span></div>
            ${renderFacts([
              ['西曆', display.solarStr],
              ['農曆', display.lunarStr],
              ['生肖', display.animal],
              ['出生地', chart.timeCorrection?.placeLabel || input.tzId],
              ['換日', display.ziRuleLabel + (display.isLateZi ? '・晚子時' : '')]
            ])}
            ${rec?.note ? `<p class="record-note">備註：${esc(rec.note)}</p>` : ''}
            ${rec ? `<div class="button-row">
              <button type="button" class="btn-secondary" data-action="open-edit-modal" data-id="${esc(rec.id)}">編輯備註</button>
              ${Storage.needsRecalc(rec) ? `<button type="button" class="btn-secondary" data-action="recalc-record" data-id="${esc(rec.id)}">以新規則重算</button>` : ''}
            </div>` : ''}
          </section>
          ${renderTimeCorrection(chart)}
          <section class="panel reading-preview" aria-labelledby="preview-title">
            <h2 id="preview-title">解盤摘要</h2>
            <p>${esc(reading?.summaryBanner || '尚未產生解盤內容。')}</p>
            <button type="button" class="text-button" data-action="switch-chart-sub" data-sub="reading">查看全文</button>
          </section>
        </div>

        <div class="chart-board">
          ${renderTabs('view', 'sub-tab', CHART_TABS, view, 'switch-chart-sub', 'sub', '命盤視圖')}
          ${renderTabPanel('view', 'natal', view, table)}
          ${renderTabPanel('view', 'detail', view, table)}
          ${view === 'reading' ? table : ''}
          ${renderPillarNotes(chart, view === 'detail' ? detail : null)}
        </div>

        <div class="analysis-column">
          ${renderJudgments(chart, analysis)}
          ${renderElementDistribution(analysis)}
        </div>

        <div class="luck-column">
          ${renderDaYun(chart, detail)}
          ${renderLiuNian(detail)}
          ${renderLiuYue(chart, detail)}
        </div>

        <section class="panel full-reading" aria-labelledby="reading-title">
          <h2 id="reading-title">解盤</h2>
          ${view === 'reading' ? '' : '<button type="button" class="text-button" data-action="switch-chart-sub" data-sub="reading">查看解盤全文</button>'}
          ${renderTabPanel('view', 'reading', view, view === 'reading' ? renderReadingSubView(reading) : '')}
        </section>
      </div>
    `;
  }

  function renderRecordsListHtml() {
    const records = Storage.searchRecords(state.recordQuery);
    if (records.length === 0) {
      return `<section class="panel empty-state">${state.recordQuery ? '找不到符合關鍵字的記錄。' : '目前尚無排盤記錄，排盤後會自動儲存在這裡。'}</section>`;
    }
    return records.map((r) => `
          <article class="record-card">
            <div class="record-top">
              <div class="record-name">${esc(r.name)}</div>
              <div class="button-row">
                <span class="badge">${esc(r.chart.display.genderLabel)}</span>
                <span class="badge">${esc(r.analysis.geju.mainPattern)}</span>
              </div>
            </div>
            <div class="record-dates">
              <span>西曆：${esc(r.chart.display.solarStr)}</span>
              <span>農曆：${esc(r.chart.display.lunarStr)}</span>
            </div>
            <div class="record-gz-strip">
              <span>${renderColoredGz(r.chart.pillars.year.gz)}</span>
              <span>${renderColoredGz(r.chart.pillars.month.gz)}</span>
              <span>${renderColoredGz(r.chart.pillars.day.gz)}</span>
              <span>${r.chart.pillars.hour ? renderColoredGz(r.chart.pillars.hour.gz) : '<span class="panel-subtitle">時不詳</span>'}</span>
            </div>
            ${r.note ? `<div class="record-note">${esc(r.note)}</div>` : ''}
            <div class="record-actions">
              <button type="button" class="btn-primary" data-action="open-record" data-id="${esc(r.id)}">查看</button>
              <button type="button" class="btn-secondary" data-action="open-edit-modal" data-id="${esc(r.id)}">改名／備註</button>
              <button type="button" class="btn-danger" data-action="open-delete-modal" data-id="${esc(r.id)}">刪除</button>
            </div>
          </article>
        `).join('');
  }

  function renderRecordsTab() {
    return `
      <section class="panel">
        <div class="records-toolbar">
          <input id="in-record-search" type="search" class="input-box" aria-label="搜尋記錄" placeholder="搜尋稱呼、備註、日期、干支或格局" value="${esc(state.recordQuery)}" />
          <div class="button-row">
            <button type="button" class="btn-secondary" data-action="export-json">匯出備份</button>
            <button type="button" class="btn-secondary" data-action="open-import-modal">匯入備份</button>
          </div>
        </div>
        <div class="panel-subtitle">所有排盤與解盤快照自動存於本機瀏覽器，點擊「查看」直接載入，不需重算。</div>
      </section>
      <div id="records-list-slot">${renderRecordsListHtml()}</div>
    `;
  }

  let modalOpener = null;

  function renderModal() {
    if (!state.modal) return '';
    const { type, recordId } = state.modal;
    const rec = Storage.getRecord(recordId);
    let title;
    let fields;
    let button;
    if (type === 'edit' && rec) {
      title = '編輯記錄';
      fields = `
        <div class="field-group">
          <label for="modal-edit-name" class="field-label">稱呼</label>
          <input id="modal-edit-name" type="text" class="input-box" value="${esc(rec.name)}" autofocus />
        </div>
        <div class="field-group">
          <label for="modal-edit-note" class="field-label">備註</label>
          <textarea id="modal-edit-note" class="input-box" rows="3">${esc(rec.note)}</textarea>
        </div>`;
      button = `<button type="button" class="btn-primary" data-action="confirm-edit" data-id="${esc(rec.id)}">儲存</button>`;
    } else if (type === 'delete' && rec) {
      title = '確認刪除記錄？';
      fields = `<p>即將刪除「${esc(rec.name)}」（${esc(rec.chart.display.solarShort)}），刪除後無法復原。</p>`;
      button = `<button type="button" class="btn-danger" data-action="confirm-delete" data-id="${esc(rec.id)}">確認刪除</button>`;
    } else if (type === 'import') {
      title = '匯入 JSON 備份';
      fields = `
        <label for="modal-import-file" class="field-label">選擇 JSON 檔</label>
        <input id="modal-import-file" type="file" accept=".json,application/json" class="input-box" />
        <label for="modal-import-text" class="field-label">或貼上備份內容</label>
        <textarea id="modal-import-text" class="input-box" rows="6"></textarea>`;
      button = '<button type="button" class="btn-primary" data-action="confirm-import">匯入</button>';
    } else {
      return '';
    }

    return `
      <dialog id="app-dialog" class="modal-card" aria-labelledby="modal-title" data-action="close-modal">
        <h2 id="modal-title">${title}</h2>
        ${fields}
        <div class="button-row modal-actions">
          <button type="button" class="btn-secondary" data-action="close-modal" ${type === 'delete' ? 'autofocus' : ''}>取消</button>
          ${button}
        </div>
      </dialog>`;
  }

  function focusKey(element) {
    if (!element) return null;
    if (element.id) return { id: element.id };
    if (!element.dataset?.action) return null;
    return { dataset: { ...element.dataset } };
  }

  function restoreFocus(root, key, preventScroll) {
    if (!key) return;
    const target = key.id ? document.getElementById(key.id)
      : Array.from(root.querySelectorAll?.('[data-action]') || []).find((element) =>
        Object.entries(key.dataset).every(([name, value]) => element.dataset[name] === value));
    target?.focus?.({ preventScroll });
  }

  function stripPositions(root) {
    return new Map(Array.from(root.querySelectorAll?.('[data-strip]') || [], (strip) =>
      [strip.dataset.strip, { left: strip.scrollLeft, selected: strip.querySelector('[aria-pressed="true"]')?.textContent }]));
  }

  function restoreStrips(root, positions) {
    for (const strip of root.querySelectorAll?.('[data-strip]') || []) {
      const selected = strip.querySelector('[aria-pressed="true"]');
      const old = positions.get(strip.dataset.strip);
      strip.scrollLeft = old?.left || 0;
      if (!selected || selected.textContent === old?.selected) continue;
      const left = selected.offsetLeft;
      const right = left + selected.offsetWidth;
      if (left < strip.scrollLeft || right > strip.scrollLeft + strip.clientWidth) {
        strip.scrollLeft = left - (strip.clientWidth - selected.offsetWidth) / 2;
      }
    }
  }

  function renderApp(focusId) {
    const root = document.getElementById('app');
    if (!root) return;
    const lastFocus = focusKey(document.activeElement);
    const positions = stripPositions(root);
    const offlineLink = document.querySelector?.('meta[name="bazi-offline"]')?.content === './bazi_chart.html';
    const tabs = { ...MAIN_TABS, records: `記錄 (${Storage.listRecords().length})` };
    let body;
    if (state.mainTab === 'input') body = `<form id="birth-form" class="birth-form">${renderInputTab()}</form>`;
    else if (state.mainTab === 'chart') body = renderChartTab();
    else body = `<div class="records-page">${renderRecordsTab()}</div>`;

    root.innerHTML = `
      <header class="topbar">
        <div class="topbar-row">
          <h1 class="brand-title">子平八字排盤</h1>
          ${renderTabs('main', 'nav-tab', tabs, state.mainTab, 'switch-main', 'tab', '主導覽')}
          <div class="theme-group" role="group" aria-label="外觀主題">
            ${Object.entries({ auto: '自動', light: '淺色', dark: '深色' }).map(([mode, label]) => `
              <button type="button" data-action="set-theme" data-mode="${mode}" aria-pressed="${state.themeMode === mode}">${label}</button>`).join('')}
          </div>
        </div>
      </header>
      <p class="disclaimer page-frame">${DISCLAIMER}</p>
      <main class="page-frame">
        ${Object.keys(MAIN_TABS).map((id) => renderTabPanel('main', id, state.mainTab, body)).join('')}
      </main>
      <footer class="site-footer page-frame">
        <p>${DISCLAIMER}</p>
        ${offlineLink
          ? '<a class="text-button" href="./bazi_chart.html" download="子平八字排盤.html">下載離線版</a>'
          : '<button type="button" class="text-button" data-action="download-html">下載離線版</button>'}
      </footer>
      ${renderModal()}`;

    if (state.mainTab === 'input') refreshValidationFeedback();
    restoreStrips(root, positions);
    const dialog = document.getElementById('app-dialog');
    if (dialog) dialog.showModal();
    else {
      restoreFocus(root, focusId ? { id: focusId } : modalOpener || lastFocus, !focusId);
      modalOpener = null;
    }
    renderToastOnly();
  }

  // Delegated Event Handlers
  function handleClick(e) {
    const actEl = e.target.closest('[data-action]');
    if (!actEl) return;
    const action = actEl.getAttribute('data-action');

    if (action === 'download-html') {
      downloadStandaloneHtml();
      return;
    }
    if (action === 'set-theme') {
      state.themeMode = Theme.set(actEl.getAttribute('data-mode'));
      for (const item of actEl.parentElement.querySelectorAll('button')) {
        item.setAttribute('aria-pressed', item.dataset.mode === state.themeMode);
      }
      return;
    }
    if (action === 'switch-main') {
      state.mainTab = actEl.getAttribute('data-tab');
      renderApp(`tab-main-${state.mainTab}`);
      return;
    }
    if (action === 'go-input') {
      state.mainTab = 'input';
      renderApp('panel-main-input');
      return;
    }
    if (action === 'switch-input-mode') {
      state.inputMode = actEl.getAttribute('data-mode');
      renderApp(`tab-mode-${state.inputMode}`);
      return;
    }
    if (action === 'set-gender') {
      state.common.gender = actEl.getAttribute('data-val');
      renderApp();
      return;
    }
    if (action === 'set-zirule') {
      state.common.ziRule = actEl.getAttribute('data-val');
      if (state.inputMode === 'bazi') {
        state.bazi.hasSearched = false;
        state.bazi.candidates = [];
        state.bazi.selectedCandidateId = null;
      }
      renderApp();
      return;
    }
    if (action === 'search-bazi') {
      const res = Bazi.searchDatesByFourPillars({
        yearStem: state.bazi.yearStem, yearBranch: state.bazi.yearBranch,
        monthStem: state.bazi.monthStem, monthBranch: state.bazi.monthBranch,
        dayStem: state.bazi.dayStem, dayBranch: state.bazi.dayBranch,
        hourStem: state.bazi.hourStem, hourBranch: state.bazi.hourBranch,
        hourUnknown: state.common.hourUnknown,
        tzOffsetMinutes: getFixedOffsetMinutes(),
        ziRule: state.common.ziRule,
        gender: state.common.gender
      });
      state.bazi.hasSearched = true;
      state.bazi.candidates = res.candidates || [];
      state.bazi.selectedCandidateId = res.candidates && res.candidates.length > 0 ? res.candidates[0].id : null;
      renderApp();
      return;
    }
    if (action === 'select-candidate') {
      state.bazi.selectedCandidateId = actEl.getAttribute('data-id');
      renderApp();
      return;
    }
    if (action === 'submit-chart') {
      e.preventDefault?.();
      if (state.inputMode === 'solar') {
        const v = Astronomy.validateGregorianDate(
          state.solar.year, state.solar.month, state.solar.day,
          state.solar.hour, state.solar.minute, state.common.hourUnknown
        );
        if (!v.ok) { refreshValidationFeedback(); return; }
        executeChartAndSave({
          year: v.year, month: v.month, day: v.day,
          hour: v.hour, minute: v.minute,
          hourUnknown: state.common.hourUnknown,
          inputMode: 'solar'
        });
      } else if (state.inputMode === 'lunar') {
        const v = Astronomy.validateLunarDate(
          state.lunar.year, state.lunar.month, state.lunar.day, state.lunar.isLeap,
          state.lunar.hour, state.lunar.minute, state.common.hourUnknown
        );
        if (!v.ok) { refreshValidationFeedback(); return; }
        executeChartAndSave({
          year: v.solar.year, month: v.solar.month, day: v.solar.day,
          hour: v.hour, minute: v.minute,
          hourUnknown: state.common.hourUnknown,
          inputMode: 'lunar'
        });
      } else {
        const cand = state.bazi.candidates.find((c) => c.id === state.bazi.selectedCandidateId);
        if (!cand) { showToast('請先反查並選擇一筆出生日期候選'); return; }
        executeChartAndSave({
          year: cand.year, month: cand.month, day: cand.day,
          hour: cand.hourUnknown ? 12 : cand.hour,
          minute: cand.hourUnknown ? 0 : cand.minute,
          hourUnknown: cand.hourUnknown,
          inputMode: 'bazi'
        });
      }
      return;
    }
    if (action === 'switch-chart-sub') {
      state.chartSubTab = actEl.getAttribute('data-sub');
      const target = state.chartSubTab === 'reading' ? 'panel-view-reading' : `tab-view-${state.chartSubTab}`;
      renderApp(target);
      return;
    }
    if (action === 'select-dayun') {
      const idx = parseInt(actEl.getAttribute('data-idx'), 10);
      state.selectedDaYunIdx = idx;
      if (idx === -1 && state.activeChart.luck.xiaoYunYears.length > 0) {
        state.selectedLiuNianYear = state.activeChart.luck.xiaoYunYears[0].year;
      } else {
        const dy = state.activeChart.luck.daYun.find((d) => d.index === idx);
        if (dy) state.selectedLiuNianYear = dy.startYear;
      }
      renderApp();
      return;
    }
    if (action === 'select-liunian') {
      state.selectedLiuNianYear = parseInt(actEl.getAttribute('data-year'), 10);
      renderApp();
      return;
    }
    if (action === 'copy-reading') {
      const txt = Interpreter.formatReadingAsText(state.activeChart, state.activeAnalysis, state.activeReading);
      copyText(txt).then((ok) => showToast(ok ? '已複製戰略解盤全文' : '複製失敗，請手動選取複製'));
      return;
    }
    if (action === 'regen-reading') {
      const variant = state.activeReading?.variant;
      const nextVar = ((Number.isInteger(variant) && variant >= 0 ? variant : 0) + 1) % Interpreter.VARIANT_META.length;
      const newReading = Interpreter.generateStrategicReading(state.activeChart, state.activeAnalysis, {
        variant: nextVar,
        selectedDaYunIdx: state.selectedDaYunIdx,
        selectedLiuNianYear: state.selectedLiuNianYear
      });
      state.activeReading = newReading;
      if (state.activeRecordId) {
        Storage.updateRecord(state.activeRecordId, { reading: newReading });
      }
      renderApp();
      showToast(`已重新生成（${newReading.variantTitle}）`);
      return;
    }
    if (action === 'open-record') {
      openSavedRecord(actEl.getAttribute('data-id'));
      return;
    }
    if (action === 'recalc-record') {
      recalcRecord(actEl.getAttribute('data-id'));
      return;
    }
    if (action === 'open-edit-modal' || action === 'open-delete-modal' || action === 'open-import-modal') {
      const type = action.slice(5, -6);
      modalOpener = focusKey(actEl);
      state.modal = { type, recordId: actEl.getAttribute('data-id') };
      renderApp();
      return;
    }
    if (action === 'confirm-edit') {
      const id = actEl.getAttribute('data-id');
      const nameInput = document.getElementById('modal-edit-name');
      const noteInput = document.getElementById('modal-edit-note');
      const updated = Storage.updateRecord(id, {
        name: nameInput ? nameInput.value : undefined,
        note: noteInput ? noteInput.value : undefined
      });
      if (updated && state.activeRecordId === id) {
        state.activeChart = updated.chart;
      }
      state.modal = null;
      renderApp();
      showToast('已更新記錄');
      return;
    }
    if (action === 'confirm-delete') {
      const id = actEl.getAttribute('data-id');
      Storage.deleteRecord(id);
      if (state.activeRecordId === id) {
        state.activeRecordId = null;
      }
      state.modal = null;
      renderApp('in-record-search');
      showToast('已刪除記錄');
      return;
    }
    if (action === 'export-json') {
      const json = Storage.exportRecordsJson();
      copyText(json).then((ok) => {
        showToast(ok ? '已將備份 JSON 複製到剪貼簿' : '無法複製，請檢查瀏覽器權限');
      });
      return;
    }
    if (action === 'confirm-import') {
      const ta = document.getElementById('modal-import-text');
      const res = Storage.importRecordsJson(ta ? ta.value : '');
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      state.modal = null;
      renderApp();
      showToast(`匯入完成：新增 ${res.added} 筆（共 ${res.total} 筆）${res.skipped ? `，略過格式不完整的 ${res.skipped} 筆` : ''}`);
      return;
    }
    if (action === 'close-modal') {
      if (actEl.tagName === 'BUTTON' || (e.target === actEl && isOutsideDialog(e, actEl))) {
        state.modal = null;
        renderApp();
      }
    }
  }

  function isOutsideDialog(event, dialog) {
    const { top, right, bottom, left } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  }

  function handleTabKeys(event) {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = Array.from(tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]'));
    const current = tabs.indexOf(tab);
    const next = { Home: 0, End: tabs.length - 1, ArrowLeft: (current + tabs.length - 1) % tabs.length, ArrowRight: (current + 1) % tabs.length };
    event.preventDefault();
    tabs.forEach((item, index) => { item.tabIndex = index === next[event.key] ? 0 : -1; });
    tabs[next[event.key]].focus();
  }

  function handleInput(e) {
    const id = e.target.id;
    const val = e.target.value;

    if (id === 'in-name') { state.common.name = val; return; }
    if (id === 'in-longitude') { state.common.longitude = val; refreshValidationFeedback(); return; }
    if (id === 'in-s-year') { state.solar.year = val; refreshValidationFeedback(); return; }
    if (id === 'in-s-month') { state.solar.month = val; refreshValidationFeedback(); return; }
    if (id === 'in-s-day') { state.solar.day = val; refreshValidationFeedback(); return; }
    if (id === 'in-s-hour') { state.solar.hour = val; refreshValidationFeedback(); return; }
    if (id === 'in-s-min') { state.solar.minute = val; refreshValidationFeedback(); return; }

    if (id === 'in-l-year') { state.lunar.year = val; refreshValidationFeedback(); return; }
    if (id === 'in-l-month') { state.lunar.month = val; refreshValidationFeedback(); return; }
    if (id === 'in-l-day') { state.lunar.day = val; refreshValidationFeedback(); return; }
    if (id === 'in-l-hour') { state.lunar.hour = val; refreshValidationFeedback(); return; }
    if (id === 'in-l-min') { state.lunar.minute = val; refreshValidationFeedback(); return; }

    if (id === 'in-record-search') {
      state.recordQuery = val;
      const slot = document.getElementById('records-list-slot');
      if (slot) {
        slot.innerHTML = renderRecordsListHtml();
      }
    }
  }

  function handleChange(e) {
    const id = e.target.id;
    if (id === 'modal-import-file') {
      const file = e.target.files?.[0];
      const field = document.getElementById('modal-import-text');
      const button = document.querySelector?.('[data-action="confirm-import"]');
      if (!field || !button) return;
      if (!file) {
        button.disabled = false;
        return;
      }
      button.disabled = true;
      file.text().then((text) => {
        if (e.target.files?.[0] === file && field.isConnected) field.value = text;
      }, () => {
        if (e.target.files?.[0] === file && field.isConnected) showToast('無法讀取備份檔');
      }).finally(() => {
        if (e.target.files?.[0] === file) button.disabled = false;
      });
      return;
    }
    if (id === 'in-l-leap') {
      state.lunar.isLeap = e.target.checked;
      refreshValidationFeedback();
      return;
    }
    if (id === 'in-hour-unknown') {
      state.common.hourUnknown = e.target.checked;
      if (state.inputMode === 'bazi') {
        state.bazi.hasSearched = false;
        state.bazi.candidates = [];
        state.bazi.selectedCandidateId = null;
      }
      renderApp();
      return;
    }
    if (id === 'in-true-solar') { state.common.useTrueSolar = e.target.checked; return; }
    if (id === 'in-dst') { state.common.useDst = e.target.checked; return; }
    if (id === 'in-skip-save') { state.common.skipSave = e.target.checked; return; }
    if (id === 'in-tz' || id === 'in-place') {
      if (id === 'in-tz') state.common.tzOffsetMinutes = parseInt(e.target.value, 10);
      else state.common.placeId = e.target.value;
      if (state.inputMode === 'bazi') {
        state.bazi.hasSearched = false;
        state.bazi.candidates = [];
        state.bazi.selectedCandidateId = null;
      }
      renderApp();
      return;
    }

    const bzMatch = id.match(/^in-bz-(year|month|day|hour)-(s|b)$/);
    if (bzMatch) {
      const pKey = bzMatch[1];
      const part = bzMatch[2] === 's' ? 'Stem' : 'Branch';
      state.bazi[`${pKey}${part}`] = parseInt(e.target.value, 10);
      state.bazi.hasSearched = false;
      state.bazi.candidates = [];
      state.bazi.selectedCandidateId = null;
      renderApp();
    }
  }

  function init() {
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('keydown', handleTabKeys);
    document.addEventListener('submit', (event) => event.preventDefault());
    document.addEventListener('cancel', (event) => {
      if (event.target.id !== 'app-dialog') return;
      event.preventDefault();
      state.modal = null;
      renderApp();
    }, true);
    renderApp();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.BaziUI = { state, renderApp, init, executeChartAndSave, openSavedRecord, buildOfflineHtml, downloadStandaloneHtml };
})(typeof globalThis !== 'undefined' ? globalThis : window);
