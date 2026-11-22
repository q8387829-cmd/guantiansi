#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const Forecast = require(path.join(ROOT, 'js', 'forecast.js'));
const soundCues = ['paper', 'brush', 'pair', 'seal', 'sunny', 'rain', 'wind'];

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), 'utf8'));
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

async function main() {
  console.log('=== 1. JSON Schema 完整性校验 ===');
  const proverbs = readJson('data/proverbs.json');
  assert.equal(proverbs.length, 15, '谚语必须恰好有 15 条');
  for (let i = 0; i < proverbs.length; i++) {
    const p = proverbs[i];
    assert.equal(p.id, i + 1, `谚语 id 顺序应为 ${i + 1}`);
    assert.ok(p.text && p.short && p.reliability && p.principle && p.source, `谚语 ${p.id} 字段完整`);
    assert.equal(typeof p.unlockLevel, 'number', `谚语 ${p.id} unlockLevel 为数字`);
  }

  const levels = {};
  for (let id = 1; id <= 4; id++) {
    const lvl = readJson(`data/levels/level0${id}.json`);
    assert.equal(lvl.id, id);
    assert.ok(lvl.title && lvl.season && lvl.subtitle, `第 ${id} 关基础信息完整`);
    assert.ok(Array.isArray(lvl.timeSlots) && lvl.timeSlots.length >= 1, `第 ${id} 关 timeSlots 非空`);
    assert.ok(Array.isArray(lvl.intro) && lvl.intro.length >= 1, `第 ${id} 关 intro 非空`);
    assert.ok(
      Array.isArray(lvl.hotspots) && lvl.hotspots.length >= 4 && lvl.hotspots.length <= 6,
      `第 ${id} 关有 4～6 个可观察热点`
    );
    assert.equal(lvl.hotspots.filter((hotspot) => hotspot.real === false).length, 2, `第 ${id} 关有两处干扰`);
    assert.ok(lvl.reviewObservation?.trim(), `第 ${id} 关复盘应解释干扰线索`);
    assert.ok(Array.isArray(lvl.logicalPairs) && lvl.logicalPairs.length >= 2, `第 ${id} 关 logicalPairs 非空`);
    assert.ok(lvl.answer && lvl.answer.weather && lvl.answer.adviceId, `第 ${id} 关 answer 完整`);
    assert.ok(Array.isArray(lvl.hints) && lvl.hints.length === 2, `第 ${id} 关必须有 2 层提示`);
    assert.ok(lvl.reveal && lvl.reveal.weatherAnim && lvl.reveal.reactions, `第 ${id} 关 reveal 完整`);
    assert.ok(Array.isArray(lvl.masterNotes) && lvl.masterNotes.length >= 1, `第 ${id} 关 masterNotes 非空`);
    assert.ok(lvl.weatherLog && lvl.weatherLog.day && lvl.weatherLog.weather, `第 ${id} 关 weatherLog 完整`);
    levels[id] = lvl;
  }
  console.log('✓ 15 条谚语与第 1～4 关 JSON Schema 校验通过');

  console.log('=== 2. embedded-data.js 与磁盘 JSON 深度一致校验 ===');
  const embeddedCode = readText('data/embedded-data.js');
  const sandbox = { window: {} };
  vm.runInNewContext(embeddedCode, sandbox);
  const embedded = JSON.parse(JSON.stringify(sandbox.window.GTS_EMBEDDED_DATA));
  assert.ok(embedded, 'GTS_EMBEDDED_DATA 应正确挂载到 window');
  assert.deepStrictEqual(embedded.proverbs, proverbs, 'embedded proverbs 与 proverbs.json 完全一致');
  for (let id = 1; id <= 4; id++) {
    assert.deepStrictEqual(embedded.levels[String(id)], levels[id], `embedded level0${id} 与磁盘 JSON 一致`);
  }
  console.log('✓ embedded-data.js 同步一致');

  console.log('=== 3. 跨文件引用与规范校验 ===');
  const html = readText('index.html');
  const css = readText('css/style.css');
  const sceneArt = readText('js/scene-art.js');
  const storyJs = readText('js/story.js');

  assert.ok(!/<script[^>]*type=["']module["']/i.test(html), 'index.html 不应包含 type="module" 脚本');

  // 检验 JS 中通过 getElementById 引用的 ID 均存在于 index.html
  const jsFiles = [
    'js/ink-fx.js',
    'js/sound.js',
    'js/scene.js',
    'js/notebook.js',
    'js/forecast.js',
    'js/story.js',
    'js/main.js',
  ];
  for (const rel of jsFiles) {
    const src = readText(rel);
    const idMatches = src.matchAll(/getElementById\(['"]([a-zA-Z0-9_-]+)['"]\)/g);
    for (const m of idMatches) {
      const targetId = m[1];
      assert.ok(html.includes(`id="${targetId}"`), `${rel} 引用的 #${targetId} 应在 index.html 中声明`);
    }
  }

  for (let id = 1; id <= 4; id++) {
    const lvl = levels[id];
    for (const ts of lvl.timeSlots) {
      assert.ok(css.includes(`.tint-${ts.weatherTint}`), `style.css 必须定义 .tint-${ts.weatherTint}`);
    }
    for (const hs of lvl.hotspots) {
      assert.ok(
        sceneArt.includes(`case '${hs.artType}':`),
        `scene-art.js 必须包含热点 '${hs.id}' 的特写 case '${hs.artType}'`
      );
      assert.ok(hs.x >= 0 && hs.x <= 2400 && hs.y >= 0 && hs.y <= 720, `热点 ${hs.id} 坐标在 2400x720 内`);
    }
    const anim = lvl.reveal.weatherAnim;
    assert.ok(css.includes(`.anim-${anim}`), `style.css 必须定义 .anim-${anim}`);
    assert.ok(storyJs.includes(anim), `story.js 必须支持天气过场动画 ${anim}`);
  }
  console.log('✓ 跨文件 DOM ID、色调、特写图、动画引用全部一致');

  console.log('=== 4. 第 1～4 关推理引擎与评分全路径测试 ===');
  // 第 1 关
  {
    const l1 = levels[1];
    // 干扰项 crow_caw 不可连任何谚语
    for (const p of proverbs) {
      assert.equal(Forecast.checkPair(l1, 'crow_caw', p.id).valid, false, '第 1 关乌鸦叫不应配通任何谚语');
    }
    // 正确单链
    const c1 = [{ clueId: 'west_glow', clueName: '西天晚霞', proverbId: 1 }];
    assert.equal(Forecast.checkConsistency(l1, c1, '明日晴').ok, true);
    const r1 = Forecast.evaluateForecast(l1, {
      chains: c1,
      selectedWeather: '明日晴',
      selectedAdviceId: 'dry_seeds',
    });
    assert.equal(r1.stampCount, 3);
    assert.equal(r1.reputationDelta, 15);

    // 选对天气但错误嘱咐得 2 印
    const r1WrongAdvice = Forecast.evaluateForecast(l1, {
      chains: c1,
      selectedWeather: '明日晴',
      selectedAdviceId: 'store_seeds',
    });
    assert.equal(r1WrongAdvice.stampCount, 2);
    assert.equal(r1WrongAdvice.reputationDelta, 5);
  }

  // 第 2 关
  {
    const l2 = levels[2];
    for (const p of proverbs) {
      assert.equal(Forecast.checkPair(l2, 'fortune', p.id).valid, false, '第 2 关算命摊不应配通任何谚语');
    }
    const singleChain = [{ clueId: 'swallow', clueName: '燕子低飞', proverbId: 3 }];
    assert.equal(
      Forecast.checkConsistency(l2, singleChain, '午后有雨').ok,
      false,
      '第 2 关只放 1 条链应提示不足 2 条'
    );
    const dualChains = [
      { clueId: 'swallow', clueName: '燕子低飞', proverbId: 3 },
      { clueId: 'ants', clueName: '蚂蚁搬家', proverbId: 4 },
    ];
    assert.equal(Forecast.checkConsistency(l2, dualChains, '午后有雨').ok, true);
    const r2 = Forecast.evaluateForecast(l2, {
      chains: dualChains,
      selectedWeather: '午后有雨',
      selectedAdviceId: 'collect_grain',
    });
    assert.equal(r2.stampCount, 3);

    const shelteredSmoke = { clueId: 'sheltered_smoke', clueName: '巷尾炊烟直上', proverbId: 2 };
    assert.equal(
      Forecast.checkPair(l2, shelteredSmoke.clueId, shelteredSmoke.proverbId).valid,
      true,
      '第 1 关学过的炊烟谚语，第 2 关也可以拿来尝试'
    );
    assert.equal(
      Forecast.checkConsistency(l2, [...dualChains, shelteredSmoke], '午后有雨').ok,
      false,
      '避风巷里的烟与两个雨兆不一致，须斟酌取舍'
    );
    assert.equal(
      Forecast.evaluateForecast(l2, {
        chains: [...dualChains, shelteredSmoke],
        selectedWeather: '午后有雨',
        selectedAdviceId: 'collect_grain',
      }).evidenceStamp,
      false,
      '能套上谚语的干扰线索不能挣得凭据印'
    );
  }

  // 第 3 关（时段对比与陷阱不剧透）
  {
    const l3 = levels[3];
    const dawnTrap = [{ clueId: 'cloud_waist', clueName: '清晨云缠山腰', proverbId: 5 }];
    assert.equal(
      Forecast.checkConsistency(l3, dawnTrap, '今日晴').ok,
      true,
      '第 3 关清晨陷阱逻辑必须自洽亮起，提交前不剧透'
    );
    const r3Trap = Forecast.evaluateForecast(l3, {
      chains: dawnTrap,
      selectedWeather: '今日晴',
      selectedAdviceId: 'sail_far',
    });
    assert.equal(r3Trap.weatherStamp, false);
    assert.equal(r3Trap.evidenceStamp, false);
    assert.equal(r3Trap.adviceStamp, false);
    assert.equal(r3Trap.stampCount, 0);

    const noonTrue = [{ clueId: 'cloud_cap', clueName: '正午云罩山顶', proverbId: 5 }];
    assert.equal(Forecast.checkConsistency(l3, noonTrue, '傍晚转雨').ok, true);
    assert.equal(
      Forecast.evaluateForecast(l3, {
        chains: noonTrue,
        selectedWeather: '傍晚转雨',
        selectedAdviceId: 'sail_near',
      }).stampCount,
      3
    );

    // 同时放入清晨与正午对比，superseded 生效，应能通过并拿 3 印
    const both = [
      { clueId: 'cloud_waist', clueName: '清晨云缠山腰', proverbId: 5 },
      { clueId: 'cloud_cap', clueName: '正午云罩山顶', proverbId: 5 },
    ];
    assert.equal(
      Forecast.checkConsistency(l3, both, '傍晚转雨').ok,
      true,
      '第 3 关同时带清晨对照和正午戴帽，应可正常提交'
    );
    assert.equal(
      Forecast.evaluateForecast(l3, {
        chains: both,
        selectedWeather: '傍晚转雨',
        selectedAdviceId: 'sail_near',
      }).stampCount,
      3
    );
  }

  // 第 4 关（谚语冲突 + 标记 A）
  {
    const l4 = levels[4];
    // 1. 桂嫂陷阱：谚语 7 + 晴朗无风 + 出海
    const guisaoTrap = [
      { clueId: 'mackerel_clouds', clueName: '鱼鳞云', proverbId: 7 },
      { clueId: 'bright_sun', clueName: '天空晴朗', proverbId: 7 },
    ];
    assert.equal(Forecast.checkConsistency(l4, guisaoTrap, '晴朗无风').ok, true);
    const r4Trap = Forecast.evaluateForecast(l4, {
      chains: guisaoTrap,
      selectedWeather: '晴朗无风',
      selectedAdviceId: 'dry_and_sail',
    });
    assert.equal(r4Trap.stampCount, 0);
    assert.equal(r4Trap.flagResult.value, 'sailed_into_wind');
    assert.equal(r4Trap.outcomeKey, 'ashui_in_gale');

    // 2. 钱货郎过度保守：谚语 6 + 大风有雨 + 收谷莫出海
    const qianOverkill = [
      { clueId: 'mackerel_clouds', clueName: '鱼鳞云', proverbId: 6 },
      { clueId: 'clouds_thickening', clueName: '云层渐厚', proverbId: 6 },
    ];
    assert.equal(Forecast.checkConsistency(l4, qianOverkill, '大风有雨').ok, true);
    const r4Over = Forecast.evaluateForecast(l4, {
      chains: qianOverkill,
      selectedWeather: '大风有雨',
      selectedAdviceId: 'keep_no_sail',
    });
    assert.equal(r4Over.evidenceStamp, true);
    assert.equal(r4Over.weatherStamp, false);
    assert.equal(r4Over.adviceStamp, false);
    assert.equal(r4Over.stampCount, 1);
    assert.equal(r4Over.flagResult.value, 'stayed_safe');

    // 3. 真解：谚语 6 双真链 + 有风无雨 + 桂嫂晒谷阿水莫出海
    const l4Truth = [
      { clueId: 'clouds_thickening', clueName: '云层渐厚', proverbId: 6 },
      { clueId: 'whitecaps', clueName: '海面白浪', proverbId: 6 },
    ];
    assert.equal(Forecast.checkConsistency(l4, l4Truth, '有风无雨').ok, true);
    const r4Perfect = Forecast.evaluateForecast(l4, {
      chains: l4Truth,
      selectedWeather: '有风无雨',
      selectedAdviceId: 'dry_no_sail',
    });
    assert.equal(r4Perfect.stampCount, 3);
    assert.equal(r4Perfect.flagResult.value, 'stayed_safe');
    assert.equal(r4Perfect.outcomeKey, 'perfect');

    // 4. 冲突校验：同时放谚语6与谚语7应被拦截提示矛盾
    const conflict = [
      { clueId: 'whitecaps', clueName: '海面白浪', proverbId: 6 },
      { clueId: 'mackerel_clouds', clueName: '鱼鳞云', proverbId: 7 },
    ];
    assert.equal(Forecast.checkConsistency(l4, conflict, '有风无雨').ok, false);
  }

  // 信誉边界测试
  assert.equal(Forecast.computeReputationTier(39).tier, '低');
  assert.equal(Forecast.computeReputationTier(40).tier, '中');
  assert.equal(Forecast.computeReputationTier(74).tier, '中');
  assert.equal(Forecast.computeReputationTier(75).tier, '高');
  assert.equal(Forecast.computeReputationTier(0).tier, '低');
  assert.equal(Forecast.computeReputationTier(100).tier, '高');
  console.log('✓ 第 1～4 关所有路径与信誉边界测试通过');

  console.log('=== 5. 试听资源与试玩记录验证 ===');
  for (const name of soundCues) {
    const wav = fs.readFileSync(path.join(ROOT, 'assets', 'sounds', `${name}.wav`));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF', `${name} 应是可离线播放的 WAV`);
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    assert.equal(wav.toString('ascii', 36, 40), 'data');
    assert.equal(wav.readUInt32LE(40), wav.length - 44);
    let peak = 0;
    for (let offset = 44; offset < wav.length; offset += 2) {
      peak = Math.max(peak, Math.abs(wav.readInt16LE(offset)));
    }
    assert.ok(peak > 512 && peak < 32767, `${name} 音效应非静音且无数字削波`);
  }

  const saved = new Map();
  function openTelemetry() {
    const window = {
      localStorage: {
        getItem: (key) => saved.get(key) ?? null,
        setItem: (key, value) => saved.set(key, value),
      },
    };
    vm.runInNewContext(readText('js/telemetry.js'), { window });
    return window.GTS.Telemetry;
  }
  const telemetry = openTelemetry();
  telemetry.startLevel(2, false);
  telemetry.recordHotspot({ id: 'fortune', real: false });
  telemetry.recordHotspot({ id: 'sheltered_smoke', real: false });
  telemetry.recordClueCollected({ id: 'sheltered_smoke', real: false });
  telemetry.recordSubmit({ weatherStamp: false, stampCount: 1, selectedAdviceId: 'collect_grain' });
  const restored = openTelemetry();
  const atSubmit = JSON.parse(restored.exportJson(Object.values(levels)));
  assert.deepStrictEqual(atSubmit.firstRuns['2'].hotspotsVisited, ['fortune', 'sheltered_smoke']);
  assert.deepStrictEqual(atSubmit.firstRuns['2'].falseCluesCollected, ['sheltered_smoke']);
  assert.equal(atSubmit.firstRuns['2'].adviceId, 'collect_grain');
  assert.equal(atSubmit.summary.firstWeatherAccuracy, 0);
  telemetry.enterPhase('review');
  telemetry.finishLevel();
  telemetry.startLevel(2, true);
  telemetry.recordSubmit({ weatherStamp: true, stampCount: 3, selectedAdviceId: 'collect_grain' });
  telemetry.finishLevel();
  const afterReplay = JSON.parse(telemetry.exportJson(Object.values(levels)));
  assert.equal(afterReplay.allRuns.length, 2, '提交和复盘应更新同一局记录');
  assert.equal(afterReplay.firstRuns['2'].weatherCorrect, false, '重玩不可替换首报记录');
  saved.set('guantiansi_p1_telemetry_v1', 'null');
  assert.equal(openTelemetry().getSummaryMetrics().completedCount, 0, '受损录考不应阻断游戏');
  saved.set('guantiansi_p1_telemetry_v1', JSON.stringify({
    firstRuns: {2: {weatherCorrect: true, stamps: 3, totalMs: 5000, phaseMs: null}},
    runs: null,
  }));
  const legacy = openTelemetry().getSummaryMetrics();
  assert.equal(legacy.completedCount, 1, '旧录考缺少阶段耗时仍保留首报');
  assert.equal(legacy.perLevel.find(row => row.levelId === 2).stamps, 3);
  assert.equal(legacy.perLevel.find(row => row.levelId === 2).observeReasonText, '—');
  console.log('✓ 音效资源有效，首报刷新可恢复，查看与收集独立统计');

  console.log('=== 6. 本地静态 HTTP 服务资源拉取自检 ===');
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.woff': 'font/woff',
  };

  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
    const full = path.resolve(ROOT, rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const port = server.address().port;
    const base = `http://127.0.0.1:${port}`;
    const indexRes = await fetch(`${base}/index.html`);
    assert.equal(indexRes.status, 200);
    const indexHtml = await indexRes.text();

    const assetPaths = ['assets/paper-texture.svg', 'assets/fonts/LXGWWenKai-Game.woff', 'data/proverbs.json'];
    for (const name of soundCues) {
      assetPaths.push(`assets/sounds/${name}.wav`);
    }
    for (let i = 1; i <= 4; i++) assetPaths.push(`data/levels/level0${i}.json`);
    for (const m of indexHtml.matchAll(/(?:href|src)="([^"]+)"/g)) {
      assetPaths.push(m[1]);
    }

    const uniqueAssets = [...new Set(assetPaths)];
    for (const asset of uniqueAssets) {
      const r = await fetch(`${base}/${asset}`);
      assert.equal(r.status, 200, `静态服务访问 ${asset} 应返回 200`);
      const body = await r.arrayBuffer();
      assert.ok(body.byteLength > 0, `${asset} 返回内容非空`);
    }
    console.log(`✓ 本地静态服务全部 ${uniqueAssets.length} 个资源返回 200 OK`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  console.log('\n🎉 《观天司》第一阶段全部自动化验证通过！');
}

main().catch((err) => {
  console.error('❌ 验证失败:', err);
  process.exit(1);
});
