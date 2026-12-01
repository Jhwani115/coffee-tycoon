// 작업대 도구 전수 검사 (실제 드래그) — 서버를 띄운 뒤: node tests/stations.check.js http://127.0.0.1:8765/
// 1) 모든 스푼 통 · 펌프 · 병 · 토핑 · 티백을 컵에 넣어 보고 기록된 재료와 단위를 확인
// 2) 모든 레시피의 모든 재료가 작업대에 맞는 도구(단위)로 있는지 확인
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8765/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ ...devices['iPhone 13'] });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(500); await p.tap('#go'); await p.waitForTimeout(400);
  let fail = 0; const bad = m => { fail++; console.log('  ✕', m); };

  const stationOf = sel => p.evaluate(s => [...document.querySelectorAll('.station')].findIndex(st => st.querySelector(s)), sel);
  const show = async i => { await p.evaluate(i => { const s = document.getElementById('stations'); s.scrollLeft = i * s.clientWidth; }, i); await p.waitForTimeout(200); };
  const center = async sel => { const bb = await p.locator(sel).first().boundingBox(); return [bb.x + bb.width / 2, bb.y + bb.height / 2]; };
  const drag = async (from, to) => { const [x1, y1] = await center(from), [x2, y2] = await center(to);
    await p.mouse.move(x1, y1); await p.mouse.down(); await p.mouse.move(x1 + 10, y1 + 10, { steps: 2 }); await p.mouse.move(x2, y2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(200); };
  const freshCup = async (spot = 't0') => { await p.evaluate(sp => { Object.values(__game.ctrs).forEach(c => __game.placeCtr(c, null)); for (const k in __game.ctrs) delete __game.ctrs[k]; __game.spawn('icecup', sp); }, spot); await p.waitForTimeout(100); };
  const events = () => p.evaluate(() => { const c = Object.values(__game.ctrs)[0]; return __game.Engine.normalize(c.log).map(e => ({ t: e.t, ing: e.ing, unit: e.unit, amt: Math.round(e.amt || 0), bag: e.bag, label: __game.Engine.eventLabel(e) })); });

  const srcs = await p.evaluate(() => [...document.querySelectorAll('[data-src]')].map(e => e.dataset.src));
  const pumps = await p.evaluate(() => [...document.querySelectorAll('[data-pump]')].map(e => e.dataset.pump));

  console.log('■ 스푼 통 (2번씩 넣어서 2스푼인지)');
  for (const s of srcs.filter(s => s.startsWith('spoon:'))) {
    const k = s.slice(6), sel = `[data-src="${s}"]`; await show(await stationOf(sel)); await freshCup();
    await drag(sel, '[data-spot="t0"] .ctr'); await drag(sel, '[data-spot="t0"] .ctr');
    const ev = await events();
    const ok = ev.length === 1 && ev[0].ing === k && ev[0].unit === 'S' && ev[0].amt === 2;
    console.log(ok ? '  ○' : '  ✕', ev.map(e => e.label).join(', ')); if (!ok) fail++;
  }
  console.log('■ 펌프 (펌프 아래 컵, 3번)');
  for (const k of pumps) {
    await show(await stationOf(`[data-pump="${k}"]`)); await freshCup('pump');
    for (let i = 0; i < 3; i++) { await p.tap(`[data-pump="${k}"]`); await p.waitForTimeout(320); }
    const ev = await events(); const ok = ev.length === 1 && ev[0].ing === k && ev[0].unit === 'P' && ev[0].amt === 3;
    console.log(ok ? '  ○' : '  ✕', ev.map(e => e.label).join(', ')); if (!ok) fail++;
  }
  console.log('■ 병 (ml은 75ml, g는 저울에서 30g)');
  for (const s of srcs.filter(s => s.startsWith('pour:') || s.startsWith('weigh:'))) {
    const [kind, k] = s.split(':'), sel = `[data-src="${s}"]`; const st = await stationOf(sel); await show(st);
    await freshCup(kind === 'weigh' ? 'scale' : 't0');
    await drag(sel, `[data-spot="${kind === 'weigh' ? 'scale' : 't0'}"] .ctr`);
    const v = kind === 'weigh' ? 'g30' : 'ml75';
    await p.waitForSelector(`#modal.open .amt[data-v="${v}"]`, { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(400);
    await p.click(`.amt[data-v="${v}"]`).catch(() => bad(s + ' 양 고르기 창이 안 뜸')); await p.waitForTimeout(1400);
    const ev = await events(); const want = kind === 'weigh' ? ['g', 30] : ['ml', 75];
    const ok = ev.length === 1 && ev[0].ing === k && ev[0].unit === want[0] && ev[0].amt === want[1];
    console.log(ok ? '  ○' : '  ✕', ev.map(e => e.label).join(', ')); if (!ok) fail++;
  }
  console.log('■ 토핑 · 티백');
  for (const s of srcs.filter(s => s.startsWith('top:') || s.startsWith('bag:'))) {
    const sel = `[data-src="${s}"]`; await show(await stationOf(sel)); await freshCup();
    await drag(sel, '[data-spot="t0"] .ctr');
    const ev = await events(), [kind, k] = s.split(':');
    const ok = ev.length === 1 && (kind === 'top' ? ev[0].t === 'top' && ev[0].ing === k : ev[0].t === 'bag' && ev[0].bag === k);
    console.log(ok ? '  ○' : '  ✕', ev.map(e => e.label).join(', ')); if (!ok) fail++;
  }

  console.log('■ 레시피 재료 ↔ 작업대 도구');
  const need = await p.evaluate(() => {
    const out = new Set();
    MENU.forEach(m => ['ICE', 'HOT'].forEach(t => m[t] && m[t].steps.filter(tok => tok[0] !== '|').forEach(tok => out.add(tok))));
    return [...out];
  });
  const has = new Set(srcs), pumpSet = new Set(pumps);
  for (const tok of need) {
    if (tok[0] === '|') continue;   // 용기 구간 제목
    const [k, v] = tok.split(':');
    const isTop = await p.evaluate(k => !!(ING[k] && ING[k].how === 'topping'), k);
    let ok = true, why = '';
    if (k === 'bag') ok = has.has('bag:' + v);
    else if (['ice', 'iceHeap', 'iceScoop'].includes(k)) ok = has.has('scoop');
    else if (['steam', 'steamMore', 'steamLess', 'blend', 'steep'].includes(k)) ok = true;
    else if (k === 'stir') ok = has.has('stir');
    else if (k === 'soda') ok = has.has('soda');
    else if (k === 'littleWater') ok = has.has('little');
    else if (isTop) ok = has.has('top:' + k);
    else if (k === 'shot' || k === 'ristretto') ok = true;
    else if (v.endsWith('S')) { ok = has.has('spoon:' + k); why = '스푼 통'; }
    else if (v.endsWith('P')) { ok = pumpSet.has(k); why = '펌프'; }
    else if (v.endsWith('g')) { ok = has.has('weigh:' + k); why = '저울용 병'; }
    else { ok = k === 'hotwater' || has.has('pour:' + k); why = '붓는 병'; }
    if (!ok) bad(`${tok} → 작업대에 ${why || '도구'}가 없음`);
  }
  console.log(`  레시피 재료 ${need.length}종 확인`);
  console.log(errs.length ? '페이지 오류: ' + errs.join(' / ') : '페이지 오류 없음');
  console.log(fail ? `실패 ${fail}` : '모두 통과'); await b.close(); process.exit(fail ? 1 : 0);
})();
