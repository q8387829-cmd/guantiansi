# 观天司

《观天司》是一款以云屏镇为舞台的中文天气推理游戏。观察天象和物候，将线索与谚语配对，再为乡亲填写天气预报和行动嘱咐。全篇包含序章、十关、终章和三种结局。

## 开始游玩

1. 下载 `guantiansi-*.zip` 并完整解压。[GitHub Releases](https://github.com/q8387829-cmd/guantiansi/releases/latest)
2. 用桌面浏览器打开解压目录 `guantiansi` 内的 `index.html`，在卷首选择关卡。

图片、字体和音效都随包提供，可以离线游玩。进度和音效设置保存在当前浏览器中。

## 开发验证

关卡数据位于 `data/levels/`。编辑关卡或谚语数据后，在项目目录运行 `node scripts/sync-embedded-data.mjs` 更新离线数据。

```sh
node scripts/verify-p1.mjs
node scripts/verify-p2.mjs
node --test scripts/verify-forecast-regressions.mjs
```

浏览器通关回归需要本机 Chrome 和可被 Node.js 解析的 Playwright。运行 `node --test scripts/verify-campaign.mjs`。

## 素材

美术来源和字体许可证随包保留。[美术来源](assets/art/SOURCES.md) · [字体许可证](assets/fonts/OFL.txt)
