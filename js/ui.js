/* =========================================================
   화면 · 조작 (드래그 앤 드롭)
   ========================================================= */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const app = $('#app');

  /* ---------------- 저장 ---------------- */
  const SAVE_KEY = '10000lab-practice-v1';
  const save = {
    money: 0, made: 0, correct: 0, streak: 0, best: 0,
    cats: CATEGORIES.map(c => c.id), soldOut: {}, showRecipe: true, sfx: true, bgm: true, stats: {},
  };
  try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  /* ---------------- 상태 ---------------- */
  const ctrs = {};            // id → container
  const spots = {};           // spotId → container id
  let order = null, customer = null, lastOrderKey = '';
  let busy = { machine: false, steam: false, blend: false };
  let tare = 0;

  /* ---------------- 작업대(스테이션) 만들기 ---------------- */
  const tile = (src, art, label, extra = '') => `<div class="src" data-src="${src}" ${extra}>${art}<span class="lbl">${label}</span></div>`;
  const spot = (id, label, cls = '') => `<div class="spot ${cls}" data-spot="${id}"><span class="spot-lbl">${label}</span></div>`;

  const STATIONS = [
    { id: 'cups', tab: '컵', icon: '🥤', html: () => `
      <div class="shelf"><div class="shelf-title">컵 디스펜서</div><div class="row">
        ${['icecup', 'icecupS', 'hotcup', 'hotcupS'].map(t => tile('cup:' + t, Art.A.cupStack(t), CONTAINERS[t].name)).join('')}
      </div></div>
      <div class="shelf"><div class="shelf-title">도구</div><div class="row">
        ${['shotglass', 'measureS', 'measureL', 'pitcher', 'blender'].map(t => tile('cup:' + t, Art.vessel(Engine.newCtr(t)), CONTAINERS[t].name)).join('')}
      </div></div>
      <div class="hint">탭하면 아래 작업 칸에 놓이고, 끌어서 원하는 자리에 놓을 수도 있어요</div>` },
    { id: 'machine', tab: '머신', icon: '☕', html: () => `
      <div class="machine">
        <div class="m-steam">
          <div class="wand"><div class="wand-pipe"></div><div class="puffs"><i></i><i></i><i></i></div></div>
          ${spot('steam', '스팀컵', 'small')}
          <div class="btn-col">
            <button class="mbtn" data-act="steam">스팀</button>
            <button class="mbtn" data-act="steamMore">거품 많이</button>
            <button class="mbtn" data-act="steamLess">거품 적게</button>
          </div>
        </div>
        <div class="m-group">
          <div class="m-body">
            <div class="m-gauges"><i></i><i class="big"></i><i></i></div>
            <div class="m-buttons">
              <button class="mbtn shotbtn" data-act="shot">에스프레소</button>
              <button class="mbtn shotbtn" data-act="ristretto">리스트레토</button>
            </div>
          </div>
          <div class="grouphead"><div class="porta"></div><div class="spouts"><b class="sp l"></b><b class="sp r"></b></div></div>
          <div class="drip">
            ${spot('m-L', '왼쪽', 'small')}${spot('m-C', '가운데', 'small')}${spot('m-R', '오른쪽', 'small')}
          </div>
          <div class="hint small">가운데 = 두 갈래 모두(2샷) · 한쪽 = 한 갈래(1샷)</div>
        </div>
      </div>` },
    { id: 'ice', tab: '얼음·물', icon: '🧊', html: () => `
      <div class="row wrap">
        <div class="icebin">${Art.svg(130, 82, `<rect x="4" y="18" width="122" height="60" rx="8" fill="#c7ccd3" stroke="${Art.L}" stroke-width="3"/><rect x="11" y="25" width="108" height="46" rx="5" fill="#e3f1f8" stroke="${Art.L}" stroke-width="2"/>${[[16, 36], [32, 30], [48, 38], [64, 31], [80, 39], [96, 32], [24, 50], [40, 54], [58, 51], [76, 55], [94, 50]].map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="12" rx="3" fill="#fff" stroke="#8fbcd6" stroke-width="1.6"/>`).join('')}<text x="65" y="13" text-anchor="middle" font-size="11" fill="${Art.L}">제빙기</text>`)}
          ${tile('scoop', Art.A.scoop(), '얼음 스쿱')}</div>
        <div class="hotwater">
          <div class="hw-body"><span>온수기</span><div class="hw-spout"></div><div class="hw-stream"></div></div>
          ${spot('hw', '컵 놓는 곳', 'small')}
          <button class="mbtn hold" data-act="hotwater">온수 받기</button>
        </div>
      </div>
      <div class="row">
        ${tile('pour:water', Art.A.pitcherWater('정수'), '물 (정수)')}
        ${tile('little', Art.A.littleCup(), '물 조금')}
        ${tile('stir', Art.A.barspoon(), '바스푼')}
      </div>` },
    { id: 'fridge', tab: '냉장고', icon: '🧊', html: () => `
      <div class="fridge"><div class="fridge-title">테이블 냉장고</div><div class="row wrap">
        ${tile('pour:milk', Art.A.carton('우유', '#8fc2e6'), '우유')}
        ${tile('pour:coldbrew', Art.A.bottle('콜드브루', '#4a2614'), '콜드브루')}
        ${tile('pour:chocoBase', Art.A.bottle('초코', '#5b3420'), '초코베이스')}
        ${tile('pour:matchaBase', Art.A.bottle('말차', '#7aa344'), '말차베이스')}
        ${tile('pour:condBase', Art.A.bottle('연유', '#f6e7c4'), '연유베이스')}
        ${tile('pour:masterBase', Art.A.bottle('마스터', '#f3ecdf'), '마스터베이스')}
        ${tile('pour:milkteaBase', Art.A.bottle('밀크티', '#c89a6a'), '밀크티베이스')}
        ${tile('soda', Art.A.can(), '탄산수 캔')}
      </div></div>
      <div class="hint">병을 용기 위로 끌어다 놓으면 양을 고를 수 있어요</div>` },
    { id: 'syrup', tab: '시럽·저울', icon: '⚖️', html: () => `
      <div class="pumps">
        <div class="pump-rack">
          <div class="pump" data-pump="vanilla">${Art.A.pumpBottle('바닐라', '#f6e3a2')}<div class="pstream"></div><span class="lbl">바닐라시럽</span></div>
          <div class="pump" data-pump="sugar">${Art.A.pumpBottle('설탕', '#f4f1e8')}<div class="pstream"></div><span class="lbl">설탕시럽</span></div>
        </div>
        ${spot('pump', '펌프 아래', 'small')}
        <div class="hint small">컵을 펌프 아래에 놓고 펌프를 누르면 1P</div>
      </div>
      <div class="scale-area">
        <div class="row">${tile('weigh:caramel', Art.A.squeeze('카라멜', '#d99a5b'), '카라멜시럽 (g)')}${tile('weigh:strawBase', Art.A.bottle('딸기', '#e0404f', '#f4a7a0'), '딸기베이스 (g)')}</div>
        <div class="scale">${spot('scale', '저울', 'small')}<div class="scale-base"><div class="scale-disp" id="scaleDisp">0g</div><button class="mbtn tiny" data-act="tare">영점</button></div></div>
      </div>` },
    { id: 'powder', tab: '파우더', icon: '🥄', html: () => `
      <div class="grid4">${['yogurtPowder', 'grainPowder', 'icedteaPowder', 'matchaPowder', 'cncPowder', 'mintPowder', 'coconutPowder', 'javachip', 'chunkchip', 'cookieCrumb', 'cowhip', 'panela']
        .map(k => tile('spoon:' + k, Art.A.bin(ING[k].color), ING[k].name)).join('')}</div>
      <div class="hint">통을 컵 위로 끌어다 놓으면 1스푼(S)</div>` },
    { id: 'base', tab: '베이스·청', icon: '🍋', html: () => `
      <div class="grid4">${['milkteaBase', 'strawBase', 'lemonBase', 'grapeBase', 'gfBase', 'blueBase', 'peachBase', 'lemonCheong', 'gfCheong', 'yujaCheong', 'aloe']
        .map(k => tile('spoon:' + k, Art.A.jar(ING[k].name.replace('베이스', '').replace('토핑', ''), ING[k].color), ING[k].name + ' (S)')).join('')}</div>
      <div class="hint">통을 컵 위로 끌어다 놓으면 1스푼(S)</div>` },
    { id: 'blender', tab: '블렌더', icon: '🌀', html: () => `
      <div class="blender-st">
        <div class="bl-spot">${spot('blend', '블렌더 용기 놓는 곳')}</div>
        <div class="bl-base"><div class="bl-dial"></div><button class="mbtn" data-act="blend">블렌딩</button></div>
        <div class="hint">블렌더 용기는 '컵' 칸에 있어요 · 재료를 다 넣고 여기에 올려 블렌딩</div>
      </div>` },
    { id: 'topping', tab: '토핑·티', icon: '🍓', html: () => `
      <div class="grid5">
        ${tile('top:whip', Art.A.whipper(), '생크림')}
        ${tile('top:caramelDrizzle', Art.A.squeeze('드리즐', '#c98543'), '카라멜 드리즐')}
        ${['cinnamon', 'beanCrumb', 'cookieTop', 'chunkTop', 'coconutChip', 'sugarTop'].map(k => tile('top:' + k, Art.A.shaker(ING[k].color), ING[k].name)).join('')}
        ${tile('top:oreo', Art.A.oreo(), '오레오쿠키')}
        ${Object.keys(BAGS).map(b => tile('bag:' + b, Art.A.teabag(BAGS[b].color), BAGS[b].name.replace(' 티백', ''))).join('')}
      </div>` },
  ];

  function buildBench() {
    $('#stations').innerHTML = STATIONS.map(s => `<section class="station st-${s.id}" data-st="${s.id}"><div class="st-inner">${s.html()}</div></section>`).join('');
    $('#tabs').innerHTML = STATIONS.map((s, i) => `<button class="tab" data-i="${i}"><span>${s.icon}</span>${s.tab}</button>`).join('');
    $$('#tabs .tab').forEach(b => b.onclick = () => { const st = $('#stations'); st.scrollTo({ left: b.dataset.i * st.clientWidth, behavior: 'smooth' }); });
    $('#stations').addEventListener('scroll', updTabs, { passive: true });
    updTabs();
  }
  function updTabs() {
    const st = $('#stations'); const p = Math.round(st.scrollLeft / st.clientWidth);
    $$('#tabs .tab').forEach((b, i) => b.classList.toggle('on', i === p));
    // 탭 줄만 움직임 (scrollIntoView 는 게임 화면 전체까지 밀어 버림)
    const on = $('#tabs .tab.on'), bar = $('#tabs');
    if (on) {
      if (on.offsetLeft < bar.scrollLeft) bar.scrollLeft = on.offsetLeft - 6;
      else if (on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = on.offsetLeft + on.offsetWidth - bar.clientWidth + 6;
    }
    app.scrollLeft = 0;
  }

  /* ---------------- 용기 그리기 ---------------- */
  const spotEl = id => $(`.spot[data-spot="${id}"]`);
  const spotOf = cid => Object.keys(spots).find(k => spots[k] === cid);
  function renderCtr(c) {
    const sId = spotOf(c.id); if (!sId) return;
    const s = spotEl(sId); let el = s.querySelector('.ctr');
    if (!el) { el = document.createElement('div'); el.className = 'ctr'; s.appendChild(el); }
    el.dataset.cid = c.id;
    const left = Engine.steepLeft(c);
    el.innerHTML = Art.vessel(c) + (left ? `<span class="steep">🍵 ${Math.ceil(left / 1000)}</span>` : '');
    s.classList.add('full');
    if (sId === 'scale') updScale();
  }
  function placeCtr(c, sId) {
    const old = spotOf(c.id);
    if (old) { delete spots[old]; const os = spotEl(old); os.classList.remove('full'); const e = os.querySelector('.ctr'); if (e) e.remove(); if (old === 'scale') updScale(); }
    if (sId) { spots[sId] = c.id; renderCtr(c); }
  }
  function removeCtr(c) { placeCtr(c, null); delete ctrs[c.id]; }
  function clearAll() { Object.values(ctrs).forEach(removeCtr); }
  const freeTray = () => ['t0', 't1', 't2', 't3'].find(k => !spots[k]);
  function spotAllowed(sId) {
    if (spots[sId]) return '이미 놓여 있어요';
    if (sId === 'm-C' && (spots['m-L'] || spots['m-R'])) return '양쪽 잔을 먼저 치워요';
    if ((sId === 'm-L' || sId === 'm-R') && spots['m-C']) return '가운데 잔을 먼저 치워요';
    return '';
  }
  function spawn(type, sId) {
    sId = sId || freeTray();
    if (!sId) return toast('작업 칸이 가득 찼어요. 쓰지 않는 용기는 휴지통에 버려요');
    const why = spotAllowed(sId); if (why) return toast(why);
    const c = Engine.newCtr(type); ctrs[c.id] = c; placeCtr(c, sId);
    Sound.play('teabag', 0.6, 1.4);
    return c;
  }

  /* ---------------- 저울 ---------------- */
  const EMPTY_W = { icecup: 14, icecupS: 11, hotcup: 12, hotcupS: 10, shotglass: 95, measureS: 60, measureL: 120, pitcher: 280, blender: 900 };
  function gross() { const c = ctrs[spots.scale]; return c ? EMPTY_W[c.type] + c.liquid : 0; }
  function updScale() { const d = $('#scaleDisp'); if (d) d.textContent = Math.round(gross() - tare) + 'g'; }

  /* ---------------- 드래그 앤 드롭 ---------------- */
  let drag = null;
  const ghostLayer = $('#ghosts');
  function hitAt(x, y) {
    const els = document.elementsFromPoint(x, y);
    for (const e of els) {
      const t = e.closest && e.closest('.ctr, .spot, #trash, #serve');
      if (t) return t;
    }
    return null;
  }
  function makeGhost(html, x, y, cls = '') {
    const g = document.createElement('div'); g.className = 'ghost ' + cls; g.innerHTML = html;
    ghostLayer.appendChild(g); moveGhost(g, x, y); return g;
  }
  function moveGhost(g, x, y) { const r = app.getBoundingClientRect(); g.style.left = (x - r.left) + 'px'; g.style.top = (y - r.top) + 'px'; }

  app.addEventListener('pointerdown', e => {
    if (e.button > 0 || $('.modal.open')) return;
    const src = e.target.closest('.src'), ce = e.target.closest('.ctr');
    if (!src && !ce) return;
    e.preventDefault();
    drag = { x0: e.clientX, y0: e.clientY, started: false, src: src && src.dataset.src, srcEl: src, cid: ce && ce.dataset.cid, el: src || ce, pid: e.pointerId };
    try { (src || ce).setPointerCapture(e.pointerId); } catch (_) {}
  });
  app.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.started) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
      startDrag(e);
    }
    moveGhost(drag.ghost, e.clientX, e.clientY);
    const t = hitAt(e.clientX, e.clientY);
    setHover(t);
    edgeSwitch(e.clientX, e.clientY);
  });

  /* 끄는 중에 탭 위나 화면 양 끝에 잠깐 머물면 다른 칸으로 이동 */
  let edge = { key: '', t: 0 };
  function edgeSwitch(x, y) {
    const st = $('#stations'), r = st.getBoundingClientRect(), page = Math.round(st.scrollLeft / st.clientWidth);
    let goal = null, key = '';
    const tabEl = document.elementsFromPoint(x, y).map(el => el.closest && el.closest('.tab')).find(Boolean);
    if (tabEl) { goal = +tabEl.dataset.i; key = 'tab' + goal; }
    else if (y > r.top && y < r.bottom && x < r.left + 22 && page > 0) { goal = page - 1; key = 'L' + page; }
    else if (y > r.top && y < r.bottom && x > r.right - 22 && page < STATIONS.length - 1) { goal = page + 1; key = 'R' + page; }
    if (goal === null || goal === page) { edge = { key: '', t: 0 }; return; }
    const now = performance.now();
    if (edge.key !== key) { edge = { key, t: now }; return; }
    if (now - edge.t > 380) { st.scrollTo({ left: goal * st.clientWidth, behavior: 'smooth' }); edge = { key: '', t: 0 }; }
  }
  app.addEventListener('pointerup', e => endDrag(e));
  app.addEventListener('pointercancel', e => endDrag(e, true));

  function startDrag(e) {
    drag.started = true;
    const s = drag.src || '';
    let html, cls = '';
    if (drag.cid) { const c = ctrs[drag.cid]; html = Art.vessel(c); drag.el.classList.add('lifted'); }
    else if (s.startsWith('spoon:')) { html = `<div class="spoonful" style="--c:${ING[s.slice(6)].color}">${Art.A.spoon()}</div>`; cls = 'tool'; }
    else if (s === 'scoop') { html = `<div class="scoopful">${Art.A.scoop()}</div>`; cls = 'tool'; }
    else { html = drag.srcEl.querySelector('svg, .stack').outerHTML; cls = 'tool'; }
    if (s.startsWith('pour:') || s.startsWith('weigh:')) { drag.pourKind = s.split(':')[0]; drag.ing = s.split(':')[1]; cls += ' bottle'; }
    drag.ghost = makeGhost(html, e.clientX, e.clientY, cls);
  }
  let hoverEl = null;
  function setHover(t) {
    if (hoverEl === t) return;
    if (hoverEl) hoverEl.classList.remove('hover');
    hoverEl = t; if (t) t.classList.add('hover');
  }

  /* 병을 대고 붓기 */
  function updatePourTarget(t) {
    const c = t && t.classList.contains('ctr') ? ctrs[t.dataset.cid] : null;
    if (c && drag.pourTarget !== c) {
      stopPouring();
      drag.pourTarget = c; drag.pourWait = performance.now();
    } else if (!c && drag.pourTarget) stopPouring();
  }
  function stopPouring() {
    if (drag && drag.pourTarget) { Engine.closePour(drag.pourTarget); drag.pourTarget = null; drag.pouring = false; }
    if (drag && drag.ghost) drag.ghost.classList.remove('pouring');
    Sound.stop('pour'); hideReadout(); $('#pourStream').classList.remove('on');
  }

  function endDrag(e, cancel) {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    const d = drag; setHover(null);
    if (!d.started) { drag = null; return tap(d); }
    stopPouring();
    const t = cancel ? null : hitAt(e.clientX, e.clientY);
    d.ghost.remove(); if (d.cid && d.el) d.el.classList.remove('lifted');
    drag = null;
    if (!t) return;
    if (d.pourKind) {
      const c = t.classList.contains('ctr') ? ctrs[t.dataset.cid] : null;
      if (!c) return toast('용기 위에 놓아야 해요');
      if (d.pourKind === 'weigh' && spotOf(c.id) !== 'scale') return toast('g으로 재는 재료예요. 용기를 저울 위에 올려요');
      return pourPicker(c, d.ing);
    }
    drop(d, t, e);
  }

  /* ---------------- 양 고르기 ---------------- */
  const ML_OPTS = [25, 50, 70, 75, 90, 100, 125, 150, 175, 200, 250, 300];
  const G_OPTS = [20, 30, 40, 50, 60, 90, 120];
  function pourPicker(c, ing) {
    const d = CONTAINERS[c.type], info = ING[ing], isG = info.unit === 'g';
    const btn = (v, label) => `<button class="btn amt" data-v="${v}">${label}</button>`;
    let html = `<h2>${info.name}</h2><div class="sub">→ ${d.name}${isG ? ` · 저울 ${Math.round(gross() - tare)}g` : ''}</div>`;
    if (isG) html += `<h3 class="ph">무게</h3><div class="amts">${G_OPTS.map(v => btn('g' + v, v + 'g')).join('')}</div>`;
    else {
      html += `<h3 class="ph">양</h3><div class="amts">${ML_OPTS.map(v => btn('ml' + v, v + 'ml')).join('')}</div>`;
      if (d.cup) html += `<h3 class="ph">컵 기준</h3><div class="amts wide">${btn('top', '컵 상단까지')}${btn('2/3', '컵 3분의 2까지')}</div>`;
      if (d.measure) html += `<h3 class="ph">계량컵 눈금</h3><div class="amts">${d.marks.map(v => btn('line' + v, v + 'ml 선까지')).join('')}</div>`;
      if (d.pitcher) html += `<h3 class="ph">스팀컵 코 기준</h3><div class="amts wide">${Object.keys(PITCHER_LEVEL).map(k => btn(k, PITCHER_LABEL[k])).join('')}</div>`;
    }
    html += `<div class="btns"><button class="btn" id="pcancel">취소</button></div>`;
    modal(html);
    $('#pcancel').onclick = closeModal;
    $$('#modalCard .amt').forEach(b => b.onclick = () => {
      const v = b.dataset.v, cap = d.cap, now = c.liquid + Engine.iceVol(c) + c.foam;
      let amt;
      if (v.startsWith('ml')) amt = +v.slice(2);
      else if (v.startsWith('g')) amt = +v.slice(1);
      else if (v === 'top') amt = cap * 0.93 - now;
      else if (v === '2/3') amt = cap * 0.67 - now;
      else if (v.startsWith('line')) amt = +v.slice(4) - c.liquid;
      else amt = PITCHER_LEVEL[v] - c.liquid;
      amt = Math.round(amt);
      if (amt <= 0) return toast('이미 그 높이까지 차 있어요');
      closeModal(); animatePour(c, ing, amt, b.textContent);
    });
  }
  /* 고른 양만큼 천천히 부어지는 모습 */
  function animatePour(c, ing, amt, label) {
    const sId = spotOf(c.id); if (!sId) return;
    const el = spotEl(sId), r = el.getBoundingClientRect();
    const src = ing === 'hotwater' ? null : $(`.src[data-src$=":${ing}"] svg`);
    const g = src ? makeGhost(src.outerHTML, r.left + r.width / 2 + 22, r.top + 10, 'tool bottle pouring') : null;
    const st = $('#pourStream'), a = app.getBoundingClientRect();
    st.style.background = ING[ing].color; st.style.left = (r.left - a.left + r.width / 2 - 2) + 'px';
    st.style.top = (r.top - a.top - 14) + 'px'; st.style.height = (r.height * 0.55) + 'px'; st.classList.add('on');
    if (ing === 'hotwater') $('.hw-stream').classList.add('on');
    Sound.loop('pour', 'pour', 0.8);
    const T = Math.min(1600, 500 + amt * 4), t0 = performance.now(); let done = 0;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / T), want = amt * k;
      if (want > done) { Engine.pourLiquid(c, ing, want - done); done = want; renderCtr(c); }
      if (k < 1 && ctrs[c.id]) return requestAnimationFrame(step);
      Engine.closePour(c); Sound.stop('pour'); st.classList.remove('on'); $('.hw-stream').classList.remove('on');
      if (g) g.remove();
      toast(`${ING[ing].name} ${label} 부었어요`);
    };
    requestAnimationFrame(step);
  }

  function tap(d) {
    if (d.src && d.src.startsWith('cup:')) return spawn(d.src.slice(4));
    if (d.cid) return showContents(ctrs[d.cid]);
    if (d.src && (d.src.startsWith('pour:') || d.src.startsWith('weigh:'))) return toast('병을 용기 위로 끌어다 놓으면 양을 고를 수 있어요');
    toast('용기 위로 끌어다 놓아요');
  }

  function drop(d, t, e) {
    const target = t.classList.contains('ctr') ? ctrs[t.dataset.cid] : null;
    const s = d.src || '';
    // ---- 용기 옮기기 / 붓기 / 버리기 / 서빙
    if (d.cid) {
      const c = ctrs[d.cid]; if (!c) return;
      if (t.id === 'trash') { removeCtr(c); Sound.play('trash'); return; }
      if (t.id === 'serve') return serve(c);
      if (target && target !== c) return pourCtr(c, target, t);
      if (t.classList.contains('spot') && !t.classList.contains('full')) {
        const why = spotAllowed(t.dataset.spot); if (why) return toast(why);
        placeCtr(c, t.dataset.spot); Sound.play('teabag', 0.5, 1.6); return;
      }
      return;
    }
    // ---- 새 컵 꺼내기
    if (s.startsWith('cup:')) {
      if (t.classList.contains('spot') && !t.classList.contains('full')) return spawn(s.slice(4), t.dataset.spot);
      return spawn(s.slice(4));
    }
    if (!target) return toast('용기 위에 놓아야 해요');
    if (s.startsWith('spoon:')) { const k = s.slice(6); Engine.addSpoon(target, k, 1); fx(t, 'spoon', ING[k].color); Sound.play('powder', 0.9, 1.2); return renderCtr(target); }
    if (s === 'scoop') { Engine.addIce(target); fx(t, 'ice'); Sound.play('iceScoop'); setTimeout(() => Sound.play('iceGlass', 0.7), 250); return renderCtr(target); }
    if (s.startsWith('top:')) { const k = s.slice(4); Engine.addTopping(target, k); fx(t, 'top', ING[k].color); Sound.play(k === 'whip' ? 'whip' : 'powder', 0.8); return renderCtr(target); }
    if (s.startsWith('bag:')) { Engine.addBag(target, s.slice(4)); Sound.play('teabag'); return renderCtr(target); }
    if (s === 'little') { Engine.addLittleWater(target); fx(t, 'pour', ING.water.color); Sound.play('pour', 0.6, 1.2); setTimeout(() => Sound.stop('pour'), 400); return renderCtr(target); }
    if (s === 'stir') { lockAnim(t, 'stirring', 1000); Sound.play('stir'); setTimeout(() => { Engine.stir(target); renderCtr(target); }, 900); return; }
    if (s === 'soda') {
      Sound.play('canOpen'); lockAnim(t, 'soda', 1300);
      setTimeout(() => { Sound.loop('pour'); }, 300);
      setTimeout(() => { Sound.stop('pour'); Engine.addSoda(target); renderCtr(target); }, 1300); return;
    }
  }

  function pourCtr(src, dst, dstEl) {
    if (!src.liquid && !src.log.length) return toast(`${CONTAINERS[src.type].short}이(가) 비어 있어요`);
    const g = makeGhost(Art.vessel(src), 0, 0, 'pour-anim');
    const r = dstEl.getBoundingClientRect(); moveGhost(g, r.left + r.width / 2 + 26, r.top - 6);
    Sound.loop('pour', 'pour2');
    setTimeout(() => {
      Engine.pourInto(src, dst); renderCtr(src); renderCtr(dst); g.remove(); Sound.stop('pour2');
    }, 750);
  }

  function fx(t, kind, color) {
    const r = t.getBoundingClientRect(), a = app.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'fx fx-' + kind; f.style.setProperty('--c', color || '#fff');
    f.style.left = (r.left - a.left + r.width / 2) + 'px'; f.style.top = (r.top - a.top + 4) + 'px';
    ghostLayer.appendChild(f); setTimeout(() => f.remove(), 800);
  }
  function lockAnim(t, cls, ms) { const f = document.createElement('div'); f.className = 'fx fx-' + cls; const r = t.getBoundingClientRect(), a = app.getBoundingClientRect();
    f.style.left = (r.left - a.left + r.width / 2) + 'px'; f.style.top = (r.top - a.top) + 'px'; ghostLayer.appendChild(f); setTimeout(() => f.remove(), ms); }

  /* 붓는 중 표시 */
  function showReadout(c, text) {
    const sId = spotOf(c.id); if (!sId) return;
    const r = spotEl(sId).getBoundingClientRect(), a = app.getBoundingClientRect(); const ro = $('#readout');
    ro.textContent = text; ro.style.left = (r.left - a.left + r.width / 2) + 'px'; ro.style.top = (r.top - a.top - 8) + 'px'; ro.classList.add('on');
  }
  function hideReadout() { $('#readout').classList.remove('on'); }

  /* ---------------- 머신 · 버튼 ---------------- */
  let holdHW = null;
  app.addEventListener('pointerdown', e => {
    const b = e.target.closest('.mbtn'); if (b) { e.preventDefault(); press(b, e); }
    const p = e.target.closest('.pump'); if (p) { e.preventDefault(); pump(p); }
  });
  const releaseHW = () => { if (holdHW) { const c = holdHW.c; Engine.closePour(c); holdHW.btn.classList.remove('down'); $('.hw-stream').classList.remove('on'); Sound.stop('hw'); hideReadout(); holdHW = null; } };
  app.addEventListener('pointerup', releaseHW); app.addEventListener('pointercancel', releaseHW);

  function press(b) {
    const a = b.dataset.act;
    if (a === 'shot' || a === 'ristretto') return extract(a, b);
    if (a.startsWith('steam')) return doSteam(a, b);
    if (a === 'hotwater') {
      const c = ctrs[spots.hw]; if (!c) return toast('온수기 아래에 용기를 먼저 놓아요');
      return pourPicker(c, 'hotwater');
    }
    if (a === 'blend') return doBlend(b);
    if (a === 'tare') { tare = gross(); updScale(); Sound.play('beep'); return; }
  }

  /* 샷 줄기: 추출구 두 갈래에서 잔이 놓인 곳으로 */
  function streamLines(color, ms) {
    const a = app.getBoundingClientRect(), sp = $$('.sp');
    const drip = $('.drip').getBoundingClientRect();
    const dest = side => {
      const key = spots['m-C'] ? 'm-C' : spots[side === 0 ? 'm-L' : 'm-R'] ? (side === 0 ? 'm-L' : 'm-R') : null;
      if (key) { const r = spotEl(key).getBoundingClientRect(); return [r.left + r.width / 2 + (key === 'm-C' ? (side ? 4 : -4) : 0), r.bottom - r.height * 0.5]; }
      const r = sp[side].getBoundingClientRect(); return [r.left + r.width / 2, drip.top + drip.height * 0.75];
    };
    sp.forEach((s, side) => {
      const r = s.getBoundingClientRect(), x1 = r.left + r.width / 2, y1 = r.bottom, [x2, y2] = dest(side);
      const len = Math.hypot(x2 - x1, y2 - y1), ang = Math.atan2(x2 - x1, y2 - y1) * -180 / Math.PI;
      const l = document.createElement('div'); l.className = 'shotstream';
      l.style.cssText = `left:${x1 - a.left}px;top:${y1 - a.top}px;height:${len}px;transform:rotate(${ang}deg);--c:${color};--ms:${ms}ms`;
      ghostLayer.appendChild(l); setTimeout(() => l.parentNode && l.parentNode.removeChild(l), ms);
    });
  }
  function extract(kind, b) {
    if (busy.machine) return;
    busy.machine = true; b.classList.add('down');
    const g = $('.grouphead'); g.classList.add('on');
    Sound.loop('extract', 'extract', 0.9);
    const targets = [];
    if (spots['m-C']) targets.push([ctrs[spots['m-C']], 2]);
    else { if (spots['m-L']) targets.push([ctrs[spots['m-L']], 1]); if (spots['m-R']) targets.push([ctrs[spots['m-R']], 1]); }
    const T = kind === 'ristretto' ? 2200 : 3000;
    streamLines(ING[kind].color, T);
    setTimeout(() => {
      g.classList.remove('on'); b.classList.remove('down'); Sound.stop('extract'); busy.machine = false;
      targets.forEach(([c, n]) => { if (ctrs[c.id]) { Engine.addCount(c, kind, n); renderCtr(c); } });
      const caught = targets.reduce((s, t) => s + t[1], 0);
      if (caught < 2) toast(caught ? '한 갈래는 받침대로 흘렀어요' : '받을 잔이 없어 받침대로 흘렀어요');
    }, T);
  }
  function doSteam(kind, b) {
    const c = ctrs[spots.steam]; if (!c) return toast('스팀 노즐 아래에 스팀컵을 놓아요');
    if (busy.steam) return; if (!c.liquid) return toast('스팀컵이 비어 있어요');
    busy.steam = true; b.classList.add('down'); $('.m-steam').classList.add('on');
    Sound.loop('steam', 'steam', kind === 'steamLess' ? 0.6 : 1);
    setTimeout(() => { busy.steam = false; b.classList.remove('down'); $('.m-steam').classList.remove('on'); Sound.stop('steam'); if (ctrs[c.id]) { Engine.steam(c, kind); renderCtr(c); } }, 3000);
  }
  function doBlend(b) {
    const c = ctrs[spots.blend]; if (!c) return toast('블렌더 용기를 올려요');
    if (c.type !== 'blender') return toast('블렌더 용기만 돌릴 수 있어요');
    if (busy.blend) return; busy.blend = true; b.classList.add('down'); $('.blender-st').classList.add('on');
    Sound.loop('blender');
    setTimeout(() => { busy.blend = false; b.classList.remove('down'); $('.blender-st').classList.remove('on'); Sound.stop('blender'); if (ctrs[c.id]) { Engine.blend(c); renderCtr(c); } }, 3500);
  }
  function pump(p) {
    const c = ctrs[spots.pump]; const k = p.dataset.pump;
    p.classList.remove('press'); void p.offsetWidth; p.classList.add('press');
    Sound.play('pump');
    if (!c) return toast('펌프 아래에 컵이 없어서 시럽이 흘렀어요');
    Engine.addCount(c, k, 1); setTimeout(() => renderCtr(c), 250);
  }

  /* ---------------- 매 프레임 ---------------- */
  let lastT = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000); lastT = t;
    if (drag && drag.pourTarget) {
      const c = drag.pourTarget;
      if (!drag.pouring && t - drag.pourWait > 140) { drag.pouring = true; drag.ghost.classList.add('pouring'); Sound.loop('pour', 'pour', 0.8); }
      if (drag.pouring) {
        const g = drag.pourKind === 'weigh';
        Engine.pourLiquid(c, drag.ing, (g ? 22 : 55) * dt); renderCtr(c);
        const st = $('#pourStream'); const gr = drag.ghost.getBoundingClientRect(), a = app.getBoundingClientRect(), tr = spotEl(spotOf(c.id)).getBoundingClientRect();
        st.style.left = (gr.left - a.left + 6) + 'px'; st.style.top = (gr.bottom - a.top - 18) + 'px'; st.style.height = Math.max(10, tr.top + tr.height * 0.35 - gr.bottom + 18) + 'px';
        st.style.background = ING[drag.ing].color; st.classList.add('on');
        const d = CONTAINERS[c.type];
        if (g) showReadout(c, spotOf(c.id) === 'scale' ? `${ING[drag.ing].name} · 저울 ${Math.round(gross() - tare)}g` : `${ING[drag.ing].name} 붓는 중 (저울 위가 아니에요)`);
        else showReadout(c, d.measure ? `${ING[drag.ing].name} · 눈금 ${Math.round(c.liquid)}ml` : `${ING[drag.ing].name} 붓는 중`);
      }
    }
    if (holdHW) { const c = holdHW.c; Engine.pourLiquid(c, 'hotwater', 50 * dt); renderCtr(c); showReadout(c, CONTAINERS[c.type].measure ? `뜨거운 물 · 눈금 ${Math.round(c.liquid)}ml` : '뜨거운 물 받는 중'); }
    Object.values(ctrs).forEach(c => {
      if (c.bag && c.steepStart && !c.steeped) {
        if (Engine.tick(c)) { toast('티가 다 우러났어요 🍵'); Sound.play('beep'); }
        if (!drag || drag.cid !== c.id) renderCtr(c);
      }
    });
    requestAnimationFrame(frame);
  }

  /* ---------------- 손님 · 주문 ---------------- */
  const SKIN = ['#ffd9bf', '#f6c9a8', '#e8b58f', '#ffe3cf'], HAIR = ['#f08f8a', '#6b4a3a', '#3f2b22', '#f2c26b', '#9b7ad1', '#e86f5a'],
        SHIRT = ['#8fc2e6', '#b8d48c', '#f4a7a0', '#f6c453', '#c9b2e6', '#9fdcc8'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  function orderPool() {
    const out = [];
    MENU.forEach(m => { if (!save.cats.includes(m.cat)) return; ['ICE', 'HOT'].forEach(t => { if (m[t] && !save.soldOut[m.id + '|' + t]) out.push({ m, t }); }); });
    return out;
  }
  /* ---------------- 챌린지: 65잔을 겹치지 않게 한 번씩 ---------------- */
  let mode = 'practice';
  function allKeys() { const out = []; MENU.forEach(m => ['ICE', 'HOT'].forEach(t => { if (m[t]) out.push(m.id + '|' + t); })); return out; }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function startChallenge() { save.challenge = { queue: shuffle(allKeys()), idx: 0, results: {} }; persist(); }
  const fromKey = k => { const [id, t] = k.split('|'); return { m: MENU.find(x => x.id === id), t }; };
  function updChallengePill() {
    const p = $('#chalPill'); const ch = save.challenge;
    p.style.display = mode === 'challenge' && ch ? '' : 'none';
    if (ch) $('#chal').textContent = `${Math.min(ch.idx + 1, ch.queue.length)}/${ch.queue.length}`;
  }
  function showChallengeEnd() {
    const ch = save.challenge, keys = ch.queue, okN = keys.filter(k => ch.results[k]).length, wrong = keys.filter(k => !ch.results[k]);
    save.challengeBest = Math.max(save.challengeBest || 0, okN);
    save.challenge = null; persist(); updChallengePill();
    order = null; $('#custWrap').innerHTML = ''; $('#bubble').innerHTML = '챌린지 완료! 수고했어요 🎉';
    modal(`<h2 class="okc">챌린지 완료!</h2>
      <div class="earn">${okN} / ${keys.length}잔 정답 <small>(최고 ${save.challengeBest}잔)</small></div>
      ${wrong.length ? `<div class="sub">틀린 메뉴 ${wrong.length}개 — 눌러서 레시피 보기</div>
        ${wrong.map(k => { const { m, t } = fromKey(k); return `<details class="wrong-item"><summary><span class="tag ${t === 'ICE' ? 'ice' : 'hot'}">${t}</span>${m.name}</summary>${recipeHtml(m, t)}</details>`; }).join('')}`
        : '<p class="muted">모든 메뉴를 한 번에 맞혔어요! 완벽해요 ☕</p>'}
      <div class="btns"><button class="btn" id="toPractice">연습 모드로</button><button class="btn primary" id="again">다시 도전</button></div>`);
    $('#toPractice').onclick = () => { closeModal(); mode = 'practice'; updChallengePill(); nextCustomer(); };
    $('#again').onclick = () => { closeModal(); startChallenge(); mode = 'challenge'; nextCustomer(); };
  }

  function nextCustomer() {
    clearAll();
    let o;
    if (mode === 'challenge') {
      const ch = save.challenge;
      if (!ch || ch.idx >= ch.queue.length) return showChallengeEnd();
      o = fromKey(ch.queue[ch.idx]); updChallengePill();
    } else {
      const pool = orderPool();
      if (!pool.length) { order = null; $('#bubble').innerHTML = '주문할 수 있는 메뉴가 없어요.<small>☰ 메뉴에서 카테고리나 품절을 바꿔 주세요</small>'; $('#custWrap').innerHTML = ''; return; }
      do { o = pick(pool); } while (pool.length > 1 && o.m.id + o.t === lastOrderKey);
    }
    lastOrderKey = o.m.id + o.t;
    order = { menu: o.m, temp: o.t, recipe: o.m[o.t] };
    customer = { skin: pick(SKIN), hair: pick(HAIR), shirt: pick(SHIRT), style: Math.floor(Math.random() * 3) };
    drawCustomer('normal');
    $('#custWrap').classList.remove('arrive'); void $('#custWrap').offsetWidth; $('#custWrap').classList.add('arrive');
    $('#bubble').innerHTML = `<span class="tag ${o.t === 'ICE' ? 'ice' : 'hot'}">${o.t}</span>${o.m.name} 한 잔 주세요!${save.showRecipe ? '<small>📱 레시피 폰으로 레시피를 볼 수 있어요</small>' : ''}`;
    Sound.play('door', 0.6);
  }
  function drawCustomer(mood) { $('#custWrap').innerHTML = Art.svg(140, 130, `<g transform="translate(70 58)">${Art.A.customer(customer, mood)}</g>`); }

  function serve(c) {
    if (!order) return;
    const g = Engine.grade(order.recipe, c);
    removeCtr(c);
    save.made++;
    const st = save.stats[order.menu.id + '|' + order.temp] = save.stats[order.menu.id + '|' + order.temp] || { ok: 0, ng: 0 };
    let earned = 0, tip = 0;
    if (g.ok) {
      tip = Math.round(order.menu.price * 0.1 / 100) * 100; earned = order.menu.price + tip;
      save.money += earned; save.correct++; save.streak++; save.best = Math.max(save.best, save.streak); st.ok++;
      drawCustomer('happy'); Sound.play('bell'); setTimeout(() => Sound.play('register'), 350);
      $('#bubble').innerHTML = '완벽해요! 딱 원하던 맛이에요 ☕';
    } else {
      save.streak = 0; st.ng++;
      drawCustomer(g.rows.filter(r => !r.ok).length <= 1 && g.cupOk ? 'meh' : 'sad'); Sound.play('bell', 0.5, 0.8);
      $('#bubble').innerHTML = '음… 제가 주문한 거랑 조금 다른 것 같아요';
    }
    if (mode === 'challenge' && save.challenge) { const ch = save.challenge; ch.results[ch.queue[ch.idx]] = g.ok; ch.idx++; }
    persist(); updHud();
    setTimeout(() => showResult(g, earned, tip), 650);
  }

  function showResult(g, earned, tip) {
    const o = order, ch = save.challenge, chal = mode === 'challenge' && ch;
    const rows = g.rows.map((r, i) => {
      if (r.ok) return `<li class="ok"><b>○</b>${r.got}</li>`;
      if (r.kind === 'missing') return `<li class="ng"><b>✕</b><span class="miss">빠짐</span> ${r.want}</li>`;
      if (r.kind === 'extra') return `<li class="ng"><b>✕</b><span class="miss">필요 없음</span> ${r.got}</li>`;
      return `<li class="ng"><b>✕</b>${r.got}<em>→ 정답: ${r.want}</em></li>`;
    }).join('');
    modal(`<h2 class="${g.ok ? 'okc' : 'ngc'}">${g.ok ? '완벽해요!' : '레시피가 달라요'}</h2>
      <div class="sub"><span class="tag ${o.temp === 'ICE' ? 'ice' : 'hot'}">${o.temp}</span>${o.menu.name}</div>
      ${g.ok ? `<div class="earn">+${earned.toLocaleString()}원 <small>(음료 ${o.menu.price.toLocaleString()} + 팁 ${tip.toLocaleString()})</small></div>` : ''}
      <div class="cupline ${g.cupOk ? 'ok' : 'ng'}">${g.cupOk ? '○' : '✕'} 컵: ${g.cupGot}${g.cupOk ? '' : ` → 정답: ${g.cupWant}`}</div>
      <ol class="result">${rows}</ol>
      ${g.ok ? '' : `<details><summary>정답 레시피 보기</summary>${recipeHtml(o.menu, o.temp)}</details>`}
      ${chal ? `<div class="sub">챌린지 ${ch.idx} / ${ch.queue.length}잔 완료 · 정답 ${Object.values(ch.results).filter(Boolean).length}잔</div>` : ''}
      <div class="btns">${g.ok || chal ? '' : '<button class="btn" id="retry">같은 주문 다시</button>'}<button class="btn primary" id="nextc">${chal ? (ch.idx >= ch.queue.length ? '결과 보기' : '다음 메뉴') : '다음 손님'}</button></div>`);
    $('#nextc').onclick = () => { closeModal(); nextCustomer(); };
    if (!g.ok && !chal) $('#retry').onclick = () => { closeModal(); clearAll(); drawCustomer('normal'); $('#bubble').innerHTML = `<span class="tag ${o.temp === 'ICE' ? 'ice' : 'hot'}">${o.temp}</span>${o.menu.name} 다시 부탁해요!`; };
  }

  function recipeHtml(m, t) {
    const r = m[t];
    return `<div class="rcard"><div class="rc-cup">🥤 ${CONTAINERS[r.cup].name}</div><p class="rc-orig">${r.card}</p>
      ${(() => {
        const secs = Engine.sections(r.steps), multi = secs.length > 1; let n = 0;
        return secs.map(s => `${multi ? `<div class="rc-sec">${s.title || '🥤 ' + CONTAINERS[r.cup].short}</div>` : ''}
          <ol class="rc-steps" start="${n + 1}">${s.groups.map(g => { n++; return g.length > 1
            ? `<li class="grp">${g.map(tokenLabel).join(' + ')} <span class="anyorder">순서 무관</span></li>`
            : `<li>${tokenLabel(g[0])}</li>`; }).join('')}</ol>`).join('');
      })()}</div>`;
  }

  /* ---------------- 용기 내용 보기 ---------------- */
  function showContents(c) {
    const evs = Engine.normalize(c.log);
    modal(`<h2>${CONTAINERS[c.type].name}</h2>
      <div class="sub">지금까지 넣은 순서</div>
      ${evs.length ? `<ol class="result">${evs.map(e => `<li>${Engine.eventLabel(e)}</li>`).join('')}</ol>` : '<p class="muted">비어 있어요</p>'}
      <div class="btns"><button class="btn" id="dump">이 용기 버리기</button><button class="btn primary" id="okc">닫기</button></div>`);
    $('#okc').onclick = closeModal; $('#dump').onclick = () => { removeCtr(c); Sound.play('trash'); closeModal(); };
  }

  /* ---------------- 모달 · 토스트 ---------------- */
  let modalAt = 0;
  function modal(html) {
    const m = $('#modal'); $('#modalCard').innerHTML = html; m.classList.add('open', 'fresh'); modalAt = performance.now();
    setTimeout(() => m.classList.remove('fresh'), 350);   // 창을 연 탭이 창 안 버튼까지 누르지 않도록
  }
  function closeModal() { $('#modal').classList.remove('open'); }
  // 창을 연 그 탭이 바로 바깥을 눌러 닫히지 않도록 잠깐 무시
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#nextc') && !$('#again') && performance.now() - modalAt > 500) closeModal(); });
  let toastT;
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800); }

  /* ---------------- 상단 · 레시피 폰 · 휴지통 ---------------- */
  function updHud() { $('#money').textContent = save.money.toLocaleString(); $('#streak').textContent = save.streak; }
  $('#phone').onclick = () => {
    if (!order) return;
    if (!save.showRecipe) return modal(`<h2>레시피 폰</h2><p class="muted">레시피 보기가 꺼져 있어요.<br>☰ 메뉴에서 켤 수 있어요.</p><div class="btns"><button class="btn primary" onclick="document.getElementById('modal').classList.remove('open')">닫기</button></div>`);
    modal(`<h2><span class="tag ${order.temp === 'ICE' ? 'ice' : 'hot'}">${order.temp}</span>${order.menu.name}</h2>${recipeHtml(order.menu, order.temp)}<div class="btns"><button class="btn primary" id="okc">닫기</button></div>`);
    $('#okc').onclick = closeModal;
  };
  $('#trash').addEventListener('click', () => {
    if (drag) return;
    if (!Object.keys(ctrs).length) return toast('버릴 게 없어요');
    modal(`<h2>버리기</h2><p class="muted">작업대의 모든 용기를 버리고 처음부터 다시 만들까요?</p><div class="btns"><button class="btn" id="no">취소</button><button class="btn primary" id="yes">모두 버리기</button></div>`);
    $('#no').onclick = closeModal; $('#yes').onclick = () => { clearAll(); Sound.play('trash'); closeModal(); toast('처음부터 다시 만들어요'); };
  });

  /* ---------------- 메뉴(설정) 화면 ---------------- */
  function openMenu(first) {
    const acc = save.made ? Math.round(save.correct / save.made * 100) : 0;
    $('#menu').innerHTML = `
      <div class="menu-card">
        <div class="logo">10000LAB COFFEE<small>바리스타 연습 카페</small></div>
        <div class="stats"><div><b>${save.money.toLocaleString()}원</b><span>모은 돈</span></div><div><b>${save.made}</b><span>만든 음료</span></div><div><b>${acc}%</b><span>정답률</span></div><div><b>${save.best}</b><span>최고 연속</span></div></div>
        <button class="btn primary big" id="go">${first || mode !== 'practice' ? '연습 모드' : '연습 계속하기'}</button>
        <div class="chal-box">
          <div class="chal-head"><b>🏆 챌린지</b><span>모든 메뉴 ${allKeys().length}잔을 한 번씩${save.challengeBest ? ` · 최고 ${save.challengeBest}잔` : ''}</span></div>
          ${save.challenge
            ? `<div class="menu-row"><button class="btn gold" id="chalGo">이어하기 (${save.challenge.idx}/${save.challenge.queue.length})</button><button class="btn" id="chalNew">새로 시작</button></div>`
            : `<button class="btn gold big" id="chalNew">챌린지 시작</button>`}
        </div>
        <h3>연습할 카테고리</h3>
        <div class="chips">${CATEGORIES.map(c => `<button class="chip ${save.cats.includes(c.id) ? 'on' : ''}" data-cat="${c.id}" style="--cc:${c.color}">${c.name}</button>`).join('')}</div>
        <div class="chip-tools"><button class="link" id="allc">모두 선택</button><button class="link" id="nonec">모두 해제</button></div>
        <h3>설정</h3>
        <label class="tg"><span>레시피 보기 (레시피 폰)</span><input type="checkbox" id="optRecipe" ${save.showRecipe ? 'checked' : ''}><i></i></label>
        <label class="tg"><span>효과음</span><input type="checkbox" id="optSfx" ${save.sfx ? 'checked' : ''}><i></i></label>
        <label class="tg"><span>배경음악</span><input type="checkbox" id="optBgm" ${save.bgm ? 'checked' : ''}><i></i></label>
        <div class="menu-row"><button class="btn" id="sold">품절 관리</button><button class="btn" id="book">레시피북</button></div>
      </div>`;
    $('#menu').classList.add('open');
    $$('#menu .chip').forEach(b => b.onclick = () => { const id = b.dataset.cat; save.cats = save.cats.includes(id) ? save.cats.filter(x => x !== id) : [...save.cats, id]; b.classList.toggle('on'); persist(); });
    $('#allc').onclick = () => { save.cats = CATEGORIES.map(c => c.id); persist(); openMenu(first); };
    $('#nonec').onclick = () => { save.cats = []; persist(); openMenu(first); };
    $('#optRecipe').onchange = e => { save.showRecipe = e.target.checked; persist(); };
    $('#optSfx').onchange = e => { save.sfx = e.target.checked; Sound.setSfx(save.sfx); persist(); };
    $('#optBgm').onchange = e => { save.bgm = e.target.checked; Sound.setBgm(save.bgm); persist(); };
    $('#sold').onclick = openSoldOut; $('#book').onclick = () => openBook();
    const begin = () => { Sound.init(); Sound.setSfx(save.sfx); Sound.setBgm(save.bgm); $('#menu').classList.remove('open'); started = true; };
    $('#go').onclick = () => {
      if (!save.cats.length) return toast('카테고리를 하나 이상 골라요');
      begin();
      const key = order ? order.menu.id + '|' + order.temp : '';
      const wasChal = mode !== 'practice'; mode = 'practice'; updChallengePill();
      if (first || wasChal || !order || !save.cats.includes(order.menu.cat) || save.soldOut[key]) nextCustomer();
    };
    const goChal = () => { begin(); const same = mode === 'challenge' && order; mode = 'challenge'; updChallengePill(); if (!same) nextCustomer(); };
    if ($('#chalGo')) $('#chalGo').onclick = goChal;
    $('#chalNew').onclick = () => {
      if (save.challenge && !confirmNew) { confirmNew = true; $('#chalNew').textContent = '정말 새로? 한 번 더 누르기'; return; }
      confirmNew = false; startChallenge(); mode = 'practice'; goChal();
    };
    let confirmNew = false;
  }
  let started = false;
  function openSoldOut() {
    $('#menu').innerHTML = `<div class="menu-card"><div class="mhead"><button class="link" id="back">‹ 뒤로</button><b>품절 관리</b><span></span></div>
      <p class="muted">품절로 바꾼 메뉴는 주문이 들어오지 않아요.</p>
      ${CATEGORIES.map(cat => `<h3 style="color:${cat.color}">${cat.name}</h3><div class="so-list">${MENU.filter(m => m.cat === cat.id).map(m => `
        <div class="so-row"><span>${m.name}</span><span>${['ICE', 'HOT'].filter(t => m[t]).map(t => { const k = m.id + '|' + t; return `<button class="so ${save.soldOut[k] ? 'out' : ''}" data-k="${k}">${t} ${save.soldOut[k] ? '품절' : '판매'}</button>`; }).join('')}</span></div>`).join('')}</div>`).join('')}
    </div>`;
    $('#back').onclick = () => openMenu(!started);
    $$('#menu .so').forEach(b => b.onclick = () => { const k = b.dataset.k; save.soldOut[k] = !save.soldOut[k]; if (!save.soldOut[k]) delete save.soldOut[k]; persist();
      b.classList.toggle('out', !!save.soldOut[k]); b.textContent = k.split('|')[1] + (save.soldOut[k] ? ' 품절' : ' 판매'); });
  }
  function openBook(catId = CATEGORIES[0].id) {
    $('#menu').innerHTML = `<div class="menu-card"><div class="mhead"><button class="link" id="back">‹ 뒤로</button><b>레시피북</b><span></span></div>
      <div class="chips">${CATEGORIES.map(c => `<button class="chip ${c.id === catId ? 'on' : ''}" data-cat="${c.id}" style="--cc:${c.color}">${c.name}</button>`).join('')}</div>
      ${MENU.filter(m => m.cat === catId).map(m => `<div class="book-item"><div class="bi-head"><b>${m.name}</b><span>${m.price.toLocaleString()}원</span></div>
        ${['ICE', 'HOT'].filter(t => m[t]).map(t => `<div class="bi-t"><span class="tag ${t === 'ICE' ? 'ice' : 'hot'}">${t}</span>${recipeHtml(m, t)}</div>`).join('')}</div>`).join('')}
    </div>`;
    $('#back').onclick = () => openMenu(!started);
    $$('#menu .chip').forEach(b => b.onclick = () => openBook(b.dataset.cat));
    $('#menu').scrollTop = 0;
  }
  $('#menuBtn').onclick = () => openMenu(false);
  $('#sndBtn').onclick = () => { save.sfx = !save.sfx; save.bgm = save.sfx; Sound.init(); Sound.setSfx(save.sfx); Sound.setBgm(save.bgm); $('#sndBtn').textContent = save.sfx ? '🔊' : '🔇'; persist(); };

  /* ---------------- 시작 ---------------- */
  buildBench(); updHud(); $('#sndBtn').textContent = save.sfx ? '🔊' : '🔇';
  openMenu(true);
  requestAnimationFrame(frame);

  // 테스트용 훅
  window.__game = { ctrs, spots, get order() { return order; }, spawn, placeCtr, serve, nextCustomer, Engine,
    setOrder(id, t) { const m = MENU.find(x => x.id === id); order = { menu: m, temp: t, recipe: m[t] }; } };
})();
