(function (global) {
  'use strict';

  var GTS = (global.GTS = global.GTS || {});

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderDefs() {
    return [
      '<defs>',
      '  <filter id="watercolor-edge" x="-15%" y="-15%" width="130%" height="130%">',
      '    <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="noise"/>',
      '    <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G"/>',
      '  </filter>',
      '  <filter id="soft-wash" x="-25%" y="-25%" width="150%" height="150%">',
      '    <feGaussianBlur stdDeviation="6"/>',
      '  </filter>',
      '  <filter id="feather-md" x="-25%" y="-25%" width="150%" height="150%">',
      '    <feGaussianBlur stdDeviation="14"/>',
      '  </filter>',
      '  <filter id="feather-xl" x="-30%" y="-30%" width="160%" height="160%">',
      '    <feGaussianBlur stdDeviation="28"/>',
      '  </filter>',
      '  <filter id="smoke-soft-blur" filterUnits="userSpaceOnUse" x="1200" y="140" width="150" height="240">',
      '    <feGaussianBlur stdDeviation="5.5"/>',
      '  </filter>',
      '',
      '  <!-- 全景三段手卷无缝融合渐变遮罩（仅保留统一宣纸天色与自然山水过渡） -->',
      '  <linearGradient id="grad-town-left-fade" x1="0" y1="0" x2="1" y2="0">',
      '    <stop offset="0%" stop-color="#FFFFFF"/>',
      '    <stop offset="35%" stop-color="#FFFFFF"/>',
      '    <stop offset="47%" stop-color="#000000"/>',
      '    <stop offset="100%" stop-color="#000000"/>',
      '  </linearGradient>',
      '  <linearGradient id="grad-town-mid-fade" x1="0" y1="0" x2="1" y2="0">',
      '    <stop offset="0%" stop-color="#000000"/>',
      '    <stop offset="28%" stop-color="#000000"/>',
      '    <stop offset="36%" stop-color="#FFFFFF"/>',
      '    <stop offset="65%" stop-color="#FFFFFF"/>',
      '    <stop offset="73%" stop-color="#000000"/>',
      '    <stop offset="100%" stop-color="#000000"/>',
      '  </linearGradient>',
      '  <linearGradient id="grad-town-right-fade" x1="0" y1="0" x2="1" y2="0">',
      '    <stop offset="0%" stop-color="#000000"/>',
      '    <stop offset="56%" stop-color="#000000"/>',
      '    <stop offset="65%" stop-color="#FFFFFF"/>',
      '    <stop offset="100%" stop-color="#FFFFFF"/>',
      '  </linearGradient>',
      '  <linearGradient id="grad-scroll-soft-v" x1="0" y1="0" x2="0" y2="1">',
      '    <stop offset="0%" stop-color="#000000"/>',
      '    <stop offset="16%" stop-color="#FFFFFF"/>',
      '    <stop offset="82%" stop-color="#FFFFFF"/>',
      '    <stop offset="100%" stop-color="#000000"/>',
      '  </linearGradient>',
      '',
      '  <mask id="mask-town-left">',
      '    <rect x="0" y="0" width="2400" height="720" fill="url(#grad-town-left-fade)"/>',
      '  </mask>',
      '  <mask id="mask-town-mid">',
      '    <rect x="0" y="0" width="2400" height="720" fill="url(#grad-town-mid-fade)"/>',
      '  </mask>',
      '  <mask id="mask-town-right">',
      '    <rect x="0" y="0" width="2400" height="720" fill="url(#grad-town-right-fade)"/>',
      '  </mask>',
      '  <mask id="mask-scroll-v">',
      '    <rect x="0" y="0" width="2400" height="720" fill="url(#grad-scroll-soft-v)"/>',
      '  </mask>',
      '  <mask id="mask-sea-feather">',
      '    <rect x="0" y="0" width="2400" height="720" fill="#000000"/>',
      '    <path d="M1500,760 C1585,610 1630,495 1710,446 C1880,425 2140,422 2480,426 L2480,760 Z" fill="#FFFFFF" filter="url(#feather-xl)"/>',
      '  </mask>',
      '',
      '  <!-- 色调、朝夕晚霞与夜色渐变 -->',
      '  <linearGradient id="sky-grad-base" x1="0" y1="0" x2="0" y2="1">',
      '    <stop offset="0%" stop-color="#DFE6E8" stop-opacity="0.34"/>',
      '    <stop offset="56%" stop-color="#F4EEE1" stop-opacity="0.16"/>',
      '    <stop offset="100%" stop-color="#F5EFE0" stop-opacity="0"/>',
      '  </linearGradient>',
      '  <linearGradient id="night-sky-grad" x1="0" y1="0" x2="0" y2="1">',
      '    <stop offset="0%" stop-color="#182735" stop-opacity="0.72"/>',
      '    <stop offset="52%" stop-color="#1D303F" stop-opacity="0.62"/>',
      '    <stop offset="80%" stop-color="#192B38" stop-opacity="0.54"/>',
      '    <stop offset="100%" stop-color="#13212C" stop-opacity="0.60"/>',
      '  </linearGradient>',
      '  <radialGradient id="sunset-glow-grad" cx="0.14" cy="0.28" r="0.42">',
      '    <stop offset="0%" stop-color="#D9573B" stop-opacity="0.56"/>',
      '    <stop offset="46%" stop-color="#C0485A" stop-opacity="0.32"/>',
      '    <stop offset="78%" stop-color="#E59E5E" stop-opacity="0.14"/>',
      '    <stop offset="100%" stop-color="#F5EFE0" stop-opacity="0"/>',
      '  </radialGradient>',
      '  <linearGradient id="sea-grad" x1="0" y1="0" x2="0" y2="1">',
      '    <stop offset="0%" stop-color="#6B8B9E" stop-opacity="0.26"/>',
      '    <stop offset="55%" stop-color="#4E6F83" stop-opacity="0.38"/>',
      '    <stop offset="100%" stop-color="#375162" stop-opacity="0.48"/>',
      '  </linearGradient>',
      '',
      '  <!-- 渐变炊烟、柔和月晕与室内右厢校色渐变 -->',
      '  <linearGradient id="smoke-up-grad" gradientUnits="userSpaceOnUse" x1="1268" y1="350" x2="1268" y2="195">',
      '    <stop offset="0%" stop-color="#6B6258" stop-opacity="0.58"/>',
      '    <stop offset="48%" stop-color="#7F776E" stop-opacity="0.32"/>',
      '    <stop offset="85%" stop-color="#8A8279" stop-opacity="0.10"/>',
      '    <stop offset="100%" stop-color="#8A8279" stop-opacity="0"/>',
      '  </linearGradient>',
      '  <radialGradient id="moon-ambient-glow" cx="0.5" cy="0.5" r="0.5">',
      '    <stop offset="0%" stop-color="#F7F1DF" stop-opacity="0.34"/>',
      '    <stop offset="32%" stop-color="#DDE6EC" stop-opacity="0.16"/>',
      '    <stop offset="68%" stop-color="#9EB4C4" stop-opacity="0.06"/>',
      '    <stop offset="100%" stop-color="#182735" stop-opacity="0"/>',
      '  </radialGradient>',
      '  <linearGradient id="grad-indoor-right-wall" x1="0" y1="0" x2="1" y2="0">',
      '    <stop offset="0%" stop-color="#5E4A39" stop-opacity="0.32"/>',
      '    <stop offset="12%" stop-color="#D9C5A0" stop-opacity="0.22"/>',
      '    <stop offset="100%" stop-color="#D9C5A0" stop-opacity="0.18"/>',
      '  </linearGradient>',
      '  <linearGradient id="grad-indoor-right-floor" x1="0" y1="0" x2="1" y2="0">',
      '    <stop offset="0%" stop-color="#6E6A61" stop-opacity="0.44"/>',
      '    <stop offset="14%" stop-color="#8F8B82" stop-opacity="0.34"/>',
      '    <stop offset="100%" stop-color="#8F8B82" stop-opacity="0.30"/>',
      '  </linearGradient>',
      '',
      '  <!-- 第 7 关室内两段横卷硬边保护裁剪与居中裁图边界 -->',
      '  <clipPath id="clip-indoor-left">',
      '    <rect x="0" y="0" width="1292" height="720"/>',
      '  </clipPath>',
      '  <clipPath id="clip-indoor-right">',
      '    <rect x="1292" y="0" width="1108" height="720"/>',
      '  </clipPath>',
      '  <clipPath id="clip-clouds-core">',
      '    <rect x="340" y="40" width="1720" height="320"/>',
      '  </clipPath>',
      '</defs>',
    ].join('\n');
  }

  function renderBaseTown(level, timeSlotId) {
    var lvlId = level ? Number(level.id) : 1;
    var isRoughSea = lvlId === 4 || lvlId === 8 || lvlId === 10;
    var seaImg = isRoughSea ? 'assets/art/sea-waves.jpg' : 'assets/art/sea-calm.jpg';

    return [
      '<!-- 1. 统一暖宣纸基底与柔和微青远天 -->',
      '<rect x="-300" y="-100" width="3000" height="920" fill="#F5EFE0"/>',
      '<rect x="-300" y="-100" width="3000" height="540" fill="url(#sky-grad-base)"/>',
      '',
      '<!-- 2. 极轻远景古卷底韵（保持大跨度远山呼应，零硬边） -->',
      '<g mask="url(#mask-scroll-v)" opacity="0.16">',
      '  <image href="assets/art/scroll-landscape.jpg" x="0" y="40" width="1350" height="480" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply"/>',
      '  <image href="assets/art/scroll-village.jpg" x="850" y="90" width="1150" height="460" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply"/>',
      '</g>',
      '',
      '<!-- 3. 三段定制宋代淡彩水墨全景手卷（严格 16:9 原比例大跨度互补羽化无缝拼接） -->',
      '<!-- 左卷：青屏山、两层观天亭、山脚翠竹、金色梯田晒谷场 -->',
      '<g mask="url(#mask-town-left)">',
      '  <image href="assets/art/scene-town-left.jpg" x="-48" y="0" width="1280" height="720" preserveAspectRatio="xMidYMid slice"/>',
      '</g>',
      '<!-- 中卷：古槐、江南白墙青瓦云屏镇、砖砌烟囱（对位 x=1260）与石板村巷 -->',
      '<g mask="url(#mask-town-mid)">',
      '  <image href="assets/art/scene-town-mid.jpg" x="556" y="0" width="1280" height="720" preserveAspectRatio="xMidYMid slice"/>',
      '</g>',
      '<!-- 右卷：石砌防波堤、木栈桥、双渔舟（对位 x=1780）与东海平波 -->',
      '<g mask="url(#mask-town-right)">',
      '  <image href="assets/art/scene-town-right.jpg" x="1280" y="0" width="1280" height="720" preserveAspectRatio="xMidYMid slice"/>',
      '</g>',
      '',
      '<!-- 4. 马远《水图》宋代海波纹理（仅在东海风浪/平静水域淡彩叠加，严密裁去左上书法题字） -->',
      '<g mask="url(#mask-sea-feather)">',
      '  <rect x="1500" y="420" width="940" height="320" fill="url(#sea-grad)" opacity="' + (isRoughSea ? '0.68' : '0.28') + '"/>',
      '  <image href="' + seaImg + '" x="1220" y="210" width="1260" height="600" preserveAspectRatio="none" opacity="' + (isRoughSea ? '0.36' : '0.18') + '" style="mix-blend-mode:multiply"/>',
      '</g>',
      '',
      '<!-- 5. 宣纸山岚云带柔化接缝与整纸宣纹统一 -->',
      '<ellipse cx="890" cy="490" rx="190" ry="38" fill="#F5EFE0" opacity="0.45" filter="url(#feather-xl)"/>',
      '<ellipse cx="1510" cy="485" rx="175" ry="36" fill="#F5EFE0" opacity="0.42" filter="url(#feather-xl)"/>',
      '<image href="assets/art/old-paper.jpg" x="-300" y="-100" width="3000" height="920" preserveAspectRatio="xMidYMid slice" opacity="0.16" style="mix-blend-mode:multiply"/>',
    ].join('\n');
  }

  function renderWeatherLayer(level, timeSlotId) {
    var id = level.id;
    var parts = [];

    if (id === 1) {
      // 第1关：绯橙晚霞、清晰可见的袅袅笔直炊烟、古槐枝头乌鸦、树下橘猫
      parts.push('<rect x="0" y="0" width="1360" height="460" fill="url(#sunset-glow-grad)"/>');
      parts.push('<circle cx="205" cy="188" r="46" fill="#D9573B" opacity="0.34" filter="url(#feather-md)"/>');
      // 民居砖砌烟囱顶口 (1268, 349) 笔直温柔升起的渐隐水墨炊烟（闭合羽化墨韵，彻底消除滤镜裁切细杆感）
      parts.push('<g class="anim-smoke" stroke="none">');
      parts.push('  <path d="M1266,350 C1261,324 1256,292 1260,262 C1263,236 1259,213 1267,195 C1277,213 1274,238 1278,264 C1280,294 1275,324 1271,350 Z" fill="url(#smoke-up-grad)" opacity="0.82" filter="url(#smoke-soft-blur)"/>');
      parts.push('  <path d="M1267,349 C1265,328 1267,300 1264,274 C1262,250 1269,226 1268,205 C1271,226 1273,250 1271,276 C1273,302 1271,328 1270,349 Z" fill="url(#smoke-up-grad)" opacity="0.62" filter="url(#smoke-soft-blur)"/>');
      parts.push('</g>');
      // 古槐枝头小黑鸦与树根旁静卧小橘猫（柔和毛笔质感）
      parts.push('<g transform="translate(1075,358)" fill="#2F2A25" opacity="0.88">');
      parts.push('  <ellipse cx="-6" cy="4" rx="7" ry="4.5"/><circle cx="-11" cy="0" r="3.6"/><path d="M-15,0 L-19,2 L-14,3 Z"/>');
      parts.push('  <ellipse cx="14" cy="2" rx="6.5" ry="4"/><circle cx="19" cy="-2" r="3.4"/><path d="M22,-2 L26,0 L21,1 Z"/>');
      parts.push('</g>');
      parts.push('<g transform="translate(1042,484)" opacity="0.86">');
      parts.push('  <path d="M2,8 Q-4,4 1,-2 L7,-2 L11,-9 L13,-3 Q22,-2 19,5 Q15,11 2,8 Z" fill="#A0674B"/>');
      parts.push('  <path d="M18,5 Q26,8 28,2" fill="none" stroke="#A0674B" stroke-width="2.6" stroke-linecap="round"/>');
      parts.push('</g>');
    } else if (id === 2) {
      // 第2关：微阴薄云、低飞双尾雨燕、田埂蝼蚁、草尖蜻蜓、避风街角幡影
      parts.push('<path d="M90,98 Q420,62 780,98 T1520,90 T2280,86" fill="none" stroke="#858E92" stroke-width="34" opacity="0.22" filter="url(#feather-md)"/>');
      parts.push('<g class="anim-swallow" stroke="#36312C" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.88">');
      parts.push('  <path d="M1355,295 Q1370,284 1380,295 Q1392,283 1408,294"/>');
      parts.push('  <path d="M1395,318 Q1408,308 1418,318 Q1430,308 1442,317"/>');
      parts.push('  <path d="M1325,315 Q1336,307 1345,315 Q1356,307 1368,314"/>');
      parts.push('</g>');
      parts.push('<g class="anim-ant" transform="translate(795,565)" opacity="0.9">');
      parts.push('  <circle cx="8" cy="4" r="2.6" fill="#2E2B28"/><circle cx="14" cy="2" r="2" fill="#FFFDF8"/>');
      parts.push('  <circle cx="24" cy="0" r="2.6" fill="#2E2B28"/><circle cx="30" cy="-2" r="2" fill="#FFFDF8"/>');
      parts.push('  <circle cx="40" cy="-4" r="2.6" fill="#2E2B28"/><circle cx="54" cy="-7" r="2.6" fill="#2E2B28"/>');
      parts.push('</g>');
      parts.push('<g transform="translate(620,515)" stroke="#3B352F" stroke-width="1.5" fill="none" opacity="0.85">');
      parts.push('  <line x1="-13" y1="0" x2="13" y2="0" stroke-width="2"/>');
      parts.push('  <ellipse cx="4" cy="-6" rx="10" ry="3.2" fill="rgba(91,127,149,0.28)"/>');
      parts.push('  <ellipse cx="4" cy="6" rx="10" ry="3.2" fill="rgba(91,127,149,0.28)"/>');
      parts.push('</g>');
      // 古朴布质卦幡
      parts.push('<g transform="translate(1508,452)" opacity="0.88">');
      parts.push('  <line x1="0" y1="52" x2="0" y2="-20" stroke="#5A483A" stroke-width="2"/>');
      parts.push('  <line x1="0" y1="-18" x2="22" y2="-18" stroke="#5A483A" stroke-width="1.6"/>');
      parts.push('  <path d="M2,-18 L20,-18 L20,20 L11,26 L2,20 Z" fill="#C9A878" stroke="#6E5A47" stroke-width="1.2"/>');
      parts.push('  <text x="11" y="0" text-anchor="middle" fill="#8E2E24" font-size="10.5" font-weight="700">吉</text>');
      parts.push('</g>');
      parts.push('<path class="anim-smoke" d="M1715,412 Q1714,380 1716,352 Q1724,335 1756,332" fill="none" stroke="#7A736A" stroke-width="4.2" opacity="0.58" stroke-linecap="round"/>');
    } else if (id === 3) {
      if (timeSlotId === 'dawn') {
        // 清晨：东方朝阳升起 + 青屏山腰轻柔白岚缠绕，峰顶露晴
        parts.push('<circle cx="1920" cy="190" r="46" fill="#D9B44A" opacity="0.45" filter="url(#feather-md)"/>');
        parts.push('<circle cx="1920" cy="190" r="20" fill="#F0D175" opacity="0.9"/>');
        parts.push('<g filter="url(#feather-md)" opacity="0.82">');
        parts.push('  <ellipse cx="305" cy="268" rx="165" ry="22" fill="#FAF6EC"/>');
        parts.push('  <ellipse cx="355" cy="274" rx="110" ry="15" fill="#F3EDE0"/>');
        parts.push('</g>');
      } else {
        // 正午：墨云山戴帽压顶 + 湿风拂动山脚翠竹
        parts.push('<g filter="url(#feather-md)">');
        parts.push('  <ellipse cx="290" cy="152" rx="175" ry="44" fill="#4E5E69" opacity="0.72"/>');
        parts.push('  <ellipse cx="245" cy="136" rx="125" ry="34" fill="#36424B" opacity="0.68"/>');
        parts.push('  <ellipse cx="350" cy="162" rx="120" ry="28" fill="#677680" opacity="0.66"/>');
        parts.push('</g>');
        parts.push('<path d="M30,86 Q420,120 960,86 T1980,112" fill="none" stroke="#4D5B66" stroke-width="42" opacity="0.24" filter="url(#feather-md)"/>');
        parts.push('<g stroke="#5B7F95" stroke-width="2" fill="none" opacity="0.62" stroke-linecap="round">');
        parts.push('  <path d="M470,350 Q530,338 595,358"/>');
        parts.push('  <path d="M490,375 Q555,365 620,382"/>');
        parts.push('</g>');
        parts.push('<circle cx="1240" cy="464" r="14" fill="rgba(232,223,204,0.65)" filter="url(#soft-wash)"/>');
      }
    } else if (id === 4) {
      // 第4关：水墨淡彩鱼鳞云 + 海港积云增厚 + 东海白浪浪花 + 码头招展红风旗
      parts.push('<g fill="#FBF7EE" opacity="0.62" filter="url(#soft-wash)">');
      var cx;
      for (cx = 920; cx <= 1340; cx += 48) {
        parts.push('  <ellipse cx="' + cx + '" cy="130" rx="22" ry="9"/>');
        parts.push('  <ellipse cx="' + (cx + 22) + '" cy="150" rx="20" ry="8"/>');
      }
      parts.push('</g>');
      parts.push('<g fill="#FAF6EC" opacity="0.48" stroke="rgba(110,124,134,0.34)" stroke-width="1" filter="url(#watercolor-edge)">');
      for (cx = 940; cx <= 1320; cx += 52) {
        parts.push('  <path d="M' + (cx - 18) + ',132 Q' + cx + ',120 ' + (cx + 18) + ',132 Q' + cx + ',140 ' + (cx - 18) + ',132 Z"/>');
      }
      parts.push('</g>');
      parts.push('<g fill="#6E8290" filter="url(#feather-md)">');
      parts.push('  <ellipse cx="1555" cy="166" rx="115" ry="28" opacity="0.38"/>');
      parts.push('  <ellipse cx="1715" cy="148" rx="95" ry="26" opacity="0.44"/>');
      parts.push('  <ellipse cx="1645" cy="186" rx="128" ry="30" opacity="0.34"/>');
      parts.push('  <ellipse cx="1920" cy="164" rx="135" ry="26" opacity="0.40"/>');
      parts.push('  <ellipse cx="2095" cy="184" rx="108" ry="24" opacity="0.34"/>');
      parts.push('</g>');
      // 东海水墨白浪涌峰
      parts.push('<g class="anim-wave" fill="none" stroke-linecap="round">');
      parts.push('  <path d="M1980,470 Q2015,448 2052,470 Q2088,486 2124,468" stroke="#FFFDF9" stroke-width="3.2" opacity="0.88"/>');
      parts.push('  <path d="M2060,505 Q2105,478 2145,505 Q2185,522 2230,500" stroke="#FFFDF9" stroke-width="3.4" opacity="0.85"/>');
      parts.push('  <path d="M2140,548 Q2185,522 2230,548 Q2275,565 2320,545" stroke="#EEF5F7" stroke-width="3" opacity="0.8"/>');
      parts.push('</g>');
      // 渔港防波堤迎风招展长旗
      parts.push('<g transform="translate(1826,442)">');
      parts.push('  <line x1="0" y1="10" x2="0" y2="-46" stroke="#4D443B" stroke-width="2"/>');
      parts.push('  <path class="anim-flag" d="M0,-44 Q18,-48 36,-38 L0,-30 Z" fill="#C84B3C" opacity="0.88"/>');
      parts.push('</g>');
      parts.push('<ellipse cx="830" cy="390" rx="54" ry="38" fill="#D9B44A" opacity="0.22" filter="url(#feather-md)"/>');
    } else if (id === 5) {
      // 第5关：东升红日 + 西山七彩长虹 + 东天澄亮
      parts.push('<circle cx="2030" cy="190" r="52" fill="#D9B44A" opacity="0.48" filter="url(#feather-md)"/>');
      parts.push('<circle cx="2030" cy="190" r="22" fill="#F2D785" stroke="#D9573B" stroke-width="1.4"/>');
      parts.push('<g fill="none" stroke-linecap="round" opacity="0.62" filter="url(#soft-wash)">');
      parts.push('  <path d="M220,310 Q420,95 660,300" stroke="#D9573B" stroke-width="10"/>');
      parts.push('  <path d="M232,316 Q422,110 648,306" stroke="#D9B44A" stroke-width="9"/>');
      parts.push('  <path d="M244,322 Q424,126 636,312" stroke="#5B7F95" stroke-width="9"/>');
      parts.push('</g>');
      parts.push('<path d="M120,175 Q270,130 430,170" fill="none" stroke="#5E6D77" stroke-width="32" opacity="0.34" filter="url(#feather-md)"/>');
    } else if (id === 6) {
      // 第6关：错落有致的水墨晨雾层（既显浓雾茫茫，又透出青屏山峰与飞檐轮廓）
      parts.push('<g fill="#FAF7F0" filter="url(#feather-xl)">');
      parts.push('  <ellipse cx="440" cy="340" rx="460" ry="118" opacity="0.62"/>');
      parts.push('  <ellipse cx="1180" cy="355" rx="540" ry="132" opacity="0.68"/>');
      parts.push('  <ellipse cx="1880" cy="360" rx="460" ry="120" opacity="0.62"/>');
      parts.push('  <ellipse cx="1180" cy="465" rx="980" ry="96" opacity="0.52"/>');
      parts.push('</g>');
    } else if (id === 7) {
      // 第7关室内返潮：温和微凉湿气点染
      parts.push('<g fill="#5B7F95" opacity="0.22" filter="url(#feather-md)">');
      parts.push('  <ellipse cx="950" cy="532" rx="75" ry="14"/>');
      parts.push('  <ellipse cx="1520" cy="510" rx="78" ry="16"/>');
      parts.push('</g>');
    } else if (id === 8) {
      // 第8关：全幅无缝通透夜色渲染 + 径向柔光月晕（零拼缝）
      parts.push('<rect x="-300" y="-100" width="3000" height="920" fill="url(#night-sky-grad)"/>');
      parts.push('<circle cx="1180" cy="155" r="240" fill="url(#moon-ambient-glow)"/>');
      parts.push('<circle cx="1180" cy="155" r="80" fill="none" stroke="#E4DFCF" stroke-width="11" opacity="0.24" filter="url(#soft-wash)"/>');
      parts.push('<circle cx="1180" cy="155" r="74" fill="none" stroke="#F0ECE0" stroke-width="1.8" opacity="0.54"/>');
      parts.push('<circle cx="1180" cy="155" r="21" fill="#F9F4DF"/>');
      parts.push('<g fill="#F9F3D8" opacity="0.84">');
      parts.push('  <circle cx="480" cy="130" r="2.4"/><circle cx="560" cy="145" r="3.4"/><circle cx="635" cy="112" r="2.2"/><circle cx="880" cy="105" r="2.5"/>');
      parts.push('</g>');
      parts.push('<g class="anim-wave" stroke="#9DC0D6" stroke-width="2.6" fill="none" opacity="0.72" stroke-linecap="round">');
      parts.push('  <path d="M1960,485 Q2040,465 2120,485 T2280,485"/>');
      parts.push('  <path d="M2010,520 Q2090,500 2170,520 T2330,520"/>');
      parts.push('</g>');
      parts.push('<line x1="1740" y1="455" x2="1740" y2="398" stroke="#A69C8E" stroke-width="1.8"/>');
      parts.push('<path d="M1740,404 L1747,430 L1739,434 Z" fill="#C0485A" opacity="0.65"/>');
      parts.push('<g fill="#D9B44A" opacity="0.92">');
      parts.push('  <circle cx="820" cy="500" r="3"/><circle cx="848" cy="488" r="2.6"/><circle cx="860" cy="512" r="3"/>');
      parts.push('</g>');
    } else if (id === 9) {
      if (timeSlotId === 'dawn') {
        parts.push('<radialGradient id="summer-dawn-glow" cx="0.86" cy="0.26" r="0.38"><stop offset="0%" stop-color="#D9573B" stop-opacity="0.68"/><stop offset="55%" stop-color="#C0485A" stop-opacity="0.34"/><stop offset="100%" stop-color="#F5EFE0" stop-opacity="0"/></radialGradient>');
        parts.push('<rect x="1280" y="0" width="1120" height="460" fill="url(#summer-dawn-glow)"/>');
        parts.push('<g transform="translate(1080,355)" fill="#35312D"><circle cx="-6" cy="0" r="4.5"/><circle cx="10" cy="3" r="4.2"/></g>');
      } else {
        parts.push('<g fill="#FAF6EC" opacity="0.78" filter="url(#feather-md)">');
        parts.push('  <ellipse cx="780" cy="215" rx="95" ry="24" fill="#6F828E"/>');
        parts.push('  <circle cx="745" cy="175" r="42"/><circle cx="795" cy="158" r="48"/><circle cx="775" cy="118" r="36"/>');
        parts.push('</g>');
        parts.push('<circle cx="1680" cy="215" r="46" fill="#D9B44A" opacity="0.62" filter="url(#feather-md)"/>');
      }
    } else if (id === 10) {
      if (timeSlotId === 'day1') {
        parts.push('<g class="anim-wave" stroke="#FFFDF9" stroke-width="3.2" fill="none" opacity="0.84" stroke-linecap="round">');
        parts.push('  <path d="M1930,475 Q2020,446 2110,475 T2300,475"/>');
        parts.push('  <path d="M1980,520 Q2070,490 2160,520 T2350,520"/>');
        parts.push('</g>');
        parts.push('<g stroke="#3A3531" stroke-width="2.1" fill="none" stroke-linecap="round">');
        parts.push('  <path d="M1610,245 Q1622,235 1632,245 Q1644,235 1656,245"/>');
        parts.push('  <path d="M1665,260 Q1676,250 1686,260 Q1696,250 1708,260"/>');
        parts.push('  <path d="M1560,235 Q1572,226 1582,235 Q1592,226 1602,235"/>');
        parts.push('</g>');
      } else if (timeSlotId === 'day2') {
        parts.push('<g clip-path="url(#clip-clouds-core)" mask="url(#mask-scroll-v)" opacity="0.16">');
        parts.push('  <image href="assets/art/clouds-mist.jpg" x="280" y="0" width="1840" height="420" preserveAspectRatio="xMidYMid slice" style="mix-blend-mode:multiply"/>');
        parts.push('</g>');
        parts.push('<g stroke="#FAF7EF" stroke-width="4.5" opacity="0.72" filter="url(#soft-wash)" stroke-linecap="round">');
        parts.push('  <line x1="2150" y1="220" x2="640" y2="85"/>');
        parts.push('  <line x1="2150" y1="220" x2="760" y2="145"/>');
        parts.push('  <line x1="2150" y1="220" x2="920" y2="215"/>');
        parts.push('  <line x1="2150" y1="220" x2="540" y2="180"/>');
        parts.push('</g>');
        parts.push('<ellipse cx="1200" cy="360" rx="1150" ry="110" fill="#D9B44A" opacity="0.12" filter="url(#feather-md)"/>');
      } else {
        parts.push('<radialGradient id="blood-sunset-grad" cx="0.16" cy="0.24" r="0.56"><stop offset="0%" stop-color="#D9573B" stop-opacity="0.78"/><stop offset="44%" stop-color="#B83A2E" stop-opacity="0.56"/><stop offset="78%" stop-color="#6B2E46" stop-opacity="0.30"/><stop offset="100%" stop-color="#2E2B28" stop-opacity="0"/></radialGradient>');
        parts.push('<rect x="0" y="0" width="2200" height="510" fill="url(#blood-sunset-grad)"/>');
      }
    }

    return parts.join('\n');
  }

  function renderHotspotsLayer(level, timeSlotId, collectedIds) {
    var set = {};
    (collectedIds || []).forEach(function (cid) { set[cid] = true; });
    var visible = (level.hotspots || []).filter(function (h) {
      return !h.timeSlot || h.timeSlot === timeSlotId;
    });

    var nodes = visible.map(function (h) {
      var collected = !!set[h.id];
      var cls = 'hotspot-node' + (collected ? ' is-collected' : '');
      var badgeText = collected ? '✓ ' + h.clue : h.clue;
      var nx = Math.max(64, Math.min(2336, Number(h.x) || 0));
      var ny = Math.max(64, Math.min(676, Number(h.y) || 0));
      var boxW = Math.max(82, badgeText.length * 14 + 22);
      var pillDx = 0;
      if (nx - boxW / 2 < 12) pillDx = Math.round(12 - (nx - boxW / 2));
      else if (nx + boxW / 2 > 2388) pillDx = Math.round(2388 - (nx + boxW / 2));
      return [
        '<g class="' + cls + '" role="button" tabindex="0" aria-label="' + escapeXml(h.zone + ' · ' + badgeText) + '" data-hotspot-id="' + escapeXml(h.id) + '" data-svg-x="' + nx + '" data-pill-w="' + boxW + '" transform="translate(' + nx + ',' + ny + ')">',
        '  <circle class="hotspot-pulse" cx="0" cy="0" r="20"/>',
        '  <circle cx="0" cy="0" r="15.5" fill="none" stroke="rgba(74,65,56,0.28)" stroke-width="1" stroke-dasharray="3.5 3"/>',
        '  <circle class="hotspot-core" cx="0" cy="0" r="11.5"/>',
        '  <circle cx="0" cy="0" r="3.5" fill="' + (collected ? '#4E7A66' : '#B83A2E') + '"/>',
        '  <g class="hotspot-label-pill" transform="translate(' + pillDx + ',-30)">',
        '    <rect x="' + (-boxW / 2) + '" y="-13" width="' + boxW + '" height="24" rx="12" fill="rgba(250,246,236,0.96)" stroke="#5A4F45" stroke-width="1.1"/>',
        '    <text x="0" y="3" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2E2B28">' + escapeXml(badgeText) + '</text>',
        '  </g>',
        '</g>',
      ].join('\n');
    });

    return '<g class="hotspots-layer">' + nodes.join('\n') + '</g>';
  }

  function renderIndoorTown() {
    return [
      '<!-- 第 7 关室内祠堂与灶房横幅景：两幅定制宋代建筑工笔淡彩横卷分区分阶校色（墙暖地沉）与全高木柱接驳 -->',
      '<rect x="-300" y="-100" width="3000" height="920" fill="#ECE2CE"/>',
      '<g clip-path="url(#clip-indoor-left)">',
      '  <image href="assets/art/scene-indoor-left.jpg" x="35" y="-45" width="1360" height="765" preserveAspectRatio="xMidYMid slice"/>',
      '</g>',
      '<g clip-path="url(#clip-indoor-right)">',
      '  <image href="assets/art/scene-indoor-right.jpg" x="1272" y="-12" width="1296" height="728" preserveAspectRatio="xMidYMid slice"/>',
      '  <rect x="1292" y="44" width="1108" height="572" fill="url(#grad-indoor-right-wall)" style="mix-blend-mode:multiply"/>',
      '  <rect x="1292" y="616" width="1108" height="104" fill="url(#grad-indoor-right-floor)" style="mix-blend-mode:multiply"/>',
      '</g>',
      '<!-- 顶部贯通木梁与中缝全高深杉木承重柱（直抵画面底缘，去除突兀椭圆柱脚） -->',
      '<rect x="0" y="0" width="2400" height="44" fill="#4A382B" opacity="0.22"/>',
      '<rect x="1278" y="0" width="28" height="720" fill="#4B392B" stroke="#36281E" stroke-width="1.4"/>',
      '<rect x="1283" y="6" width="6" height="708" fill="#6D5744" opacity="0.45"/>',
      '<rect x="1248" y="44" width="30" height="676" fill="#2E2218" opacity="0.12" filter="url(#soft-wash)"/>',
      '<rect x="1306" y="44" width="32" height="676" fill="#2E2218" opacity="0.12" filter="url(#soft-wash)"/>',
      '<image href="assets/art/old-paper.jpg" x="-300" y="-100" width="3000" height="920" preserveAspectRatio="xMidYMid slice" opacity="0.14" style="mix-blend-mode:multiply"/>',
    ].join('\n');
  }

  function renderPanoramaSVG(level, timeSlotId, collectedIds) {
    var baseScene = level.sceneType === 'indoor' ? renderIndoorTown() : renderBaseTown(level, timeSlotId);
    return [
      '<svg class="panorama-svg" viewBox="0 0 2400 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">',
      renderDefs(),
      baseScene,
      renderWeatherLayer(level, timeSlotId),
      renderHotspotsLayer(level, timeSlotId, collectedIds),
      '</svg>',
    ].join('\n');
  }

  function closeupArtBackdrop(bgType) {
    switch (bgType) {
      case 'sunset':
        return '<image href="assets/art/closeup-sunset.jpg" x="-34" y="-34" width="288" height="288" preserveAspectRatio="xMidYMid slice"/>';
      case 'town-mid':
        return '<image href="assets/art/scene-town-mid.jpg" x="-360" y="-92" width="840" height="472" preserveAspectRatio="xMidYMid slice"/>';
      case 'town-right':
        return '<image href="assets/art/scene-town-right.jpg" x="-206" y="-170" width="840" height="472" preserveAspectRatio="xMidYMid slice"/>';
      case 'town-left-peak':
        return '<image href="assets/art/scene-town-left.jpg" x="-82" y="-6" width="920" height="518" preserveAspectRatio="xMidYMid slice"/>';
      case 'town-left-fields':
        return '<image href="assets/art/scene-town-left.jpg" x="-610" y="-265" width="920" height="518" preserveAspectRatio="xMidYMid slice"/>';
      case 'indoor-jar':
        return '<image href="assets/art/scene-indoor-right.jpg" x="-38" y="-265" width="960" height="540" preserveAspectRatio="xMidYMid slice"/>';
      case 'indoor-pillar':
        return '<image href="assets/art/scene-indoor-left.jpg" x="-524" y="-310" width="960" height="540" preserveAspectRatio="xMidYMid slice"/>';
      case 'indoor-salt':
        return '<image href="assets/art/scene-indoor-right.jpg" x="-255" y="-235" width="960" height="540" preserveAspectRatio="xMidYMid slice"/>';
      case 'indoor-chair':
        return '<image href="assets/art/scene-indoor-left.jpg" x="-278" y="-268" width="960" height="540" preserveAspectRatio="xMidYMid slice"/>';
      case 'indoor-almanac':
        return '<image href="assets/art/scene-indoor-right.jpg" x="-562" y="-245" width="960" height="540" preserveAspectRatio="xMidYMid slice"/>';
      case 'bird-branch':
        return '<image href="assets/art/bird-branch.jpg" x="-24" y="-12" width="272" height="272" preserveAspectRatio="xMidYMid slice"/>';
      case 'rain-sailboat':
        return '<image href="assets/art/rain-sailboat.jpg" x="-30" y="-125" width="440" height="440" preserveAspectRatio="xMidYMid slice"/>';
      case 'insects-grass':
        // 严密定位到齐白石《草虫图》第 2 条屏上部纯净宣纸与红蜻蜓枝叶区（无隔边、无题款）
        return '<image href="assets/art/insects-grass.jpg" x="-258" y="4" width="920" height="690" preserveAspectRatio="none"/>';
      case 'birds':
        return '<image href="assets/art/birds-bamboo.jpg" x="-82" y="-32" width="384" height="268" preserveAspectRatio="xMidYMid slice"/>';
      case 'bamboo':
        return '<image href="assets/art/bamboo-wind.jpg" x="-16" y="-16" width="252" height="252" preserveAspectRatio="xMidYMid slice"/>';
      case 'clouds':
        // 居中放大裁除两侧黄绫与藏印
        return '<image href="assets/art/clouds-mist.jpg" x="-110" y="-24" width="440" height="268" preserveAspectRatio="xMidYMid slice"/>';
      case 'landscape':
        return '<image href="assets/art/scroll-landscape.jpg" x="-35" y="-10" width="320" height="240" preserveAspectRatio="xMidYMid slice"/>';
      case 'village':
        return '<image href="assets/art/scroll-village.jpg" x="-40" y="-10" width="320" height="240" preserveAspectRatio="xMidYMid slice"/>';
      case 'clearing':
        return '<image href="assets/art/clearing-mist.jpg" x="-8" y="-12" width="275" height="245" preserveAspectRatio="xMinYMid slice"/>';
      case 'sea-waves':
        return '<image href="assets/art/sea-waves.jpg" x="-68" y="-98" width="340" height="330" preserveAspectRatio="none"/>';
      case 'sea-calm':
        return '<image href="assets/art/sea-calm.jpg" x="-68" y="-98" width="340" height="330" preserveAspectRatio="none"/>';
      case 'rain':
        return '<image href="assets/art/rain-ink.jpg" x="-68" y="-114" width="388" height="356" preserveAspectRatio="none"/>';
      case 'night':
        return '<image href="assets/art/night-moon.jpg" x="-14" y="-10" width="286" height="242" preserveAspectRatio="xMinYMid slice"/>';
      case 'hall':
        return '<image href="assets/art/hall-garden.jpg" x="-45" y="-16" width="310" height="252" preserveAspectRatio="xMidYMid slice"/>';
      default:
        return '<image href="assets/art/old-paper.jpg" x="-10" y="-10" width="240" height="240" preserveAspectRatio="xMidYMid slice"/>';
    }
  }

  function wrapCloseup(bgType, inner, options) {
    var opts = options || {};
    var isNight = !!opts.isNight;
    var veilOpacity = opts.veilOpacity !== undefined ? opts.veilOpacity : (isNight ? 0.48 : 0.22);
    var rawImg = closeupArtBackdrop(bgType);

    var veil = veilOpacity > 0
      ? '<rect width="220" height="220" fill="' + (isNight ? '#172633' : '#F6F0E1') + '" opacity="' + veilOpacity + '"/>'
      : '';

    var vignette = isNight
      ? '<radialGradient id="cu-vig-n" cx="0.5" cy="0.5" r="0.52"><stop offset="68%" stop-color="#0E1820" stop-opacity="0"/><stop offset="100%" stop-color="#0E1820" stop-opacity="0.52"/></radialGradient><rect width="220" height="220" fill="url(#cu-vig-n)"/>'
      : '<radialGradient id="cu-vig-d" cx="0.5" cy="0.5" r="0.52"><stop offset="68%" stop-color="#5B4834" stop-opacity="0"/><stop offset="100%" stop-color="#5B4834" stop-opacity="0.24"/></radialGradient><rect width="220" height="220" fill="url(#cu-vig-d)"/>';

    return (
      '<svg viewBox="0 0 220 220" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><filter id="cu-wash" filterUnits="userSpaceOnUse" x="0" y="0" width="220" height="220"><feGaussianBlur stdDeviation="4.5"/></filter></defs>' +
      '<rect width="220" height="220" fill="' + (isNight ? '#192935' : '#EFE7D4') + '"/>' +
      rawImg +
      veil +
      inner +
      vignette +
      '</svg>'
    );
  }

  function renderCloseupSVG(artType) {
    var inner = '';
    var bgType = 'landscape';
    var opts = {};

    switch (artType) {
      case 'west_glow':
        bgType = 'sunset';
        opts = { veilOpacity: 0 };
        inner = '';
        break;
      case 'smoke_straight':
        bgType = 'town-mid';
        opts = { veilOpacity: 0.06 };
        inner =
          '<linearGradient id="cu-smoke-up" gradientUnits="userSpaceOnUse" x1="108" y1="126" x2="108" y2="12"><stop offset="0%" stop-color="#6B6258" stop-opacity="0.62"/><stop offset="52%" stop-color="#7F776E" stop-opacity="0.34"/><stop offset="100%" stop-color="#8A8279" stop-opacity="0"/></linearGradient>' +
          '<path d="M106,125 C101,100 97,76 101,52 C104,34 101,20 108,10 C116,20 114,36 117,54 C119,78 115,100 111,125 Z" fill="url(#cu-smoke-up)" opacity="0.82" filter="url(#cu-wash)"/>' +
          '<path d="M107,124 C105,104 107,82 104,60 C102,42 108,26 108,16 C111,26 113,44 111,62 C112,84 111,104 110,124 Z" fill="url(#cu-smoke-up)" opacity="0.62" filter="url(#cu-wash)"/>';
        break;
      case 'crow_caw':
        bgType = 'bird-branch';
        opts = { veilOpacity: 0.14 };
        inner =
          '<path d="M190,196 Q203,180 183,180 L172,183 L162,170 L151,175 L155,163 L144,162 L147,177 Q141,185 155,189 L153,197 Z" fill="#9E6549" opacity="0.92"/>' +
          '<path d="M186,192 Q204,204 208,186" fill="none" stroke="#9E6549" stroke-width="3.2" stroke-linecap="round"/>';
        break;
      case 'boats_return':
        bgType = 'town-right';
        opts = { veilOpacity: 0.06 };
        inner =
          '<path d="M26,184 Q78,176 130,185 T206,182" fill="none" stroke="#4F7084" stroke-width="1.6" opacity="0.45"/>';
        break;
      case 'swallow':
        bgType = 'clearing';
        opts = { veilOpacity: 0.36 };
        inner =
          '<path d="M0,184 Q110,174 220,186" stroke="#7C746B" stroke-width="1.6" fill="none" opacity="0.58"/>' +
          '<g fill="#2A2622" opacity="0.9">' +
          '  <path d="M48,122 Q86,88 110,124 Q136,88 174,118 Q134,112 110,136 Q84,114 48,122 Z"/>' +
          '  <path d="M104,132 L92,156 L110,139 L127,156 L115,132 Z"/>' +
          '  <path d="M142,74 Q160,60 172,76 Q186,62 200,74 Q182,71 172,82 Q160,72 142,74 Z" opacity="0.68"/>' +
          '</g>';
        break;
      case 'ants':
        bgType = 'town-left-fields';
        opts = { veilOpacity: 0.24 };
        inner =
          '<path d="M10,178 Q110,130 210,118" stroke="#8C593F" stroke-width="16" fill="none" opacity="0.38" filter="url(#cu-wash)"/>' +
          '<g fill="#2E2B28">' +
          '  <circle cx="48" cy="158" r="4.8"/><circle cx="57" cy="155" r="4"/>' +
          '  <circle cx="88" cy="142" r="4.8"/><circle cx="97" cy="139" r="4"/>' +
          '  <circle cx="132" cy="128" r="4.8"/><circle cx="141" cy="125" r="4"/>' +
          '  <circle cx="174" cy="118" r="4.8"/>' +
          '</g>' +
          '<g fill="#FFFDF8" stroke="#8A8580" stroke-width="0.9">' +
          '  <circle cx="65" cy="148" r="3.8"/><circle cx="105" cy="133" r="3.8"/><circle cx="149" cy="119" r="3.8"/>' +
          '</g>';
        break;
      case 'dragonfly':
        bgType = 'insects-grass';
        opts = { veilOpacity: 0.12 };
        inner =
          '<path d="M22,190 Q58,136 92,188 M122,192 Q156,132 188,188" stroke="#537864" stroke-width="2.2" fill="none" opacity="0.72"/>' +
          '<g opacity="0.82">' +
          '  <line x1="68" y1="128" x2="152" y2="128" stroke="#36312C" stroke-width="2.8" stroke-linecap="round"/>' +
          '  <circle cx="154" cy="128" r="4.5" fill="#36312C"/>' +
          '  <ellipse cx="122" cy="111" rx="26" ry="7.5" fill="rgba(91,127,149,0.28)" stroke="#4D443B" stroke-width="1.1"/>' +
          '  <ellipse cx="122" cy="145" rx="26" ry="7.5" fill="rgba(91,127,149,0.28)" stroke="#4D443B" stroke-width="1.1"/>' +
          '</g>';
        break;
      case 'fortune':
        bgType = 'clearing';
        opts = { veilOpacity: 0.34 };
        inner =
          '<line x1="74" y1="204" x2="74" y2="28" stroke="#5A4638" stroke-width="4" stroke-linecap="round"/>' +
          '<line x1="74" y1="30" x2="144" y2="30" stroke="#5A4638" stroke-width="2.8" stroke-linecap="round"/>' +
          '<path d="M80,30 L138,30 L138,142 L109,156 L80,142 Z" fill="#C9A878" stroke="#6E5A47" stroke-width="1.6"/>' +
          '<text x="109" y="84" text-anchor="middle" fill="#9E2A22" font-size="28" font-weight="700">大</text>' +
          '<text x="109" y="124" text-anchor="middle" fill="#9E2A22" font-size="28" font-weight="700">吉</text>';
        break;
      case 'sheltered_smoke':
        bgType = 'town-mid';
        opts = { veilOpacity: 0.16 };
        inner =
          '<path d="M14,205 L14,82 L76,105 L76,205 Z M206,205 L206,68 L142,102 L142,205 Z" fill="#E4D8C2" opacity="0.65"/>' +
          '<path d="M108,164 L108,104 Q114,76 172,58 Q188,53 204,42" fill="none" stroke="#6E675E" stroke-width="8" stroke-linecap="round" opacity="0.52" filter="url(#cu-wash)"/>' +
          '<path d="M108,164 L108,104 Q114,76 176,56" fill="none" stroke="#4D4740" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>';
        break;
      case 'cloud_waist':
        bgType = 'town-left-peak';
        opts = { veilOpacity: 0.08 };
        inner =
          '<g filter="url(#cu-wash)" opacity="0.92">' +
          '  <ellipse cx="110" cy="136" rx="92" ry="18" fill="#FAF7EE"/>' +
          '  <ellipse cx="126" cy="144" rx="68" ry="12" fill="#F2EBD9"/>' +
          '</g>';
        break;
      case 'morning_sun':
        bgType = 'sea-calm';
        opts = { veilOpacity: 0.24 };
        inner =
          '<circle cx="110" cy="92" r="40" fill="#D9B44A" opacity="0.52" filter="url(#cu-wash)"/>' +
          '<circle cx="110" cy="92" r="24" fill="#E8C661"/>' +
          '<path d="M68,165 L152,165 M82,182 L138,182" stroke="#D9B44A" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>';
        break;
      case 'dry_stone':
        bgType = 'town-mid';
        opts = { veilOpacity: 0.22 };
        inner =
          '<path d="M10,58 L174,34 L208,68 L10,90 Z" fill="#77685E" opacity="0.82"/>' +
          '<path d="M44,86 L44,138 M156,74 L156,124" stroke="#80614D" stroke-width="6"/>' +
          '<path d="M28,138 L152,124 L182,148 L42,162 Z M42,162 L182,148 L194,174 L42,190 Z" fill="#D4CDC0" stroke="#7E756A" stroke-width="1.4"/>' +
          '<path d="M44,146 L142,135 M56,174 L168,160" stroke="#F8F2DF" stroke-width="3" stroke-linecap="round"/>';
        break;
      case 'cloud_cap':
        bgType = 'town-left-peak';
        opts = { veilOpacity: 0.14 };
        inner =
          '<g filter="url(#cu-wash)" opacity="0.88">' +
          '  <ellipse cx="112" cy="70" rx="88" ry="30" fill="#4B5963"/>' +
          '  <ellipse cx="92" cy="56" rx="64" ry="22" fill="#323C44"/>' +
          '</g>';
        break;
      case 'damp_breeze':
        bgType = 'bamboo';
        opts = { veilOpacity: 0.18 };
        inner =
          '<path d="M24,90 Q86,72 152,92 M36,126 Q104,108 176,128" stroke="#5B7F95" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.72"/>';
        break;
      case 'mackerel_clouds':
        bgType = 'clouds';
        opts = { veilOpacity: 0.22 };
        inner =
          '<g fill="#FFFDF8" opacity="0.76" filter="url(#cu-wash)">' +
          '  <ellipse cx="64" cy="68" rx="24" ry="10"/><ellipse cx="114" cy="68" rx="24" ry="10"/><ellipse cx="164" cy="68" rx="24" ry="10"/>' +
          '  <ellipse cx="88" cy="96" rx="24" ry="10"/><ellipse cx="138" cy="96" rx="24" ry="10"/>' +
          '  <ellipse cx="64" cy="126" rx="24" ry="10"/><ellipse cx="114" cy="126" rx="24" ry="10"/><ellipse cx="164" cy="126" rx="24" ry="10"/>' +
          '</g>';
        break;
      case 'clouds_thickening':
        bgType = 'clouds';
        opts = { veilOpacity: 0.16 };
        inner =
          '<g fill="#697985" opacity="0.72" filter="url(#cu-wash)">' +
          '  <ellipse cx="75" cy="82" rx="48" ry="20"/><ellipse cx="138" cy="88" rx="54" ry="22"/>' +
          '  <ellipse cx="108" cy="120" rx="70" ry="26"/><ellipse cx="116" cy="148" rx="58" ry="20"/>' +
          '</g>';
        break;
      case 'whitecaps':
        bgType = 'sea-waves';
        opts = { veilOpacity: 0.20 };
        inner =
          '<rect x="0" y="96" width="220" height="124" fill="#4E6F83" opacity="0.28"/>' +
          '<path d="M12,115 Q52,82 92,115 Q132,142 175,112 Q198,98 216,115" fill="none" stroke="#FFFDF8" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M16,162 Q64,128 112,162 Q158,186 208,154" fill="none" stroke="#FFFDF8" stroke-width="5" stroke-linecap="round"/>';
        break;
      case 'bright_sun':
        bgType = 'town-left-fields';
        opts = { veilOpacity: 0.18 };
        inner =
          '<circle cx="110" cy="76" r="42" fill="#D9B44A" opacity="0.48" filter="url(#cu-wash)"/>' +
          '<circle cx="110" cy="76" r="24" fill="#ECC95E"/>';
        break;
      case 'merchant_cart':
        bgType = 'village';
        opts = { veilOpacity: 0.34 };
        inner =
          '<path d="M44,142 L58,84 L162,84 L176,142 Z" fill="#8A8580" stroke="#4D443B" stroke-width="1.6"/>' +
          '<circle cx="74" cy="156" r="20" fill="#9E6A4E" stroke="#4D443B" stroke-width="1.6"/>' +
          '<circle cx="146" cy="156" r="20" fill="#9E6A4E" stroke="#4D443B" stroke-width="1.6"/>';
        break;
      case 'morning_rainbow':
      case 'rainbow_west':
        bgType = 'town-left-peak';
        opts = { veilOpacity: 0.14 };
        inner =
          '<g fill="none" stroke-linecap="round" filter="url(#cu-wash)" opacity="0.72">' +
          '  <path d="M22,158 Q110,32 198,158" stroke="#D9573B" stroke-width="9"/>' +
          '  <path d="M32,162 Q110,48 188,162" stroke="#D9B44A" stroke-width="8"/>' +
          '  <path d="M42,166 Q110,64 178,166" stroke="#5B7F95" stroke-width="8"/>' +
          '</g>';
        break;
      case 'sun_east':
        bgType = 'sea-calm';
        opts = { veilOpacity: 0.22 };
        inner =
          '<circle cx="110" cy="88" r="44" fill="#D9B44A" opacity="0.48" filter="url(#cu-wash)"/>' +
          '<circle cx="110" cy="88" r="26" fill="#E8C661"/>' +
          '<text x="110" y="182" text-anchor="middle" font-size="18" font-weight="700" fill="#3D4C56">正东 · 旭日</text>';
        break;
      case 'east_clear_sky':
        bgType = 'sea-calm';
        opts = { veilOpacity: 0.28 };
        inner =
          '<path d="M35,88 Q110,66 185,88" stroke="#FFFDF8" stroke-width="10" stroke-linecap="round" fill="none" opacity="0.68" filter="url(#cu-wash)"/>';
        break;
      case 'merchant_east_rumor':
        bgType = 'clearing';
        opts = { veilOpacity: 0.34 };
        inner =
          '<circle cx="105" cy="95" r="20" fill="#9E6A4E" stroke="#4D443B" stroke-width="1.4"/>' +
          '<path d="M68,195 L82,126 L128,126 L142,195 Z" fill="#5B7F95" stroke="#4D443B" stroke-width="1.4"/>' +
          '<line x1="126" y1="138" x2="188" y2="82" stroke="#3A3531" stroke-width="3.2" stroke-linecap="round"/>';
        break;
      case 'heavy_fog':
        bgType = 'clouds';
        opts = { veilOpacity: 0.38 };
        inner =
          '<g fill="#FAF7F0" opacity="0.82" filter="url(#cu-wash)">' +
          '  <ellipse cx="110" cy="118" rx="95" ry="38"/><ellipse cx="110" cy="154" rx="88" ry="26"/>' +
          '</g>';
        break;
      case 'log_recent_rain':
        bgType = 'rain';
        opts = { veilOpacity: 0.24 };
        inner =
          '<rect x="44" y="34" width="132" height="152" rx="6" fill="#FBF6E8" fill-opacity="0.92" stroke="#4D443B" stroke-width="1.6"/>' +
          '<line x1="66" y1="74" x2="154" y2="74" stroke="#8A8580" stroke-width="1.6"/>' +
          '<line x1="66" y1="106" x2="154" y2="106" stroke="#8A8580" stroke-width="1.6"/>' +
          '<line x1="66" y1="138" x2="154" y2="138" stroke="#8A8580" stroke-width="1.6"/>' +
          '<text x="110" y="96" text-anchor="middle" font-size="18" font-weight="700" fill="#B83A2E">连日有雨</text>';
        break;
      case 'fog_birds':
        bgType = 'birds';
        opts = { veilOpacity: 0.38 };
        inner =
          '<g fill="#FAF7F0" opacity="0.56" filter="url(#cu-wash)">' +
          '  <ellipse cx="110" cy="135" rx="92" ry="34"/>' +
          '</g>';
        break;
      case 'fog_dull_rumor':
        bgType = 'sea-calm';
        opts = { veilOpacity: 0.42 };
        inner =
          '<ellipse cx="110" cy="118" rx="85" ry="30" fill="#FAF6EC" opacity="0.72" filter="url(#cu-wash)"/>';
        break;
      case 'jar_sweating':
        bgType = 'indoor-jar';
        opts = { veilOpacity: 0.04 };
        inner = '';
        break;
      case 'pillar_damp':
        bgType = 'indoor-pillar';
        opts = { veilOpacity: 0.04 };
        inner = '';
        break;
      case 'salt_clumped':
        bgType = 'indoor-salt';
        opts = { veilOpacity: 0.06 };
        inner = '';
        break;
      case 'old_rheumatism':
        bgType = 'indoor-chair';
        opts = { veilOpacity: 0.14 };
        inner = '';
        break;
      case 'official_almanac':
        bgType = 'indoor-almanac';
        opts = { veilOpacity: 0.06 };
        inner =
          '<rect x="74" y="54" width="72" height="28" rx="3" fill="rgba(250,246,236,0.9)" stroke="#B83A2E" stroke-width="1.2"/>' +
          '<text x="110" y="74" text-anchor="middle" font-size="15" font-weight="700" fill="#B83A2E">宜祭祀</text>';
        break;
      case 'moon_halo':
        bgType = 'night';
        opts = { isNight: true, veilOpacity: 0.52 };
        inner =
          '<circle cx="110" cy="110" r="74" fill="none" stroke="#E8E3D2" stroke-width="10" opacity="0.34" filter="url(#cu-wash)"/>' +
          '<circle cx="110" cy="110" r="72" fill="none" stroke="#F6F2DF" stroke-width="2" opacity="0.82"/>' +
          '<circle cx="110" cy="110" r="24" fill="#FAF5DC"/>';
        break;
      case 'stars_twinkling':
        bgType = 'night';
        opts = { isNight: true, veilOpacity: 0.56 };
        inner =
          '<g fill="#FAF5DC">' +
          '  <path d="M72,56 L77,72 L93,77 L77,82 L72,98 L67,82 L51,77 L67,72 Z"/>' +
          '  <path d="M148,96 L154,116 L174,122 L154,128 L148,148 L142,128 L122,122 L142,116 Z"/>' +
          '  <circle cx="112" cy="158" r="4"/><circle cx="152" cy="54" r="3.5"/>' +
          '</g>';
        break;
      case 'long_swell':
      case 'day1_long_swell':
        bgType = 'sea-waves';
        opts = { isNight: artType === 'long_swell', veilOpacity: artType === 'long_swell' ? 0.45 : 0.16 };
        inner =
          '<path d="M0,104 Q55,72 110,104 T220,104" fill="none" stroke="#FFFDF8" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path d="M0,152 Q55,120 110,152 T220,152" fill="none" stroke="#B7D2E2" stroke-width="3.2" stroke-linecap="round"/>';
        break;
      case 'harbor_still_flag':
      case 'day1_calm_town':
        bgType = artType === 'harbor_still_flag' ? 'rain-sailboat' : 'town-mid';
        opts = { isNight: artType === 'harbor_still_flag', veilOpacity: artType === 'harbor_still_flag' ? 0.42 : 0.16 };
        inner =
          '<line x1="100" y1="196" x2="100" y2="42" stroke="' + (artType === 'harbor_still_flag' ? '#D8CEBC' : '#4D443B') + '" stroke-width="3.8"/>' +
          '<path d="M102,48 L116,128 L98,136 Z" fill="#C0485A" stroke="#4D443B" stroke-width="1.2"/>';
        break;
      case 'fireflies_field':
        bgType = 'night';
        opts = { isNight: true, veilOpacity: 0.56 };
        inner =
          '<circle cx="72" cy="108" r="10" fill="#D9B44A" opacity="0.48" filter="url(#cu-wash)"/><circle cx="72" cy="108" r="4" fill="#FFF7C2"/>' +
          '<circle cx="144" cy="84" r="12" fill="#D9B44A" opacity="0.48" filter="url(#cu-wash)"/><circle cx="144" cy="84" r="4.5" fill="#FFF7C2"/>' +
          '<circle cx="118" cy="148" r="9" fill="#D9B44A" opacity="0.48" filter="url(#cu-wash)"/><circle cx="118" cy="148" r="4" fill="#FFF7C2"/>';
        break;
      case 'morning_glow':
        bgType = 'sunset';
        opts = { veilOpacity: 0.12 };
        inner = '';
        break;
      case 'muggy_calm':
        bgType = 'bamboo';
        opts = { veilOpacity: 0.24 };
        inner =
          '<path d="M46,162 Q64,142 82,162 M138,162 Q156,142 174,162" stroke="#D9573B" stroke-width="2.6" fill="none" opacity="0.68" stroke-linecap="round"/>';
        break;
      case 'magpie_chatter':
        bgType = 'birds';
        opts = { veilOpacity: 0.14 };
        inner = '';
        break;
      case 'cumulus_tower':
        bgType = 'clouds';
        opts = { veilOpacity: 0.22 };
        inner =
          '<g filter="url(#cu-wash)">' +
          '  <ellipse cx="110" cy="166" rx="76" ry="20" fill="#5E6D77" opacity="0.84"/>' +
          '  <circle cx="84" cy="126" r="34" fill="#FAF6EC"/><circle cx="132" cy="122" r="36" fill="#FAF6EC"/>' +
          '  <circle cx="110" cy="82" r="38" fill="#FFFDF8"/><circle cx="110" cy="52" r="24" fill="#FFFDF8"/>' +
          '</g>';
        break;
      case 'noon_sun_blazing':
        bgType = 'town-left-fields';
        opts = { veilOpacity: 0.18 };
        inner =
          '<circle cx="110" cy="84" r="44" fill="#D9B44A" opacity="0.54" filter="url(#cu-wash)"/>' +
          '<circle cx="110" cy="84" r="26" fill="#ECC95E"/>';
        break;
      case 'day1_seabirds_inland':
        bgType = 'town-left-peak';
        opts = { veilOpacity: 0.18 };
        inner =
          '<g stroke="#2E2B28" stroke-width="2.6" fill="none" stroke-linecap="round">' +
          '  <path d="M132,96 Q144,82 156,96 Q168,82 180,96"/>' +
          '  <path d="M96,74 Q108,60 120,74 Q132,60 144,74"/>' +
          '  <path d="M136,132 Q148,118 160,132 Q172,118 184,132"/>' +
          '</g>';
        break;
      case 'day2_radiating_cirrus':
        bgType = 'clouds';
        opts = { veilOpacity: 0.24 };
        inner =
          '<g stroke="#FFFDF8" stroke-width="4.6" stroke-linecap="round" opacity="0.88" filter="url(#cu-wash)">' +
          '  <line x1="196" y1="145" x2="26" y2="54"/><line x1="196" y1="145" x2="40" y2="96"/>' +
          '  <line x1="196" y1="145" x2="58" y2="142"/><line x1="196" y1="145" x2="88" y2="34"/>' +
          '</g>';
        break;
      case 'day2_oppressive_heat':
        bgType = 'village';
        opts = { veilOpacity: 0.26 };
        inner =
          '<path d="M40,160 Q75,126 110,160 T180,160" stroke="#D9573B" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.72"/>' +
          '<path d="M40,115 Q75,81 110,115 T180,115" stroke="#A0674B" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.72"/>';
        break;
      case 'day3_blood_sunset':
        bgType = 'sunset';
        opts = { veilOpacity: 0.08 };
        inner =
          '<rect width="220" height="220" fill="#B83A2E" opacity="0.34" style="mix-blend-mode:multiply"/>';
        break;
      case 'day3_master_record':
        bgType = 'paper';
        opts = { veilOpacity: 0.14 };
        inner =
          '<rect x="40" y="34" width="140" height="152" rx="4" fill="#FAF5E8" stroke="#5A4F45" stroke-width="1.5"/>' +
          '<text x="110" y="88" text-anchor="middle" font-size="22" font-weight="700" fill="#B83A2E">五十年前</text>' +
          '<text x="110" y="122" text-anchor="middle" font-size="22" font-weight="700" fill="#2E2B28">百年大风</text>' +
          '<rect x="78" y="138" width="64" height="26" fill="none" stroke="#B83A2E" stroke-width="1.6"/>' +
          '<text x="110" y="156" text-anchor="middle" font-size="13" fill="#B83A2E">观天司印</text>';
        break;
      case 'day3_villagers_cheer':
        bgType = 'town-mid';
        opts = { veilOpacity: 0.12 };
        inner = '';
        break;
      default:
        bgType = 'landscape';
        inner = '';
    }

    return wrapCloseup(bgType, inner, opts);
  }

  GTS.SceneArt = {
    renderPanoramaSVG: renderPanoramaSVG,
    renderCloseupSVG: renderCloseupSVG,
  };
})(window);
