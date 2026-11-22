(function (root) {
  'use strict';

  function checkPair(level, clueId, proverbId) {
    var pairs = (level && level.logicalPairs) || [];
    var pid = Number(proverbId);
    var match = null;
    for (var i = 0; i < pairs.length; i++) {
      if (pairs[i].clueId === clueId && Number(pairs[i].proverbId) === pid) {
        match = pairs[i];
        break;
      }
    }
    if (!match) {
      return {
        valid: false,
        pair: null,
        reason: '这条线索与该谚语并无直接关联，暂推不出气象结论。',
      };
    }
    return {
      valid: true,
      pair: match,
      reason: null,
    };
  }

  function getActiveChains(level, chains) {
    var list = chains || [];
    var clueSet = {};
    for (var i = 0; i < list.length; i++) {
      clueSet[list[i].clueId] = true;
    }

    return list.map(function (c) {
      var res = checkPair(level, c.clueId, c.proverbId);
      var pair = res.pair;
      var superseded = !!(
        pair &&
        pair.supersededByClueId &&
        clueSet[pair.supersededByClueId]
      );
      return {
        clueId: c.clueId,
        proverbId: Number(c.proverbId),
        clueName: c.clueName || c.clueId,
        deductionLabel: pair ? pair.deductionLabel : '',
        implies: pair ? pair.implies.slice() : [],
        isTruth: pair ? !!pair.isTruth : false,
        superseded: superseded,
        valid: res.valid,
      };
    });
  }

  function intersectArrays(arrays) {
    if (!arrays || arrays.length === 0) return [];
    var common = arrays[0].slice();
    for (var i = 1; i < arrays.length; i++) {
      var set = arrays[i];
      common = common.filter(function (item) {
        return set.indexOf(item) !== -1;
      });
    }
    return common;
  }

  function getEffectiveChainsRequired(level, flags) {
    var base = (level && level.answer && level.answer.chainsRequired) || 1;
    var rule = level && level.dynamicChainsRule;
    if (rule && flags && flags[rule.flagKey] === rule.flagValue) {
      return Number(rule.requiredChains) || base;
    }
    return base;
  }

  function countClues(activeChains) {
    return new Set(activeChains.map(function (c) { return c.clueId; })).size;
  }

  function findAdvice(level, id) {
    return (level.adviceOptions || []).find(function (option) { return option.id === id; });
  }

  function checkConsistency(level, chains, selectedWeather, flags, selectedAdviceId) {
    var required = getEffectiveChainsRequired(level, flags);
    var decorated = getActiveChains(level, chains);

    for (var i = 0; i < decorated.length; i++) {
      if (!decorated[i].valid) {
        return {
          ok: false,
          reason: '存在无效的线索与谚语配对，请清理后再试。',
        };
      }
    }

    var active = decorated.filter(function (c) { return !c.superseded; });
    var clueCount = countClues(active);
    if (clueCount < required) {
      return {
        ok: false,
        reason:
          '本关至少需要 ' +
          required +
          ' 处不同线索互相印证（当前 ' +
          clueCount +
          ' / ' +
          required +
          ' 处）。',
      };
    }

    if (!selectedWeather) {
      return {
        ok: false,
        reason: '请先在预报单选择天气。',
      };
    }

    var impliesList = active.map(function (c) { return c.implies; });
    var intersection = intersectArrays(impliesList);
    if (intersection.length === 0) {
      return {
        ok: false,
        reason: '几条凭据推理出的天气相互矛盾，请先斟酌取舍。',
      };
    }

    if (intersection.indexOf(selectedWeather) === -1) {
      return {
        ok: false,
        reason:
          '你选的天气「' +
          selectedWeather +
          '」与凭据推论不符（当前凭据指向：' +
          intersection.join(' / ') +
          '）。',
      };
    }

    var advice = findAdvice(level, selectedAdviceId);
    if (advice && advice.requiredWeather && advice.requiredWeather !== selectedWeather) {
      return {
        ok: false,
        reason: '这条嘱咐写的是「' + advice.requiredWeather + '」，请核对榜上的天气与嘱咐。',
      };
    }

    return {
      ok: true,
      intersection: intersection,
      activeChains: active,
      allChains: decorated,
    };
  }

  function evaluateForecast(level, submission, flags) {
    var sub = submission || {};
    var chains = sub.chains || [];
    var required = getEffectiveChainsRequired(level, flags);
    var decorated = getActiveChains(level, chains);
    var active = decorated.filter(function (c) { return !c.superseded; });

    var weatherStamp = sub.selectedWeather === level.answer.weather;

    var hasActiveTrap = active.some(function (item) { return !item.valid || !item.isTruth; });
    var evidenceStamp = !hasActiveTrap && countClues(active) >= required;
    var adviceStamp = sub.selectedAdviceId === level.answer.adviceId;
    var stampCount =
      (weatherStamp ? 1 : 0) + (evidenceStamp ? 1 : 0) + (adviceStamp ? 1 : 0);

    var deltaMap = { 3: 15, 2: 5, 1: -5, 0: -15 };
    var reputationDelta = deltaMap[stampCount] !== undefined ? deltaMap[stampCount] : 0;

    var flagResult = null;
    if (level.flagEffects) {
      var effects = level.flagEffects;
      var effect = effects.byWeather
        ? effects.byWeather[sub.selectedWeather]
        : effects.byAdvice && effects.byAdvice[sub.selectedAdviceId];
      if (effect) {
        if (typeof effect.extraReputationDelta === 'number') {
          reputationDelta += effect.extraReputationDelta;
        }
        flagResult = {
          key: level.flagEffects.flagKey,
          value: effect.value,
          label: effect.label,
        };
      }
    }

    var reactions = (level.reveal && level.reveal.reactions) || {};
    var advice = findAdvice(level, sub.selectedAdviceId);
    var outcomeKey = 'weatherWrong';
    if (stampCount === 3 && reactions.perfect) {
      outcomeKey = 'perfect';
    } else if (!weatherStamp && adviceStamp && reactions.weatherWrongAdviceCorrect) {
      outcomeKey = 'weatherWrongAdviceCorrect';
    } else if (advice && reactions[advice.reactionKey]) {
      outcomeKey = advice.reactionKey;
    } else if (weatherStamp && reactions.weatherCorrect) {
      outcomeKey = 'weatherCorrect';
    }

    return {
      weatherStamp: weatherStamp,
      evidenceStamp: evidenceStamp,
      adviceStamp: adviceStamp,
      stampCount: stampCount,
      reputationDelta: reputationDelta,
      flagResult: flagResult,
      outcomeKey: outcomeKey,
      selectedWeather: sub.selectedWeather,
      selectedAdviceId: sub.selectedAdviceId,
      reasons: {
        weather: weatherStamp
          ? '与' + (level.forecastDay || '明日') + '实际天象一致'
          : '实际天象为「' + level.answer.weather + '」',
        evidence: evidenceStamp
          ? '凭据确凿，合乎当时物候条件'
          : hasActiveTrap
          ? '所引谚语条件不合时宜，中了经验陷阱'
          : '独立的有效线索不足 ' + required + ' 处',
        advice: adviceStamp
          ? '嘱咐切中农事与海事要害'
          : '嘱咐未能妥善兼顾镇民安危农时',
      },
    };
  }

  function computeReputationTier(score) {
    var clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    var tier = '中';
    if (clamped < 40) tier = '低';
    else if (clamped >= 75) tier = '高';
    return {
      tier: tier,
      score: clamped,
    };
  }

  function evaluatePersuasion(level, choices, reputationScore, flags, forecastEval) {
    var repInfo = computeReputationTier(reputationScore);
    var tier = repInfo.tier;
    var villagers = (level && level.persuasion && level.persuasion.villagers) || [];
    var pickMap = choices || {};
    var flagMap = flags || {};
    var forecastOk = !!(forecastEval && forecastEval.weatherStamp && forecastEval.adviceStamp);

    var persuadedCount = 0;
    var details = villagers.map(function (v) {
      var picked = pickMap[v.id] || '';
      var isPreferred = picked === v.preferredClueId;
      var isFallback =
        !isPreferred &&
        Array.isArray(v.fallbackClueIds) &&
        v.fallbackClueIds.indexOf(picked) !== -1 &&
        tier === '高';
      var convinced = forecastOk && (isPreferred || isFallback);

      if (v.id === 'zhou' && flagMap.level7_truth === 'lied_for_official' && tier === '低') {
        convinced = false;
      }
      if (convinced) persuadedCount += 1;
      return {
        id: v.id,
        name: v.name,
        pickedClueId: picked,
        convinced: convinced,
      };
    });

    var endingId = 'few_believed';
    if (forecastOk) {
      if ((persuadedCount >= 3 && tier !== '低') || (persuadedCount >= 2 && tier === '高')) {
        endingId = 'all_safe';
      } else if (persuadedCount >= 2 || (persuadedCount >= 1 && tier !== '低')) {
        endingId = 'partial_damage';
      }
    }

    var endingCopy = {
      all_safe: {
        endingTitle: '结局一 · 全镇平安',
        storyText:
          details.filter(function (v) { return v.convinced; }).map(function (v) { return v.name; }).join('、') +
          '领着乡邻挨户传信，全镇百余户赶在子时风头起前撤上青屏山高处。百年狂风呼啸整夜后，无一人伤亡。',
        lupoText:
          '雨霁云散时，鲁伯背着旧竹灯笼从山巅观天台走来，笑望小满：“当年我师父没能拦住那一夜，你用几张手绘纸页和一颗敢说真话的心，把全镇救了下来。”',
      },
      partial_damage: {
        endingTitle: '结局二 · 部分受损',
        storyText:
          '凭借过往积累下的声望与部分铁证，大半镇民听劝撤往青屏山避险；仍有少数犹豫未决的渔户与商铺滞留低洼街巷，在狂风巨浪中受损，所幸人员大多得救。',
        lupoText:
          '晨雾里鲁伯下山拾起小满湿透的速写本，轻声宽慰：“观天最难的从不是看懂云，而是叫人心甘情愿信你。你已胜过半数老观天吏了。”',
      },
      few_believed: {
        endingTitle: '结局三 · 只有少数人相信',
        storyText:
          '血红晚霞惑住了人心，或是未能拿准对应凭据说动众人——临风前夜只有少数几户跟着小满躲上高坡。狂风吞没堤岸与街坊，云屏镇重演五十年前之痛。',
        lupoText:
          '风暴平息后，鲁伯拄杖立于残破的观天台前长叹：“谚语会骗人，可人更难舍弃安稳的幻象……留下这本残破手记，往后一笔一画重立观天司的信誉吧。”',
      },
    };

    var chosen = endingCopy[endingId];
    return {
      endingId: endingId,
      endingTitle: chosen.endingTitle,
      storyText: chosen.storyText,
      lupoText: chosen.lupoText,
      persuadedCount: persuadedCount,
      reputationTier: tier,
      reputationScore: repInfo.score,
      details: details,
    };
  }

  var PureAPI = {
    checkPair: checkPair,
    getActiveChains: getActiveChains,
    getEffectiveChainsRequired: getEffectiveChainsRequired,
    checkConsistency: checkConsistency,
    evaluateForecast: evaluateForecast,
    evaluatePersuasion: evaluatePersuasion,
    computeReputationTier: computeReputationTier,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PureAPI;
  }

  if (typeof window !== 'undefined') {
    var GTS = (window.GTS = window.GTS || {});
    var currentLevel = null;
    var currentFlags = {};
    var chains = [];
    var hintsUnlockedCount = 0;
    var locked = false;
    var onSubmitCallback = null;
    var onReasonStartCallback = null;
    var onOpenJournalCallback = null;

    var els = {};
    var customPickers = [];

    function closeAllPickers(exceptPicker) {
      customPickers.forEach(function (pk) {
        if (pk !== exceptPicker) pk.close();
      });
    }

    function syncAllPickers() {
      customPickers.forEach(function (pk) {
        pk.sync();
      });
    }

    function attachCustomPicker(selectEl, placeholderFallback) {
      if (!selectEl) return null;
      var wrap = selectEl.closest('.ink-picker');
      if (!wrap) return null;

      var trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'ink-picker-trigger is-placeholder';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      if (selectEl.getAttribute('aria-label')) {
        trigger.setAttribute('aria-label', selectEl.getAttribute('aria-label'));
      }
      var labelSpan = document.createElement('span');
      labelSpan.className = 'ink-picker-label';
      var caretSpan = document.createElement('span');
      caretSpan.className = 'ink-picker-caret';
      caretSpan.setAttribute('aria-hidden', 'true');
      caretSpan.textContent = '▾';
      trigger.appendChild(labelSpan);
      trigger.appendChild(caretSpan);

      var popover = document.createElement('div');
      popover.className = 'ink-picker-popover hidden';
      popover.setAttribute('role', 'listbox');

      wrap.appendChild(trigger);
      wrap.appendChild(popover);

      var isOpen = false;

      function close() {
        if (!isOpen) return;
        isOpen = false;
        popover.classList.add('hidden');
        trigger.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
      }

      function sync() {
        var isHidden = selectEl.classList.contains('hidden');
        wrap.classList.toggle('hidden', isHidden);
        if (isHidden) close();

        trigger.disabled = !!selectEl.disabled;
        if (selectEl.disabled) close();

        var opts = Array.prototype.slice.call(selectEl.options || []);
        var selectedOpt = opts.find(function (o) { return o.value && o.value === selectEl.value; });
        var emptyOpt = opts.find(function (o) { return !o.value; });
        var display = selectedOpt
          ? selectedOpt.textContent
          : (emptyOpt ? emptyOpt.textContent : placeholderFallback);

        labelSpan.textContent = display;
        trigger.classList.toggle('is-placeholder', !selectedOpt);

        popover.innerHTML = '';
        opts.forEach(function (opt) {
          if (!opt.value) return;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ink-picker-option' + (opt.value === selectEl.value ? ' is-selected' : '');
          btn.setAttribute('role', 'option');
          btn.setAttribute('aria-selected', String(opt.value === selectEl.value));
          btn.textContent = opt.textContent;
          btn.addEventListener('click', function () {
            if (selectEl.disabled) return;
            var changed = selectEl.value !== opt.value;
            selectEl.value = opt.value;
            close();
            if (changed) {
              selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
              sync();
            }
            if (GTS.Sound) GTS.Sound.play('paper');
          });
          popover.appendChild(btn);
        });
      }

      trigger.addEventListener('click', function (e) {
        e.stopPropagation();
        if (selectEl.disabled) return;
        var nextOpen = !isOpen;
        closeAllPickers(picker);
        isOpen = nextOpen;
        popover.classList.toggle('hidden', !isOpen);
        trigger.classList.toggle('is-open', isOpen);
        trigger.setAttribute('aria-expanded', String(isOpen));
        if (isOpen && GTS.Sound) GTS.Sound.play('paper');
      });

      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isOpen) {
          e.stopPropagation();
          close();
          trigger.focus();
        } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !isOpen && !selectEl.disabled) {
          e.preventDefault();
          trigger.click();
          var firstOpt = popover.querySelector('.ink-picker-option');
          if (firstOpt) firstOpt.focus();
        }
      });

      popover.addEventListener('keydown', function (e) {
        var optBtns = Array.prototype.slice.call(popover.querySelectorAll('.ink-picker-option'));
        var idx = optBtns.indexOf(document.activeElement);
        if (e.key === 'Escape') {
          e.stopPropagation();
          close();
          trigger.focus();
        } else if (e.key === 'ArrowDown' && optBtns.length) {
          e.preventDefault();
          optBtns[(idx + 1) % optBtns.length].focus();
        } else if (e.key === 'ArrowUp' && optBtns.length) {
          e.preventDefault();
          optBtns[(idx - 1 + optBtns.length) % optBtns.length].focus();
        }
      });

      var picker = { wrap: wrap, sync: sync, close: close };
      customPickers.push(picker);
      return picker;
    }

    function init(callbacks) {
      onSubmitCallback = callbacks && callbacks.onSubmit ? callbacks.onSubmit : null;
      onReasonStartCallback = callbacks && callbacks.onReasonStart ? callbacks.onReasonStart : null;
      onOpenJournalCallback = callbacks && callbacks.onOpenJournal ? callbacks.onOpenJournal : null;

      els.dayLabel = document.getElementById('forecast-day-label');
      els.statusWeather = document.getElementById('status-weather');
      els.statusEvidence = document.getElementById('status-evidence');
      els.statusAdvice = document.getElementById('status-advice');
      els.weatherSelect = document.getElementById('forecast-weather');
      els.weatherAfternoonSelect = document.getElementById('forecast-weather-afternoon');
      els.chainsArea = document.getElementById('forecast-chains-area');
      els.journalChainsPreview = document.getElementById('journal-chains-preview');
      els.flagNote = document.getElementById('forecast-flag-note');
      els.adviceSelect = document.getElementById('forecast-advice');
      els.btnHint = document.getElementById('btn-hint');
      els.hintCounter = document.getElementById('forecast-hint-counter');
      els.btnSubmit = document.getElementById('btn-seal-submit');

      els.modalHints = document.getElementById('modal-hints');
      els.hintsBody = document.getElementById('hints-body');
      els.btnRevealNextHint = document.getElementById('btn-reveal-next-hint');
      els.btnCloseHints = document.getElementById('btn-close-hints');

      attachCustomPicker(els.weatherSelect, '— 请择天气 —');
      attachCustomPicker(els.weatherAfternoonSelect, '— 午后天色 —');
      attachCustomPicker(els.adviceSelect, '— 请定嘱咐 —');

      document.addEventListener('pointerdown', function (e) {
        if (!e.target.closest('.ink-picker')) closeAllPickers();
      });
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeAllPickers();
      });

      if (els.btnHint) {
        els.btnHint.addEventListener('click', openHintsModal);
      }
      if (els.btnCloseHints) {
        els.btnCloseHints.addEventListener('click', closeHintsModal);
      }
      if (els.btnRevealNextHint) {
        els.btnRevealNextHint.addEventListener('click', revealNextHint);
      }
      if (els.btnSubmit) {
        els.btnSubmit.addEventListener('click', handleSubmitClick);
      }
      if (els.weatherSelect) {
        els.weatherSelect.addEventListener('change', function () {
          markReasonEntered();
          syncAllPickers();
          updateSubmitReadiness();
        });
      }
      if (els.weatherAfternoonSelect) {
        els.weatherAfternoonSelect.addEventListener('change', function () {
          markReasonEntered();
          syncAllPickers();
          updateSubmitReadiness();
        });
      }
      if (els.adviceSelect) {
        els.adviceSelect.addEventListener('change', function () {
          markReasonEntered();
          syncAllPickers();
          updateSubmitReadiness();
        });
      }
    }

    function markReasonEntered() {
      if (onReasonStartCallback) onReasonStartCallback();
    }

    function setStepDot(dotEl, isDone) {
      if (!dotEl) return;
      dotEl.textContent = isDone ? '●' : '○';
      dotEl.classList.toggle('is-done', !!isDone);
    }

    function updateSubmitReadiness() {
      if (!currentLevel) {
        setStepDot(els.statusWeather, false);
        setStepDot(els.statusEvidence, false);
        setStepDot(els.statusAdvice, false);
        return;
      }
      var weatherOk = !!getSelectedWeatherValue();
      var decorated = getActiveChains(currentLevel, chains);
      var active = decorated.filter(function (c) { return !c.superseded; });
      var required = getEffectiveChainsRequired(currentLevel, currentFlags);
      var evidenceOk = active.length > 0 && countClues(active) >= required;
      var adviceOk = !!(els.adviceSelect && els.adviceSelect.value);

      setStepDot(els.statusWeather, weatherOk);
      setStepDot(els.statusEvidence, evidenceOk);
      setStepDot(els.statusAdvice, adviceOk);

      if (els.btnSubmit) {
        if (locked) {
          els.btnSubmit.classList.remove('is-unready');
          els.btnSubmit.removeAttribute('aria-disabled');
          els.btnSubmit.title = '本关已盖印张榜';
        } else {
          var allReady = weatherOk && evidenceOk && adviceOk;
          els.btnSubmit.classList.toggle('is-unready', !allReady);
          els.btnSubmit.setAttribute('aria-disabled', String(!allReady));
          if (allReady) {
            els.btnSubmit.title = '三项齐备，点击盖印张榜';
          } else {
            var missing = [];
            if (!weatherOk) missing.push('天气');
            if (!evidenceOk) missing.push('凭据（需 ' + required + ' 处）');
            if (!adviceOk) missing.push('嘱咐');
            els.btnSubmit.title = '尚待完成：' + missing.join('、');
          }
        }
      }
    }

    function setSubmissionLocked(value) {
      locked = value;
      [els.weatherSelect, els.weatherAfternoonSelect, els.adviceSelect, els.btnSubmit].forEach(function (control) {
        if (control) control.disabled = locked;
      });
      if (els.btnSubmit) els.btnSubmit.textContent = locked ? '已盖印张榜' : '盖印张榜';
      syncAllPickers();
      renderChains();
      updateSubmitReadiness();
    }

    function loadLevel(level, flags, sealedSubmission) {
      currentLevel = level;
      currentFlags = flags || {};
      chains = [];
      hintsUnlockedCount = 0;
      closeAllPickers();
      if (!level) {
        if (els.chainsArea) els.chainsArea.replaceChildren();
        if (els.journalChainsPreview) els.journalChainsPreview.textContent = '开卷后可在此配对线索。';
        setSubmissionLocked(true);
        return;
      }
      els.dayLabel.textContent = '〔' + (level.forecastDay || '明日') + '〕';

      if (level.splitForecast && els.weatherSelect && els.weatherAfternoonSelect) {
        els.weatherSelect.innerHTML = '<option value="">— 上午天色 —</option>';
        (level.morningWeatherOptions || []).forEach(function (w) {
          var opt = document.createElement('option');
          opt.value = w;
          opt.textContent = w;
          els.weatherSelect.appendChild(opt);
        });
        els.weatherAfternoonSelect.innerHTML = '<option value="">— 午后天色 —</option>';
        (level.afternoonWeatherOptions || []).forEach(function (w) {
          var opt2 = document.createElement('option');
          opt2.value = w;
          opt2.textContent = w;
          els.weatherAfternoonSelect.appendChild(opt2);
        });
        els.weatherAfternoonSelect.classList.remove('hidden');
      } else {
        if (els.weatherAfternoonSelect) {
          els.weatherAfternoonSelect.classList.add('hidden');
          els.weatherAfternoonSelect.innerHTML = '';
        }
        if (els.weatherSelect) {
          els.weatherSelect.innerHTML = '<option value="">— 请择天气 —</option>';
          (level.weatherOptions || []).forEach(function (w) {
            var opt = document.createElement('option');
            opt.value = w;
            opt.textContent = w;
            els.weatherSelect.appendChild(opt);
          });
        }
      }

      if (els.flagNote) {
        var rule = level.dynamicChainsRule;
        if (rule && currentFlags[rule.flagKey] === rule.flagValue) {
          els.flagNote.textContent = rule.notice;
          els.flagNote.classList.remove('hidden');
        } else {
          els.flagNote.classList.add('hidden');
          els.flagNote.textContent = '';
        }
      }

      if (els.adviceSelect) {
        els.adviceSelect.innerHTML = '<option value="">— 请定嘱咐 —</option>';
        (level.adviceOptions || []).forEach(function (a) {
          var opt = document.createElement('option');
          opt.value = a.id;
          opt.textContent = a.text;
          els.adviceSelect.appendChild(opt);
        });
      }

      if (sealedSubmission) {
        var savedChains = Array.isArray(sealedSubmission.chains) ? sealedSubmission.chains : [];
        savedChains.forEach(function (c) {
          if (!c || !checkPair(level, c.clueId, c.proverbId).valid) return;
          var clue = level.hotspots.find(function (h) { return h.id === c.clueId; });
          if (clue) chains.push({ clueId: clue.id, clueName: clue.clue, proverbId: Number(c.proverbId) });
        });
        var weather = String(sealedSubmission.selectedWeather || '').split('，');
        if (els.weatherSelect) els.weatherSelect.value = level.splitForecast ? weather[0] : sealedSubmission.selectedWeather;
        if (level.splitForecast && els.weatherAfternoonSelect) els.weatherAfternoonSelect.value = weather[1] || '';
        if (els.adviceSelect) els.adviceSelect.value = sealedSubmission.selectedAdviceId || '';
        if (GTS.Notebook) {
          GTS.Notebook.setLitProverbs(chains.map(function (c) { return c.proverbId; }));
        }
      }

      updateHintCounter();
      setSubmissionLocked(!!sealedSubmission);
    }

    function addChain(clueId, clueName, proverbId) {
      if (locked || !currentLevel) return;
      markReasonEntered();

      var exists = chains.some(function (c) {
        return c.clueId === clueId && Number(c.proverbId) === Number(proverbId);
      });
      if (exists) {
        if (GTS.Main && GTS.Main.showToast) {
          GTS.Main.showToast('这条凭据已在预报单上。');
        }
        return;
      }

      var check = checkPair(currentLevel, clueId, proverbId);
      if (!check.valid) {
        if (GTS.Telemetry) GTS.Telemetry.recordInvalidPair();
        if (GTS.Main && GTS.Main.showToast) {
          GTS.Main.showToast(check.reason, 'warn');
        }
        return;
      }

      chains.push({
        clueId: clueId,
        clueName: clueName,
        proverbId: Number(proverbId),
      });

      GTS.Sound.play('pair');
      renderChains();
      if (GTS.Notebook) {
        GTS.Notebook.setLitProverbs(
          chains.map(function (c) { return c.proverbId; })
        );
      }
      if (GTS.Main && GTS.Main.showToast) {
        GTS.Main.showToast('凭据已成：' + clueName + ' → ' + check.pair.deductionLabel, 'good');
      }
    }

    function removeChain(index) {
      if (locked) return;
      chains.splice(index, 1);
      renderChains();
      if (GTS.Notebook) {
        GTS.Notebook.setLitProverbs(
          chains.map(function (c) { return c.proverbId; })
        );
      }
    }

    function populateChainsContainer(container, decorated, required, clickablePlaceholder) {
      if (!container) return;
      container.innerHTML = '';

      decorated.forEach(function (c, idx) {
        var chip = document.createElement('span');
        chip.className = 'chain-chip' + (c.superseded ? ' is-superseded' : '');
        chip.title = c.superseded ? '已由正午新兆对照替代' : '有效逻辑推理链';

        var label = document.createElement('span');
        label.innerHTML =
          c.clueName +
          ' → <span class="chain-deduction">' +
          c.deductionLabel +
          '</span>' +
          (c.superseded ? '（晨兆对照）' : '');
        chip.appendChild(label);

        if (!locked) {
          var rm = document.createElement('button');
          rm.type = 'button';
          rm.className = 'chain-remove-btn';
          rm.textContent = '×';
          rm.title = '撤下此条凭据';
          rm.addEventListener('click', function () {
            removeChain(idx);
          });
          chip.appendChild(rm);
        }

        container.appendChild(chip);
      });

      var activeCount = countClues(decorated.filter(function (c) { return !c.superseded; }));
      if (activeCount < required) {
        if (clickablePlaceholder && !locked) {
          var phBtn = document.createElement('button');
          phBtn.type = 'button';
          phBtn.className = 'chain-placeholder is-clickable';
          phBtn.title = '尚需 ' + required + ' 处不同线索（已配 ' + activeCount + ' 处）· 点此翻开《鲁伯手记 · 谚语谱》配对凭据';
          phBtn.textContent = '＋ 配凭据（' + activeCount + '/' + required + '）';
          phBtn.addEventListener('click', function () {
            if (onOpenJournalCallback) onOpenJournalCallback('proverbs');
          });
          container.appendChild(phBtn);
        } else {
          var phSpan = document.createElement('span');
          phSpan.className = 'chain-placeholder';
          phSpan.textContent = locked
            ? '原预报已封存，存档未保留全部配对。'
            : '尚需 ' + (required - activeCount) + ' 处不同线索（已配 ' + activeCount + ' / ' + required + '）';
          container.appendChild(phSpan);
        }
      }
    }

    function renderChains() {
      if (!currentLevel) return;
      var decorated = getActiveChains(currentLevel, chains);
      var required = getEffectiveChainsRequired(currentLevel, currentFlags);
      populateChainsContainer(els.chainsArea, decorated, required, true);
      populateChainsContainer(els.journalChainsPreview, decorated, required, false);
      updateSubmitReadiness();
    }

    function updateHintCounter() {
      if (!els.hintCounter || !currentLevel) return;
      var total = (currentLevel.hints || []).length;
      els.hintCounter.textContent = '(' + hintsUnlockedCount + '/' + total + ')';
    }

    function openHintsModal() {
      if (!currentLevel || !els.modalHints) return;
      if (hintsUnlockedCount === 0 && (currentLevel.hints || []).length > 0) {
        hintsUnlockedCount = 1;
        if (GTS.Telemetry) GTS.Telemetry.recordHintUsed(1);
        updateHintCounter();
      }
      renderHintsModal();
      els.modalHints.classList.remove('hidden');
      GTS.Sound.play('paper');
    }

    function revealNextHint() {
      if (!currentLevel) return;
      var total = (currentLevel.hints || []).length;
      if (hintsUnlockedCount < total) {
        hintsUnlockedCount += 1;
        if (GTS.Telemetry) GTS.Telemetry.recordHintUsed(hintsUnlockedCount);
        updateHintCounter();
        GTS.Sound.play('paper');
      }
      renderHintsModal();
    }

    function renderHintsModal() {
      if (!els.hintsBody || !currentLevel) return;
      els.hintsBody.innerHTML = '';
      var hints = currentLevel.hints || [];
      for (var i = 0; i < hintsUnlockedCount; i++) {
        var entry = document.createElement('div');
        entry.className = 'handwritten-entry';
        entry.innerHTML =
          '<div class="handwritten-label">【第 ' +
          (i + 1) +
          ' 层提点 · 朱批】</div><p class="handwritten-red">' +
          hints[i] +
          '</p>';
        els.hintsBody.appendChild(entry);
      }
      if (els.btnRevealNextHint) {
        var hasMore = hintsUnlockedCount < hints.length;
        els.btnRevealNextHint.disabled = !hasMore;
        els.btnRevealNextHint.textContent = hasMore ? '翻看第 2 层提示' : '已展露全部提示';
      }
    }

    function closeHintsModal() {
      if (els.modalHints) els.modalHints.classList.add('hidden');
    }

    function getSelectedWeatherValue() {
      if (!currentLevel) return '';
      if (currentLevel.splitForecast) {
        var m = els.weatherSelect ? els.weatherSelect.value : '';
        var a = els.weatherAfternoonSelect ? els.weatherAfternoonSelect.value : '';
        if (!m || !a) return '';
        return m + '，' + a;
      }
      return els.weatherSelect ? els.weatherSelect.value : '';
    }

    function handleSubmitClick() {
      if (locked || !currentLevel) return;
      closeAllPickers();
      var selectedWeather = getSelectedWeatherValue();
      var decorated = getActiveChains(currentLevel, chains);
      var activeCount = countClues(decorated.filter(function (c) { return !c.superseded; }));
      var required = getEffectiveChainsRequired(currentLevel, currentFlags);
      var selectedAdviceId = els.adviceSelect ? els.adviceSelect.value : '';

      var missing = [];
      if (!selectedWeather) {
        missing.push(currentLevel.splitForecast ? '上午与午后天气' : '天气');
      }
      if (activeCount < required) {
        missing.push('凭据（需 ' + required + ' 处）');
      }
      if (!selectedAdviceId) {
        missing.push('嘱咐');
      }
      if (missing.length > 0) {
        if (GTS.Main && GTS.Main.showToast) {
          GTS.Main.showToast('尚待选定：' + missing.join('、') + '，齐备后即可盖印张榜。');
        }
        return;
      }

      var consistency = checkConsistency(currentLevel, chains, selectedWeather, currentFlags, selectedAdviceId);
      if (!consistency.ok) {
        if (GTS.Main && GTS.Main.showToast) {
          GTS.Main.showToast(consistency.reason, 'warn');
        }
        return;
      }

      if (els.btnSubmit && GTS.InkFX) {
        var rect = els.btnSubmit.getBoundingClientRect();
        GTS.InkFX.burstSeal(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
      setSubmissionLocked(true);
      GTS.Sound.play('seal');

      var submission = {
        chains: chains.slice(),
        selectedWeather: selectedWeather,
        selectedAdviceId: selectedAdviceId,
      };
      var evalRes = evaluateForecast(currentLevel, submission, currentFlags);
      if (onSubmitCallback) {
        onSubmitCallback(evalRes, submission);
      }
    }

    GTS.Forecast = Object.assign({}, PureAPI, {
      init: init,
      loadLevel: loadLevel,
      addChain: addChain,
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
