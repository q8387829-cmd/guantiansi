(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  var els = {};
  var introQueue = [];
  var introIdx = 0;
  var introDoneCb = null;
  var prologueQueue = [
    { who: '旁白', text: '早春的海风吹过空荡荡的青屏山观天台。半年前，老观天吏鲁伯只留下一行字：“又要来了”，随后不知所踪。' },
    { who: '小满', text: '（十六岁那年，鲁伯把这本谚语簿交到我手里……桌上只有他批过的旧墨，没有半件测风量雨的铜器。）' },
    { who: '小满', text: '（从今日起，我要代师守住云屏镇。云、鸟、虫、浪都是天公写下的字，先翻开鲁伯的谚语簿罢。）' },
  ];
  var prologueIdx = 0;
  var prologueDoneCb = null;
  var persuadeDoneCb = null;
  var revealDoneCb = null;
  var reviewCallbacks = {};
  var epilogueCallbacks = {};
  var journalState = {
    tab: 'notes',
    pageIdx: 0,
    spreads: [],
  };

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init() {
    els.modalPrologue = document.getElementById('modal-prologue');
    els.prologueList = document.getElementById('prologue-dialogue-list');
    els.btnPrologueNext = document.getElementById('btn-prologue-next');
    els.btnPrologueSkip = document.getElementById('btn-prologue-skip');

    els.modalIntro = document.getElementById('modal-intro');
    els.introTitle = document.getElementById('intro-title');
    els.introList = document.getElementById('intro-dialogue-list');
    els.btnIntroNext = document.getElementById('btn-intro-next');
    els.btnIntroSkip = document.getElementById('btn-intro-skip');

    els.modalPersuade = document.getElementById('modal-persuade');
    els.persuadeIntro = document.getElementById('persuade-intro');
    els.persuadeList = document.getElementById('persuade-villagers-list');
    els.btnPersuadeSubmit = document.getElementById('btn-persuade-submit');

    els.modalReveal = document.getElementById('modal-reveal');
    els.revealTitle = document.getElementById('reveal-title');
    els.revealStageBox = document.getElementById('reveal-stage-box');
    els.revealWeatherSummary = document.getElementById('reveal-weather-summary');
    els.revealCompareGrid = document.getElementById('reveal-compare-grid');
    els.revealReaction = document.getElementById('reveal-reaction');
    els.revealStampsRow = document.getElementById('reveal-stamps-row');
    els.revealFlagBox = document.getElementById('reveal-flag-box');
    els.btnRevealToReview = document.getElementById('btn-reveal-to-review');

    els.modalReview = document.getElementById('modal-review');
    els.reviewTitle = document.getElementById('review-title');
    els.reviewNotesContainer = document.getElementById('review-notes-container');
    els.btnReviewNext = document.getElementById('btn-review-next');
    els.btnReviewReplay = document.getElementById('btn-review-replay');
    els.btnReviewTelemetry = document.getElementById('btn-review-telemetry');

    els.modalEpilogue = document.getElementById('modal-epilogue');
    els.epilogueTitle = document.getElementById('epilogue-title');
    els.epilogueBadge = document.getElementById('epilogue-ending-badge');
    els.epilogueStory = document.getElementById('epilogue-story');
    els.epilogueLupo = document.getElementById('epilogue-lupo');
    els.epilogueSummary = document.getElementById('epilogue-summary');
    els.btnEpilogueTitle = document.getElementById('btn-epilogue-title');
    els.btnEpilogueRecords = document.getElementById('btn-epilogue-records');
    els.btnEpilogueTelemetry = document.getElementById('btn-epilogue-telemetry');

    els.modalJournal = document.getElementById('modal-journal');
    els.journalTabProverbs = document.getElementById('journal-tab-proverbs');
    els.journalTabLog = document.getElementById('journal-tab-log');
    els.journalTabNotes = document.getElementById('journal-tab-notes');
    els.journalTabFragments = document.getElementById('journal-tab-fragments');
    els.journalSpreadProverbs = document.getElementById('journal-spread-proverbs');
    els.journalSpreadLog = document.getElementById('journal-spread-log');
    els.journalSpreadPages = document.getElementById('journal-spread-pages');
    els.journalPagerWrap = document.getElementById('journal-pager-wrap');
    els.journalDeskTip = document.getElementById('journal-desk-tip');
    els.journalLeftPage = document.getElementById('journal-left-page');
    els.journalRightPage = document.getElementById('journal-right-page');
    els.btnJournalPrev = document.getElementById('btn-journal-prev');
    els.btnJournalNext = document.getElementById('btn-journal-next');
    els.journalPageIndicator = document.getElementById('journal-page-indicator');
    els.btnCloseJournal = document.getElementById('btn-close-journal');

    if (els.journalTabProverbs) {
      els.journalTabProverbs.addEventListener('click', function () {
        switchJournalTab('proverbs');
      });
    }
    if (els.journalTabLog) {
      els.journalTabLog.addEventListener('click', function () {
        switchJournalTab('log');
      });
    }
    if (els.journalTabNotes) {
      els.journalTabNotes.addEventListener('click', function () {
        switchJournalTab('notes');
      });
    }
    if (els.journalTabFragments) {
      els.journalTabFragments.addEventListener('click', function () {
        switchJournalTab('fragments');
      });
    }
    if (els.btnJournalPrev) {
      els.btnJournalPrev.addEventListener('click', function () {
        if (journalState.pageIdx > 0) {
          journalState.pageIdx -= 1;
          GTS.Sound.play('paper');
          renderJournalSpread();
        }
      });
    }
    if (els.btnJournalNext) {
      els.btnJournalNext.addEventListener('click', function () {
        if (journalState.pageIdx < journalState.spreads.length - 1) {
          journalState.pageIdx += 1;
          GTS.Sound.play('paper');
          renderJournalSpread();
        }
      });
    }
    if (els.btnCloseJournal) {
      els.btnCloseJournal.addEventListener('click', function () {
        if (els.modalJournal) els.modalJournal.classList.add('hidden');
      });
    }
    global.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && els.modalJournal && !els.modalJournal.classList.contains('hidden')) {
        els.modalJournal.classList.add('hidden');
      }
    });

    if (els.btnPrologueNext) {
      els.btnPrologueNext.addEventListener('click', advancePrologue);
    }
    if (els.btnPrologueSkip) {
      els.btnPrologueSkip.addEventListener('click', finishPrologue);
    }
    if (els.btnIntroNext) {
      els.btnIntroNext.addEventListener('click', advanceIntro);
    }
    if (els.btnIntroSkip) {
      els.btnIntroSkip.addEventListener('click', finishIntro);
    }
    if (els.btnPersuadeSubmit) {
      els.btnPersuadeSubmit.addEventListener('click', submitPersuasion);
    }
    if (els.btnEpilogueTitle) {
      els.btnEpilogueTitle.addEventListener('click', function () {
        if (els.modalEpilogue) els.modalEpilogue.classList.add('hidden');
        if (epilogueCallbacks.onTitle) epilogueCallbacks.onTitle();
      });
    }
    if (els.btnEpilogueRecords) {
      els.btnEpilogueRecords.addEventListener('click', function () {
        if (epilogueCallbacks.onRecords) epilogueCallbacks.onRecords();
      });
    }
    if (els.btnEpilogueTelemetry) {
      els.btnEpilogueTelemetry.addEventListener('click', function () {
        if (epilogueCallbacks.onTelemetry) epilogueCallbacks.onTelemetry();
      });
    }
    if (els.btnRevealToReview) {
      els.btnRevealToReview.addEventListener('click', function () {
        GTS.Sound.stopWeather();
        if (els.modalReveal) els.modalReveal.classList.add('hidden');
        if (revealDoneCb) revealDoneCb();
      });
    }
    if (els.btnReviewNext) {
      els.btnReviewNext.addEventListener('click', function () {
        if (els.modalReview) els.modalReview.classList.add('hidden');
        if (reviewCallbacks.onNext) reviewCallbacks.onNext();
      });
    }
    if (els.btnReviewReplay) {
      els.btnReviewReplay.addEventListener('click', function () {
        if (els.modalReview) els.modalReview.classList.add('hidden');
        if (reviewCallbacks.onReplay) reviewCallbacks.onReplay();
      });
    }
    if (els.btnReviewTelemetry) {
      els.btnReviewTelemetry.addEventListener('click', function () {
        if (reviewCallbacks.onTelemetry) reviewCallbacks.onTelemetry();
      });
    }
  }

  function playPrologue(onDone) {
    prologueDoneCb = onDone || null;
    prologueIdx = 0;
    if (!els.modalPrologue || !els.prologueList) {
      finishPrologue();
      return;
    }
    els.prologueList.innerHTML = '';
    var b0 = document.createElement('div');
    b0.className = 'dialogue-bubble';
    b0.innerHTML = '<span class="dialogue-who">' + prologueQueue[0].who + '：</span>' + prologueQueue[0].text;
    els.prologueList.appendChild(b0);
    prologueIdx = 1;
    if (els.btnPrologueNext) els.btnPrologueNext.textContent = '继续';
    els.modalPrologue.classList.remove('hidden');
    GTS.Sound.play('paper');
  }

  function advancePrologue() {
    if (prologueIdx < prologueQueue.length) {
      var line = prologueQueue[prologueIdx];
      var b = document.createElement('div');
      b.className = 'dialogue-bubble';
      b.innerHTML = '<span class="dialogue-who">' + line.who + '：</span>' + line.text;
      els.prologueList.appendChild(b);
      prologueIdx += 1;
      if (els.btnPrologueNext && prologueIdx >= prologueQueue.length) {
        els.btnPrologueNext.textContent = '开坛观天';
      }
      GTS.Sound.play('paper');
    } else {
      finishPrologue();
    }
  }

  function finishPrologue() {
    if (els.modalPrologue) els.modalPrologue.classList.add('hidden');
    if (prologueDoneCb) {
      var cb = prologueDoneCb;
      prologueDoneCb = null;
      cb();
    }
  }

  function playIntro(level, onDone, flags) {
    introQueue = (level && level.intro) || [];
    if (level && level.introByFlag && flags) {
      Object.keys(level.introByFlag).forEach(function (fKey) {
        var fVal = flags[fKey];
        if (fVal && level.introByFlag[fKey][fVal]) {
          introQueue = level.introByFlag[fKey][fVal];
        }
      });
    }
    introIdx = 0;
    introDoneCb = onDone || null;

    if (introQueue.length === 0) {
      finishIntro();
      return;
    }

    els.introTitle.textContent =
      '第 ' + level.id + ' 关 · ' + level.title + '（' + level.season + '）';
    els.introList.innerHTML = '';
    appendDialogueLine(introQueue[0]);
    introIdx = 1;
    updateIntroButtonText();
    els.modalIntro.classList.remove('hidden');
    GTS.Sound.play('paper');
  }

  function appendDialogueLine(line) {
    if (!line || !els.introList) return;
    var bubble = document.createElement('div');
    bubble.className = 'dialogue-bubble';
    bubble.innerHTML =
      '<span class="dialogue-who">' + line.who + '：</span>' + line.text;
    els.introList.appendChild(bubble);
  }

  function updateIntroButtonText() {
    if (!els.btnIntroNext) return;
    els.btnIntroNext.textContent =
      introIdx >= introQueue.length ? '开始观天' : '继续对话';
  }

  function advanceIntro() {
    if (introIdx < introQueue.length) {
      appendDialogueLine(introQueue[introIdx]);
      introIdx += 1;
      updateIntroButtonText();
      GTS.Sound.play('paper');
    } else {
      finishIntro();
    }
  }

  function finishIntro() {
    if (els.modalIntro) els.modalIntro.classList.add('hidden');
    if (introDoneCb) {
      var cb = introDoneCb;
      introDoneCb = null;
      cb();
    }
  }

  function playPersuasion(level, collectedClues, reputationScore, flags, onDone) {
    persuadeDoneCb = onDone || null;
    if (!level || !level.persuasion || !els.modalPersuade || !els.persuadeList) {
      if (persuadeDoneCb) persuadeDoneCb({});
      return;
    }

    var repInfo = GTS.Forecast.computeReputationTier(reputationScore);
    els.persuadeIntro.textContent =
      level.persuasion.intro +
      '（当前信誉：' +
      repInfo.tier +
      ' · ' +
      repInfo.score +
      ' 分）请从速写本中选取线索，若无合适凭据，也可选择「暂不举证」。';

    var collectedSet = {};
    (collectedClues || []).forEach(function (c) {
      collectedSet[c.id] = true;
    });

    var evidence = (level.hotspots || []).filter(function (h) {
      return collectedSet[h.id];
    });

    els.persuadeList.innerHTML = '';
    level.persuasion.villagers.forEach(function (v) {
      var card = document.createElement('div');
      card.className = 'persuade-villager-card';

      var select = document.createElement('select');
      select.className = 'ink-select';
      select.setAttribute('data-villager-id', v.id);
      select.setAttribute('aria-label', '为' + v.name + '选择凭据');
      select.style.maxWidth = '100%';
      select.style.width = '100%';
      select.style.marginTop = '6px';

      var placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '— 为' + v.name + '呈上一条观天实证 —';
      select.appendChild(placeholder);

      evidence.forEach(function (h) {
        var opt = document.createElement('option');
        opt.value = h.id;
        opt.textContent = h.clue;
        select.appendChild(opt);
      });
      var skip = document.createElement('option');
      skip.value = 'no-evidence';
      skip.textContent = '暂不举证';
      select.appendChild(skip);

      card.innerHTML =
        '<div style="font-weight:700;font-size:14px;">' +
        v.name +
        ' <span style="font-weight:400;font-size:12px;color:var(--ink-mid);">（' +
        v.preferenceDesc +
        '）</span></div>';
      card.appendChild(select);
      els.persuadeList.appendChild(card);
    });

    els.modalPersuade.classList.remove('hidden');
    GTS.Sound.play('paper');
  }

  function submitPersuasion() {
    if (!els.persuadeList) return;
    var selects = els.persuadeList.querySelectorAll('select[data-villager-id]');
    var choices = {};
    var missing = false;
    selects.forEach(function (sel) {
      var vid = sel.getAttribute('data-villager-id');
      if (!sel.value) missing = true;
      choices[vid] = sel.value === 'no-evidence' ? '' : sel.value;
    });
    if (missing) {
      if (GTS.Main && GTS.Main.showToast) {
        GTS.Main.showToast('请为每位乡邻选择一条线索，或选择「暂不举证」。', 'warn');
      }
      return;
    }
    if (els.modalPersuade) els.modalPersuade.classList.add('hidden');
    GTS.Sound.play('seal');
    if (persuadeDoneCb) {
      var cb = persuadeDoneCb;
      persuadeDoneCb = null;
      cb(choices);
    }
  }

  function renderWeatherAnimSvg(animType) {
    if (animType === 'sunny-clear' || animType === 'fog-clear') {
      return (
        '<svg class="reveal-weather-art" aria-hidden="true" style="position:absolute;right:18px;top:12px;width:92px;height:92px;opacity:0.85;" viewBox="0 0 100 100">' +
        '<circle cx="50" cy="50" r="24" fill="#D9B44A" stroke="#A0674B" stroke-width="2"/>' +
        '<g stroke="#D9B44A" stroke-width="2.4" stroke-linecap="round">' +
        '<line x1="50" y1="10" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="90"/>' +
        '<line x1="10" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="90" y2="50"/>' +
        '</g></svg>'
      );
    }
    if (
      animType === 'rain-afternoon' ||
      animType === 'rain-evening' ||
      animType === 'rain-morning' ||
      animType === 'rain-heavy' ||
      animType === 'storm-afternoon'
    ) {
      return (
        '<svg class="reveal-weather-art" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.62;" viewBox="0 0 400 120" preserveAspectRatio="none">' +
        '<g stroke="#F3EDE0" stroke-width="2" stroke-linecap="round">' +
        '<line x1="50" y1="10" x2="35" y2="50"/><line x1="115" y1="22" x2="100" y2="68"/>' +
        '<line x1="185" y1="8" x2="170" y2="54"/><line x1="255" y1="24" x2="240" y2="70"/>' +
        '<line x1="325" y1="12" x2="310" y2="58"/><line x1="370" y1="30" x2="355" y2="75"/>' +
        '<line x1="78" y1="72" x2="64" y2="114"/><line x1="222" y1="63" x2="207" y2="108"/>' +
        '<line x1="305" y1="80" x2="291" y2="122"/>' +
        '</g></svg>'
      );
    }
    if (animType === 'windy-dry' || animType === 'gale-noon' || animType === 'typhoon-hit') {
      return (
        '<svg class="reveal-weather-art" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;opacity:0.65;" viewBox="0 0 400 120" preserveAspectRatio="none">' +
        '<g stroke="#5B7F95" stroke-width="2.6" fill="none" stroke-linecap="round">' +
        '<path d="M30,45 Q130,30 220,46 T360,38"/>' +
        '<path d="M60,72 Q170,58 290,74"/>' +
        '<path d="M20,96 Q150,82 320,96"/>' +
        '</g></svg>'
      );
    }
    return '';
  }

  function playReveal(level, evalRes, submission, isReplay, onToReview, endingInfo) {
    revealDoneCb = onToReview || null;
    var anim = (level.reveal && level.reveal.weatherAnim) || 'sunny-clear';
    var forecastDay = level.forecastDay || '明日';

    els.revealTitle.textContent = '第 ' + level.id + ' 关 · ' + forecastDay + '天象揭晓';
    els.revealStageBox.className = 'reveal-stage-box anim-' + anim;

    // 保留或重建天气摘要文字与微动画
    els.revealStageBox.innerHTML =
      renderWeatherAnimSvg(anim) +
      '<div class="reveal-weather-summary" id="reveal-weather-summary">' +
      ((level.reveal && level.reveal.summary) || '') +
      '</div>';

    var selectedAdviceObj = (level.adviceOptions || []).find(function (a) {
      return a.id === submission.selectedAdviceId;
    });
    var answerAdviceObj = (level.adviceOptions || []).find(function (a) {
      return a.id === level.answer.adviceId;
    });

    els.revealCompareGrid.innerHTML =
      '<div><strong>小满所报：</strong>' +
      escapeHtml(submission.selectedWeather) +
      '<br/><span style="color:var(--ink-mid);">嘱咐：' +
      (selectedAdviceObj ? selectedAdviceObj.text : '—') +
      '</span></div>' +
      '<div><strong>实况：</strong>' +
      level.answer.weather +
      '<br/><span style="color:var(--ink-mid);">宜选：' +
      (answerAdviceObj ? answerAdviceObj.text : '—') +
      '</span></div>';

    var reactions = (level.reveal && level.reveal.reactions) || {};
    var reactionText =
      reactions[evalRes.outcomeKey] ||
      reactions.weatherCorrect ||
      reactions.weatherWrong ||
      '';
    if (endingInfo) {
      var stormAftermath = {
        all_safe: '锣声传遍街巷，全镇人家赶在风头到来前撤上了青屏山。',
        partial_damage: '大半镇民已上山避风，几户留在堤边的人家遭了风损。',
        few_believed: '狂风卷过堤岸时，只有少数人家已经赶到山上。',
      };
      var replies = [];
      if (evalRes.weatherStamp && evalRes.adviceStamp) {
        replies = (endingInfo.details || []).map(function (person) {
          return person.name + (person.convinced ? '听信了凭据' : '仍有疑虑');
        });
      }
      reactionText = (replies.length ? replies.join('，') + '。' : '') +
        (stormAftermath[endingInfo.endingId] || endingInfo.storyText);
    }
    els.revealReaction.textContent = reactionText;

    // 渲染三枚朱文方印（直接刻印「天候」「凭据」「嘱咐」，得印/未得一目了然）
    var stamps = [
      { sealText: '天候', ok: evalRes.weatherStamp, reason: evalRes.reasons.weather },
      { sealText: '凭据', ok: evalRes.evidenceStamp, reason: evalRes.reasons.evidence },
      { sealText: '嘱咐', ok: evalRes.adviceStamp, reason: evalRes.reasons.advice },
    ];
    els.revealStampsRow.innerHTML = '';
    stamps.forEach(function (st, idx) {
      var card = document.createElement('div');
      card.className = 'stamp-card';
      card.innerHTML =
        '<div class="stamp-seal ' +
        (st.ok ? 'earned' : 'missed') +
        '">' +
        st.sealText +
        '</div>' +
        '<div class="stamp-status-tag ' +
        (st.ok ? 'is-earned' : '') +
        '">' +
        (st.ok ? '得印' : '未得') +
        '</div>' +
        '<div class="stamp-reason">' +
        st.reason +
        '</div>';
      els.revealStampsRow.appendChild(card);

      if (st.ok && GTS.InkFX) {
        global.setTimeout(function () {
          if (els.modalReveal.classList.contains('hidden') || !card.isConnected) return;
          var sealEl = card.querySelector('.stamp-seal');
          if (sealEl) {
            var r = sealEl.getBoundingClientRect();
            GTS.InkFX.burstSeal(r.left + r.width / 2, r.top + r.height / 2);
          }
        }, 120 + idx * 160);
      }
    });

    // 剧情标记与信誉提示（正向青绿 / 持平重玩藤黄 / 负向胭脂）
    var noticeLines = [];
    if (isReplay) {
      noticeLines.push('本局为重玩刷印模式（共得 ' + evalRes.stampCount + ' / 3 印）：可刷新最高印章记录，不改写主线信誉与剧情走向。');
    } else {
      var delta = evalRes.reputationDelta;
      var reputationNotice = Number.isFinite(delta)
        ? '主线信誉变动：' + (delta >= 0 ? '+' : '') + delta
        : '首次盖印已计入主线信誉';
      noticeLines.push(
        reputationNotice + '（本关共得 ' + evalRes.stampCount + ' / 3 印）'
      );
      if (evalRes.flagResult) {
        noticeLines.push(evalRes.flagResult.label);
      }
    }

    var toneClass = 'tone-neutral';
    if (!isReplay && Number.isFinite(evalRes.reputationDelta)) {
      if (evalRes.reputationDelta > 0) toneClass = 'tone-positive';
      else if (evalRes.reputationDelta < 0) toneClass = 'tone-negative';
    }

    if (noticeLines.length > 0) {
      els.revealFlagBox.textContent = noticeLines.join(' ｜ ');
      els.revealFlagBox.className = 'flag-notice-box ' + toneClass;
    } else {
      els.revealFlagBox.className = 'flag-notice-box hidden';
    }

    els.modalReveal.classList.remove('hidden');
    GTS.Sound.playWeather(anim);
  }

  function isDebugModeEnabled() {
    return !!(global.location && /(?:^|[?&])debug=1(?:&|$)/.test(global.location.search));
  }

  function buildDynamicObservation(level, runContext) {
    if (!level) return '';
    if (!runContext || (!runContext.collectedIds && !runContext.visitedIds)) {
      return level.reviewObservation || '';
    }
    var seenSet = {};
    (runContext.visitedIds || []).forEach(function (id) { seenSet[id] = true; });
    (runContext.collectedIds || []).forEach(function (id) { seenSet[id] = true; });

    var hotspots = level.hotspots || [];
    var seenFalse = hotspots.filter(function (h) { return h.real === false && seenSet[h.id]; });
    var unseenFalse = hotspots.filter(function (h) { return h.real === false && !seenSet[h.id]; });
    var seenReal = hotspots.filter(function (h) { return h.real !== false && seenSet[h.id]; });
    var unseenReal = hotspots.filter(function (h) { return h.real !== false && !seenSet[h.id]; });

    if (unseenFalse.length === 0) {
      return level.reviewObservation || '';
    }

    var parts = [];
    if (seenReal.length > 0) {
      parts.push(
        '本回亲眼察看并记下了' +
          seenReal.map(function (h) { return '「' + h.clue + '」'; }).join('、') +
          '，顺着真物候落笔断天，脉络最稳。'
      );
    } else {
      parts.push('本回尚未细致记下紧要处的真物候线索。');
    }

    if (seenFalse.length > 0) {
      parts.push(
        '至于途中曾留意过的' +
          seenFalse.map(function (h) { return '「' + h.clue + '」'; }).join('、') +
          '，多另有农渔琐故或局部假象，与天时大势无干，合谚时正好撇去。'
      );
    } else {
      parts.push('巡视云屏镇时未曾被旁枝琐事绊住眼目——街头巷尾原常有些另有缘由的热闹，断天时只认天色物候实话便成。');
    }

    if (unseenReal.length > 0) {
      parts.push(
        '场景中另有' +
          unseenReal.map(function (h) { return '「' + h.clue + '」'; }).join('、') +
          '可供互相印证，若想更周全，不妨重返细察。'
      );
    }

    return parts.join('');
  }

  function playReview(level, allProverbs, callbacks, runContext) {
    reviewCallbacks = callbacks || {};
    var isLastLevel = level.id >= 10;
    var isDebug = callbacks && callbacks.isDebug !== undefined ? callbacks.isDebug : isDebugModeEnabled();

    els.reviewTitle.textContent = '第 ' + level.id + ' 关复盘 · 鲁伯手记';
    els.reviewNotesContainer.innerHTML = '';

    var notes = level.masterNotes || [];
    var leftHtml = [
      '<div class="notebook-page-header"><span>观天司旧录 · 第 ' + level.id + ' 卷</span><span>' + escapeHtml(level.season) + ' · ' + escapeHtml(level.title) + '</span></div>',
      '<div class="notebook-page-content">',
      '  <h3 class="handwritten-heading">谚语出处与气象原理</h3>',
    ];

    notes.forEach(function (mn) {
      var p = (allProverbs || []).find(function (item) {
        return Number(item.id) === Number(mn.proverbId);
      });
      leftHtml.push(
        '<div class="handwritten-entry">' +
        '  <div class="handwritten-label">谚语 ' + mn.proverbId + ' · ' + escapeHtml(p ? p.text : '') + '（' + escapeHtml(p ? p.reliability : '') + '）</div>' +
        '  <p class="handwritten-body">' + escapeHtml(p ? p.principle : '') + '</p>' +
        '</div>'
      );
    });

    var obsText = buildDynamicObservation(level, runContext);
    if (obsText) {
      leftHtml.push(
        '<div class="handwritten-entry">' +
        '  <div class="handwritten-label">小满随笔（物候辨伪）</div>' +
        '  <p class="handwritten-xiaoman">' + escapeHtml(obsText) + '</p>' +
        '</div>'
      );
    }
    leftHtml.push('</div>');

    var rightHtml = [
      '<div class="notebook-page-header"><span>鲁伯亲批</span><span>朱墨校订</span></div>',
      '<div class="notebook-page-content">',
      '  <h3 class="handwritten-heading" style="color:#A62B22;">师批要诀</h3>',
    ];

    notes.forEach(function (mn) {
      rightHtml.push(
        '<div class="handwritten-entry">' +
        '  <div class="handwritten-label">批谚语第 ' + mn.proverbId + ' 则：</div>' +
        '  <p class="handwritten-red">“' + escapeHtml(mn.text) + '”</p>' +
        '</div>'
      );
    });

    if (level.storyFragment) {
      rightHtml.push(
        '<div class="notebook-slip-insert">' +
        '  <div style="font-weight:700;color:#7A5438;margin-bottom:3px;">〔夹页残纸〕' + escapeHtml(level.storyFragment.title) + '</div>' +
        '  <div>' + escapeHtml(level.storyFragment.text) + '</div>' +
        '</div>'
      );
    }

    rightHtml.push('</div><div class="notebook-seal-mark" aria-hidden="true">鲁</div>');

    var spread = document.createElement('div');
    spread.className = 'old-notebook-spread';
    spread.innerHTML =
      '<div class="notebook-page page-left">' + leftHtml.join('\n') + '</div>' +
      '<div class="notebook-spine-stitch" aria-hidden="true"><span></span><span></span><span></span><span></span></div>' +
      '<div class="notebook-page page-right">' + rightHtml.join('\n') + '</div>';
    els.reviewNotesContainer.appendChild(spread);

    if (els.btnReviewNext) {
      els.btnReviewNext.textContent = isLastLevel
        ? '揭晓尾声 · 雨后结局'
        : '进入第 ' + (level.id + 1) + ' 关';
    }
    if (els.btnReviewTelemetry) {
      if (isDebug && !isLastLevel) els.btnReviewTelemetry.classList.remove('hidden');
      else els.btnReviewTelemetry.classList.add('hidden');
    }

    els.modalReview.classList.remove('hidden');
    GTS.Sound.play('paper');
  }

  function buildJournalSpreads(saveState, allProverbs, allLevels, tab) {
    var firstPlay = (saveState && saveState.firstPlay) || {};
    var finaleComplete = !!(firstPlay['10'] && saveState.ending);
    var levelsList = (allLevels || []).slice().sort(function (a, b) { return a.id - b.id; });
    var spreads = [];

    function hasReview(level) {
      return !!firstPlay[String(level.id)] && (!level.persuasion || finaleComplete);
    }

    if (tab === 'fragments') {
      var fragLevels = levelsList.filter(function (l) { return !!l.storyFragment; });
      if (fragLevels.length === 0) {
        spreads.push({ left: '', right: '' });
      }
      fragLevels.forEach(function (lvl, idx) {
        var unlocked = hasReview(lvl);
        var left = [
          '<div class="notebook-page-header"><span>鲁伯旧记残页</span><span>其 ' + (idx + 1) + '</span></div>',
          '<div class="notebook-page-content">',
          '  <h3 class="handwritten-heading">第 ' + lvl.id + ' 关 · ' + escapeHtml(lvl.title) + '</h3>',
          '  <p class="handwritten-body">' +
            (unlocked
              ? '此页残纸夹在师父手记夹缝中，纸角微焦，字迹却仍清晰：'
              : '此段旧记尚被虫蠹纸封压着，待完成第 ' + lvl.id + ' 关观天后再启阅。') +
          '</p>',
          '</div>',
        ].join('\n');
        var right = [
          '<div class="notebook-page-header"><span>夹页抄录</span><span>' + (unlocked ? '已启封' : '未启封') + '</span></div>',
          '<div class="notebook-page-content">',
          unlocked
            ? '<div class="notebook-slip-insert"><div style="font-weight:700;color:#7A5438;margin-bottom:4px;">〔夹页残纸〕' +
              escapeHtml(lvl.storyFragment.title) +
              '</div><div>' +
              escapeHtml(lvl.storyFragment.text) +
              '</div></div>'
            : '<p class="handwritten-xiaoman">（尚未揭晓此段陈年旧事。）</p>',
          '</div><div class="notebook-seal-mark" aria-hidden="true">鲁</div>',
        ].join('\n');
        spreads.push({ left: left, right: right });
      });
      return spreads;
    }

    // 朱批实录：第 0 跨页为手记扉页与鲁伯临行前留言
    spreads.push({
      left: [
        '<div class="notebook-page-header"><span>《云屏观天录》· 扉页</span><span>早春</span></div>',
        '<div class="notebook-page-content">',
        '  <h3 class="handwritten-heading">师门嘱托</h3>',
        '  <p class="handwritten-body">观天台无铜仪、无风标，唯有这本传了三代的线装手记。</p>',
        '  <p class="handwritten-body">谚语乃前人百十回所试之概率，并非金科玉律；天色变幻时，山水、雾湿、风向皆须亲眼印证。</p>',
        '  <p class="handwritten-xiaoman">小满手记：半年前师父只在末页留下“又要来了”四字，余下空白皆待我一一补全。</p>',
        '</div>',
      ].join('\n'),
      right: [
        '<div class="notebook-page-header"><span>鲁伯临别手书</span><span>朱笔</span></div>',
        '<div class="notebook-page-content">',
        '  <h3 class="handwritten-heading" style="color:#A62B22;">切记三事</h3>',
        '  <p class="handwritten-red">一、天象常变，莫执一时一端。</p>',
        '  <p class="handwritten-red">二、人情与官威易惑眼目，唯物候不欺人。</p>',
        '<p class="handwritten-red">' + (finaleComplete
          ? '三、若见血红异霞伴无风长浪……莫信常谚，速撤全镇！'
          : '三、今日遇上难辨的征候，记得翻看旧日天时簿，再作定夺。') + '</p>',
        '</div><div class="notebook-seal-mark" aria-hidden="true">鲁</div>',
      ].join('\n'),
    });

    levelsList.forEach(function (lvl) {
      var unlocked = hasReview(lvl);
      if (!unlocked) {
        spreads.push({
          left:
            '<div class="notebook-page-header"><span>第 ' + lvl.id + ' 卷 · ' + escapeHtml(lvl.title) + '</span><span>待补录</span></div>' +
            '<div class="notebook-page-content"><p class="handwritten-xiaoman">此页尚空，待完成第 ' + lvl.id + ' 关观天预报后写入实录。</p></div>',
          right:
            '<div class="notebook-page-header"><span>鲁伯朱批</span><span>未启</span></div>' +
            '<div class="notebook-page-content"><p class="handwritten-body" style="opacity:0.55;">（墨迹未落）</p></div>',
        });
        return;
      }

      var leftParts = [
        '<div class="notebook-page-header"><span>第 ' + lvl.id + ' 卷 · ' + escapeHtml(lvl.season) + '</span><span>' + escapeHtml(lvl.title) + '</span></div>',
        '<div class="notebook-page-content">',
        '  <h3 class="handwritten-heading">' + escapeHtml(lvl.weatherLog ? lvl.weatherLog.day + ' · ' + lvl.weatherLog.weather : lvl.title) + '</h3>',
      ];
      (lvl.masterNotes || []).forEach(function (mn) {
        var p = (allProverbs || []).find(function (item) { return Number(item.id) === Number(mn.proverbId); });
        if (p) {
          leftParts.push(
            '<div class="handwritten-entry"><div class="handwritten-label">' +
            p.id + '. ' + escapeHtml(p.text) +
            '</div><p class="handwritten-body">' + escapeHtml(p.principle) + '</p></div>'
          );
        }
      });
      if (lvl.reviewObservation) {
        leftParts.push('<p class="handwritten-xiaoman">小满旁记：' + escapeHtml(lvl.reviewObservation) + '</p>');
      }
      leftParts.push('</div>');

      var rightParts = [
        '<div class="notebook-page-header"><span>鲁伯朱批</span><span>观天手录</span></div>',
        '<div class="notebook-page-content">',
      ];
      (lvl.masterNotes || []).forEach(function (mn) {
        rightParts.push(
          '<div class="handwritten-entry"><div class="handwritten-label">批谚语第 ' + mn.proverbId + ' 则：</div>' +
          '<p class="handwritten-red">“' + escapeHtml(mn.text) + '”</p></div>'
        );
      });
      rightParts.push('</div><div class="notebook-seal-mark" aria-hidden="true">鲁</div>');

      spreads.push({
        unlocked: true,
        left: leftParts.join('\n'),
        right: rightParts.join('\n'),
      });
    });

    return spreads;
  }

  function renderJournalSpread() {
    if (!els.journalLeftPage || !els.journalRightPage) return;
    var spread = journalState.spreads[journalState.pageIdx] || { left: '', right: '' };
    els.journalLeftPage.innerHTML = spread.left;
    els.journalRightPage.innerHTML = spread.right;
    if (els.journalPageIndicator) {
      els.journalPageIndicator.textContent =
        '第 ' + (journalState.pageIdx + 1) + ' / ' + journalState.spreads.length + ' 叶';
    }
    if (els.btnJournalPrev) els.btnJournalPrev.disabled = journalState.pageIdx <= 0;
    if (els.btnJournalNext) {
      els.btnJournalNext.disabled = journalState.pageIdx >= journalState.spreads.length - 1;
    }
  }

  function switchJournalTab(tab, silent) {
    journalState.tab = tab;
    if (els.journalTabProverbs) els.journalTabProverbs.classList.toggle('active', tab === 'proverbs');
    if (els.journalTabLog) els.journalTabLog.classList.toggle('active', tab === 'log');
    if (els.journalTabNotes) els.journalTabNotes.classList.toggle('active', tab === 'notes');
    if (els.journalTabFragments) els.journalTabFragments.classList.toggle('active', tab === 'fragments');

    var isProverbs = tab === 'proverbs';
    var isLog = tab === 'log';
    var isPages = tab === 'notes' || tab === 'fragments';

    if (els.journalSpreadProverbs) els.journalSpreadProverbs.classList.toggle('hidden', !isProverbs);
    if (els.journalSpreadLog) els.journalSpreadLog.classList.toggle('hidden', !isLog);
    if (els.journalSpreadPages) els.journalSpreadPages.classList.toggle('hidden', !isPages);
    if (els.journalPagerWrap) els.journalPagerWrap.classList.toggle('hidden', !isPages);
    if (els.journalDeskTip) {
      els.journalDeskTip.classList.toggle('hidden', isPages);
      els.journalDeskTip.textContent = isLog
        ? '翻检云屏镇逐日阴晴实录，可对照眼下天时变迁（如有要事可摘入速写本）'
        : '点选左页线索后，再点右页谚语（或直接拖至右页）即可连成凭据';
    }

    if (isPages) {
      journalState.spreads = buildJournalSpreads(
        journalState.saveState,
        journalState.proverbs,
        journalState.levels,
        tab
      );
      journalState.pageIdx = tab === 'notes'
        ? journalState.spreads.reduce(function (last, page, i) { return page.unlocked ? i : last; }, 0)
        : 0;
      renderJournalSpread();
    } else if (GTS.Notebook && GTS.Notebook.renderAll) {
      GTS.Notebook.renderAll();
    }

    if (!silent && GTS.Sound) GTS.Sound.play('paper');
  }

  function openJournal(saveState, allProverbs, allLevels, preferredTab) {
    if (!els.modalJournal) return;
    journalState.saveState = saveState || {};
    journalState.proverbs = allProverbs || [];
    journalState.levels = allLevels || [];
    var targetTab = preferredTab || 'proverbs';
    switchJournalTab(targetTab, true);
    els.modalJournal.classList.remove('hidden');
    if (GTS.Sound) GTS.Sound.play('paper');
  }

  function playEpilogue(endingInfo, saveState, callbacks) {
    epilogueCallbacks = callbacks || {};
    if (!els.modalEpilogue || !endingInfo) return;
    var isDebug = callbacks && callbacks.isDebug !== undefined ? callbacks.isDebug : isDebugModeEnabled();

    els.epilogueTitle.textContent = '尾声 · 雨后（秋）';
    els.epilogueBadge.textContent = endingInfo.endingTitle;
    els.epilogueStory.textContent = endingInfo.storyText;
    els.epilogueLupo.innerHTML =
      '<div style="font-size:12px;color:var(--ink-mid);">鲁伯的下落 · 青屏山观天亭</div>' +
      '<div class="master-note-quote" style="font-size:14.5px;"></div>';
    els.epilogueLupo.querySelector('.master-note-quote').textContent = endingInfo.lupoText || '';

    var totalStamps = 0;
    Object.keys((saveState && saveState.bestStamps) || {}).forEach(function (k) {
      totalStamps += Number(saveState.bestStamps[k]) || 0;
    });
    var flags = (saveState && saveState.flags) || {};
    var fA = flags.level4_ashui === 'stayed_safe' ? '阿水避风平安' : flags.level4_ashui === 'sailed_into_wind' ? '阿水曾出海遇险' : '未记录';
    var fB = flags.level7_truth === 'told_truth' ? '官压下据实报雨' : flags.level7_truth === 'lied_for_official' ? '曾作伪报晴' : '未记录';

    els.epilogueSummary.textContent =
      '终局信誉：' +
      endingInfo.reputationTier +
      '（' +
      endingInfo.reputationScore +
      '）｜ 累计最高印章：' +
      totalStamps +
      ' / 30 ｜ 渔港旧事：' +
      fA +
      ' ｜ 祠堂抉择：' +
      fB +
      ' ｜ 第10关说服村民：' +
      endingInfo.persuadedCount +
      ' / 3';

    if (els.btnEpilogueTelemetry) {
      if (isDebug) els.btnEpilogueTelemetry.classList.remove('hidden');
      else els.btnEpilogueTelemetry.classList.add('hidden');
    }

    els.modalEpilogue.classList.remove('hidden');
    GTS.Sound.playWeather('sunny-clear');
  }

  GTS.Story = {
    init: init,
    playPrologue: playPrologue,
    playIntro: playIntro,
    playPersuasion: playPersuasion,
    playReveal: playReveal,
    playReview: playReview,
    playEpilogue: playEpilogue,
    openJournal: openJournal,
  };
})(window);
