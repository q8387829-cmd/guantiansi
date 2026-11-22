import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import Forecast from '../js/forecast.js';

function level(id) {
  const file = '../data/levels/level' + String(id).padStart(2, '0') + '.json';
  return JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
}

function chain(clueId, proverbId) {
  return { clueId, proverbId };
}

const saltTwice = [chain('salt_clumped', 10), chain('salt_clumped', 11)];
const rainEvidence = [chain('jar_sweating', 10), chain('pillar_damp', 11)];
const courtEvidence = [chain('old_rheumatism', 12), chain('official_almanac', 12)];
const ninthForecast = '上午晴，午后雷阵雨';
const trusted = { level4_ashui: 'stayed_safe' };
const distrustful = { level4_ashui: 'sailed_into_wind' };

test('第七关同一罐盐配两条谚语仍是孤证，补上独立物证才可盖印', () => {
  const seventh = level(7);
  assert.equal(Forecast.checkConsistency(seventh, saltTwice, '明日有雨').ok, false);
  assert.equal(Forecast.checkConsistency(seventh, [...saltTwice, rainEvidence[0]], '明日有雨').ok, true);
});

test('同一现场物证两次引用不能重复挣得凭据印', () => {
  const score = Forecast.evaluateForecast(level(7), {
    chains: saltTwice, selectedWeather: '明日有雨', selectedAdviceId: 'truth_shelter',
  });
  assert.equal(score.evidenceStamp, false);
});

test('第九关的朝霞只算一处，阿水遇险后必须补足第三处独立迹象', () => {
  const ninth = level(9);
  const twoClues = [chain('morning_glow', 15), chain('morning_glow', 1), chain('muggy_calm', 15)];
  const threeClues = [...twoClues, chain('cumulus_tower', 15)];
  assert.equal(Forecast.checkConsistency(ninth, twoClues, ninthForecast, trusted).ok, true);
  assert.equal(Forecast.checkConsistency(ninth, twoClues, ninthForecast, distrustful).ok, false);
  assert.equal(Forecast.checkConsistency(ninth, threeClues, ninthForecast, distrustful).ok, true);
  assert.equal(Forecast.checkConsistency(ninth, threeClues, '上午晴，午后晴', distrustful).ok, false);
});

test('天候印的揭晓时间跟随当天、次日和明夜的预报', () => {
  for (const [id, period] of [[3, '今日'], [8, '次日'], [10, '明夜'], [1, '明日']]) {
    const current = level(id);
    const result = Forecast.evaluateForecast(current, { selectedWeather: current.answer.weather });
    assert.ok(result.reasons.weather.includes(period), '第 ' + id + ' 关应说明' + period + '实况');
  }
});

for (const [id, weather, advice, chains] of [
  [3, '今日晴', 'sail_near', [chain('cloud_waist', 5)]],
  [4, '大风有雨', 'dry_no_sail', [chain('clouds_thickening', 6), chain('whitecaps', 6)]],
  [5, '今日晴', 'avoid_morning_dry', [chain('east_clear_sky', 8), chain('merchant_east_rumor', 8)]],
  [6, '久晴转阴', 'wait_fog_clear', [chain('heavy_fog', 9), chain('fog_dull_rumor', 9)]],
  [8, '次日晴朗无风', 'moor_boats', [chain('harbor_still_flag', 2), chain('fireflies_field', 2)]],
  [9, '上午晴，午后晴', 'morning_work_afternoon_shelter', [chain('noon_sun_blazing', 1), chain('magpie_chatter', 2)]],
]) {
  test('第 ' + id + ' 关误报但嘱咐合宜时，揭晓交代乡亲依嘱行事', () => {
    const current = level(id);
    assert.equal(Forecast.checkConsistency(current, chains, weather).ok, true);
    const result = Forecast.evaluateForecast(current, { chains, selectedWeather: weather, selectedAdviceId: advice });
    assert.equal(result.weatherStamp, false);
    assert.equal(result.adviceStamp, true);
    assert.equal(result.outcomeKey, 'weatherWrongAdviceCorrect');
    assert.ok(current.reveal.reactions[result.outcomeKey], '关卡须有对应的乡亲反应');
  });
}

for (const [id, weather, chains, advice, reaction] of [
  [6, '久晴转阴', [chain('heavy_fog', 9), chain('fog_dull_rumor', 9)], 'sail_in_fog', 'sailedInFog'],
  [6, '雾散后转晴', [chain('heavy_fog', 9), chain('log_recent_rain', 9)], 'no_dry_all_day', 'lostDryingTime'],
  [9, '上午晴，午后晴', [chain('noon_sun_blazing', 1), chain('magpie_chatter', 2)], 'morning_halt_all', 'harborClosedAllDay'],
]) {
  test('具体行动也决定乡亲的遭遇：' + advice, () => {
    const current = level(id);
    assert.equal(Forecast.checkConsistency(current, chains, weather).ok, true);
    const result = Forecast.evaluateForecast(current, { chains, selectedWeather: weather, selectedAdviceId: advice });
    assert.equal(result.outcomeKey, reaction);
    assert.ok(current.reveal.reactions[result.outcomeKey]);
  });
}

test('第七关一张榜上的报晴或报雨嘱咐必须对应榜上天气，折中嘱咐仍可单独选择', () => {
  const seventh = level(7);
  assert.equal(Forecast.checkConsistency(seventh, courtEvidence, '明日晴', {}, 'truth_shelter').ok, false);
  assert.equal(Forecast.checkConsistency(seventh, rainEvidence, '明日有雨', {}, 'lie_sunny').ok, false);
  assert.equal(Forecast.checkConsistency(seventh, courtEvidence, '明日晴', {}, 'lie_sunny').ok, true);
  assert.equal(Forecast.checkConsistency(seventh, rainEvidence, '明日有雨', {}, 'truth_shelter').ok, true);
  for (const [chains, weather] of [[courtEvidence, '明日晴'], [rainEvidence, '明日有雨']]) {
    assert.equal(Forecast.checkConsistency(seventh, chains, weather, {}, 'delay_half').ok, true);
  }
});

test('第七关张榜报晴后选择折中嘱咐也不能留下据实报雨的标记', () => {
  const result = Forecast.evaluateForecast(level(7), {
    chains: courtEvidence, selectedWeather: '明日晴', selectedAdviceId: 'delay_half',
  });
  assert.equal(result.flagResult.value, 'lied_for_official');
  assert.equal(result.reputationDelta, -30);
});

test('提交前的推理链只呈现线索与推论，误用的谚语也保留悬念', () => {
  for (let id = 1; id <= 10; id++) {
    const current = level(id);
    const presented = Forecast.getActiveChains(current, current.logicalPairs);
    for (const item of presented) {
      assert.doesNotMatch(item.deductionLabel, /陷阱|误判|误信|误认|错认|（误）|作伪/);
    }
  }
});

test('终章仍能用三处迹象误报晴天，也能对照海浪和旧案识破血红晚霞', () => {
  const finale = level(10);
  const glow = chain('day3_blood_sunset', 1);
  const sunny = [glow, chain('day3_villagers_cheer', 1), chain('day1_calm_town', 2)];
  const storm = [glow, chain('day1_long_swell', 14), chain('day3_master_record', 14)];
  assert.equal(Forecast.checkConsistency(finale, sunny, '明日大晴').ok, true);
  assert.equal(Forecast.evaluateForecast(finale, {
    chains: sunny, selectedWeather: '明日大晴', selectedAdviceId: 'normal_dry_sail',
  }).stampCount, 0);
  assert.equal(Forecast.checkConsistency(finale, storm, '百年大风将至').ok, true);
  assert.equal(Forecast.evaluateForecast(finale, {
    chains: storm, selectedWeather: '百年大风将至', selectedAdviceId: 'evacuate_mountain',
  }).stampCount, 3);
});

test('未发有效撤离预警时，尾声不把三位乡亲都计作接受撤离', () => {
  const choices = { guisao: 'day1_seabirds_inland', ashui: 'day1_long_swell', zhou: 'day3_master_record' };
  for (const [weatherStamp, adviceStamp] of [[true, false], [false, true], [false, false]]) {
    const ending = Forecast.evaluatePersuasion(level(10), choices, 90, {}, { weatherStamp, adviceStamp });
    assert.equal(ending.endingId, 'few_believed');
    assert.equal(ending.persuadedCount, 0);
    assert.ok(ending.details.every(v => !v.convinced));
  }
});

test('高信誉下两名乡亲能带领全镇撤离，未受说服的人不会被写成领头人', () => {
  const choices = { guisao: 'day1_seabirds_inland', ashui: 'day1_long_swell', zhou: 'day1_long_swell' };
  const ending = Forecast.evaluatePersuasion(level(10), choices, 85, {}, { weatherStamp: true, adviceStamp: true });
  assert.equal(ending.endingId, 'all_safe');
  assert.equal(ending.persuadedCount, 2);
  assert.ok(!ending.storyText.includes('周县丞'));
});
