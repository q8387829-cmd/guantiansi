(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  var allProverbs = [];
  var fallbackUnlockedUpTo = 1;
  var currentLevel = null;
  var collectedHotspots = [];
  var selectedClueId = null;
  var draggedClueId = null;
  var litProverbIds = [];
  var masterNotesByProverb = {};
  var justAnnotatedIds = [];
  var weatherLogs = [];
  var weatherLogLevels = [];

  var onPairAttempt = null;
  var onClueSelectChange = null;
  var onOpenJournal = null;

  var els = {};

  function init(callbacks) {
    onPairAttempt = callbacks && callbacks.onPairAttempt ? callbacks.onPairAttempt : null;
    onClueSelectChange = callbacks && callbacks.onClueSelectChange ? callbacks.onClueSelectChange : null;
    onOpenJournal = callbacks && callbacks.onOpenJournal ? callbacks.onOpenJournal : null;

    els.sketchTrack = document.getElementById('sketch-cards-track');
    els.sketchSlotCount = document.getElementById('sketch-slot-count');
    els.journalCluesList = document.getElementById('journal-clues-list');
    els.journalClueCountSub = document.getElementById('journal-clue-count-sub');
    els.dockBtn = document.getElementById('btn-dock-journal');
    els.dockStatus = document.getElementById('dock-journal-status');
    els.dockBadge = document.getElementById('dock-journal-badge');
    els.journalTabLogBadge = document.getElementById('journal-tab-log-badge');

    els.proverbsList = document.getElementById('proverbs-list');
    els.proverbsSub = document.getElementById('proverbs-count-sub');
    els.weatherLogList = document.getElementById('weather-log-list');
    els.weatherLogAction = document.getElementById('weather-log-action');
    els.btnWeatherLogExtract = document.getElementById('btn-weather-log-extract');

    if (els.btnWeatherLogExtract) {
      els.btnWeatherLogExtract.addEventListener('click', handleExtractWeatherLog);
    }

    if (els.dockBtn) {
      els.dockBtn.addEventListener('dragover', function (e) {
        if (!draggedClueId) return;
        e.preventDefault();
        els.dockBtn.classList.add('drag-hover');
      });
      els.dockBtn.addEventListener('dragleave', function () {
        els.dockBtn.classList.remove('drag-hover');
      });
      els.dockBtn.addEventListener('drop', function (e) {
        e.preventDefault();
        els.dockBtn.classList.remove('drag-hover');
        var clueId = e.dataTransfer && e.dataTransfer.getData('text/plain');
        if (!clueId || clueId !== draggedClueId) return;
        draggedClueId = null;
        selectClue(clueId);
        if (onOpenJournal) onOpenJournal('proverbs');
      });
    }
  }

  function handleExtractWeatherLog() {
    if (!currentLevel || !currentLevel.weatherLogClue) return;
    var hsId = currentLevel.weatherLogClue.hotspotId;
    var hs = (currentLevel.hotspots || []).find(function (h) { return h.id === hsId; });
    if (!hs || els.btnWeatherLogExtract.disabled) return;
    if (GTS.Telemetry) {
      GTS.Telemetry.recordHotspot(hs);
      GTS.Telemetry.recordClueCollected(hs);
    }
    addClue(hs);
    if (GTS.Scene && GTS.Scene.setCollectedIds) {
      GTS.Scene.setCollectedIds(getCollectedClues().map(function (c) { return c.id; }));
    }
    if (GTS.Sound) GTS.Sound.play('brush');
    if (GTS.Main && GTS.Main.showToast) {
      GTS.Main.showToast('已从天气日志摘录：「' + hs.clue + '」，可前往「谚语谱」配对', 'good');
    }
  }

  function setBaseData(proverbs, savedMasterNotes, savedWeatherLogs, savedUnlockedUpTo, levels) {
    allProverbs = proverbs || [];
    masterNotesByProverb = savedMasterNotes ? JSON.parse(JSON.stringify(savedMasterNotes)) : {};
    weatherLogs = savedWeatherLogs ? savedWeatherLogs.slice() : [];
    weatherLogLevels = (levels || []).filter(function (level) { return level.weatherLog; })
      .sort(function (a, b) { return a.id - b.id; });
    if (savedUnlockedUpTo !== undefined && savedUnlockedUpTo !== null) {
      fallbackUnlockedUpTo = Math.max(1, Number(savedUnlockedUpTo) || 1);
    }
  }

  function loadLevel(level, initialHotspots) {
    currentLevel = level;
    collectedHotspots = (initialHotspots || []).slice();
    selectedClueId = null;
    draggedClueId = null;
    litProverbIds = [];
    justAnnotatedIds = [];
    renderAll();
  }

  function addClue(hotspot) {
    if (!hotspot) return;
    var exists = collectedHotspots.some(function (h) { return h.id === hotspot.id; });
    if (!exists) {
      collectedHotspots.push(hotspot);
      selectedClueId = hotspot.id;
    }
    renderAll();
  }

  function getCollectedClues() {
    return collectedHotspots.slice();
  }

  function setLitProverbs(ids) {
    litProverbIds = (ids || []).map(Number);
    renderProverbs();
    updateDockStatus();
  }

  function selectClue(clueId) {
    selectedClueId = clueId;
    if (onClueSelectChange) onClueSelectChange(selectedClueId);
    renderSketchbook();
    renderProverbs();
  }

  function addMasterNote(proverbId, text) {
    var key = String(proverbId);
    if (!masterNotesByProverb[key]) {
      masterNotesByProverb[key] = [];
    }
    if (masterNotesByProverb[key].indexOf(text) === -1) {
      masterNotesByProverb[key].push(text);
    }
    if (justAnnotatedIds.indexOf(Number(proverbId)) === -1) {
      justAnnotatedIds.push(Number(proverbId));
    }
    renderProverbs();
  }

  function addWeatherLog(entry) {
    if (!entry) return;
    var exists = weatherLogs.some(function (item) {
      return item.day === entry.day;
    });
    if (!exists) {
      weatherLogs.push(entry);
    } else {
      weatherLogs = weatherLogs.map(function (item) {
        return item.day === entry.day ? entry : item;
      });
    }
    renderWeatherLogs();
  }

  function getUnlockedProverbs() {
    var lvlId = currentLevel ? Number(currentLevel.id) : fallbackUnlockedUpTo;
    return allProverbs.filter(function (p) {
      return Number(p.unlockLevel) <= lvlId;
    });
  }

  function updateDockStatus() {
    var unlocked = getUnlockedProverbs();
    var needLogExtract = false;
    if (currentLevel && currentLevel.weatherLogClue) {
      var hsId = currentLevel.weatherLogClue.hotspotId;
      needLogExtract = !collectedHotspots.some(function (c) { return c.id === hsId; });
    }

    if (els.dockStatus) {
      els.dockStatus.textContent = currentLevel
        ? '谚语 ' + unlocked.length + ' 则 · 线索 ' + collectedHotspots.length + ' 条'
        : '已收 ' + unlocked.length + ' 则 · 日志 ' + weatherLogs.length + ' 条';
    }

    if (els.dockBadge) {
      els.dockBadge.classList.toggle('hidden', !needLogExtract);
    }
    if (els.journalTabLogBadge) {
      els.journalTabLogBadge.classList.toggle('hidden', !needLogExtract);
    }
  }

  function renderAll() {
    renderSketchbook();
    renderProverbs();
    renderWeatherLogs();
    updateDockStatus();
  }

  function createClueThumbAndMeta(hs, isSelected) {
    var thumb = document.createElement('span');
    thumb.className = 'clue-thumb';
    thumb.innerHTML = GTS.SceneArt ? GTS.SceneArt.renderCloseupSVG(hs.artType) : '';

    var meta = document.createElement('span');
    meta.className = 'clue-card-meta';

    var nameEl = document.createElement('span');
    nameEl.className = 'clue-card-name';
    nameEl.textContent = hs.clue;

    var zoneEl = document.createElement('span');
    zoneEl.className = 'clue-card-zone';
    zoneEl.textContent = hs.zone + (isSelected ? ' · 已选中' : '');

    meta.appendChild(nameEl);
    meta.appendChild(zoneEl);
    return { thumb: thumb, meta: meta };
  }

  function bindClueDrag(button, clueId) {
    button.draggable = true;
    button.addEventListener('dragstart', function (e) {
      draggedClueId = clueId;
      if (e.dataTransfer) {
        e.dataTransfer.setData('text/plain', clueId);
        e.dataTransfer.effectAllowed = 'link';
      }
      renderProverbs();
    });
    button.addEventListener('dragend', function () {
      draggedClueId = null;
      if (els.dockBtn) els.dockBtn.classList.remove('drag-hover');
      renderProverbs();
    });
  }

  function renderSketchbook() {
    var previousFocus = document.activeElement;
    var nextFocus = null;
    var totalSlots = (currentLevel && currentLevel.hotspots) ? currentLevel.hotspots.length : 0;
    if (els.sketchSlotCount) {
      els.sketchSlotCount.textContent = currentLevel ? (collectedHotspots.length + '/' + totalSlots) : '';
    }
    if (els.sketchTrack) {
      els.sketchTrack.innerHTML = '';

      if (!currentLevel) {
        var idleTip = document.createElement('span');
        idleTip.className = 'sketch-empty-tip';
        idleTip.textContent = '在上方全景中点击水墨圈凑近观察，记下线索小画……';
        els.sketchTrack.appendChild(idleTip);
      } else {
        collectedHotspots.forEach(function (hs) {
          var isSelected = selectedClueId === hs.id;
          var card = document.createElement('button');
          card.type = 'button';
          card.className = 'clue-card' + (isSelected ? ' is-selected' : '');
          card.setAttribute('aria-pressed', String(isSelected));
          if (previousFocus && previousFocus.matches('.clue-card') && previousFocus.dataset.clueId === hs.id) nextFocus = card;
          card.setAttribute('data-clue-id', hs.id);
          card.title = '点击立即翻开《鲁伯手记 · 谚语谱》配对，或拖向右下角手记';

          var parts = createClueThumbAndMeta(hs, isSelected);
          card.appendChild(parts.thumb);
          card.appendChild(parts.meta);

          bindClueDrag(card, hs.id);

          card.addEventListener('click', function () {
            selectClue(hs.id);
            if (onOpenJournal) onOpenJournal('proverbs');
          });

          els.sketchTrack.appendChild(card);
        });

        for (var slotIdx = collectedHotspots.length; slotIdx < totalSlots; slotIdx++) {
          var emptySlot = document.createElement('div');
          emptySlot.className = 'clue-slot-empty';
          var isFirstPrompt = slotIdx === 0 && collectedHotspots.length === 0;
          emptySlot.innerHTML =
            '<span class="clue-slot-dot" aria-hidden="true">○</span>' +
            '<span class="clue-slot-meta"><strong>' +
            (isFirstPrompt ? '点全景水墨圈' : '待记线索') +
            '</strong><span>' +
            (isFirstPrompt ? '凑近记入此格' : '第 ' + (slotIdx + 1) + ' 格') +
            '</span></span>';
          els.sketchTrack.appendChild(emptySlot);
        }
      }
    }

    if (els.journalCluesList) {
      els.journalCluesList.innerHTML = '';
      if (els.journalClueCountSub) {
        els.journalClueCountSub.textContent =
          collectedHotspots.length > 0
            ? '已录 ' + collectedHotspots.length + ' 条（点选或拖向谚语）'
            : '请先回场景收集线索';
      }

      if (collectedHotspots.length === 0) {
        var jEmpty = document.createElement('p');
        jEmpty.className = 'handwritten-xiaoman';
        jEmpty.textContent = currentLevel
          ? '本关速写本尚空：请合上手记，点击长卷全景中的水墨圆圈收集线索（若在第 6 关，也可点上方「天气日志」摘录前日连雨）。'
          : '请先在卷首选择关卡开坛观天，收集的线索将自动贴于此页以备合谚。';
        els.journalCluesList.appendChild(jEmpty);
      } else {
        collectedHotspots.forEach(function (hs) {
          var isSelected = selectedClueId === hs.id;
          var entry = document.createElement('button');
          entry.type = 'button';
          entry.className = 'journal-clue-entry' + (isSelected ? ' is-selected' : '');
          entry.setAttribute('aria-pressed', String(isSelected));
          if (previousFocus && previousFocus.matches('.journal-clue-entry') && previousFocus.dataset.clueId === hs.id) nextFocus = entry;
          entry.setAttribute('data-clue-id', hs.id);
          entry.title = '点选此线索后，点击右页谚语即可连成凭据；也可直接拖拽到右页谚语上';

          var parts = createClueThumbAndMeta(hs, isSelected);
          entry.appendChild(parts.thumb);
          entry.appendChild(parts.meta);

          bindClueDrag(entry, hs.id);

          entry.addEventListener('click', function () {
            selectClue(hs.id);
          });

          els.journalCluesList.appendChild(entry);
        });
      }
    }

    if (nextFocus) nextFocus.focus({ preventScroll: true });
    updateDockStatus();
  }

  function renderProverbs() {
    if (!els.proverbsList) return;
    var previousFocus = document.activeElement;
    els.proverbsList.innerHTML = '';

    var unlocked = getUnlockedProverbs();
    var newIds = (currentLevel && currentLevel.unlockProverbs) || [];

    if (els.proverbsSub) {
      els.proverbsSub.textContent = selectedClueId
        ? '已择线索 · 请点此页谚语配对'
        : '已收 ' + unlocked.length + ' 条（点击或拖入合谚）';
    }

    unlocked.forEach(function (p) {
      var item = document.createElement('button');
      item.type = 'button';
      var isLit = litProverbIds.indexOf(p.id) !== -1;
      var isNew = newIds.indexOf(p.id) !== -1;
      item.className =
        'proverb-item' +
        (isLit ? ' is-lit' : '') +
        (selectedClueId || draggedClueId ? ' drop-ready' : '');
      item.setAttribute('data-proverb-id', String(p.id));

      var titleRow = document.createElement('span');
      titleRow.className = 'proverb-title-row';

      var textEl = document.createElement('span');
      textEl.className = 'proverb-text';
      textEl.textContent = p.id + '. ' + p.text;
      titleRow.appendChild(textEl);

      if (isLit) {
        var litTag = document.createElement('span');
        litTag.className = 'proverb-tag tag-lit';
        litTag.textContent = '已呼应';
        titleRow.appendChild(litTag);
      } else if (isNew) {
        var newTag = document.createElement('span');
        newTag.className = 'proverb-tag tag-new';
        newTag.textContent = '新解锁';
        titleRow.appendChild(newTag);
      }

      item.appendChild(titleRow);

      // 展示鲁伯复盘朱批
      var notes = masterNotesByProverb[String(p.id)] || [];
      notes.forEach(function (noteText) {
        var noteEl = document.createElement('span');
        noteEl.className =
          'master-red-note' +
          (justAnnotatedIds.indexOf(p.id) !== -1 ? ' just-added' : '');
        noteEl.textContent = '师批：' + noteText;
        item.appendChild(noteEl);
      });

      item.addEventListener('dragover', function (e) {
        if (!draggedClueId) return;
        e.preventDefault();
        item.classList.add('drop-over');
      });

      item.addEventListener('dragleave', function () {
        item.classList.remove('drop-over');
      });

      item.addEventListener('drop', function (e) {
        e.preventDefault();
        item.classList.remove('drop-over');
        var clueId = e.dataTransfer && e.dataTransfer.getData('text/plain');
        if (clueId && clueId === draggedClueId && onPairAttempt) {
          draggedClueId = null;
          onPairAttempt(clueId, p.id);
          selectedClueId = null;
          renderSketchbook();
          renderProverbs();
        }
      });

      item.addEventListener('click', function () {
        if (!selectedClueId) {
          if (GTS.Main && GTS.Main.showToast) {
            GTS.Main.showToast('请先在左页点选一条线索（或将左页线索拖至此谚语），即可连成凭据。');
          }
          return;
        }
        if (onPairAttempt) {
          onPairAttempt(selectedClueId, p.id);
          selectedClueId = null;
          renderSketchbook();
          renderProverbs();
        }
      });

      els.proverbsList.appendChild(item);
      if (previousFocus && previousFocus.dataset.proverbId === String(p.id)) item.focus({ preventScroll: true });
    });

    if (unlocked.length < 8) {
      var colophon = document.createElement('div');
      colophon.className = 'notebook-blank-colophon';
      colophon.textContent = '余页待续 · 随云屏风物逐卷添录……';
      els.proverbsList.appendChild(colophon);
    }
  }

  function getVisibleWeatherLogs() {
    var needsHistory = currentLevel && currentLevel.weatherLogClue;
    var entries = [];
    weatherLogLevels.forEach(function (level) {
      if (needsHistory && level.id >= currentLevel.id) return;
      var saved = weatherLogs.find(function (entry) { return entry.day === level.weatherLog.day; });
      if (saved || needsHistory) entries.push(saved || level.weatherLog);
    });
    if (!needsHistory) {
      weatherLogs.forEach(function (entry) {
        if (!entries.includes(entry)) entries.push(entry);
      });
    }
    return entries;
  }

  function renderWeatherLogs() {
    if (!els.weatherLogList) return;
    if (els.weatherLogAction && els.btnWeatherLogExtract) {
      if (currentLevel && currentLevel.weatherLogClue) {
        els.weatherLogAction.classList.remove('hidden');
        var hsId = currentLevel.weatherLogClue.hotspotId;
        var already = collectedHotspots.some(function (c) { return c.id === hsId; });
        els.btnWeatherLogExtract.disabled = already;
        els.btnWeatherLogExtract.textContent = already
          ? '✓ 已摘录「前几日连雨」入速写本'
          : currentLevel.weatherLogClue.buttonLabel;
      } else {
        els.weatherLogAction.classList.add('hidden');
      }
    }
    els.weatherLogList.innerHTML = '';

    var entries = getVisibleWeatherLogs();
    if (entries.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'handwritten-xiaoman';
      empty.textContent = '初到云屏镇，此卷尚未落墨。每逢揭晓次日阴晴，实录将逐日添写其上，以备来日对照参详。';
      els.weatherLogList.appendChild(empty);
      updateDockStatus();
      return;
    }

    entries.forEach(function (entry) {
      var row = document.createElement('div');
      row.className = 'log-entry';

      var head = document.createElement('div');
      head.className = 'log-entry-head';

      var daySpan = document.createElement('span');
      daySpan.textContent = entry.day;
      var wSpan = document.createElement('span');
      wSpan.textContent = entry.weather;
      head.appendChild(daySpan);
      head.appendChild(wSpan);

      var note = document.createElement('div');
      note.className = 'log-entry-note';
      note.textContent = entry.note;

      row.appendChild(head);
      row.appendChild(note);
      els.weatherLogList.appendChild(row);
    });

    updateDockStatus();
  }

  GTS.Notebook = {
    init: init,
    setBaseData: setBaseData,
    loadLevel: loadLevel,
    addClue: addClue,
    getCollectedClues: getCollectedClues,
    setLitProverbs: setLitProverbs,
    addMasterNote: addMasterNote,
    addWeatherLog: addWeatherLog,
    renderAll: renderAll,
  };
})(window);
