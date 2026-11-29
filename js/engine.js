/* =========================================================
   엔진: 용기 상태, 작업 기록, 채점 (화면과 분리된 순수 로직)
   ========================================================= */
const Engine = (() => {
  let seq = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function newCtr(type) {
    return { id: 'c' + (++seq), type, liquid: 0, ice: 0, iceScoops: 0, layers: [], foam: 0,
             tops: [], log: [], bag: null, mixed: false, blended: false, steepStart: 0, steeped: false,
             openAdd: null, overflow: false };
  }
  const def = c => CONTAINERS[c.type];
  const iceVol = c => (def(c).cup || def(c).measure) && c.ice ? def(c).cap * (c.ice >= 2 ? 0.5 : 0.45) : 0;
  const fill = c => Math.min(1.05, (c.liquid + iceVol(c) + c.foam) / def(c).cap);
  const ctxOf = c => ({ type: c.type, total: Math.round(c.liquid), fill: fill(c), cap: def(c).cap });

  function addLayer(c, color, ml) {
    if (ml <= 0) return;
    const room = def(c).cap - (c.liquid + iceVol(c));
    if (ml > room) { c.overflow = true; ml = Math.max(0, room); }
    const last = c.layers[c.layers.length - 1];
    if (c.mixed && last) { last.color = mixColor(last.color, color, ml / (last.ml + ml)); last.ml += ml; }
    else if (last && last.color === color) last.ml += ml;
    else c.layers.push({ color, ml });
    c.liquid += ml;
  }

  /* 연속으로 붓는 액체(ml/g) — 같은 재료를 이어서 부으면 하나로 합쳐짐 */
  function pourLiquid(c, ing, amt) {
    const info = ING[ing];
    let ev = c.openAdd && c.log[c.log.length - 1] === c.openAdd && c.openAdd.ing === ing ? c.openAdd : null;
    if (!ev) { ev = { t: 'add', ing, amt: 0, unit: info.unit }; c.log.push(ev); c.openAdd = ev; }
    ev.amt += amt;
    addLayer(c, info.color, amt);
    ev.ctx = ctxOf(c);
    checkSteep(c);
    return ev;
  }
  function closePour(c) { c.openAdd = null; }

  function addCount(c, ing, n = 1) {
    const info = ING[ing];
    c.openAdd = null;
    c.log.push({ t: 'add', ing, amt: n, unit: info.unit, ctx: null });
    addLayer(c, info.color, (info.ml || 10) * n);
    const last = c.log[c.log.length - 1]; last.ctx = ctxOf(c);
  }
  function act(c, a) { c.openAdd = null; c.log.push({ t: 'act', a }); }

  function addIce(c) {
    if (c.type === 'blender') { c.iceScoops++; act(c, 'iceScoop'); c.liquid += 0; c.layers.push({ color: '#e6f4fb', ml: 120, ice: true }); c.liquid += 120; return; }
    act(c, 'ice'); c.ice = Math.min(2, c.ice + 1); // 얼음은 남은 공간을 채울 뿐 넘치지 않음
  }
  function addTopping(c, ing) { c.openAdd = null; c.log.push({ t: 'top', ing }); c.tops.push(ing); }
  function addBag(c, bag) { c.openAdd = null; c.log.push({ t: 'bag', bag }); c.bag = bag; checkSteep(c); }
  function addSoda(c) { c.openAdd = null; c.log.push({ t: 'act', a: 'soda' }); addLayer(c, ING.soda.color, 250); }
  function addLittleWater(c) { c.openAdd = null; c.log.push({ t: 'act', a: 'littleWater' }); addLayer(c, ING.water.color, 40); }
  function stir(c) { act(c, 'stir'); mixAll(c); }
  function blend(c) { act(c, 'blend'); mixAll(c); c.blended = true; c.ice = 0; }
  function steam(c, kind) { act(c, kind); c.foam += def(c).cap * (kind === 'steamMore' ? 0.12 : kind === 'steamLess' ? 0.03 : 0.06); }

  function mixAll(c) {
    const ls = c.layers.filter(l => l.ml > 0);
    if (!ls.length) { c.mixed = true; return; }
    let tot = 0, col = null;
    ls.forEach(l => { col = col ? mixColor(col, l.color, l.ml / (tot + l.ml)) : l.color; tot += l.ml; });
    c.layers = [{ color: col, ml: tot }]; c.mixed = true;
  }

  function checkSteep(c) {
    if (c.bag && !c.steepStart && c.log.some(e => e.t === 'add' && e.ing === 'hotwater')) c.steepStart = now() + 0.001;
  }
  /* 매 프레임 호출: 티백이 10초 우러나면 '우려놓기' 기록 */
  function tick(c) {
    if (c.bag && c.steepStart && !c.steeped && now() - c.steepStart >= STEEP_MS) { c.steeped = true; act(c, 'steep'); return true; }
    return false;
  }
  const STEEP_MS = 10000;
  function steepLeft(c) { return c.bag && c.steepStart && !c.steeped ? Math.max(0, STEEP_MS - (now() - c.steepStart)) : 0; }

  /* 용기 → 용기 붓기: 내용물과 기록이 통째로 옮겨감 */
  function pourInto(src, dst) {
    if (!src.liquid && !src.log.length) return false;
    closePour(dst);
    dst.log.push({ t: 'pour', from: src.type, items: src.log });
    src.layers.forEach(l => addLayer(dst, l.color, l.ml));
    if (src.ice && !dst.ice) dst.ice = src.ice;
    src.tops.forEach(t => dst.tops.push(t));
    if (src.bag && !dst.bag) dst.bag = src.bag;
    if (src.mixed && dst.layers.length <= 1) dst.mixed = true;
    dst.foam += src.foam;
    Object.assign(src, { liquid: 0, ice: 0, iceScoops: 0, layers: [], foam: 0, tops: [], log: [], bag: null,
                         mixed: false, blended: false, steepStart: 0, steeped: false, openAdd: null, overflow: false });
    checkSteep(dst);
    return true;
  }

  /* ---------------- 채점 ---------------- */
  function flatten(log, out = []) {
    log.forEach(e => { if (e.t === 'pour') flatten(e.items, out); else out.push(e); });
    return out;
  }
  function normalize(log) {
    const out = [];
    flatten(log).forEach(e => {
      const p = out[out.length - 1];
      if (e.t === 'add' && p && p.t === 'add' && p.ing === e.ing && p.unit === e.unit) {
        p.amt += e.amt; if (e.ctx) p.ctx = e.ctx; return;
      }
      if (e.t === 'act' && e.a === 'ice' && p && p.t === 'act' && (p.a === 'ice' || p.a === 'iceHeap')) { p.a = 'iceHeap'; return; }
      if (e.t === 'act' && e.a === 'iceScoop' && p && p.t === 'act' && p.a === 'iceScoop') { p.n++; return; }
      const c = { ...e }; if (c.a === 'iceScoop') c.n = 1;
      out.push(c);
    });
    return out;
  }

  function parseToken(t) { const i = t.indexOf(':'); return i < 0 ? [t, null] : [t.slice(0, i), t.slice(i + 1)]; }

  function match(tok, e) {
    if (!e) return false;
    const [k, v] = parseToken(tok);
    if (k === 'bag') return e.t === 'bag' && e.bag === v;
    if (k === 'iceScoop') return e.t === 'act' && e.a === 'iceScoop' && e.n === +v;
    if (ACTIONS[k] && !v) return e.t === 'act' && e.a === k;
    if (ING[k] && ING[k].how === 'topping') return e.t === 'top' && e.ing === k;
    if (e.t !== 'add' || e.ing !== k) return false;
    if (v === 'top') return e.ctx && e.ctx.fill >= 0.86;
    if (v === '2/3') return e.ctx && e.ctx.fill >= 0.56 && e.ctx.fill <= 0.78;
    if (v.startsWith('line')) return e.ctx && Math.abs(e.ctx.total - +v.slice(4)) <= 12;
    if (v.startsWith('nose')) return e.ctx && e.ctx.type === 'pitcher' && Math.abs(e.ctx.total - PITCHER_LEVEL[v]) <= 15;
    if (v.endsWith('g')) return e.unit === 'g' && Math.abs(e.amt - parseFloat(v)) <= 5;
    if (v.endsWith('P') || v.endsWith('S')) return e.unit === v.slice(-1) && e.amt === +v.slice(0, -1);
    if (ING[k].unit === 'shot') return e.amt === +v;
    return e.unit === 'ml' && Math.abs(e.amt - +v) <= 10;
  }

  /* 사람이 읽는 기록 */
  function eventLabel(e) {
    if (!e) return '(없음)';
    if (e.t === 'bag') return BAGS[e.bag].name;
    if (e.t === 'top') return ING[e.ing].name + (ING[e.ing].name.includes('토핑') ? '' : ' 토핑');
    if (e.t === 'act') return e.a === 'iceScoop' ? `얼음 ${e.n}스쿱` : ACTIONS[e.a];
    const n = ING[e.ing].name;
    if (e.unit === 'P') return `${n} ${e.amt}펌프`;
    if (e.unit === 'S') return `${n} ${e.amt}스푼`;
    if (e.unit === 'shot') return `${n} ${e.amt}shot`;
    if (e.unit === 'g') return `${n} ${Math.round(e.amt)}g`;
    let s = `${n} ${Math.round(e.amt)}ml`;
    if (e.ctx) {
      if (e.ctx.type === 'pitcher') s += ` (스팀컵 ${e.ctx.total}ml까지)`;
      else if (CONTAINERS[e.ctx.type].cup) s += ` (컵 ${Math.round(Math.min(1, e.ctx.fill) * 100)}% 채움)`;
      else if (CONTAINERS[e.ctx.type].measure) s += ` (계량컵 ${e.ctx.total}ml 선)`;
    }
    return s;
  }

  /* LCS 정렬로 빠진 단계 / 추가된 단계 / 틀린 단계를 구분 */
  function grade(recipe, ctr) {
    const evs = normalize(ctr.log).filter(e => !(e.t === 'act' && e.a === 'steep' && !recipe.steps.includes('steep')));
    const R = recipe.steps, n = R.length, m = evs.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      dp[i][j] = match(R[i], evs[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const raw = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && match(R[i], evs[j])) { raw.push({ ok: true, want: tokenLabel(R[i]), got: eventLabel(evs[j]) }); i++; j++; }
      else if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) { raw.push({ ok: false, kind: 'missing', want: tokenLabel(R[i]), got: null }); i++; }
      else { raw.push({ ok: false, kind: 'extra', want: null, got: eventLabel(evs[j]) }); j++; }
    }
    /* 빠진 단계 바로 옆의 추가 단계는 '틀린 단계' 하나로 합침 */
    const rows = [];
    for (let k = 0; k < raw.length; k++) {
      const a = raw[k], b = raw[k + 1];
      if (b && !a.ok && !b.ok && a.kind !== b.kind) {
        rows.push({ ok: false, kind: 'wrong', want: a.want || b.want, got: a.got || b.got }); k++;
      } else rows.push(a);
    }
    const cupOk = ctr.type === recipe.cup;
    const ok = cupOk && rows.every(r => r.ok) && !ctr.overflow;
    return { ok, cupOk, rows, overflow: ctr.overflow, cupWant: CONTAINERS[recipe.cup].name, cupGot: CONTAINERS[ctr.type].name };
  }

  /* 색 섞기 */
  function mixColor(a, b, t) {
    const pa = hex(a), pb = hex(b);
    return '#' + pa.map((v, k) => Math.round(v + (pb[k] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }

  return { newCtr, pourLiquid, closePour, addCount, act, addIce, addTopping, addBag, addSoda, addLittleWater,
           stir, blend, steam, pourInto, tick, steepLeft, normalize, grade, match, fill, iceVol, eventLabel, mixColor };
})();
if (typeof module !== 'undefined') module.exports = Engine;
