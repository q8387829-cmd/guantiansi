(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  var currentLevel = null;
  var currentSlot = null;
  var collectedIds = [];
  var visitedIds = [];
  var activeHotspot = null;
  var onCollectCallback = null;

  var scrollRatio = 0;
  var currentTranslateX = 0;
  var scrollHintDismissed = false;
  var lanternHintDismissed = false;
  var dragState = null;
  var suppressDragClick = false;
  var lanternPosition = { x: 0.5, y: 0.45 };
  var lanternRadius = 235;

  var els = {};

  function init(callbacks) {
    onCollectCallback = callbacks && callbacks.onCollect ? callbacks.onCollect : null;

    els.panel = document.getElementById('panorama-panel');
    els.viewport = document.getElementById('panorama-viewport');
    els.canvasWrap = document.getElementById('panorama-canvas-wrap');
    els.clueProgress = document.getElementById('clue-progress-tag');
    els.compass = document.getElementById('scene-compass');
    els.lanternOverlay = document.getElementById('lantern-overlay');
    if (els.lanternOverlay) els.lanternOverlay.style.setProperty('--lantern-radius', lanternRadius + 'px');
    els.scrollHint = document.getElementById('panorama-scroll-hint');
    els.zoneNav = document.getElementById('zone-nav');
    els.timeToggleWrap = document.getElementById('time-toggle-wrap');
    els.timeSlotTabs = document.getElementById('time-slot-tabs');
    els.btnTimeToggle = document.getElementById('btn-time-toggle');

    els.modalCloseup = document.getElementById('modal-closeup');
    els.closeupTitle = document.getElementById('closeup-title');
    els.closeupFrame = document.getElementById('closeup-circle-frame');
    els.closeupBadge = document.getElementById('closeup-clue-badge');
    els.closeupDesc = document.getElementById('closeup-desc');
    els.btnCloseupCollect = document.getElementById('btn-closeup-collect');
    els.btnCloseupClose = document.getElementById('btn-closeup-close');

    bindViewportInteractions();
    bindButtons();
  }

  function dismissScrollHint(source) {
    if (!els.scrollHint || !currentLevel) return;
    if (currentLevel.sceneMode === 'night-lantern') {
      if (source === 'lantern' || source === 'pan') {
        lanternHintDismissed = true;
        els.scrollHint.classList.add('is-dismissed');
      }
      return;
    }
    if (source === 'pan') {
      scrollHintDismissed = true;
      els.scrollHint.classList.add('is-dismissed');
    }
  }

  function syncCanvasWidth() {
    if (!els.viewport || !els.canvasWrap) return;
    var vh = els.viewport.clientHeight || 480;
    var vw = els.viewport.clientWidth || 1200;
    var idealW = Math.round(vh * (2400 / 720));
    els.canvasWrap.style.width = Math.max(vw, idealW) + 'px';
  }

  function getMaxPan() {
    if (!els.viewport || !els.canvasWrap) return 0;
    return Math.max(0, els.canvasWrap.offsetWidth - els.viewport.clientWidth);
  }

  function updateHotspotLabelBounds() {
    if (!els.viewport || !els.canvasWrap) return;
    var canvasW = els.canvasWrap.offsetWidth || 0;
    var vw = els.viewport.clientWidth || 0;
    if (!canvasW || !vw) return;
    var visLeft = (-currentTranslateX / canvasW) * 2400;
    var visRight = ((-currentTranslateX + vw) / canvasW) * 2400;

    els.canvasWrap.querySelectorAll('.hotspot-node').forEach(function (node) {
      var pill = node.querySelector('.hotspot-label-pill');
      if (!pill) return;
      var nx = parseFloat(node.getAttribute('data-svg-x') || '0');
      var boxW = parseFloat(node.getAttribute('data-pill-w') || '90');
      var dx = 0;

      if (nx + boxW / 2 >= visLeft - 40 && nx - boxW / 2 <= visRight + 40) {
        if (nx - boxW / 2 < visLeft + 14) {
          dx = Math.min(boxW / 2 + 6, (visLeft + 14) - (nx - boxW / 2));
        } else if (nx + boxW / 2 > visRight - 14) {
          dx = Math.max(-(boxW / 2 + 6), (visRight - 14) - (nx + boxW / 2));
        }
      }

      if (nx + dx - boxW / 2 < 12) dx = 12 - (nx - boxW / 2);
      else if (nx + dx + boxW / 2 > 2388) dx = 2388 - (nx + boxW / 2);

      pill.setAttribute('transform', 'translate(' + Math.round(dx) + ',-30)');
    });
  }

  function applyPanRatio(ratio) {
    scrollRatio = Math.max(0, Math.min(1, ratio));
    if (!els.canvasWrap) return;
    syncCanvasWidth();
    var maxPan = getMaxPan();
    currentTranslateX = -Math.round(scrollRatio * maxPan);
    els.canvasWrap.style.transform = 'translate3d(' + currentTranslateX + 'px, 0, 0)';
    updateActiveZoneButton();
    updateLanternHotspots();
    updateHotspotLabelBounds();
  }

  function updateActiveZoneButton() {
    if (!els.zoneNav) return;
    var btns = els.zoneNav.querySelectorAll('.zone-btn');
    var bestBtn = null;
    var bestDiff = Infinity;
    btns.forEach(function (btn) {
      var target = parseFloat(btn.getAttribute('data-zone-x') || '0');
      var diff = Math.abs(target - scrollRatio);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestBtn = btn;
      }
      btn.classList.remove('active');
    });
    if (bestBtn) bestBtn.classList.add('active');
  }

  function usesLantern() {
    return currentLevel && currentLevel.sceneMode === 'night-lantern' && els.lanternOverlay;
  }

  function updateLanternHotspots() {
    if (!usesLantern()) return;
    var bounds = els.viewport.getBoundingClientRect();
    var cx = bounds.left + bounds.width * lanternPosition.x;
    var cy = bounds.top + bounds.height * lanternPosition.y;
    els.canvasWrap.querySelectorAll('.hotspot-node').forEach(function (node) {
      var origin = node.getScreenCTM();
      if (origin) node.classList.toggle('is-unlit', Math.hypot(origin.e - cx, origin.f - cy) > lanternRadius);
    });
  }

  function moveLantern(clientX, clientY) {
    if (!usesLantern()) return;
    var bounds = els.viewport.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    lanternPosition.x = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
    lanternPosition.y = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
    els.lanternOverlay.style.setProperty('--lantern-x', (lanternPosition.x * 100) + '%');
    els.lanternOverlay.style.setProperty('--lantern-y', (lanternPosition.y * 100) + '%');
    updateLanternHotspots();
  }

  function revealFocusedHotspot(node) {
    var origin = node.getScreenCTM();
    if (!origin) return;
    var bounds = els.viewport.getBoundingClientRect();
    var maxPan = getMaxPan();
    if (maxPan && (origin.e < bounds.left + 20 || origin.e > bounds.right - 20)) {
      applyPanRatio(scrollRatio + (origin.e - bounds.left - bounds.width / 2) / maxPan);
      origin = node.getScreenCTM();
    }
    moveLantern(origin.e, origin.f);
  }

  function observeNode(node) {
    if (!node || !currentLevel || node.classList.contains('is-unlit')) return;
    var hotspot = currentLevel.hotspots.find(function (h) { return h.id === node.dataset.hotspotId; });
    if (hotspot) openCloseup(hotspot);
  }

  function finishDrag(e) {
    if (!dragState || (e && e.pointerId !== undefined && e.pointerId !== dragState.pointerId)) return;
    suppressDragClick = dragState.moved;
    dragState = null;
    els.viewport.classList.remove('is-dragging');
  }

  function bindViewportInteractions() {
    if (!els.viewport) return;

    els.viewport.addEventListener('pointerdown', function (e) {
      if (!currentLevel || !e.isPrimary || e.button !== 0) return;
      suppressDragClick = false;
      moveLantern(e.clientX, e.clientY);
      dragState = { pointerId: e.pointerId, startX: e.clientX, startRatio: scrollRatio, moved: false };
      els.viewport.classList.add('is-dragging');
    });

    els.viewport.addEventListener('pointermove', function (e) {
      if (e.isPrimary && usesLantern()) {
        moveLantern(e.clientX, e.clientY);
        dismissScrollHint('lantern');
      }
    });
    global.addEventListener('pointermove', function (e) {
      if (!dragState || e.pointerId !== dragState.pointerId) return;
      var dx = e.clientX - dragState.startX;
      if (!dragState.moved && Math.abs(dx) > 6) {
        dragState.moved = true;
        dismissScrollHint('pan');
        els.viewport.setPointerCapture(e.pointerId);
      }
      if (dragState.moved) {
        var maxPan = getMaxPan();
        if (maxPan) applyPanRatio(dragState.startRatio - dx / maxPan);
      }
    });
    global.addEventListener('pointerup', finishDrag);
    global.addEventListener('pointercancel', finishDrag);
    global.addEventListener('blur', finishDrag);
    els.viewport.addEventListener('lostpointercapture', function (e) {
      if (e.target === els.viewport) finishDrag(e);
    });

    els.viewport.addEventListener('click', function (e) {
      if (suppressDragClick && e.detail) return;
      var node = e.target.closest('.hotspot-node');
      if (!node && usesLantern() && e.detail) {
        // 触摸屏先落指照亮原先隐藏的热点，再按亮起后的实际位置命中。
        var hit = document.elementFromPoint(e.clientX, e.clientY);
        node = hit && hit.closest('.hotspot-node');
      }
      observeNode(node);
    });
    els.viewport.addEventListener('focusin', function (e) {
      var node = e.target.closest('.hotspot-node');
      if (node && node.matches(':focus-visible')) revealFocusedHotspot(node);
    });
    els.viewport.addEventListener('keydown', function (e) {
      var node = e.target.closest('.hotspot-node');
      if (!node || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (!e.repeat) {
        revealFocusedHotspot(node);
        observeNode(node);
      }
    });

    els.viewport.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        dismissScrollHint('pan');
        var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        var maxPan = getMaxPan() || 1;
        applyPanRatio(scrollRatio + (delta * 0.9) / maxPan);
      },
      { passive: false }
    );

    global.addEventListener('keydown', function (e) {
      if (!currentLevel || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      if (e.target !== document.body && !els.panel.contains(e.target)) return;
      if (document.querySelector('.stage-overlay:not(.hidden), .title-overlay:not(.hidden)')) return;
      e.preventDefault();
      dismissScrollHint('pan');
      applyPanRatio(scrollRatio + (e.key === 'ArrowLeft' ? -0.12 : 0.12));
    });

    global.addEventListener('resize', function () {
      if (currentLevel) applyPanRatio(scrollRatio);
    });
  }

  function bindButtons() {
    if (els.zoneNav) {
      els.zoneNav.addEventListener('click', function (e) {
        var btn = e.target.closest('.zone-btn');
        if (!btn) return;
        dismissScrollHint('pan');
        var ratio = parseFloat(btn.getAttribute('data-zone-x') || '0');
        applyPanRatio(ratio);
      });
    }

    if (els.btnTimeToggle) {
      els.btnTimeToggle.addEventListener('click', function () {
        if (!currentLevel || !currentLevel.timeSlots || currentLevel.timeSlots.length < 2) return;
        var idx = currentLevel.timeSlots.findIndex(function (s) { return s.id === currentSlot.id; });
        var next = currentLevel.timeSlots[(idx + 1) % currentLevel.timeSlots.length];
        currentSlot = next;
        els.btnTimeToggle.classList.remove('pulse-attn');
        if (GTS.Telemetry) GTS.Telemetry.recordTimeSwitch();
        renderCurrentPanorama();
        GTS.Sound.play('paper');
      });
    }

    if (els.btnCloseupClose) {
      els.btnCloseupClose.addEventListener('click', closeCloseup);
    }

    if (els.btnCloseupCollect) {
      els.btnCloseupCollect.addEventListener('click', function () {
        if (!activeHotspot || els.btnCloseupCollect.disabled) return;
        var rect = els.btnCloseupCollect.getBoundingClientRect();
        if (GTS.InkFX) {
          GTS.InkFX.burstInk(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
        collectedIds.push(activeHotspot.id);
        var picked = activeHotspot;
        closeCloseup();
        renderCurrentPanorama();
        GTS.Sound.play('brush');
        if (onCollectCallback) {
          onCollectCallback(picked);
        }
      });
    }
  }

  function renderZoneButtons(level) {
    if (!els.zoneNav) return;
    var defaultZones = [
      { label: '青屏山', x: 0 },
      { label: '田野', x: 0.25 },
      { label: '云屏镇', x: 0.5 },
      { label: '渔港', x: 0.75 },
      { label: '东海', x: 1 },
    ];
    var zones = (level && level.zones && level.zones.length) ? level.zones : defaultZones;
    els.zoneNav.innerHTML = '';
    zones.forEach(function (z) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zone-btn';
      btn.setAttribute('data-zone-x', String(z.x));
      btn.textContent = z.label;
      els.zoneNav.appendChild(btn);
    });
    updateActiveZoneButton();
  }

  function renderTimeTabs(level) {
    if (!els.timeSlotTabs || !els.btnTimeToggle) return;
    var slots = (level && level.timeSlots) || [];
    if (slots.length >= 3) {
      els.timeSlotTabs.classList.remove('hidden');
      els.btnTimeToggle.classList.add('hidden');
      els.timeSlotTabs.innerHTML = '';
      slots.forEach(function (s) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'time-tab-btn' + (s.id === currentSlot.id ? ' active' : '');
        btn.textContent = s.label;
        btn.addEventListener('click', function () {
          if (currentSlot.id === s.id) return;
          currentSlot = s;
          if (GTS.Telemetry) GTS.Telemetry.recordTimeSwitch();
          renderTimeTabs(currentLevel);
          renderCurrentPanorama();
          GTS.Sound.play('paper');
        });
        els.timeSlotTabs.appendChild(btn);
      });
    } else {
      els.timeSlotTabs.classList.add('hidden');
      els.btnTimeToggle.classList.remove('hidden');
    }
  }

  function loadLevel(level, alreadyCollectedIds) {
    finishDrag();
    suppressDragClick = false;
    closeCloseup();
    currentLevel = level;
    collectedIds = (alreadyCollectedIds || []).slice();
    visitedIds = (alreadyCollectedIds || []).slice();
    if (!level) {
      currentSlot = null;
      els.canvasWrap.replaceChildren();
      els.zoneNav.replaceChildren();
      els.clueProgress.textContent = '';
      els.clueProgress.classList.add('hidden');
      els.timeToggleWrap.classList.add('hidden');
      els.compass.classList.add('hidden');
      els.lanternOverlay.classList.add('hidden');
      return;
    }
    currentSlot = level.timeSlots && level.timeSlots.length ? level.timeSlots[0] : { id: 'default', label: '白日', weatherTint: 'morning-clear' };

    renderZoneButtons(level);

    if (els.compass) {
      if (level.showCompass) els.compass.classList.remove('hidden');
      else els.compass.classList.add('hidden');
    }

    if (els.lanternOverlay) {
      if (level.sceneMode === 'night-lantern') {
        els.lanternOverlay.classList.remove('hidden');
        lanternPosition = { x: 0.5, y: 0.45 };
        els.lanternOverlay.style.setProperty('--lantern-x', '50%');
        els.lanternOverlay.style.setProperty('--lantern-y', '45%');
      } else {
        els.lanternOverlay.classList.add('hidden');
      }
    }

    if (els.scrollHint) {
      var isLantern = level.sceneMode === 'night-lantern';
      els.scrollHint.textContent =
        isLantern
          ? '移动灯笼照亮夜色与海面 · 左右拖动浏览，点击光圈中亮起的水墨圈观察'
          : level.sceneType === 'indoor'
          ? '左右拖动巡视厅堂与灶房物证 · 点击水墨圈凑近观察'
          : '左右拖动 / 滚轮浏览云屏镇全景 · 点击水墨圈凑近观察';
      var shouldHide = isLantern ? lanternHintDismissed : scrollHintDismissed;
      els.scrollHint.classList.toggle('is-dismissed', shouldHide);
    }

    if (els.timeToggleWrap && els.btnTimeToggle) {
      if (level.timeSlots && level.timeSlots.length > 1) {
        els.timeToggleWrap.classList.remove('hidden');
        els.btnTimeToggle.classList.add('pulse-attn');
        renderTimeTabs(level);
      } else {
        els.timeToggleWrap.classList.add('hidden');
      }
    }

    scrollRatio =
      (level.id === 1 || level.id === 3 || level.id === 5)
        ? 0
        : level.id === 7
        ? 0.34
        : 0.5;
    renderCurrentPanorama();
    syncCanvasWidth();
    applyPanRatio(scrollRatio);
    global.requestAnimationFrame(function () {
      if (currentLevel === level) applyPanRatio(scrollRatio);
    });
  }

  function renderCurrentPanorama() {
    if (!currentLevel || !els.canvasWrap || !els.panel) return;

    // 切换天气色调 class
    els.panel.className = 'panorama-panel tint-' + (currentSlot.weatherTint || 'morning-clear');

    // 更新时段按钮文案
    if (currentLevel.timeSlots && currentLevel.timeSlots.length > 1 && els.btnTimeToggle) {
      var labels = currentLevel.timeSlots.map(function (s) {
        return s.id === currentSlot.id ? '【' + s.label + '】' : s.label;
      });
      els.btnTimeToggle.textContent = labels.join(' ⇄ ');
    }

    els.canvasWrap.innerHTML = GTS.SceneArt.renderPanoramaSVG(
      currentLevel,
      currentSlot.id,
      collectedIds
    );

    // 单时段不重复显示角标（速写本已展示空槽进度），仅多时段/多日关卡显示当前时段
    var slots = currentLevel.timeSlots || [];
    if (els.clueProgress) {
      if (slots.length > 1) {
        els.clueProgress.textContent = '当前时段：' + currentSlot.label;
        els.clueProgress.classList.remove('hidden');
      } else {
        els.clueProgress.textContent = '';
        els.clueProgress.classList.add('hidden');
      }
    }

    updateLanternHotspots();
    updateHotspotLabelBounds();
  }

  function openCloseup(hotspot) {
    activeHotspot = hotspot;
    if (visitedIds.indexOf(hotspot.id) === -1) {
      visitedIds.push(hotspot.id);
    }
    if (GTS.Telemetry) GTS.Telemetry.recordHotspot(hotspot);

    els.closeupTitle.textContent = hotspot.closeupTitle || hotspot.clue;
    els.closeupBadge.textContent = '线索词：' + hotspot.clue + '（' + hotspot.zone + '）';
    els.closeupDesc.textContent = hotspot.description || '';
    els.closeupFrame.innerHTML = GTS.SceneArt.renderCloseupSVG(hotspot.artType);

    var already = collectedIds.indexOf(hotspot.id) !== -1;
    els.btnCloseupCollect.textContent = already ? '已在速写本中' : '记入速写本';
    els.btnCloseupCollect.disabled = already;

    els.modalCloseup.classList.remove('hidden');
    GTS.Sound.play('paper');
  }

  function closeCloseup() {
    activeHotspot = null;
    if (els.modalCloseup) {
      els.modalCloseup.classList.add('hidden');
    }
  }

  function setCollectedIds(ids) {
    collectedIds = (ids || []).slice();
    renderCurrentPanorama();
  }

  GTS.Scene = {
    init: init,
    loadLevel: loadLevel,
    setCollectedIds: setCollectedIds,
    renderCurrentPanorama: renderCurrentPanorama,
    closeCloseup: closeCloseup,
    getVisitedIds: function () { return visitedIds.slice(); },
  };
})(window);
