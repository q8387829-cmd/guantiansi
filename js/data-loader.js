(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  function deepClone(obj) {
    return obj === undefined ? undefined : JSON.parse(JSON.stringify(obj));
  }

  function getEmbedded() {
    return global.GTS_EMBEDDED_DATA || { proverbs: [], levels: {} };
  }

  function isFileProtocol() {
    return !!(global.location && global.location.protocol === 'file:');
  }

  function pad2(num) {
    var s = String(num);
    return s.length < 2 ? '0' + s : s;
  }

  async function fetchJsonSafe(url, fallbackValue) {
    if (isFileProtocol() || typeof global.fetch !== 'function') {
      return deepClone(fallbackValue);
    }
    try {
      var res = await global.fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      return await res.json();
    } catch (err) {
      console.warn('[DataLoader] 读取 ' + url + ' 失败，已回退到内置数据:', err);
      return deepClone(fallbackValue);
    }
  }

  function loadProverbs() {
    var embedded = getEmbedded();
    return fetchJsonSafe('data/proverbs.json', embedded.proverbs || []);
  }

  function loadLevel(id) {
    var embedded = getEmbedded();
    var key = String(id);
    var fallback = embedded.levels ? embedded.levels[key] : null;
    return fetchJsonSafe('data/levels/level' + pad2(id) + '.json', fallback);
  }

  async function loadAllLevels(count) {
    var total = count || 10;
    var tasks = [];
    for (var i = 1; i <= total; i++) {
      tasks.push(loadLevel(i));
    }
    var results = await Promise.all(tasks);
    return results.filter(Boolean);
  }

  function loadAllP1Levels() {
    return loadAllLevels(4);
  }

  GTS.DataLoader = {
    loadProverbs: loadProverbs,
    loadLevel: loadLevel,
    loadAllP1Levels: loadAllP1Levels,
    loadAllLevels: loadAllLevels,
    isFileProtocol: isFileProtocol,
  };
})(window);
