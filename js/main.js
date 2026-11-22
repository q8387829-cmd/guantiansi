(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});
  var SAVE_KEY = 'guantiansi_p2_save_v1';
  var LEGACY_P1_KEY = 'guantiansi_p1_save_v1';
  var memorySaveFallback = null;
  var storageWriteFailed = false;

  var proverbs = [];
  var levels = [];
  var saveState = null;
  var currentLevel = null;
  var isReplayMode = false;
  var pendingEnding = null;
  var toastTimer = null;
  var isDebugMode = !!(global.location && /(?:^|[?&])debug=1(?:&|$)/.test(global.location.search));

  var els = {};

  function createDefaultSave() {
    return {
      version: 2,
      prologueSeen: false,
      reputationScore: 50,
      unlockedUpTo: 1,
      flags: {},
      firstPlay: {},
      bestStamps: {},
      masterNotes: {},
      weatherLogs: [],
      ending: null,
      pendingFinale: null,
    };
  }

  function isRecord(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function normalizeSave(raw) {
    if (!isRecord(raw)) return null;
    var save = createDefaultSave();
    save.prologueSeen = raw.prologueSeen === true;
    if (Number.isFinite(raw.reputationScore)) {
      save.reputationScore = Math.max(0, Math.min(100, Math.round(raw.reputationScore)));
    }
    if (Number.isInteger(raw.unlockedUpTo)) {
      save.unlockedUpTo = Math.max(1, Math.min(11, raw.unlockedUpTo));
    }
    if (isRecord(raw.flags)) save.flags = raw.flags;
    for (var id = 1; id <= 10; id++) {
      var first = isRecord(raw.firstPlay) && raw.firstPlay[id];
      if (isRecord(first) && Number.isInteger(first.stampCount) && first.stampCount >= 0 && first.stampCount <= 3) {
        save.firstPlay[id] = first;
        save.unlockedUpTo = Math.max(save.unlockedUpTo, id + 1);
      }
      var best = isRecord(raw.bestStamps) && raw.bestStamps[id];
      if (Number.isInteger(best) && best >= 0 && best <= 3) save.bestStamps[id] = best;
    }
    if (isRecord(raw.masterNotes)) {
      Object.keys(raw.masterNotes).forEach(function (key) {
        if (/^\d+$/.test(key) && Array.isArray(raw.masterNotes[key])) {
          save.masterNotes[key] = raw.masterNotes[key].filter(function (text) { return typeof text === 'string'; });
        }
      });
    }
    if (Array.isArray(raw.weatherLogs)) {
      save.weatherLogs = raw.weatherLogs.filter(function (log) { return isRecord(log) && typeof log.day === 'string'; });
    }
    if (isRecord(raw.ending) && typeof raw.ending.endingTitle === 'string') save.ending = raw.ending;
    if (isRecord(raw.pendingFinale) && save.firstPlay[10] && !save.ending) save.pendingFinale = raw.pendingFinale;
    return save;
  }

  function loadSave() {
    var keys = [SAVE_KEY, LEGACY_P1_KEY];
    for (var i = 0; !storageWriteFailed && i < keys.length; i++) {
      try {
        var raw = global.localStorage.getItem(keys[i]);
        var saved = raw && normalizeSave(JSON.parse(raw));
        if (saved) return saved;
      } catch (e) {
        // 当前版本的记录不可读时，仍可读取旧版记录。
      }
    }
    return memorySaveFallback
      ? JSON.parse(JSON.stringify(memorySaveFallback))
      : createDefaultSave();
  }

  function persistSave() {
    memorySaveFallback = JSON.parse(JSON.stringify(saveState));
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(saveState));
        storageWriteFailed = false;
      }
    } catch (e) {
      storageWriteFailed = true;
    }
  }

  function withLatestSave(change) {
    function apply() {
      saveState = loadSave();
      change();
    }
    var locks;
    try { locks = global.navigator.locks; } catch (e) { /* 受限浏览环境 */ }
    if (!locks) return apply();
    return locks.request(SAVE_KEY, apply).catch(function (error) {
      if (error.name === 'SecurityError' || error.name === 'NotAllowedError') return apply();
      throw error;
    });
  }

  function markPrologueSeen(then) {
    withLatestSave(function () {
      saveState.prologueSeen = true;
      persistSave();
      then();
    });
  }

  function clearToast() {
    global.clearTimeout(toastTimer);
    toastTimer = null;
    if (els.toastContainer) els.toastContainer.textContent = '';
  }

  function showToast(message, tone) {
    if (!els.toastContainer) return;
    clearToast();
    var el = document.createElement('div');
    el.className = 'toast-msg' + (tone ? ' toast-' + tone : '');
    el.textContent = message;
    els.toastContainer.appendChild(el);
    toastTimer = global.setTimeout(clearToast, 3200);
  }

  function bindElements() {
    els.titleOverlay = document.getElementById('title-overlay');
    els.btnStartContinue = document.getElementById('btn-start-continue');
    els.btnStartPrologue = document.getElementById('btn-start-prologue');
    els.btnTitleJournal = document.getElementById('btn-title-journal');
    els.btnTitleEpilogue = document.getElementById('btn-title-epilogue');
    els.btnTitleRecords = document.getElementById('btn-title-records');
    els.btnTitleTelemetry = document.getElementById('btn-title-telemetry');
    els.titleReputationSummary = document.getElementById('title-reputation-summary');
    els.levelCardsGrid = document.getElementById('level-cards-grid');

    els.topLevelBadge = document.getElementById('top-level-badge');
    els.topSeasonBadge = document.getElementById('top-season-badge');
    els.topReplayPill = document.getElementById('top-replay-pill');
    els.topReputationPill = document.getElementById('top-reputation-pill');

    els.btnBackTitle = document.getElementById('btn-back-title');
    els.btnTopMenu = document.getElementById('btn-top-menu');
    els.topMenuPopover = document.getElementById('top-menu-popover');
    els.btnDockJournal = document.getElementById('btn-dock-journal');
    els.btnReopenIntro = document.getElementById('btn-reopen-intro');
    els.btnOpenRecords = document.getElementById('btn-open-records');
    els.btnOpenTelemetry = document.getElementById('btn-open-telemetry');
    els.btnResetSave = document.getElementById('btn-reset-save');
    els.btnResumePersuasion = document.getElementById('btn-resume-persuasion');

    els.modalRecords = document.getElementById('modal-records');
    els.recordsSummaryBar = document.getElementById('records-summary-bar');
    els.recordsGrid = document.getElementById('records-grid');
    els.btnCloseRecords = document.getElementById('btn-close-records');

    els.modalResetConfirm = document.getElementById('modal-reset-confirm');
    els.btnResetCancel = document.getElementById('btn-reset-cancel');
    els.btnResetConfirm = document.getElementById('btn-reset-confirm');

    els.modalTelemetry = document.getElementById('modal-telemetry');
    els.telemetryP1Summary = document.getElementById('telemetry-p1-summary');
    els.telemetryKpis = document.getElementById('telemetry-kpis');
    els.telemetryTableBody = document.getElementById('telemetry-table-body');
    els.btnCopyTelemetry = document.getElementById('btn-copy-telemetry');
    els.btnExportTelemetry = document.getElementById('btn-export-telemetry');
    els.btnCloseTelemetry = document.getElementById('btn-close-telemetry');

    els.toastContainer = document.getElementById('toast-container');
  }

  function applyDebugVisibility() {
    if (els.btnTitleTelemetry) els.btnTitleTelemetry.classList.toggle('hidden', !isDebugMode);
    if (els.btnOpenTelemetry) els.btnOpenTelemetry.classList.toggle('hidden', !isDebugMode);
  }

  function closeTopMenu() {
    if (els.topMenuPopover) els.topMenuPopover.classList.add('hidden');
    if (els.btnTopMenu) els.btnTopMenu.setAttribute('aria-expanded', 'false');
  }

  function toggleTopMenu() {
    if (!els.topMenuPopover || !els.btnTopMenu) return;
    var isHidden = els.topMenuPopover.classList.contains('hidden');
    els.topMenuPopover.classList.toggle('hidden', !isHidden);
    els.btnTopMenu.setAttribute('aria-expanded', String(isHidden));
  }

  function updateReputationBadge() {
    var rep = GTS.Forecast.computeReputationTier(saveState.reputationScore);
    if (els.topReputationPill) {
      els.topReputationPill.setAttribute('data-tier', rep.tier);
      els.topReputationPill.textContent = '信誉：' + rep.tier + '（' + rep.score + '）';
    }
  }

  function getNextUnplayedLevel() {
    return levels.find(function (level) {
      return !saveState.firstPlay[String(level.id)];
    });
  }

  function hasUnfinishedFinale() {
    return !!saveState.firstPlay[10] && !saveState.ending;
  }

  function loadNotebook(level, clues) {
    var notes = saveState.masterNotes;
    var logs = saveState.weatherLogs;
    if (hasUnfinishedFinale()) {
      // 旧版在盖印时就写入了终章朱批和天气日志，待结局揭晓后再展示。
      var finale = levels.find(function (item) { return item.persuasion; });
      if (finale) {
        notes = Object.assign({}, notes);
        finale.masterNotes.forEach(function (note) {
          if (notes[note.proverbId]) {
            notes[note.proverbId] = notes[note.proverbId].filter(function (line) { return line !== note.text; });
          }
        });
        logs = logs.filter(function (log) { return log.day !== finale.weatherLog.day; });
      }
    }
    GTS.Notebook.setBaseData(proverbs, notes, logs, saveState.unlockedUpTo, levels);
    GTS.Notebook.loadLevel(level, clues);
  }

  function renderTitleScreen() {
    if (!els.levelCardsGrid) return;
    applyDebugVisibility();
    var rep = GTS.Forecast.computeReputationTier(saveState.reputationScore);
    var unfinishedFinale = hasUnfinishedFinale();
    var completedCount = Object.keys(saveState.firstPlay).length - (unfinishedFinale ? 1 : 0);
    var totalCount = levels.length || 10;
    var flagParts = [];
    if (saveState.flags.level4_ashui === 'stayed_safe') flagParts.push('渔港：阿水避风平安');
    else if (saveState.flags.level4_ashui === 'sailed_into_wind') flagParts.push('渔港：阿水曾出海遇险');
    if (saveState.flags.level7_truth === 'told_truth') flagParts.push('祠堂：官压据实相告');
    else if (saveState.flags.level7_truth === 'lied_for_official') flagParts.push('祠堂：曾作伪报晴');
    if (saveState.ending) flagParts.push('已达：' + saveState.ending.endingTitle);

    if (els.titleReputationSummary) {
      els.titleReputationSummary.textContent =
        '主线进度：已通 ' +
        completedCount +
        ' / ' +
        totalCount +
        ' 关 ｜ 小满信誉：' +
        rep.tier +
        '（' +
        rep.score +
        '）' +
        (flagParts.length ? ' ｜ ' + flagParts.join(' · ') : '');
    }

    if (els.btnTitleEpilogue) {
      if (saveState.ending) els.btnTitleEpilogue.classList.remove('hidden');
      else els.btnTitleEpilogue.classList.add('hidden');
    }

    var nextLevel = getNextUnplayedLevel();
    var nextLevelId = unfinishedFinale ? 10 : nextLevel ? nextLevel.id : null;

    if (els.btnStartContinue) {
      els.btnStartContinue.textContent =
        unfinishedFinale
          ? '继续终章说服'
          : completedCount === 0 && !saveState.prologueSeen
          ? '开坛观天（序章 → 第 1 关）'
          : nextLevel
          ? '继续观天（第 ' + nextLevel.id + ' 关）'
          : '重温第 1 关';
    }

    els.levelCardsGrid.innerHTML = '';
    levels.forEach(function (lvl) {
      var card = document.createElement('button');
      card.type = 'button';

      var fp = saveState.firstPlay[String(lvl.id)];
      var best = saveState.bestStamps[String(lvl.id)];
      var isFinalePending = lvl.id === 10 && unfinishedFinale;
      var isCompleted = !!fp && !isFinalePending;
      var isNext = !isCompleted && nextLevelId === lvl.id;

      card.className =
        'level-select-card ' +
        (isCompleted ? 'is-completed' : isNext ? 'is-next' : 'is-unplayed');

      var sealMarksHtml = '';
      if (isCompleted) {
        var bestCount = Math.max(fp.stampCount || 0, best || 0);
        sealMarksHtml = '<span class="card-mini-seals" aria-hidden="true">';
        for (var sIdx = 0; sIdx < 3; sIdx++) {
          sealMarksHtml += '<span class="card-mini-seal' + (sIdx < bestCount ? ' is-earned' : '') + '"></span>';
        }
        sealMarksHtml += '</span>';
      }

      var stampText = isFinalePending
        ? '预报已封存 · 继续终章说服'
        : isCompleted
        ? '<span>最高 ' + (best || fp.stampCount) + ' / 3 印</span>' + sealMarksHtml
        : isNext
        ? '当启此卷 · 径赴观天'
        : '未启卷 · 可择卷先观';

      card.innerHTML =
        '<div class="level-select-num"><span>第 ' +
        lvl.id +
        ' 关 · ' +
        lvl.season +
        '</span>' +
        (isNext ? '<span class="level-next-badge">当启</span>' : '') +
        '</div>' +
        '<div class="level-select-title">' +
        lvl.title +
        '</div>' +
        '<div class="level-select-sub">' +
        lvl.subtitle +
        '</div>' +
        '<div class="level-select-stamps">' +
        stampText +
        '</div>';

      card.addEventListener('click', function () {
        startLevel(lvl.id);
      });

      els.levelCardsGrid.appendChild(card);
    });
  }

  function openTitleScreen() {
    closeTopMenu();
    clearToast();
    if (GTS.Telemetry) GTS.Telemetry.finishLevel();
    if (GTS.Sound) GTS.Sound.stopWeather();
    currentLevel = null;
    isReplayMode = false;
    pendingEnding = null;
    els.btnResumePersuasion.classList.add('hidden');
    GTS.Scene.loadLevel(null, []);
    GTS.Forecast.loadLevel(null);
    loadNotebook(null, []);
    renderTitleScreen();
    if (els.titleOverlay) els.titleOverlay.classList.remove('hidden');
  }

  function startLevel(levelId, skipPrologue) {
    closeTopMenu();
    var lvl = levels.find(function (l) { return l.id === Number(levelId); });
    if (!lvl) return;

    saveState = loadSave();
    clearToast();
    currentLevel = lvl;
    var resumeFinale = lvl.id === 10 && hasUnfinishedFinale();
    isReplayMode = !resumeFinale && !!saveState.firstPlay[String(lvl.id)];
    pendingEnding = null;
    els.btnResumePersuasion.classList.add('hidden');

    if (els.titleOverlay) els.titleOverlay.classList.add('hidden');
    if (els.topLevelBadge) {
      els.topLevelBadge.textContent = '第 ' + lvl.id + ' 关 · ' + lvl.title;
    }
    if (els.topSeasonBadge) {
      els.topSeasonBadge.textContent = lvl.season;
    }
    if (els.topReplayPill) {
      if (isReplayMode) els.topReplayPill.classList.remove('hidden');
      else els.topReplayPill.classList.add('hidden');
    }

    updateReputationBadge();

    if (resumeFinale) {
      resumeSealedFinale(lvl);
      return;
    }

    if (GTS.Telemetry) GTS.Telemetry.startLevel(lvl.id, isReplayMode);
    loadNotebook(lvl, []);
    GTS.Scene.loadLevel(lvl, []);
    GTS.Forecast.loadLevel(lvl, saveState.flags);

    var launchIntro = function () {
      GTS.Story.playIntro(
        lvl,
        function () {
          if (GTS.Telemetry) GTS.Telemetry.enterPhase('observe');
        },
        saveState.flags
      );
    };

    if (!skipPrologue && lvl.id === 1 && !saveState.prologueSeen) {
      GTS.Story.playPrologue(function () {
        markPrologueSeen(launchIntro);
      });
    } else {
      launchIntro();
    }
  }

  function handleForecastSubmit(evalRes, submission) {
    var level = currentLevel;
    if (!level) return;
    withLatestSave(function () {
      if (currentLevel !== level) return;
      if (level.persuasion && hasUnfinishedFinale()) {
        if (GTS.Telemetry) GTS.Telemetry.finishLevel();
        isReplayMode = false;
        resumeSealedFinale(level);
        return;
      }
      isReplayMode = !!saveState.firstPlay[level.id];
      recordForecast(evalRes, submission);
    });
  }

  function recordForecast(evalRes, submission) {
    clearToast();

    if (GTS.Telemetry) {
      GTS.Telemetry.recordSubmit(evalRes, isReplayMode);
      GTS.Telemetry.enterPhase('reveal');
    }

    var key = String(currentLevel.id);
    if (!isReplayMode && !saveState.firstPlay[key]) {
      var previousScore = saveState.reputationScore;
      saveState.reputationScore = Math.max(
        0,
        Math.min(100, saveState.reputationScore + evalRes.reputationDelta)
      );
      evalRes.reputationDelta = saveState.reputationScore - previousScore;
      if (evalRes.flagResult) {
        saveState.flags[evalRes.flagResult.key] = evalRes.flagResult.value;
      }
      saveState.firstPlay[key] = {
        stampCount: evalRes.stampCount,
        weatherStamp: evalRes.weatherStamp,
        evidenceStamp: evalRes.evidenceStamp,
        adviceStamp: evalRes.adviceStamp,
        selectedWeather: submission.selectedWeather,
        selectedAdviceId: submission.selectedAdviceId,
      };
      saveState.unlockedUpTo = Math.max(saveState.unlockedUpTo, currentLevel.id + 1);
    }

    saveState.bestStamps[key] = Math.max(
      saveState.bestStamps[key] || 0,
      evalRes.stampCount
    );
    updateReputationBadge();
    if (currentLevel.persuasion) {
      var sealed = {
        chains: submission.chains,
        clueIds: GTS.Notebook.getCollectedClues().map(function (clue) { return clue.id; }),
        flags: Object.assign({}, saveState.flags),
        reputationScore: saveState.reputationScore,
        reputationDelta: evalRes.reputationDelta,
      };
      if (!isReplayMode) saveState.pendingFinale = sealed;
      persistSave();
      playSealedFinale(sealed, evalRes, submission);
      return;
    }
    saveLevelReview(currentLevel);
    persistSave();
    GTS.Story.playReveal(currentLevel, evalRes, submission, isReplayMode, enterReviewPhase);
  }

  function resumeSealedFinale(level) {
    var first = saveState.firstPlay[level.id];
    var sealed = saveState.pendingFinale || {};
    var flags = isRecord(sealed.flags) ? sealed.flags : saveState.flags;
    var chains = Array.isArray(sealed.chains) ? sealed.chains.filter(function (c) {
      return isRecord(c) && level.hotspots.some(function (h) { return h.id === c.clueId; });
    }) : [];
    var submission = {chains: chains, selectedWeather: first.selectedWeather, selectedAdviceId: first.selectedAdviceId};
    var evalRes = GTS.Forecast.evaluateForecast(level, submission, flags);
    if (evalRes.evidenceStamp !== first.evidenceStamp && typeof first.evidenceStamp === 'boolean') {
      evalRes.evidenceStamp = first.evidenceStamp;
      evalRes.reasons.evidence = '沿用首次盖印时的凭据判定';
    }
    evalRes.stampCount = first.stampCount;
    evalRes.reputationDelta = Number.isFinite(sealed.reputationDelta) ? sealed.reputationDelta : null;
    var hasEvidenceRecord = Array.isArray(sealed.clueIds);
    var clues = hasEvidenceRecord ? level.hotspots.filter(function (h) { return sealed.clueIds.indexOf(h.id) !== -1; }) : [];
    loadNotebook(level, clues);
    GTS.Scene.loadLevel(level, clues.map(function (h) { return h.id; }));
    GTS.Forecast.loadLevel(level, flags, submission);

    if (!hasEvidenceRecord && evalRes.weatherStamp && evalRes.adviceStamp) {
      // 旧版只保存了天气、嘱咐和印章。让玩家重新取证，保留当时的预报。
      els.btnResumePersuasion.classList.remove('hidden');
      els.btnResumePersuasion.onclick = function () {
        els.btnResumePersuasion.classList.add('hidden');
        els.btnResumePersuasion.onclick = null;
        sealed.clueIds = GTS.Notebook.getCollectedClues().map(function (h) { return h.id; });
        withLatestSave(function () {
          if (currentLevel !== level) return;
          if (hasUnfinishedFinale() && !(saveState.pendingFinale && Array.isArray(saveState.pendingFinale.clueIds))) {
            sealed.flags = flags;
            sealed.reputationScore = saveState.reputationScore;
            saveState.pendingFinale = sealed;
            persistSave();
          }
          if (!hasUnfinishedFinale()) return openTitleScreen();
          resumeSealedFinale(level);
        });
      };
      showToast('旧存档保留了首报和印章。请重新记下要出示的线索，再点“呈上实证”。');
      return;
    }
    playSealedFinale(sealed, evalRes, submission);
  }

  function playSealedFinale(sealed, evalRes, submission) {
    var level = currentLevel;
    var score = Number.isFinite(sealed.reputationScore) ? sealed.reputationScore : saveState.reputationScore;
    var flags = isRecord(sealed.flags) ? sealed.flags : saveState.flags;
    function settle(choices) {
      withLatestSave(function () {
        if (currentLevel !== level) return;
        pendingEnding = GTS.Forecast.evaluatePersuasion(level, choices, score, flags, evalRes);
        if (!isReplayMode) {
          if (!saveState.firstPlay[level.id]) return openTitleScreen();
          if (saveState.ending) pendingEnding = saveState.ending;
          else {
            saveState.ending = pendingEnding;
            saveState.pendingFinale = null;
            saveLevelReview(level);
            persistSave();
          }
        }
        GTS.Story.playReveal(level, evalRes, submission, isReplayMode, enterReviewPhase, pendingEnding);
      });
    }
    if (evalRes.weatherStamp && evalRes.adviceStamp) {
      GTS.Story.playPersuasion(level, GTS.Notebook.getCollectedClues(), score, flags, settle);
    } else {
      settle({});
    }
  }

  function saveLevelReview(level) {
    // 随预报一并存档，刷新页面后也能在谚语簿、天气日志里查到。
    (level.masterNotes || []).forEach(function (mn) {
      var pKey = String(mn.proverbId);
      if (!saveState.masterNotes[pKey]) saveState.masterNotes[pKey] = [];
      if (saveState.masterNotes[pKey].indexOf(mn.text) === -1) {
        saveState.masterNotes[pKey].push(mn.text);
      }
    });

    if (level.weatherLog) {
      var exists = saveState.weatherLogs.some(function (item) {
        return item.day === level.weatherLog.day;
      });
      if (!exists) {
        saveState.weatherLogs.push(level.weatherLog);
      }
    }
  }

  function enterReviewPhase() {
    if (!currentLevel) return;
    if (GTS.Telemetry) GTS.Telemetry.enterPhase('review');

    (currentLevel.masterNotes || []).forEach(function (mn) {
      GTS.Notebook.addMasterNote(mn.proverbId, mn.text);
    });
    if (currentLevel.weatherLog) {
      GTS.Notebook.addWeatherLog(currentLevel.weatherLog);
    }

    var runContext = {
      collectedIds: GTS.Notebook.getCollectedClues().map(function (c) { return c.id; }),
      visitedIds: GTS.Scene.getVisitedIds ? GTS.Scene.getVisitedIds() : [],
    };

    GTS.Story.playReview(
      currentLevel,
      proverbs,
      {
        isDebug: isDebugMode,
        onNext: function () {
          if (GTS.Telemetry) GTS.Telemetry.finishLevel();
          if (currentLevel.id < 10) {
            startLevel(currentLevel.id + 1);
          } else {
            var endingInfo =
              pendingEnding ||
              saveState.ending ||
              GTS.Forecast.evaluatePersuasion(
                currentLevel,
                {},
                saveState.reputationScore,
                saveState.flags,
                saveState.firstPlay['10'] || null
              );
            GTS.Story.playEpilogue(endingInfo, saveState, {
              isDebug: isDebugMode,
              onTitle: openTitleScreen,
              onRecords: openRecordsModal,
              onTelemetry: function () { openTelemetryModal(true); },
            });
          }
        },
        onReplay: function () {
          if (GTS.Telemetry) GTS.Telemetry.finishLevel();
          startLevel(currentLevel.id, true);
        },
        onTelemetry: function () {
          openTelemetryModal(false);
        },
      },
      runContext
    );
  }

  function openRecordsModal() {
    if (!els.modalRecords || !els.recordsGrid) return;
    var rep = GTS.Forecast.computeReputationTier(saveState.reputationScore);
    var unfinishedFinale = hasUnfinishedFinale();
    var completedCount = Object.keys(saveState.firstPlay).length - (unfinishedFinale ? 1 : 0);
    var totalBestStamps = 0;
    levels.forEach(function (lvl) {
      var fp = saveState.firstPlay[String(lvl.id)];
      var best = saveState.bestStamps[String(lvl.id)];
      if (fp && !(lvl.id === 10 && unfinishedFinale)) {
        totalBestStamps += Math.max(fp.stampCount || 0, best || 0);
      } else if (best) {
        totalBestStamps += Number(best) || 0;
      }
    });

    if (els.recordsSummaryBar) {
      var parts = [
        '<span>已通卷次：<strong>' + completedCount + ' / ' + (levels.length || 10) + ' 卷</strong></span>',
        '<span>累计最高印章：<strong>' + totalBestStamps + ' / 30 印</strong></span>',
        '<span>当前信誉：<strong>' + rep.tier + '（' + rep.score + '）</strong></span>',
      ];
      if (saveState.ending && saveState.ending.endingTitle) {
        parts.push('<span style="color:var(--vermilion);font-weight:700;">' + saveState.ending.endingTitle + '</span>');
      }
      els.recordsSummaryBar.innerHTML = parts.join('');
    }

    els.recordsGrid.innerHTML = '';
    levels.forEach(function (lvl) {
      var fp = saveState.firstPlay[String(lvl.id)];
      var best = saveState.bestStamps[String(lvl.id)];
      var isFinalePending = lvl.id === 10 && unfinishedFinale;
      var cleared = !!fp && !isFinalePending;
      var bestCount = cleared ? Math.max(fp.stampCount || 0, best || 0) : 0;

      var sealsHtml = '';
      for (var i = 0; i < 3; i++) {
        var earned = i < bestCount;
        sealsHtml +=
          '<span class="mini-seal-dot' +
          (earned ? ' is-earned' : '') +
          '" title="' +
          (earned ? '已得印' : '未得印') +
          '">' +
          (earned ? '印' : '○') +
          '</span>';
      }

      var card = document.createElement('div');
      card.className = 'record-card' + (cleared ? ' is-cleared' : '');
      card.innerHTML =
        '<div class="record-card-meta">第 ' + lvl.id + ' 卷 · ' + lvl.season + '</div>' +
        '<div class="record-card-title">' + lvl.title + '</div>' +
        '<div class="record-mini-seals">' + sealsHtml + '</div>' +
        '<div class="record-card-foot">' +
        (isFinalePending ? '待赴终章说服' : cleared ? '最佳 ' + bestCount + ' / 3 印' : '尚未启卷') +
        '</div>';
      els.recordsGrid.appendChild(card);
    });

    els.modalRecords.classList.remove('hidden');
    if (GTS.Sound) GTS.Sound.play('paper');
  }

  function performSaveReset() {
    withLatestSave(function () {
      if (els.modalResetConfirm) els.modalResetConfirm.classList.add('hidden');
      saveState = createDefaultSave();
      persistSave();
      if (GTS.Telemetry) GTS.Telemetry.resetAll();
      updateReputationBadge();
      openTitleScreen();
      showToast('已清空所有主线存档，回到初到云屏镇时的状态。');
    });
  }

  function openTelemetryModal(isFullFinish) {
    if (!GTS.Telemetry || !els.modalTelemetry) return;
    var summary = GTS.Telemetry.getSummaryMetrics(levels);
    var rep = GTS.Forecast.computeReputationTier(saveState.reputationScore);
    var flagA = saveState.flags.level4_ashui;
    var flagB = saveState.flags.level7_truth;

    if (els.telemetryP1Summary) {
      var headMsg = isFullFinish && saveState.ending && !getNextUnplayedLevel()
        ? '恭喜完成《观天司》全十卷云屏观天之旅！'
        : '观天录考概览（过往观测与推断实绩）：';
      var flagSummary =
        (flagA === 'stayed_safe'
          ? '标记A/C：阿水避风信任'
          : flagA === 'sailed_into_wind'
          ? '标记A/C：阿水遇险（第9关须3条凭据）'
          : '标记A/C：未触发') +
        ' ｜ ' +
        (flagB === 'told_truth'
          ? '标记B：官压下据实报雨'
          : flagB === 'lied_for_official'
          ? '标记B：曾作伪报晴'
          : '标记B：未触发');
      els.telemetryP1Summary.textContent =
        headMsg + ' 当前信誉：' + rep.tier + '（' + rep.score + '）｜ ' + flagSummary;
    }

    if (els.telemetryKpis) {
      els.telemetryKpis.innerHTML =
        '<div class="kpi-card"><div class="kpi-val">' +
        summary.avgDurationText +
        '</div><div class="kpi-label">平均单关耗时（目标 4~6 分）</div></div>' +
        '<div class="kpi-card"><div class="kpi-val">' +
        (summary.firstWeatherAccuracy !== null ? summary.firstWeatherAccuracy + '%' : '—') +
        '</div><div class="kpi-label">首报天候正确率（目标 60~80%）</div></div>' +
        '<div class="kpi-card"><div class="kpi-val">' +
        summary.avgHintsPerLevel +
        ' 次</div><div class="kpi-label">平均每关提示（目标 < 1 次）</div></div>' +
        '<div class="kpi-card"><div class="kpi-val">' +
        summary.independentLevels +
        ' / ' +
        summary.totalLevels +
        '</div><div class="kpi-label">独立准确推断关数</div></div>';
    }

    if (els.telemetryTableBody) {
      els.telemetryTableBody.innerHTML = '';
      summary.perLevel.forEach(function (row) {
        var tr = document.createElement('tr');
        tr.innerHTML =
          '<td>第 ' +
          row.levelId +
          ' 关 · ' +
          row.title +
          '</td>' +
          '<td>' +
          row.durationText +
          '</td>' +
          '<td>' +
          row.observeReasonText +
          '</td>' +
          '<td>' +
          (row.weatherCorrect === null ? '—' : row.weatherCorrect ? '✓ 正确' : '✗ 失误') +
          '</td>' +
          '<td>' +
          (row.recorded ? row.stamps + ' / 3' : '—') +
          '</td>' +
          '<td>' +
          row.hintsCount +
          ' 次</td>' +
          '<td>' +
          row.invalidPairCount +
          ' 次</td>';
        els.telemetryTableBody.appendChild(tr);
      });
    }

    els.modalTelemetry.classList.remove('hidden');
  }

  function bindStageFocus() {
    var stage = document.getElementById('sketchbook-stage');
    var layers = Array.from(stage.querySelectorAll('.title-overlay, .stage-overlay'));
    var playAreas = stage.querySelectorAll('.top-bar, .top-menu-popover, .main-workspace, .forecast-bar');
    var lastFocus = new Map();
    var activeLayer;

    global.addEventListener('keydown', function (e) {
      if (
        e.key === 'Tab' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'Enter' ||
        e.key === ' ' ||
        e.key === 'Escape'
      ) {
        document.body.classList.add('using-keyboard');
      }
    }, true);

    global.addEventListener('pointerdown', function () {
      document.body.classList.remove('using-keyboard');
    }, true);

    stage.addEventListener('focusin', function (event) {
      var layer = event.target.closest('.title-overlay, .stage-overlay');
      lastFocus.set(layer, event.target);
    });

    function sync() {
      var visible = layers.filter(function (el) { return !el.classList.contains('hidden'); });
      var top = visible[visible.length - 1] || null;
      if (top === activeLayer) return;
      activeLayer = top;
      if (top) closeTopMenu();
      playAreas.forEach(function (area) { area.inert = !!top; });
      layers.forEach(function (layer) {
        layer.inert = layer !== top;
        if (layer === els.titleOverlay) return;
        layer.setAttribute('role', 'dialog');
        layer.setAttribute('aria-label', (layer.querySelector('h2') || {}).textContent || '鲁伯手记');
        if (layer === top) layer.setAttribute('aria-modal', 'true');
        else layer.removeAttribute('aria-modal');
      });

      var target = lastFocus.get(top);
      if (!target || !target.isConnected || target.disabled || !target.getClientRects().length || target.closest('[inert]')) {
        var controls = (top || stage).querySelectorAll('button, select, [tabindex="0"]');
        target = Array.from(controls).find(function (el) {
          return !el.disabled && !el.closest('[inert]') && el.getClientRects().length;
        });
      }
      if (target) target.focus({preventScroll: true});
    }

    var observer = new MutationObserver(sync);
    layers.forEach(function (layer) { observer.observe(layer, {attributes: true, attributeFilter: ['class']}); });
    sync();
  }

  function bindGlobalButtons() {
    if (els.btnStartContinue) {
      els.btnStartContinue.addEventListener('click', function () {
        var nextLevel = getNextUnplayedLevel();
        startLevel(hasUnfinishedFinale() ? 10 : nextLevel ? nextLevel.id : 1);
      });
    }

    if (els.btnStartPrologue) {
      els.btnStartPrologue.addEventListener('click', function () {
        GTS.Story.playPrologue(function () {
          markPrologueSeen(function () { startLevel(1, true); });
        });
      });
    }

    if (els.btnTitleJournal) {
      els.btnTitleJournal.addEventListener('click', function () {
        clearToast();
        GTS.Story.openJournal(saveState, proverbs, levels, 'notes');
      });
    }

    if (els.btnTitleRecords) {
      els.btnTitleRecords.addEventListener('click', openRecordsModal);
    }

    if (els.btnDockJournal) {
      els.btnDockJournal.addEventListener('click', function () {
        clearToast();
        GTS.Story.openJournal(saveState, proverbs, levels, currentLevel ? 'proverbs' : 'notes');
      });
    }

    if (els.btnTitleEpilogue) {
      els.btnTitleEpilogue.addEventListener('click', function () {
        if (saveState.ending) {
          GTS.Story.playEpilogue(saveState.ending, saveState, {
            isDebug: isDebugMode,
            onTitle: openTitleScreen,
            onRecords: openRecordsModal,
            onTelemetry: function () { openTelemetryModal(true); },
          });
        }
      });
    }

    if (els.btnTitleTelemetry) {
      els.btnTitleTelemetry.addEventListener('click', function () {
        openTelemetryModal(false);
      });
    }

    if (els.btnBackTitle) {
      els.btnBackTitle.addEventListener('click', openTitleScreen);
    }

    if (els.btnTopMenu) {
      els.btnTopMenu.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleTopMenu();
      });
    }

    if (els.topMenuPopover) {
      var menuSoundBtn = els.topMenuPopover.querySelector('[data-sound-toggle]');
      if (menuSoundBtn) {
        menuSoundBtn.addEventListener('click', closeTopMenu);
      }
    }

    document.addEventListener('pointerdown', function (e) {
      if (
        els.topMenuPopover &&
        !els.topMenuPopover.classList.contains('hidden') &&
        !els.topMenuPopover.contains(e.target) &&
        (!els.btnTopMenu || !els.btnTopMenu.contains(e.target))
      ) {
        closeTopMenu();
      }
    });

    global.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeTopMenu();
      if (els.modalResetConfirm && !els.modalResetConfirm.classList.contains('hidden')) {
        els.modalResetConfirm.classList.add('hidden');
      } else if (els.modalRecords && !els.modalRecords.classList.contains('hidden')) {
        els.modalRecords.classList.add('hidden');
      }
    });

    if (els.btnReopenIntro) {
      els.btnReopenIntro.addEventListener('click', function () {
        closeTopMenu();
        if (currentLevel) {
          GTS.Story.playIntro(currentLevel, null, saveState.flags);
        }
      });
    }

    if (els.btnOpenRecords) {
      els.btnOpenRecords.addEventListener('click', function () {
        closeTopMenu();
        openRecordsModal();
      });
    }

    if (els.btnCloseRecords) {
      els.btnCloseRecords.addEventListener('click', function () {
        if (els.modalRecords) els.modalRecords.classList.add('hidden');
      });
    }

    if (els.btnOpenTelemetry) {
      els.btnOpenTelemetry.addEventListener('click', function () {
        closeTopMenu();
        openTelemetryModal(false);
      });
    }

    if (els.btnCloseTelemetry) {
      els.btnCloseTelemetry.addEventListener('click', function () {
        if (els.modalTelemetry) els.modalTelemetry.classList.add('hidden');
      });
    }

    if (els.btnCopyTelemetry) {
      els.btnCopyTelemetry.addEventListener('click', function () {
        var json = GTS.Telemetry.exportJson(levels);
        if (global.navigator && global.navigator.clipboard) {
          global.navigator.clipboard
            .writeText(json)
            .then(function () { showToast('试玩日志 JSON 已复制到剪贴板。', 'good'); })
            .catch(function () { showToast('复制失败，请使用“下载试玩日志”。', 'warn'); });
        } else {
          showToast('当前环境不支持剪贴板 API，请直接下载 JSON。', 'warn');
        }
      });
    }

    if (els.btnExportTelemetry) {
      els.btnExportTelemetry.addEventListener('click', function () {
        var json = GTS.Telemetry.exportJson(levels);
        var blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'guantiansi_telemetry.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('已开始下载 guantiansi_telemetry.json', 'good');
      });
    }

    if (els.btnResetSave) {
      els.btnResetSave.addEventListener('click', function () {
        closeTopMenu();
        if (els.modalResetConfirm) els.modalResetConfirm.classList.remove('hidden');
      });
    }

    if (els.btnResetCancel) {
      els.btnResetCancel.addEventListener('click', function () {
        if (els.modalResetConfirm) els.modalResetConfirm.classList.add('hidden');
      });
    }

    if (els.btnResetConfirm) {
      els.btnResetConfirm.addEventListener('click', performSaveReset);
    }

    global.addEventListener('storage', function (event) {
      if (event.key !== SAVE_KEY && event.key !== null) return;
      saveState = loadSave();
      updateReputationBadge();
      if (!currentLevel) {
        loadNotebook(null, []);
        renderTitleScreen();
      }
    });
  }

  async function bootstrap() {
    bindElements();
    applyDebugVisibility();
    GTS.Sound.init();
    if (GTS.InkFX) GTS.InkFX.init();

    saveState = loadSave();

    proverbs = await GTS.DataLoader.loadProverbs();
    levels = await GTS.DataLoader.loadAllLevels(10);

    GTS.Scene.init({
      onCollect: function (hotspot) {
        if (GTS.Telemetry) GTS.Telemetry.recordClueCollected(hotspot);
        GTS.Notebook.addClue(hotspot);
        GTS.Scene.setCollectedIds(
          GTS.Notebook.getCollectedClues().map(function (c) { return c.id; })
        );
        showToast('速写本新增线索：「' + hotspot.clue + '」', 'good');
      },
    });

    GTS.Notebook.init({
      onPairAttempt: function (clueId, proverbId) {
        var collected = GTS.Notebook.getCollectedClues();
        var clueObj = collected.find(function (c) { return c.id === clueId; });
        if (clueObj) GTS.Forecast.addChain(clueId, clueObj.clue, proverbId);
      },
      onOpenJournal: function (tab) {
        clearToast();
        GTS.Story.openJournal(saveState, proverbs, levels, tab || 'proverbs');
      },
    });

    GTS.Forecast.init({
      onReasonStart: function () {
        if (GTS.Telemetry) GTS.Telemetry.enterPhase('reason');
      },
      onSubmit: handleForecastSubmit,
      onOpenJournal: function (tab) {
        clearToast();
        GTS.Story.openJournal(saveState, proverbs, levels, tab || 'proverbs');
      },
    });

    GTS.Story.init();
    bindGlobalButtons();
    bindStageFocus();
    updateReputationBadge();
    openTitleScreen();
  }

  GTS.Main = {
    bootstrap: bootstrap,
    startLevel: startLevel,
    showToast: showToast,
  };

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
