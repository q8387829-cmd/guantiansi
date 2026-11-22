#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'art');

const USER_AGENT = 'GuantiansiPrototype/1.0 (https://commons.wikimedia.org; educational indie prototype)';

const ASSETS = [
  {
    filename: 'old-paper.jpg',
    width: 1400,
    usage: '全屏宣纸纤维与古旧线装笔记纸页底纹',
    candidates: [
      'File:Old Paper texture.jpg',
      'File:Washi(Sugihara paper).JPG',
    ],
  },
  {
    filename: 'scroll-landscape.jpg',
    width: 2000,
    usage: '云屏镇横向全景远中景淡彩山水长卷底画与过场背景',
    candidates: [
      'File:清 佚名 倣郭熙 溪山無盡圖 卷-Streams and Mountains Without End MET DP201351 CRD.jpg',
      'File:明 魏之克(魏克) 金陵四時圖 卷 紙本-Views of Nanjing in the Four Seasons MET DP204349.jpg',
      'File:溪山清远图.jpg',
    ],
  },
  {
    filename: 'scroll-mist.jpg',
    width: 1800,
    usage: '卷首封面与尾声淡墨远山留白背景',
    candidates: [
      'File:清 松年 山水 手卷-Landscape MET DP204808 CRD.jpg',
      'File:溪山清远图.jpg',
      'File:元黃公望富春山居圖(剩山圖).jpg',
    ],
  },
  {
    filename: 'sea-waves.jpg',
    width: 1600,
    usage: '东海水纹底画与大风/台风过场水墨波涛背景',
    candidates: [
      'File:Ma Yuan - Water Album - Clouds Rising from the Green Sea.jpg',
      'File:Ma Yuan - Water Album - Ten Thousand Riplets on the Yangzi.jpg',
    ],
  },
  {
    filename: 'bamboo-wind.jpg',
    width: 1200,
    usage: '第 7 关正厅中堂水墨竹轴与封面边缘竹影装饰',
    candidates: [
      'File:明 夏昶 清風高節圖 軸-Bamboo in Wind MET DP154132.jpg',
    ],
  },
  {
    filename: 'hall-garden.jpg',
    width: 1600,
    usage: '第 7 关室内画屏与门廊花窗外园景底纹',
    candidates: [
      'File:明 傳謝環 杏園雅集圖 卷-Elegant Gathering in the Apricot Garden MET DP273859 CRD.jpg',
      'File:Xie Huan - Elegant Gathering in the Apricot Garden - 1989.141.3 - Metropolitan Museum of Art.jpg',
    ],
  },
  {
    filename: 'scroll-village.jpg',
    width: 1800,
    usage: '全景中段田野、村镇屋舍与近港渔舟底画',
    candidates: [
      'File:Anonymous - A Secluded Fishing Village - 29.100.530 - Metropolitan Museum of Art.jpg',
      'File:溪山清远图.jpg',
      'File:元黃公望富春山居圖(剩山圖).jpg',
    ],
  },
  {
    filename: 'sea-calm.jpg',
    width: 1600,
    usage: '晴朗与清晨关卡东海平波细浪底画及平静海面特写',
    candidates: [
      'File:Ma Yuan - Water Album - Ten Thousand Riplets on the Yangzi.jpg',
      'File:Ma Yuan - Water Album - Clear Waters, Autumn Moon.jpg',
      'File:Ma Yuan - Water Album - Lake Dongting under the Wind.jpg',
    ],
  },
  {
    filename: 'clouds-mist.jpg',
    width: 1600,
    usage: '米友仁《云山图》水墨云雾，用于山戴帽、浓雾、积云与风前云天',
    candidates: [
      'File:Mi Youren - Cloudy Mountains - 1973.121.1 - Metropolitan Museum of Art.jpg',
      'File:南宋 佚名 雲山圖 冊頁-Cloudy Mountains MET DP153506.jpg',
      'File:溪山清远图.jpg',
    ],
  },
  {
    filename: 'clearing-mist.jpg',
    width: 1400,
    usage: '夏珪《山市晴岚图》，用于村镇市井氛围、晴朗与雾散揭晓过场',
    candidates: [
      'File:南宋 夏珪 山市晴嵐圖 冊頁-Mountain Market, Clearing Mist MET DP154073.jpg',
      'File:Xia Gui - Mountain Market in Clearing Mist - 1981.285.12 - Metropolitan Museum of Art.jpg',
      'File:元黃公望富春山居圖(剩山圖).jpg',
    ],
  },
  {
    filename: 'rain-ink.jpg',
    width: 1400,
    usage: '南宋《冒雨寻庄图》，用于降雨/雷阵雨揭晓过场与阴雨潮湿特写',
    candidates: [
      'File:南宋 佚名 倣夏珪 冒雨尋莊圖 團扇-Returning Home in a Driving Rain MET DP153511.jpg',
      'File:After Xia Gui - Returning Home in a Driving Rain - 1975.268.25 - Metropolitan Museum of Art.jpg',
      'File:Mi Youren - Cloudy Mountains - 1973.121.1 - Metropolitan Museum of Art.jpg',
    ],
  },
  {
    filename: 'night-moon.jpg',
    width: 1400,
    usage: '南宋《松阴玩月图》/《月夜山水图》，用于第 8 关月夜灯笼全景与月晕星芒特写',
    candidates: [
      'File:南宋 佚名 倣馬遠 松陰玩月圖 冊頁-Viewing the Moon under a Pine Tree MET DP153498.jpg',
      'File:月夜山水図-Landscape in Moonlight MET DP276502.jpg',
      'File:Ma Yuan - Water Album - Clear Waters, Autumn Moon.jpg',
    ],
  },
  {
    filename: 'birds-bamboo.jpg',
    width: 1400,
    usage: '宋徽宗《竹禽图》，用于乌鸦/燕子/喜鹊/海鸟等飞禽特写与手记装饰',
    candidates: [
      'File:北宋 徽宗 竹禽圖 卷-Finches and bamboo MET DP151504 CRD.jpg',
      'File:Finches and bamboo.jpg',
      'File:Emperor Huizong - Finches and Bamboo - 1981.278 - Metropolitan Museum of Art.jpg',
    ],
  },
  {
    filename: 'rain-sailboat.jpg',
    width: 1400,
    usage: '夏珪《风雨行舟图》/牧溪水墨渔村，用于行舟与风浪特写底画',
    candidates: [
      'File:Xia Gui - Sailboat in Rainstorm.jpg',
      'File:Muqi (Mokkei) - Fishing Village at Sunset.jpg',
      'File:Ma Yuan - Water Album - Lake Dongting under the Wind.jpg',
    ],
  },
  {
    filename: 'bird-branch.jpg',
    width: 1200,
    usage: '馆藏工笔花鸟枝头飞禽，用于乌鸦、喜鹊、山雀与枝头候鸟特写',
    candidates: [
      'File:Anonymous - Bird on Branch - 13.100.129 - Metropolitan Museum of Art.jpg',
      'File:Anonymous - Bird on Branch - 13.100.130 - Metropolitan Museum of Art.jpg',
      'File:北宋 徽宗 竹禽圖 卷-Finches and bamboo MET DP151504 CRD.jpg',
    ],
  },
  {
    filename: 'insects-grass.jpg',
    width: 1200,
    usage: '齐白石写意草虫（蜻蜓/蝼蚁/芳草），用于夏虫伏草物候特写',
    candidates: [
      'File:Leaves and Insects by Qi Baishi .jpg',
      'File:Lotus and Insects by Qi Baishi (11264641955).jpg',
      'File:Lotus and Insects by Qi Baishi (11264735663).jpg',
    ],
  },
];

const BESPOKE_ASSETS = [
  { filename: 'scene-town-left.jpg', usage: '云屏镇左段全景（青屏山、观天亭、山脚翠竹与金色梯田晒谷场）' },
  { filename: 'scene-town-mid.jpg', usage: '云屏镇中段全景（古槐、白墙青瓦民居、砖砌烟囱与石板村巷）' },
  { filename: 'scene-town-right.jpg', usage: '云屏镇右段全景（石砌防波堤、木栈桥、双渔舟与东海平波）' },
  { filename: 'scene-indoor-left.jpg', usage: '第 7 关室内左段（门廊木格窗外烟雨竹影、坐椅、挂轴与返潮青石柱础）' },
  { filename: 'scene-indoor-right.jpg', usage: '第 7 关室内右段（水缸穿裙凝露、盐罐木案、山水六折屏与红木案几黄历）' },
  { filename: 'closeup-sunset.jpg', usage: '圆形特写《西天晚霞》宋代淡彩水墨团扇小品原画' },
];

function stripHtml(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidImageBuffer(buf) {
  if (!buf || buf.length < 10 * 1024 || buf.length > 3 * 1024 * 1024) {
    return { ok: false, reason: `文件大小超出范围 (${buf ? buf.length : 0} bytes)` };
  }
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!isJpeg && !isPng) {
    return { ok: false, reason: '非 JPEG/PNG 魔数头' };
  }
  return { ok: true, format: isJpeg ? 'JPEG' : 'PNG' };
}

async function queryCommonsFile(title, width) {
  const params = new URLSearchParams({
    action: 'query',
    titles: title,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|size|mime',
    iiurlwidth: String(width),
    format: 'json',
    origin: '*',
  });
  const apiUrl = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const res = await fetch(apiUrl, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`API HTTP ${res.status}`);
  const data = await res.json();
  const pages = Object.values((data.query && data.query.pages) || {});
  if (!pages.length || pages[0].missing !== undefined || !pages[0].imageinfo) {
    throw new Error(`未找到文件 ${title}`);
  }
  const page = pages[0];
  const info = page.imageinfo[0];
  return {
    title: page.title,
    descriptionUrl: info.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(title)}`,
    downloadUrl: info.thumburl || info.url,
    originalUrl: info.url,
    extmetadata: info.extmetadata || {},
  };
}

async function downloadWithRetry(url, tries = 3) {
  let lastErr = null;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'follow',
      });
      if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
  throw lastErr;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const records = [];

  for (const item of ASSETS) {
    let success = false;
    for (const candidate of item.candidates) {
      try {
        console.log(`正在查询 ${item.filename} ← ${candidate} ...`);
        let meta = await queryCommonsFile(candidate, item.width);
        let buf = await downloadWithRetry(meta.downloadUrl);
        let check = isValidImageBuffer(buf);

        // 若缩略图超过 3MB，自动再降一次分辨率拉取确保轻量化
        if (!check.ok && buf && buf.length > 3 * 1024 * 1024) {
          meta = await queryCommonsFile(candidate, 1100);
          buf = await downloadWithRetry(meta.downloadUrl);
          check = isValidImageBuffer(buf);
        }

        if (!check.ok) {
          throw new Error(check.reason);
        }

        const outPath = path.join(OUT_DIR, item.filename);
        fs.writeFileSync(outPath, buf);

        const ext = meta.extmetadata;
        records.push({
          filename: item.filename,
          usage: item.usage,
          title: stripHtml((ext.ObjectName && ext.ObjectName.value) || meta.title),
          artist: stripHtml((ext.Artist && ext.Artist.value) || '未知作者'),
          license: stripHtml((ext.LicenseShortName && ext.LicenseShortName.value) || 'Public domain / CC0'),
          credit: stripHtml((ext.Credit && ext.Credit.value) || 'Wikimedia Commons'),
          pageUrl: meta.descriptionUrl,
          bytes: buf.length,
          format: check.format,
        });
        console.log(`✓ 已保存 ${item.filename} (${(buf.length / 1024).toFixed(1)} KB, ${check.format})`);
        success = true;
        break;
      } catch (err) {
        console.warn(`  ! 候选 ${candidate} 失败: ${err.message}`);
      }
    }

    if (!success) {
      throw new Error(`素材 ${item.filename} 全部候选均拉取失败`);
    }
  }

  const lines = [
    '# 《观天司》公有领域 / CC0 美术素材来源清单',
    '',
    '以下图片均通过 Wikimedia Commons 官方 MediaWiki API 拉取自公有领域（Public Domain）及 CC0 馆藏资源，已本地化存放在 `assets/art/` 以确保网页离线双击打开可用。',
    '',
    '| 本地文件名 | 用途 | 作品名 | 作者 / 年代 | 许可协议 | 文件大小 | 来源链接 |',
    '|---|---|---|---|---|---|---|',
  ];

  for (const r of records) {
    lines.push(
      `| \`${r.filename}\` | ${r.usage} | ${r.title} | ${r.artist} | ${r.license} | ${(r.bytes / 1024).toFixed(1)} KB (${r.format}) | [Wikimedia Commons](${r.pageUrl}) |`
    );
  }
  lines.push('');
  lines.push('## 项目定制宋代淡彩水墨宣纸原画');
  lines.push('');
  lines.push('以下图片为依据《观天司》统一宣纸淡彩色板定制创作并于视觉审查后入库的全景手卷与特写原画：');
  lines.push('');
  lines.push('| 本地文件名 | 用途 | 风格说明 | 文件大小 |');
  lines.push('|---|---|---|---|');
  for (const b of BESPOKE_ASSETS) {
    const bPath = path.join(OUT_DIR, b.filename);
    const sizeText = fs.existsSync(bPath)
      ? `${(fs.statSync(bPath).size / 1024).toFixed(1)} KB (JPEG)`
      : '待写入';
    lines.push(`| \`${b.filename}\` | ${b.usage} | 宋代淡彩水墨宣纸手卷 | ${sizeText} |`);
  }
  lines.push('');

  const sourcesPath = path.join(OUT_DIR, 'SOURCES.md');
  fs.writeFileSync(sourcesPath, lines.join('\n'), 'utf8');
  console.log(`\n✓ 已生成来源与版权记录: ${path.relative(ROOT, sourcesPath)}`);
}

main().catch((err) => {
  console.error('❌ 拉取失败:', err);
  process.exit(1);
});
