(function (global) {
  'use strict';

  const storageKey = 'bazi_theme_pref_v1';
  const modes = { auto: 'auto', light: 'light', dark: 'dark', paper: 'light', ink: 'dark' };
  const root = document.documentElement;

  function normalize(value) {
    return Object.hasOwn(modes, value) ? modes[value] : 'auto';
  }

  function read() {
    const fallback = root.getAttribute?.('data-default-theme');
    try {
      return normalize(global.localStorage.getItem(storageKey) ?? fallback);
    } catch (_) {
      return normalize(fallback);
    }
  }

  function apply(mode) {
    root.setAttribute?.('data-theme', mode);
  }

  function set(mode) {
    const value = normalize(mode);
    apply(value);
    try {
      global.localStorage.setItem(storageKey, value);
    } catch (_) {}
    return value;
  }

  const initialMode = read();
  apply(initialMode);
  global.BaziTheme = { initialMode, set };
})(globalThis);
