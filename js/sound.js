(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});
  var STORAGE_KEY = 'guantiansi_p1_muted';
  var weatherCues = {
    'sunny-clear': 'sunny',
    'rain-afternoon': 'rain',
    'rain-evening': 'rain',
    'windy-dry': 'wind',
    'rain-morning': 'rain',
    'fog-clear': 'sunny',
    'rain-heavy': 'rain',
    'gale-noon': 'wind',
    'storm-afternoon': 'rain',
    'typhoon-hit': 'wind',
  };
  var players = Object.create(null);
  var activeWeather = null;
  var buttons = [];
  var muted = false;

  function updateButtons() {
    buttons.forEach(function (button) {
      button.textContent = muted ? '音效关' : '音效开';
      button.setAttribute('aria-pressed', String(!muted));
    });
  }

  function init() {
    try {
      muted = global.localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {
      // 禁用本地存储时仍可在当前页面静音。
    }
    buttons = global.document.querySelectorAll('[data-sound-toggle]');
    buttons.forEach(function (button) {
      button.addEventListener('click', toggleMute);
    });
    updateButtons();
  }

  function play(cue) {
    if (muted || typeof global.Audio !== 'function') return null;
    var player = players[cue];
    if (!player) {
      player = new global.Audio('assets/sounds/' + cue + '.wav');
      player.volume = 0.65;
      players[cue] = player;
    }
    player.currentTime = 0;
    player.play().catch(function () {
      // 浏览器或音频设备拒绝播放时，游戏流程可继续。
    });
    return player;
  }

  function stop(player) {
    player.pause();
    player.currentTime = 0;
  }

  function toggleMute() {
    muted = !muted;
    try {
      global.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    } catch (e) {
      // 当前页面的静音状态已生效。
    }
    updateButtons();
    if (muted) {
      Object.values(players).forEach(stop);
      activeWeather = null;
    } else {
      play('paper');
    }
  }

  function stopWeather() {
    if (!activeWeather) return;
    stop(activeWeather);
    activeWeather = null;
  }

  function playWeather(animation) {
    stopWeather();
    var cue = weatherCues[animation];
    if (cue) activeWeather = play(cue);
  }

  GTS.Sound = {
    init: init,
    play: play,
    playWeather: playWeather,
    stopWeather: stopWeather,
  };
})(window);
