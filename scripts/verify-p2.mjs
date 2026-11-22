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

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

async function main() {
  console.log('=== 1. 全 15 条谚语与第 1～10 关 JSON Schema 校验 ===');
  const proverbs = readJson('data/proverbs.json');
  assert.equal(proverbs.length, 15, '谚语必须恰好有 15 条');

  const levels = {};
  for (let id = 1; id <= 10; id++) {
    const lvl = readJson(`data/levels/level${pad2(id)}.json`);
    assert.equal(lvl.id, id);
    assert.ok(lvl.title && lvl.season && lvl.subtitle, `第 ${id} 关基础信息完整`);
    assert.ok(Array.isArray(lvl.timeSlots) && lvl.timeSlots.length >= 1, `第 ${id} 关 timeSlots 非空`);
    assert.ok(Array.isArray(lvl.intro) && lvl.intro.length >= 1, `第 ${id} 关 intro 非空`);
    assert.ok(Array.isArray(lvl.hotspots) && lvl.hotspots.length >= 4, `第 ${id} 关热点数量>=4`);
    assert.ok(lvl.hotspots.some((h) => h.real === false), `第 ${id} 关必须含干扰线索`);
    assert.ok(lvl.reviewObservation && lvl.reviewObservation.trim(), `第 ${id} 关复盘需说明干扰线索`);
    assert.ok(Array.isArray(lvl.logicalPairs) && lvl.logicalPairs.length >= 2, `第 ${id} 关 logicalPairs 非空`);
    assert.ok(lvl.answer && lvl.answer.weather && lvl.answer.adviceId, `第 ${id} 关 answer 完整`);
    assert.ok(Array.isArray(lvl.hints) && lvl.hints.length === 2, `第 ${id} 关必须有 2 层提示`);
    assert.ok(lvl.reveal && lvl.reveal.weatherAnim && lvl.reveal.reactions, `第 ${id} 关 reveal 完整`);
    assert.ok(Array.isArray(lvl.masterNotes) && lvl.masterNotes.length >= 1, `第 ${id} 关 masterNotes 非空`);
    assert.ok(lvl.weatherLog && lvl.weatherLog.day && lvl.weatherLog.weather, `第 ${id} 关 weatherLog 完整`);
    levels[id] = lvl;
  }
  console.log('✓ 15 条谚语与第 1～10 关全部 Schema 校验通过');

  console.log('=== 2. embedded-data.js 与 10 关 JSON 深度一致校验 ===');
  const embeddedCode = readText('data/embedded-data.js');
  const sandbox = { window: {} };
  vm.runInNewContext(embeddedCode, sandbox);
  const embedded = JSON.parse(JSON.stringify(sandbox.window.GTS_EMBEDDED_DATA));
  assert.deepStrictEqual(embedded.proverbs, proverbs);
  for (let id = 1; id <= 10; id++) {
    assert.deepStrictEqual(embedded.levels[String(id)], levels[id], `embedded level${pad2(id)} 与磁盘一致`);
  }
  console.log('✓ embedded-data.js 与 10 关完全同步一致');

  console.log('=== 3. 跨文件引用与规范校验（10 关全覆盖） ===');
  const html = readText('index.html');
  const css = readText('css/style.css');
  const sceneArt = readText('js/scene-art.js');
  const storyJs = readText('js/story.js');
  const soundJs = readText('js/sound.js');

  assert.ok(!/<script[^>]*type=["']module["']/i.test(html), 'index.html 不得含 type="module"');
  const jsFiles = ['js/ink-fx.js', 'js/sound.js', 'js/scene.js', 'js/notebook.js', 'js/forecast.js', 'js/story.js', 'js/main.js'];
  for (const rel of jsFiles) {
    const src = readText(rel);
    for (const m of src.matchAll(/getElementById\(['"]([a-zA-Z0-9_-]+)['"]\)/g)) {
      assert.ok(html.includes(`id="${m[1]}"`), `${rel} 引用的 #${m[1]} 应在 index.html 中声明`);
    }
  }

  for (let id = 1; id <= 10; id++) {
    const lvl = levels[id];
    for (const ts of lvl.timeSlots) {
      assert.ok(css.includes(`.tint-${ts.weatherTint}`), `style.css 必须定义 .tint-${ts.weatherTint}`);
    }
    for (const hs of lvl.hotspots) {
      assert.ok(sceneArt.includes(`case '${hs.artType}':`), `scene-art.js 必须包含特写 case '${hs.artType}'`);
      assert.ok(hs.x >= 0 && hs.x <= 2400 && hs.y >= 0 && hs.y <= 720, `热点 ${hs.id} 坐标在 2400x720 内`);
    }
    const anim = lvl.reveal.weatherAnim;
    assert.ok(css.includes(`.anim-${anim}`), `style.css 必须定义 .anim-${anim}`);
    assert.ok(storyJs.includes(anim), `story.js 必须支持天气过场动画 ${anim}`);
    assert.ok(soundJs.includes(`'${anim}'`), `sound.js 必须映射天气音效 ${anim}`);
  }
  console.log('✓ 全部 10 关 DOM ID、色调、特写图、动画与音效引用一致');

  console.log('=== 4. 第 5～10 关推理路径、标记 A/B/C 与三结局全测试 ===');
  // 第 5 关：东虹西虹
  {
    const l5 = levels[5];
    assert.equal(l5.showCompass, true);
    const trap5 = [
      { clueId: 'east_clear_sky', clueName: '东天明朗无云', proverbId: 8 },
      { clueId: 'merchant_east_rumor', clueName: '货郎误判东虹', proverbId: 8 },
    ];
    assert.equal(Forecast.checkConsistency(l5, trap5, '今日晴').ok, true);
    assert.equal(Forecast.evaluateForecast(l5, { chains: trap5, selectedWeather: '今日晴', selectedAdviceId: 'dry_morning_now' }).stampCount, 0);

    const truth5 = [
      { clueId: 'rainbow_west', clueName: '彩虹在西边', proverbId: 8 },
      { clueId: 'sun_east', clueName: '太阳在东边', proverbId: 8 },
    ];
    assert.equal(Forecast.checkConsistency(l5, truth5, '上午有雨').ok, true);
    assert.equal(Forecast.evaluateForecast(l5, { chains: truth5, selectedWeather: '上午有雨', selectedAdviceId: 'avoid_morning_dry' }).stampCount, 3);
  }

  // 第 6 关：十雾九晴 + 天气日志摘录
  {
    const l6 = levels[6];
    assert.ok(l6.weatherLogClue && l6.weatherLogClue.hotspotId === 'log_recent_rain');
    const truth6 = [
      { clueId: 'heavy_fog', clueName: '满镇大雾', proverbId: 9 },
      { clueId: 'log_recent_rain', clueName: '日志：前几日连雨', proverbId: 9 },
    ];
    assert.equal(Forecast.checkConsistency(l6, truth6, '雾散后转晴').ok, true);
    assert.equal(Forecast.evaluateForecast(l6, { chains: truth6, selectedWeather: '雾散后转晴', selectedAdviceId: 'wait_fog_clear' }).stampCount, 3);
  }

  // 第 7 关：室内础润 + 标记 B（官压撒谎额外扣信誉）
  {
    const l7 = levels[7];
    assert.equal(l7.sceneType, 'indoor');
    const lieChains = [
      { clueId: 'old_rheumatism', clueName: '老寒腿说不疼', proverbId: 12 },
      { clueId: 'official_almanac', clueName: '黄历宜祭祀', proverbId: 12 },
    ];
    assert.equal(Forecast.checkConsistency(l7, lieChains, '明日晴').ok, true);
    const lieRes = Forecast.evaluateForecast(l7, { chains: lieChains, selectedWeather: '明日晴', selectedAdviceId: 'lie_sunny' });
    assert.equal(lieRes.stampCount, 0);
    assert.equal(lieRes.reputationDelta, -30, '第 7 关作伪报晴应叠加 -15 额外惩罚共扣 30 信誉');
    assert.equal(lieRes.flagResult.value, 'lied_for_official');

    const truth7 = [
      { clueId: 'jar_sweating', clueName: '水缸穿裙', proverbId: 10 },
      { clueId: 'pillar_damp', clueName: '柱础返潮', proverbId: 11 },
    ];
    const truthRes7 = Forecast.evaluateForecast(l7, { chains: truth7, selectedWeather: '明日有雨', selectedAdviceId: 'truth_shelter' });
    assert.equal(truthRes7.stampCount, 3);
    assert.equal(truthRes7.flagResult.value, 'told_truth');
  }

  // 第 8 关：月晕夜间场景
  {
    const l8 = levels[8];
    assert.equal(l8.sceneMode, 'night-lantern');
    const truth8 = [
      { clueId: 'moon_halo', clueName: '月晕', proverbId: 13 },
      { clueId: 'long_swell', clueName: '远处海面有涌浪', proverbId: 14 },
    ];
    assert.equal(Forecast.checkConsistency(l8, truth8, '次日中午起大风').ok, true);
    assert.equal(Forecast.evaluateForecast(l8, { chains: truth8, selectedWeather: '次日中午起大风', selectedAdviceId: 'moor_boats' }).stampCount, 3);
  }

  // 第 9 关：分时段预报 + 标记 C 动态 3 链门槛
  {
    const l9 = levels[9];
    assert.equal(l9.splitForecast, true);
    const twoChains = [
      { clueId: 'morning_glow', clueName: '朝霞', proverbId: 15 },
      { clueId: 'cumulus_tower', clueName: '正午积云冲高', proverbId: 15 },
    ];
    // 未触发标记 A=sailed_into_wind 时需 2 条
    assert.equal(Forecast.getEffectiveChainsRequired(l9, { level4_ashui: 'stayed_safe' }), 2);
    assert.equal(Forecast.checkConsistency(l9, twoChains, '上午晴，午后雷阵雨', { level4_ashui: 'stayed_safe' }).ok, true);

    // 触发标记 C（第 4 关阿水遇险）后需 3 条！
    const flagC = { level4_ashui: 'sailed_into_wind' };
    assert.equal(Forecast.getEffectiveChainsRequired(l9, flagC), 3);
    assert.equal(Forecast.checkConsistency(l9, twoChains, '上午晴，午后雷阵雨', flagC).ok, false, '标记 C 生效时 2 条链应被驳回');

    const threeChains = [...twoChains, { clueId: 'muggy_calm', clueName: '闷热无风', proverbId: 15 }];
    assert.equal(Forecast.checkConsistency(l9, threeChains, '上午晴，午后雷阵雨', flagC).ok, true);
    assert.equal(Forecast.evaluateForecast(l9, { chains: threeChains, selectedWeather: '上午晴，午后雷阵雨', selectedAdviceId: 'morning_work_afternoon_shelter' }, flagC).stampCount, 3);
  }

  // 第 10 关：三天速览 + 终极反转 + 三结局说服判定
  {
    const l10 = levels[10];
    assert.equal(l10.timeSlots.length, 3);
    const truth10 = [
      { clueId: 'day1_long_swell', clueName: '长浪', proverbId: 14 },
      { clueId: 'day1_seabirds_inland', clueName: '海鸟', proverbId: 3 },
      { clueId: 'day3_blood_sunset', clueName: '异常晚霞', proverbId: 1 },
    ];
    assert.equal(Forecast.checkConsistency(l10, truth10, '百年大风将至').ok, true);
    const eval10Good = Forecast.evaluateForecast(l10, {
      chains: truth10,
      selectedWeather: '百年大风将至',
      selectedAdviceId: 'evacuate_mountain',
    });
    assert.equal(eval10Good.stampCount, 3);

    // 结局一：全镇平安
    const endAllSafe = Forecast.evaluatePersuasion(
      l10,
      { guisao: 'day1_seabirds_inland', ashui: 'day1_long_swell', zhou: 'day3_master_record' },
      85,
      { level4_ashui: 'stayed_safe', level7_truth: 'told_truth' },
      eval10Good
    );
    assert.equal(endAllSafe.endingId, 'all_safe');

    // 结局二：部分受损
    const endPartial = Forecast.evaluatePersuasion(
      l10,
      { guisao: 'day1_seabirds_inland', ashui: 'day1_long_swell', zhou: 'day1_long_swell' },
      55,
      { level4_ashui: 'stayed_safe', level7_truth: 'told_truth' },
      eval10Good
    );
    assert.equal(endPartial.endingId, 'partial_damage');

    // 结局三：只有少数人相信（预报失误或低信誉且未说服）
    const endFew = Forecast.evaluatePersuasion(
      l10,
      { guisao: 'day3_master_record', ashui: 'day3_master_record', zhou: 'day1_seabirds_inland' },
      25,
      { level4_ashui: 'sailed_into_wind', level7_truth: 'lied_for_official' },
      eval10Good
    );
    assert.equal(endFew.endingId, 'few_believed');
  }
  console.log('✓ 第 5～10 关全机制、标记联动与三结局验证通过');

  console.log('=== 5. 全 10 关 Telemetry 统计校验 ===');
  {
    const saved = new Map();
    const window = {
      localStorage: {
        getItem: (k) => saved.get(k) ?? null,
        setItem: (k, v) => saved.set(k, v),
      },
    };
    vm.runInNewContext(readText('js/telemetry.js'), { window });
    const t = window.GTS.Telemetry;
    for (let id = 1; id <= 10; id++) {
      t.startLevel(id, false);
      t.recordSubmit({ weatherStamp: id !== 4, stampCount: id === 4 ? 1 : 3, selectedAdviceId: 'ok' });
      t.finishLevel();
    }
    const summary = t.getSummaryMetrics(Object.values(levels));
    assert.equal(summary.totalLevels, 10);
    assert.equal(summary.completedCount, 10);
    assert.equal(summary.firstWeatherAccuracy, 90);
    assert.equal(summary.independentLevels, 9);
    assert.equal(summary.perLevel.length, 10);
  }
  console.log('✓ 10 关 Telemetry 统计校验通过');

  console.log('=== 6. 公有领域与定制美术素材、羽化过渡与手记一体化 UI 校验 ===');
  const artFiles = [
    'old-paper.jpg',
    'scroll-landscape.jpg',
    'scroll-mist.jpg',
    'sea-waves.jpg',
    'bamboo-wind.jpg',
    'hall-garden.jpg',
    'scroll-village.jpg',
    'sea-calm.jpg',
    'clouds-mist.jpg',
    'clearing-mist.jpg',
    'rain-ink.jpg',
    'night-moon.jpg',
    'birds-bamboo.jpg',
    'rain-sailboat.jpg',
    'bird-branch.jpg',
    'insects-grass.jpg',
    'scene-town-left.jpg',
    'scene-town-mid.jpg',
    'scene-town-right.jpg',
    'scene-indoor-left.jpg',
    'scene-indoor-right.jpg',
    'closeup-sunset.jpg',
  ];
  const sourcesMd = readText('assets/art/SOURCES.md');
  for (const file of artFiles) {
    const full = path.join(ROOT, 'assets', 'art', file);
    assert.ok(fs.existsSync(full), `美术素材 assets/art/${file} 必须存在`);
    const buf = fs.readFileSync(full);
    assert.ok(buf.length > 10 * 1024 && buf.length < 3 * 1024 * 1024, `${file} 体积应在 10KB~3MB 间`);
    const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    assert.ok(isJpeg || isPng, `${file} 必须是合法 JPEG/PNG 文件头`);
    assert.ok(sourcesMd.includes(file), `SOURCES.md 必须记录 ${file} 的来源与许可协议`);
  }
  assert.ok(!html.includes('<aside class="right-sidebar">'), 'index.html 应移除右侧栏 .right-sidebar 让全景 100% 全宽');
  assert.ok(html.includes('id="btn-dock-journal"') && html.includes('id="journal-tab-proverbs"') && html.includes('id="journal-tab-log"'), 'index.html 必须包含手记入口与谚语谱/天气日志书签');
  const journalIdx = html.indexOf('id="modal-journal"');
  assert.ok(journalIdx !== -1 && html.indexOf('id="proverbs-list"') > journalIdx && html.indexOf('id="weather-log-list"') > journalIdx, '谚语谱与天气日志应融入 #modal-journal 之内');
  assert.ok(css.includes('.old-notebook-spread') && css.includes('.notebook-page') && css.includes('.journal-dock-btn'), 'style.css 必须包含旧笔记与手记入口样式');
  assert.ok(!sceneArt.includes('clip-sea-area') && sceneArt.includes('mask-sea-feather'), 'scene-art.js 应使用羽化海岸遮罩而非硬矩形裁剪');
  for (const usedArt of [
    'scene-town-left.jpg',
    'scene-town-mid.jpg',
    'scene-town-right.jpg',
    'scene-indoor-left.jpg',
    'scene-indoor-right.jpg',
    'closeup-sunset.jpg',
    'sea-waves.jpg',
    'sea-calm.jpg',
    'clouds-mist.jpg',
    'clearing-mist.jpg',
    'rain-ink.jpg',
    'night-moon.jpg',
    'birds-bamboo.jpg',
    'rain-sailboat.jpg',
    'bird-branch.jpg',
    'insects-grass.jpg',
  ]) {
    assert.ok(sceneArt.includes(`assets/art/${usedArt}`), `scene-art.js 必须融合 ${usedArt}`);
  }
  console.log(`✓ ${artFiles.length} 张美术素材、羽化过渡与鲁伯旧笔记一体化 UI 校验通过`);

  console.log('=== 7. 本地静态 HTTP 服务全资源拉取自检 ===');
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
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
    for (const file of artFiles) assetPaths.push(`assets/art/${file}`);
    for (const name of soundCues) assetPaths.push(`assets/sounds/${name}.wav`);
    for (let i = 1; i <= 10; i++) assetPaths.push(`data/levels/level${pad2(i)}.json`);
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

  console.log('\n🎉 《观天司》第二阶段全十关及多结局验证全部通过！');
}

main().catch((err) => {
  console.error('❌ P2 验证失败:', err);
  process.exit(1);
});
