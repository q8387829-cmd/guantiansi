// 开发回归使用 Playwright 和本机 Chrome，可通过 NODE_PATH 和 CHROME_PATH 指定。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { before, after, test } from 'node:test';

const { chromium } = createRequire(import.meta.url)('playwright');
const entry = new URL('../index.html', import.meta.url).href;
const saveKey = 'guantiansi_p2_save_v1';
const levels = Array.from({length: 10}, (_, i) => {
  const number = String(i + 1).padStart(2, '0');
  return JSON.parse(readFileSync(new URL('../data/levels/level' + number + '.json', import.meta.url), 'utf8'));
});
const routes = [
  [['west_glow', 1]],
  [['swallow', 3], ['ants', 4]],
  [['cloud_cap', 5]],
  [['clouds_thickening', 6], ['whitecaps', 6]],
  [['rainbow_west', 8], ['sun_east', 8]],
  [['heavy_fog', 9], ['log_recent_rain', 9]],
  [['jar_sweating', 10], ['pillar_damp', 11]],
  [['moon_halo', 13], ['long_swell', 14]],
  [['morning_glow', 15], ['cumulus_tower', 15]],
  [['day1_long_swell', 14], ['day1_seabirds_inland', 3], ['day3_master_record', 14]],
];

let browser;
before(async () => {
  const options = process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'};
  browser = await chromium.launch({...options, headless: true});
});
after(async () => { await browser?.close(); });

async function openGame(t) {
  const context = await browser.newContext({offline: true, viewport: {width: 1360, height: 820}});
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  t.after(async () => { await context.close(); assert.deepEqual(errors, []); });
  return openTab(context);
}

async function openTab(context) {
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(entry);
  await page.locator('.level-select-card').last().waitFor();
  return page;
}

const press = (page, id) => page.locator('#' + id).click();
const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey);
const readReport = page => page.evaluate(() => JSON.parse(window.GTS.Telemetry.exportJson()));

async function begin(page, id) {
  await page.locator('.level-select-card').nth(id - 1).click();
  if (await page.locator('#modal-prologue').isVisible()) await press(page, 'btn-prologue-skip');
  await press(page, 'btn-intro-skip');
}

async function gather(page, level, pairs, pairClues = true) {
  let slot = level.timeSlots[0].id;
  for (const [id, proverb] of pairs) {
    const clue = level.hotspots.find(h => h.id === id);
    if (clue.timeSlot && clue.timeSlot !== slot) {
      if (level.timeSlots.length === 2) await press(page, 'btn-time-toggle');
      else await page.locator('#time-slot-tabs button').nth(level.timeSlots.findIndex(s => s.id === clue.timeSlot)).click();
      slot = clue.timeSlot;
    }
    if (id === level.weatherLogClue?.hotspotId) {
      await press(page, 'btn-dock-journal');
      await press(page, 'journal-tab-log');
      await press(page, 'btn-weather-log-extract');
      await press(page, 'journal-tab-proverbs');
    } else {
      await page.getByRole('button', {name: clue.zone, exact: true}).click();
      const hotspot = page.locator('[data-hotspot-id="' + id + '"]');
      await hotspot.focus();
      await hotspot.press('Enter');
      await press(page, 'btn-closeup-collect');
      if (!pairClues) continue;
      await press(page, 'btn-dock-journal');
    }
    if (pairClues) await page.locator('#proverbs-list [data-proverb-id="' + proverb + '"]').click();
    await press(page, 'btn-close-journal');
  }
}

async function prepareReport(page, level) {
  await gather(page, level, routes[level.id - 1]);
  await page.locator('#forecast-weather').selectOption(level.answer.weatherMorning || level.answer.weather);
  if (level.splitForecast) await page.locator('#forecast-weather-afternoon').selectOption(level.answer.weatherAfternoon);
  await page.locator('#forecast-advice').selectOption(level.answer.adviceId);
}

async function present(page, choices) {
  for (const [id, clue] of Object.entries(choices)) {
    await page.locator('[data-villager-id="' + id + '"]').selectOption(clue);
  }
  await press(page, 'btn-persuade-submit');
  await page.locator('#modal-reveal').waitFor();
}

test('依次完成十关，刷新终章继续说服，重玩不改写首通', async t => {
  const page = await openGame(t);
  await begin(page, 1);
  for (const level of levels) {
    await prepareReport(page, level);
    await press(page, 'btn-seal-submit');
    if (level.persuasion) {
      await page.locator('#modal-persuade').waitFor();
      const sealed = await readSave(page);
      await page.reload();
      await page.getByRole('button', {name: '继续终章说服', exact: true}).click();
      await page.locator('#modal-persuade').waitFor();
      assert.equal(await page.locator('#btn-seal-submit').isDisabled(), true);
      const choices = await page.locator('[data-villager-id="guisao"] option').evaluateAll(opts => opts.map(o => o.value));
      assert.ok(choices.includes('day1_seabirds_inland'));
      assert.ok(!choices.includes('day3_blood_sunset'));
      await present(page, Object.fromEntries(level.persuasion.villagers.map(v => [v.id, v.preferredClueId])));
      assert.equal((await readSave(page)).reputationScore, sealed.reputationScore);
    }
    await page.locator('#modal-reveal').waitFor();
    assert.equal((await readSave(page)).firstPlay[level.id].stampCount, 3);
    await press(page, 'btn-reveal-to-review');
    await press(page, 'btn-review-next');
    if (!level.persuasion) await press(page, 'btn-intro-skip');
  }
  await page.locator('#modal-epilogue').waitFor();
  await page.goto(entry + '?debug=1');
  await press(page, 'btn-title-epilogue');
  await press(page, 'btn-epilogue-telemetry');
  assert.match(await page.locator('#telemetry-p1-summary').innerText(), /恭喜完成/);
  assert.equal((await readReport(page)).allRuns.length, 10);
  await press(page, 'btn-close-telemetry');
  await press(page, 'btn-epilogue-title');
  const first = await readSave(page);
  assert.equal(first.ending.endingId, 'all_safe');
  await begin(page, 10);
  await prepareReport(page, levels[9]);
  await press(page, 'btn-seal-submit');
  await present(page, {guisao: 'no-evidence', ashui: 'no-evidence', zhou: 'no-evidence'});
  assert.match(await page.locator('#reveal-reaction').textContent(), /只有少数/);
  assert.deepEqual((await readSave(page)).ending, first.ending);
  assert.deepEqual((await readSave(page)).firstPlay, first.firstPlay);
  assert.equal((await readReport(page)).allRuns.length, 11);
});

test('旧版终章缺失证据清单时保留预报并允许重新取证', async t => {
  const page = await openGame(t);
  const first = {selectedWeather: levels[9].answer.weather, selectedAdviceId: levels[9].answer.adviceId,
    stampCount: 3, evidenceStamp: true, weatherStamp: true, adviceStamp: true};
  await page.evaluate(([key, record]) => localStorage.setItem(key, JSON.stringify(record)),
    [saveKey, {firstPlay: {10: first}, reputationScore: 65}]);
  await page.reload();
  await page.getByRole('button', {name: '继续终章说服', exact: true}).click();
  await page.locator('#btn-resume-persuasion').waitFor();
  assert.equal(await page.locator('#forecast-weather').isDisabled(), true);
  await gather(page, levels[9], [['day1_long_swell', 14]], false);
  await press(page, 'btn-resume-persuasion');
  await present(page, {guisao: 'no-evidence', ashui: 'day1_long_swell', zhou: 'no-evidence'});
  const save = await readSave(page);
  assert.equal(save.ending.endingId, 'partial_damage');
  assert.deepEqual(save.firstPlay[10], first);
  assert.equal(save.reputationScore, 65);
});

test('两个标签页同时盖印只计一次首通，并保留各自试玩记录', async t => {
  const one = await openGame(t);
  const two = await openTab(one.context());
  await Promise.all([one, two].map(async page => {
    await begin(page, 1);
    await prepareReport(page, levels[0]);
  }));
  await Promise.all([one, two].map(async page => {
    await press(page, 'btn-seal-submit');
    await page.locator('#modal-reveal').waitFor();
  }));
  assert.equal((await readSave(one)).reputationScore, 65);
  const report = await readReport(one);
  assert.equal(report.allRuns.length, 2);
  assert.equal(report.allRuns.filter(run => !run.isReplay).length, 1);
  assert.equal(Object.keys(report.firstRuns).length, 1);
});

test('从未提交的预报回到卷首后，手记不带出上一关草稿', async t => {
  const page = await openGame(t);
  await begin(page, 1);
  await prepareReport(page, levels[0]);
  await press(page, 'btn-back-title');
  await press(page, 'btn-title-journal');
  await press(page, 'journal-tab-proverbs');
  assert.equal(await page.locator('#journal-chains-preview .chain-chip').count(), 0);
  assert.equal(await page.locator('.journal-clue-entry').count(), 0);
});
