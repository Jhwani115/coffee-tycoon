/* =========================================================
   그림 (SVG) — 파스텔 톤 + 갈색 굵은 테두리
   ========================================================= */
const Art = (() => {
  const L = '#6b4a3a';           // 테두리
  const svg = (w, h, inner, cls = '') => `<svg class="${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  let uid = 0;

  /* ---------- 용기 모양 정의 ---------- */
  const V = {
    icecup:   { w: 70, h: 100, top: 12, bot: 96, xt: [8, 62], xb: [15, 55] },
    icecupS:  { w: 62, h: 84,  top: 12, bot: 80, xt: [8, 54], xb: [14, 48] },
    hotcup:   { w: 66, h: 92,  top: 14, bot: 88, xt: [9, 57], xb: [16, 50] },
    hotcupS:  { w: 60, h: 80,  top: 14, bot: 76, xt: [8, 52], xb: [15, 45] },
    shotglass:{ w: 38, h: 46,  top: 8,  bot: 42, xt: [6, 32], xb: [9, 29] },
    measureS: { w: 54, h: 60,  top: 12, bot: 56, xt: [8, 42], xb: [10, 40] },
    measureL: { w: 64, h: 88,  top: 12, bot: 84, xt: [8, 52], xb: [10, 50] },
    pitcher:  { w: 72, h: 84,  top: 16, bot: 80, xt: [12, 54], xb: [8, 58] },
    blender:  { w: 74, h: 112, top: 16, bot: 100, xt: [8, 66], xb: [16, 58] },
  };
  const xAt = (g, y, side) => { const t = (y - g.top) / (g.bot - g.top); return g.xt[side] + (g.xb[side] - g.xt[side]) * t; };
  const band = (g, y1, y2) => `M${xAt(g, y1, 0)} ${y1} L${xAt(g, y1, 1)} ${y1} L${xAt(g, y2, 1)} ${y2} L${xAt(g, y2, 0)} ${y2}Z`;
  const bodyPath = g => band(g, g.top, g.bot);

  function vessel(c, opt = {}) {
    const g = V[c.type], d = CONTAINERS[c.type], id = 'v' + (++uid);
    const H = g.bot - g.top, cap = d.cap;
    const yFor = ml => g.bot - Math.min(1.08, ml / cap) * H;
    let inner = '';
    // 액체 층 — 얼음이 든 컵은 얼음이 자리를 차지하므로 수면이 그만큼 올라감
    const iv = typeof Engine !== 'undefined' && c.liquid > 0 ? Engine.iceVol(c) : 0;
    const k = iv ? Math.min(cap * 1.02, c.liquid + iv) / c.liquid : 1;
    let acc = 0;
    c.layers.forEach(l => {
      const y1 = yFor((acc + l.ml) * k), y2 = yFor(acc * k);
      inner += `<path d="${band(g, Math.max(g.top - 2, y1), y2)}" fill="${l.color}"${l.ice ? ' opacity=".85"' : ''}/>`;
      acc += l.ml;
    });
    if (acc > 0) { // 수면 선
      const ys = Math.max(g.top, yFor(acc * k));
      inner += `<path d="M${xAt(g, ys, 0)} ${ys} H${xAt(g, ys, 1)}" stroke="#b08a63" stroke-width="2" opacity=".75"/>`;
    }
    acc *= k;
    // 거품
    if (c.foam > 0 && acc > 0) {
      const y1 = yFor(acc + c.foam), y2 = yFor(acc);
      inner += `<path d="${band(g, Math.max(g.top - 2, y1), y2)}" fill="#fbf6ec"/><path d="${band(g, Math.max(g.top - 2, y1), Math.max(g.top - 2, y1) + 2)}" fill="#fff"/>`;
    }
    // 얼음
    if (c.ice) {
      const iceTop = d.cup || d.measure ? g.top + 4 : yFor(acc);
      const s = Math.max(9, (g.xt[1] - g.xt[0]) / 4.2);
      for (let y = g.bot - s - 2, r = 0; y > iceTop - 2; y -= s * 0.95, r++)
        for (let L0 = xAt(g, y, 0) + 2, W = xAt(g, y, 1) - 2 - L0, n = Math.floor((W - (r % 2) * s * 0.45) / (s * 1.05)),
                 x = L0 + (W - n * s * 1.05) / 2 + (r % 2) * s * 0.22, i = 0; i < n; i++, x += s * 1.05)
          inner += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${s * 0.9}" height="${s * 0.85}" rx="${s * 0.25}" fill="#fff" fill-opacity=".28" stroke="#8fbcd6" stroke-width="1.5"/>`;
    }
    let out = `<defs><clipPath id="${id}"><path d="${bodyPath(g)}"/></clipPath></defs>`;
    // 몸통 (뒤)
    const isHot = c.type.startsWith('hotcup'), isSteel = c.type === 'pitcher';
    out += `<path d="${bodyPath(g)}" fill="${isSteel ? '#dfe3e8' : isHot ? '#fffaf0' : '#eef7fc'}" fill-opacity="${isSteel || isHot ? 1 : .6}"/>`;
    out += `<g clip-path="url(#${id})"${isSteel ? ' opacity=".9"' : ''}>${inner}</g>`;
    if (isHot) { // 종이컵 슬리브 — 안이 비치도록 반투명
      out += `<path d="${band(g, g.top + H * .42, g.top + H * .72)}" fill="#d39a68" fill-opacity=".55" stroke="${L}" stroke-width="2"/>`;
    }
    if (isSteel) out += `<path d="${bodyPath(g)}" fill="#c9ced6" fill-opacity=".35"/>`;
    // 눈금
    if (d.marks) d.marks.forEach(ml => {
      const y = yFor(ml), x = xAt(g, y, 1);
      out += `<path d="M${x - 9} ${y} H${x - 1}" stroke="${L}" stroke-width="1.6" opacity=".7"/><text x="${x - 11}" y="${y + 3}" font-size="7.5" text-anchor="end" fill="${L}" opacity=".8">${ml}</text>`;
    });
    if (c.type === 'pitcher') { // 스팀컵 코 표시
      const y = yFor(PITCHER_LEVEL.nose);
      out += `<path d="M${xAt(g, y, 0) + 3} ${y} H${xAt(g, y, 1) - 3}" stroke="#e2735f" stroke-width="1.4" stroke-dasharray="3 3"/>`;
      out += `<path d="M54 16 L66 9 L68 13 L57 22" fill="#dfe3e8" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`;
      out += `<path d="M8 30 Q-2 40 6 58" fill="none" stroke="${L}" stroke-width="3.5"/>`;
    }
    if (c.type.startsWith('measure')) out += `<path d="M${g.xt[1] - 1} ${g.top + 8} q12 2 10 18 q-1 10 -9 12" fill="none" stroke="${L}" stroke-width="3"/><path d="M${g.xt[0] - 4} ${g.top - 2} L${g.xt[0] + 4} ${g.top + 2}" stroke="${L}" stroke-width="2.4"/>`;
    if (c.type === 'blender') out += `<rect x="6" y="6" width="62" height="12" rx="5" fill="#9aa3ad" stroke="${L}" stroke-width="2.5"/><path d="M60 40 q12 4 10 26 q-1 12 -10 16" fill="none" stroke="${L}" stroke-width="3.5"/>`;
    // 테두리
    out += `<path d="${bodyPath(g)}" fill="none" stroke="${L}" stroke-width="2.8" stroke-linejoin="round"/>`;
    if (!isHot && !isSteel && c.type !== 'blender') out += `<path d="M${xAt(g, g.top + 6, 0) + 5} ${g.top + 8} L${xAt(g, g.bot - 8, 0) + 5} ${g.bot - 8}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>`;
    if (d.cup) out += `<path d="M${g.xt[0] - 2} ${g.top} H${g.xt[1] + 2}" stroke="${L}" stroke-width="3.5" stroke-linecap="round"/>`;
    // 얼음고봉 (컵 위)
    if (c.ice >= 2 && d.cup) for (let k = 0; k < 4; k++) out += `<rect x="${g.xt[0] + 6 + k * 12}" y="${g.top - 9 + (k % 2) * 3}" width="11" height="10" rx="3" fill="#fff" fill-opacity=".8" stroke="#9cc6de" stroke-width="1.4"/>`;
    // 토핑
    out += toppings(c, g);
    // 티백
    if (c.bag) out += `<path d="M${g.xt[1] - 8} ${g.top + 10} L${g.xt[1] + 3} ${g.top - 4} L${g.xt[1] + 4} ${g.top + 18}" fill="none" stroke="#c9b49a" stroke-width="1.5"/><rect x="${g.xt[1] - 1}" y="${g.top + 16}" width="10" height="9" rx="1.5" fill="${BAGS[c.bag].color}" stroke="${L}" stroke-width="1.5"/>`;
    // 넘침
    if (c.overflow) out += `<path d="M${g.xt[0] - 2} ${g.top} q-6 10 -2 22 q4 -6 3 -14z M${g.xt[1] + 2} ${g.top} q6 10 2 22 q-4 -6 -3 -14z" fill="#9cc6de" opacity=".8"/>`;
    const pad = 12;
    return `<svg class="vessel" width="${g.w + pad * 2}" height="${g.h + pad}" viewBox="${-pad} ${-pad} ${g.w + pad * 2} ${g.h + pad}">${out}</svg>`;
  }

  function toppings(c, g) {
    let s = ''; let y = g.top; const cx = (g.xt[0] + g.xt[1]) / 2, w = g.xt[1] - g.xt[0];
    c.tops.forEach(t => {
      if (t === 'whip') { s += `<path d="M${cx - w * .42} ${y} q${w * .1} -14 ${w * .3} -12 q2 -10 ${w * .14} -11 q${w * .12} 0 ${w * .14} 11 q${w * .22} -2 ${w * .28} 12z" fill="#fffdf8" stroke="${L}" stroke-width="2"/>`; y -= 10; }
      else if (t === 'caramelDrizzle') s += `<path d="M${cx - w * .3} ${y - 2} l6 -5 l5 6 l6 -6 l5 6 l6 -6" fill="none" stroke="#c98543" stroke-width="2.6" stroke-linecap="round"/>`;
      else if (t === 'oreo') s += `<circle cx="${cx + w * .18}" cy="${y - 6}" r="7" fill="#2b2523" stroke="${L}" stroke-width="1.5"/><path d="M${cx + w * .18 - 6} ${y - 6} h12" stroke="#fff" stroke-width="2"/>`;
      else { const col = ING[t].color; for (let k = 0; k < 9; k++) s += `<circle cx="${cx - w * .3 + (k * 37 % 100) / 100 * w * .6}" cy="${y - 2 - (k * 13 % 7)}" r="${t === 'coconutChip' ? 2.4 : 1.7}" fill="${col}" stroke="${t === 'coconutChip' || t === 'sugarTop' ? L : 'none'}" stroke-width=".6"/>`; }
    });
    return s;
  }

  /* ---------- 재료 · 도구 그림 ---------- */
  const A = {};
  A.cupStack = type => {
    const g = V[type]; const fake = { type, layers: [], ice: 0, foam: 0, tops: [], bag: null, overflow: false };
    const one = vessel(fake).replace('<svg class="vessel"', '<svg class="vessel"');
    return `<div class="stack">${one}${one}${one}</div>`;
  };
  A.carton = (label, color) => svg(46, 74, `<path d="M8 22 l7 -12 h16 l7 12 v48 h-30z" fill="#fff" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 10 h16 v-6 h-16z" fill="${color}" stroke="${L}" stroke-width="2.4"/><rect x="8" y="34" width="30" height="22" fill="${color}" stroke="${L}" stroke-width="2.4"/><text x="23" y="49" text-anchor="middle" font-size="9" fill="#fff">${label}</text>`);
  A.bottle = (label, color, cap = '#9aa3ad') => svg(42, 80, `<rect x="15" y="2" width="12" height="9" rx="2" fill="${cap}" stroke="${L}" stroke-width="2.2"/><path d="M14 11 h14 v8 q10 4 10 14 v40 q0 4 -4 4 h-26 q-4 0 -4 -4 v-40 q0 -10 10 -14z" fill="${color}" stroke="${L}" stroke-width="2.6"/><rect x="7" y="38" width="28" height="22" rx="3" fill="#fffaf0" stroke="${L}" stroke-width="1.8"/><text x="21" y="52" text-anchor="middle" font-size="7.5" fill="${L}">${label}</text>`);
  A.jar = (label, color) => svg(48, 58, `<rect x="6" y="4" width="36" height="9" rx="3" fill="#f4a7a0" stroke="${L}" stroke-width="2.2"/><path d="M7 13 h34 v38 q0 4 -4 4 h-26 q-4 0 -4 -4z" fill="${color}" stroke="${L}" stroke-width="2.6"/><rect x="10" y="26" width="28" height="16" rx="3" fill="#fffaf0" stroke="${L}" stroke-width="1.6"/><text x="24" y="37" text-anchor="middle" font-size="7" fill="${L}">${label}</text>`);
  A.bin = (color) => svg(54, 44, `<path d="M4 10 h46 l-4 30 h-38z" fill="#e9eef2" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M8 16 q19 -8 38 0 v4 h-38z" fill="${color}" stroke="${L}" stroke-width="1.6"/><path d="M34 14 l12 -12" stroke="#b9c0c7" stroke-width="4" stroke-linecap="round"/><ellipse cx="32" cy="16" rx="6" ry="3.5" fill="#d0d5da" stroke="${L}" stroke-width="1.5"/>`);
  A.spoon = () => svg(40, 22, `<ellipse cx="10" cy="11" rx="8" ry="6" fill="#d0d5da" stroke="${L}" stroke-width="2"/><path d="M17 11 H38" stroke="#b9c0c7" stroke-width="4" stroke-linecap="round"/>`);
  A.pumpBottle = (label, color) => svg(54, 112, `<path d="M30 4 h16 v6 h-10 v14" fill="none" stroke="${L}" stroke-width="3" stroke-linejoin="round"/><rect x="29" y="22" width="12" height="14" rx="2" fill="#f2f0e6" stroke="${L}" stroke-width="2.4" class="pumphead"/><path d="M14 44 q0 -8 10 -8 h22 q10 0 10 8 v58 q0 6 -6 6 h-30 q-6 0 -6 -6z" transform="translate(-6 0)" fill="${color}" stroke="${L}" stroke-width="2.6"/><rect x="12" y="62" width="32" height="26" rx="3" fill="#fffaf0" stroke="${L}" stroke-width="1.8"/><text x="28" y="79" text-anchor="middle" font-size="8" fill="${L}">${label}</text>`);
  A.squeeze = (label, color) => svg(40, 84, `<path d="M17 2 l6 0 l2 12 h-10z" fill="#f2f0e6" stroke="${L}" stroke-width="2.2"/><path d="M8 18 q0 -4 6 -4 h12 q6 0 6 4 v58 q0 6 -6 6 h-12 q-6 0 -6 -6z" fill="${color}" stroke="${L}" stroke-width="2.6"/><rect x="9" y="40" width="22" height="18" rx="3" fill="#fffaf0" stroke="${L}" stroke-width="1.6"/><text x="20" y="52" text-anchor="middle" font-size="6.5" fill="${L}">${label}</text>`);
  A.can = () => svg(36, 60, `<rect x="5" y="6" width="26" height="50" rx="5" fill="#bfe3f2" stroke="${L}" stroke-width="2.6"/><rect x="7" y="3" width="22" height="6" rx="2" fill="#d0d5da" stroke="${L}" stroke-width="2"/><rect x="5" y="22" width="26" height="16" fill="#fffaf0" stroke="${L}" stroke-width="1.6"/><text x="18" y="33" text-anchor="middle" font-size="6.5" fill="#2a7bd6">탄산수</text>`);
  A.whipper = () => svg(40, 92, `<path d="M17 2 h6 v10 h-6z" fill="#d0d5da" stroke="${L}" stroke-width="2"/><path d="M14 12 h12 l2 8 h-16z" fill="#9aa3ad" stroke="${L}" stroke-width="2"/><rect x="8" y="20" width="24" height="66" rx="8" fill="#e9eef2" stroke="${L}" stroke-width="2.6"/><rect x="8" y="44" width="24" height="18" fill="#f4a7a0" stroke="${L}" stroke-width="1.6"/><text x="20" y="56" text-anchor="middle" font-size="7" fill="#fff">생크림</text>`);
  A.shaker = (color) => svg(36, 54, `<path d="M8 10 h20 l-2 -6 h-16z" fill="#d0d5da" stroke="${L}" stroke-width="2"/><rect x="6" y="10" width="24" height="40" rx="5" fill="#fffaf0" stroke="${L}" stroke-width="2.6"/><rect x="9" y="24" width="18" height="20" rx="3" fill="${color}" stroke="${L}" stroke-width="1.4"/>`);
  A.teabag = (color) => svg(40, 48, `<path d="M20 2 v12" stroke="#c9b49a" stroke-width="1.6"/><rect x="14" y="0" width="12" height="8" rx="1.5" fill="#fffaf0" stroke="${L}" stroke-width="1.5"/><path d="M8 16 h24 l-2 28 h-20z" fill="${color}" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`);
  A.oreo = () => svg(40, 40, `<circle cx="20" cy="20" r="15" fill="#2b2523" stroke="${L}" stroke-width="2.4"/><path d="M6 20 h28" stroke="#fffaf0" stroke-width="4"/>`);
  A.barspoon = () => svg(24, 96, `<path d="M12 6 V82" stroke="#b9c0c7" stroke-width="3.5" stroke-linecap="round"/><path d="M12 10 V80" stroke="#8c949c" stroke-width="1" stroke-dasharray="2 3"/><ellipse cx="12" cy="86" rx="6" ry="8" fill="#d0d5da" stroke="${L}" stroke-width="2"/><circle cx="12" cy="5" r="4" fill="#d0d5da" stroke="${L}" stroke-width="1.6"/>`);
  A.scoop = () => svg(64, 40, `<path d="M4 8 h30 q6 0 6 6 v12 q0 6 -6 6 h-30 z" fill="#d0d5da" stroke="${L}" stroke-width="2.6"/><path d="M40 20 h20" stroke="#8c949c" stroke-width="6" stroke-linecap="round"/>`);
  A.pitcherWater = (label) => svg(50, 70, `<path d="M10 14 h26 l3 52 h-32z" fill="#dff0fa" fill-opacity=".85" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M36 22 q12 4 8 22 q-2 8 -6 10" fill="none" stroke="${L}" stroke-width="3"/><path d="M10 14 l-6 -6 h30 l2 6" fill="#eef7fc" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/><text x="23" y="48" text-anchor="middle" font-size="8" fill="#4b7f9d">${label}</text>`);
  A.littleCup = () => svg(40, 46, `<path d="M6 8 h28 l-4 34 h-20z" fill="#dff0fa" fill-opacity=".9" stroke="${L}" stroke-width="2.6"/><path d="M8 24 h24 l-2 18 h-20z" fill="#bfe0f2"/><path d="M6 8 h28 l-4 34 h-20z" fill="none" stroke="${L}" stroke-width="2.6"/>`);

  /* 손님 */
  A.customer = (p, mood = 'normal') => {
    const mouth = mood === 'happy' ? 'M-8 14 q8 10 16 0' : mood === 'sad' ? 'M-7 18 q7 -7 14 0' : mood === 'meh' ? 'M-6 16 h12' : 'M-6 14 q6 6 12 0';
    const hair = [
      `<path d="M-34 4 q-6 -46 34 -46 q40 0 34 42 q-10 -22 -32 -24 q-14 18 -36 28z" fill="${p.hair}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>`,
      `<path d="M-36 10 q-8 -52 36 -52 q44 0 36 52 q-4 -10 -6 -24 q-30 -2 -60 0 q-2 14 -6 24z" fill="${p.hair}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>`,
      `<path d="M-30 -10 q2 -30 30 -32 q28 2 30 32 q-30 -14 -60 0z" fill="${p.hair}" stroke="${L}" stroke-width="3.5"/><circle cx="0" cy="-46" r="10" fill="${p.hair}" stroke="${L}" stroke-width="3.5"/>`,
    ][p.style];
    return `<g class="cust-body"><path d="M-62 120 q6 -56 62 -56 q56 0 62 56z" fill="${p.shirt}" stroke="${L}" stroke-width="3.5"/>
      <circle cx="0" cy="0" r="34" fill="${p.skin}" stroke="${L}" stroke-width="3.5"/>${hair}
      <circle cx="-12" cy="2" r="3.6" fill="#3f2b22"/><circle cx="12" cy="2" r="3.6" fill="#3f2b22"/>
      <ellipse cx="-21" cy="12" rx="6" ry="3.5" fill="#f7a9a0" opacity=".7"/><ellipse cx="21" cy="12" rx="6" ry="3.5" fill="#f7a9a0" opacity=".7"/>
      <path d="${mouth}" fill="none" stroke="#3f2b22" stroke-width="3" stroke-linecap="round"/></g>`;
  };

  return { vessel, A, svg, L, V };
})();
