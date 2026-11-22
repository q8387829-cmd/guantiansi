(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});
  var STORAGE_KEY = 'guantiansi_p1_telemetry_v1';
  var memoryFallback = null;
  var storageWriteFailed = false;

  function isRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function count(value) {
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function normalizeRun(run) {
    var phases = isRecord(run.phaseMs) ? run.phaseMs : {};
    return Object.assign({}, run, {
      totalMs: count(run.totalMs),
      phaseMs: Object.assign({}, phases, {observe: count(phases.observe), reason: count(phases.reason)}),
      hintsUsed: Array.isArray(run.hintsUsed) ? run.hintsUsed : [],
      invalidPairCount: count(run.invalidPairCount),
      stamps: Math.min(3, count(run.stamps)),
    });
  }

  function safeRead() {
    try {
      if (!storageWriteFailed && global.localStorage) {
        var raw = global.localStorage.getItem(STORAGE_KEY);
        var saved = raw && JSON.parse(raw);
        if (isRecord(saved)) {
          var restored = createEmptyStore();
          if (Array.isArray(saved.runs)) restored.runs = saved.runs.filter(isRecord).map(normalizeRun);
          if (isRecord(saved.firstRuns)) {
            for (var id = 1; id <= 10; id++) {
              if (isRecord(saved.firstRuns[id])) restored.firstRuns[id] = normalizeRun(saved.firstRuns[id]);
            }
          }
          restored.runs.forEach(function (run) {
            if (!run.isReplay && run.submitted && !restored.firstRuns[run.levelId]) restored.firstRuns[run.levelId] = run;
          });
          return restored;
        }
      }
    } catch (e) {
      // 忽略受限环境 localStorage 异常
    }
    return memoryFallback ? JSON.parse(JSON.stringify(memoryFallback)) : createEmptyStore();
  }

  function safeWrite(store) {
    memoryFallback = JSON.parse(JSON.stringify(store));
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
        storageWriteFailed = false;
      }
    } catch (e) {
      storageWriteFailed = true;
    }
  }

  function createEmptyStore() {
    return {
      version: 1,
      firstRuns: {},
      runs: [],
    };
  }

  var activeRun = null;

  function flushPhaseTime(now) {
    if (!activeRun || !activeRun.currentPhase || !activeRun.phaseEnteredAt) {
      return;
    }
    var delta = Math.max(0, now - activeRun.phaseEnteredAt);
    var key = activeRun.currentPhase;
    activeRun.phaseMs[key] = (activeRun.phaseMs[key] || 0) + delta;
    activeRun.phaseEnteredAt = now;
  }

  function startLevel(levelId, isReplay) {
    var now = Date.now();
    activeRun = {
      runId: global.crypto && global.crypto.randomUUID ? global.crypto.randomUUID() : now + '-' + Math.random(),
      levelId: Number(levelId),
      isReplay: !!isReplay,
      startedAt: now,
      endedAt: null,
      currentPhase: 'intro',
      phaseEnteredAt: now,
      phaseMs: {
        intro: 0,
        observe: 0,
        reason: 0,
        reveal: 0,
        review: 0,
      },
      hotspotsVisited: [],
      falseCluesCollected: [],
      timeSwitchCount: 0,
      invalidPairCount: 0,
      hintsUsed: [],
      submitted: false,
      weatherCorrect: null,
      stamps: 0,
      adviceId: null,
      selectedWeather: null,
    };
  }

  function enterPhase(phase) {
    if (!activeRun) return;
    var now = Date.now();
    flushPhaseTime(now);
    activeRun.currentPhase = phase;
    activeRun.phaseEnteredAt = now;
  }

  function recordHotspot(hotspot) {
    if (!activeRun || !hotspot) return;
    if (activeRun.hotspotsVisited.indexOf(hotspot.id) === -1) {
      activeRun.hotspotsVisited.push(hotspot.id);
    }
  }

  function recordClueCollected(hotspot) {
    if (!activeRun || !hotspot || hotspot.real !== false) return;
    if (activeRun.falseCluesCollected.indexOf(hotspot.id) === -1) {
      activeRun.falseCluesCollected.push(hotspot.id);
    }
  }

  function recordTimeSwitch() {
    if (!activeRun) return;
    activeRun.timeSwitchCount += 1;
  }

  function recordInvalidPair() {
    if (!activeRun) return;
    activeRun.invalidPairCount += 1;
  }

  function recordHintUsed(tier) {
    if (!activeRun) return;
    if (activeRun.hintsUsed.indexOf(tier) === -1) {
      activeRun.hintsUsed.push(tier);
    }
  }

  function recordSubmit(result, isReplay) {
    if (!activeRun || !result || activeRun.submitted) return;
    if (typeof isReplay === 'boolean') activeRun.isReplay = isReplay;
    activeRun.submitted = true;
    activeRun.weatherCorrect = !!result.weatherStamp;
    activeRun.stamps = result.stampCount || 0;
    activeRun.adviceId = result.selectedAdviceId || null;
    activeRun.selectedWeather = result.selectedWeather || null;
    saveRun(Date.now());
  }

  function saveRun(now) {
    flushPhaseTime(now);
    var snapshot = JSON.parse(JSON.stringify(activeRun));
    snapshot.endedAt = now;
    snapshot.totalMs = Math.max(0, now - activeRun.startedAt);

    var store = safeRead();
    var index = store.runs.findIndex(function (run) { return run.runId === snapshot.runId; });
    if (index >= 0) store.runs[index] = snapshot;
    else store.runs.push(snapshot);
    var key = String(snapshot.levelId);
    if (!snapshot.isReplay && (!store.firstRuns[key] || store.firstRuns[key].runId === snapshot.runId)) {
      store.firstRuns[key] = snapshot;
    }

    safeWrite(store);
    return snapshot;
  }

  function finishLevel() {
    var snapshot = activeRun && activeRun.submitted ? saveRun(Date.now()) : null;
    activeRun = null;
    return snapshot;
  }

  function formatDuration(ms) {
    if (!ms || ms <= 0) return '—';
    var totalSec = Math.round(ms / 1000);
    var m = Math.floor(totalSec / 60);
    var s = totalSec % 60;
    return m + '分' + (s < 10 ? '0' + s : s) + '秒';
  }

  function getSummaryMetrics(levelDefs) {
    var store = safeRead();
    var defs = levelDefs || [];
    var targetIds = defs.length > 0
      ? defs.map(function (d) { return Number(d.id); }).sort(function (a, b) { return a - b; })
      : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    var firstList = [];
    for (var i = 0; i < targetIds.length; i++) {
      var fr = store.firstRuns[String(targetIds[i])];
      if (fr) {
        firstList.push(fr);
      }
    }

    var completedCount = firstList.length;
    var totalMsSum = 0;
    var weatherRightCount = 0;
    var hintsSum = 0;
    var independentCount = 0;
    var invalidSum = 0;

    firstList.forEach(function (item) {
      totalMsSum += item.totalMs || 0;
      if (item.weatherCorrect) weatherRightCount += 1;
      var hCount = (item.hintsUsed || []).length;
      hintsSum += hCount;
      if (hCount === 0 && item.weatherCorrect) {
        independentCount += 1;
      }
      invalidSum += item.invalidPairCount || 0;
    });

    var perLevel = [];
    for (var idx = 0; idx < targetIds.length; idx++) {
      var lvl = targetIds[idx];
      var def = defs.find(function (d) { return Number(d.id) === lvl; });
      var rec = store.firstRuns[String(lvl)] || null;
      perLevel.push({
        levelId: lvl,
        title: def ? def.title : '第 ' + lvl + ' 关',
        recorded: !!rec,
        totalMs: rec ? rec.totalMs : 0,
        durationText: rec ? formatDuration(rec.totalMs) : '未首通',
        observeReasonText: rec
          ? formatDuration((rec.phaseMs.observe || 0) + (rec.phaseMs.reason || 0))
          : '—',
        weatherCorrect: rec ? rec.weatherCorrect : null,
        stamps: rec ? rec.stamps : 0,
        hintsCount: rec ? (rec.hintsUsed || []).length : 0,
        invalidPairCount: rec ? rec.invalidPairCount || 0 : 0,
      });
    }

    return {
      totalLevels: targetIds.length,
      completedCount: completedCount,
      avgDurationMs: completedCount ? Math.round(totalMsSum / completedCount) : 0,
      avgDurationText: completedCount ? formatDuration(totalMsSum / completedCount) : '—',
      firstWeatherAccuracy: completedCount
        ? Math.round((weatherRightCount / completedCount) * 100)
        : null,
      avgHintsPerLevel: completedCount
        ? Number((hintsSum / completedCount).toFixed(2))
        : 0,
      independentLevels: independentCount,
      totalInvalidPairs: invalidSum,
      perLevel: perLevel,
    };
  }

  function exportJson(levelDefs) {
    var store = safeRead();
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        summary: getSummaryMetrics(levelDefs),
        firstRuns: store.firstRuns,
        allRuns: store.runs,
      },
      null,
      2
    );
  }

  function resetAll() {
    activeRun = null;
    safeWrite(createEmptyStore());
  }

  GTS.Telemetry = {
    startLevel: startLevel,
    enterPhase: enterPhase,
    recordHotspot: recordHotspot,
    recordClueCollected: recordClueCollected,
    recordTimeSwitch: recordTimeSwitch,
    recordInvalidPair: recordInvalidPair,
    recordHintUsed: recordHintUsed,
    recordSubmit: recordSubmit,
    finishLevel: finishLevel,
    getSummaryMetrics: getSummaryMetrics,
    exportJson: exportJson,
    resetAll: resetAll,
    formatDuration: formatDuration,
  };
})(window);
