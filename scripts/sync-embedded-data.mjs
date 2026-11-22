#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const proverbsPath = path.join(ROOT, 'data', 'proverbs.json');
const proverbs = JSON.parse(fs.readFileSync(proverbsPath, 'utf8'));

const levelsDir = path.join(ROOT, 'data', 'levels');
const levelFiles = fs
  .readdirSync(levelsDir)
  .filter((name) => /^level\d+\.json$/i.test(name))
  .sort();

const levels = {};
for (const file of levelFiles) {
  const levelData = JSON.parse(fs.readFileSync(path.join(levelsDir, file), 'utf8'));
  levels[String(levelData.id)] = levelData;
}

const payload = {
  proverbs,
  levels,
};

const banner = `// 此文件由 scripts/sync-embedded-data.mjs 自动生成，请勿直接手工修改。
// 用于在双击打开 index.html（file:// 协议）时提供与 data/*.json 完全一致的离线数据。
window.GTS_EMBEDDED_DATA = ${JSON.stringify(payload, null, 2)};
`;

const outPath = path.join(ROOT, 'data', 'embedded-data.js');
fs.writeFileSync(outPath, banner, 'utf8');
console.log(
  `[sync-embedded-data] 已同步 ${proverbs.length} 条谚语与 ${Object.keys(levels).length} 个关卡至 ${path.relative(ROOT, outPath)}`
);
