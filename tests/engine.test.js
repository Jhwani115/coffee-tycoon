// node tests/engine.test.js — 실제 작업 순서를 엔진으로 흉내 내서 채점을 검증
const fs = require('fs'), vm = require('vm');
const ctx = { console, performance: { now: () => T } }; let T = 0;
vm.createContext(ctx);
for (const f of ['js/data.js', 'js/engine.js']) vm.runInContext(fs.readFileSync(f, 'utf8').replace(/^const (\w+) =/gm, 'var $1 ='), ctx);
const { Engine: E, MENU } = ctx;
const R = (id, t) => MENU.find(m => m.id === id)[t];
let fail = 0;
function check(name, recipe, cup, expectOk = true) {
  const g = E.grade(recipe, cup);
  const pass = g.ok === expectOk;
  if (!pass) fail++;
  console.log(pass ? 'PASS' : 'FAIL', name, g.ok ? '정답' : '오답');
  if (!pass || !expectOk) g.rows.forEach(r => console.log('    ', r.ok ? '○' : '✕', r.kind || '', '| 정답:', r.want, '| 내가:', r.got));
}
const pourAmt = (c, ing, amt) => { E.pourLiquid(c, ing, amt); E.closePour(c); };
const pourToFill = (c, ing, f) => { while (E.fill(c) < f) E.pourLiquid(c, ing, 2); E.closePour(c); };
const shots = (c, n, ing = 'shot') => { const g = E.newCtr('shotglass'); E.addCount(g, ing, n); E.pourInto(g, c); };

// 1. 아메리카노 ICE: 계량컵으로 물 200 → 얼음 → 샷잔 2샷
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); pourAmt(m, 'water', 204); E.pourInto(m, cup); E.addIce(cup); shots(cup, 2); check('아메리카노 ICE', R('americano', 'ICE'), cup); }
// 1-b. 얼음을 먼저 넣어도 물은 200ml 계량이라 정답
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); E.addIce(cup); pourAmt(m, 'water', 200); E.pourInto(m, cup); shots(cup, 2); check('아메리카노 ICE 얼음 먼저(계량한 물이라 정답)', R('americano', 'ICE'), cup); }
// 1-c. 샷 1개만
{ const cup = E.newCtr('icecup'); pourAmt(cup, 'water', 200); E.addIce(cup); shots(cup, 1); check('아메리카노 ICE 1샷(오답)', R('americano', 'ICE'), cup, false); }
// 2. 아메리카노 HOT
{ const cup = E.newCtr('hotcup'); shots(cup, 2); pourToFill(cup, 'hotwater', 0.92); check('아메리카노 HOT', R('americano', 'HOT'), cup); }
// 3. 카페라떼 ICE 얼음고봉 (스쿱 두 번)
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); pourAmt(m, 'milk', 196); E.pourInto(m, cup); E.addIce(cup); E.addIce(cup); shots(cup, 2); check('카페라떼 ICE', R('cafeLatte', 'ICE'), cup); }
// 4. 카페라떼 HOT: 핫컵 2샷 ← 스팀컵(코까지 우유 + 스팀)
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'); shots(cup, 2); pourAmt(p, 'milk', 338); E.steam(p, 'steam'); E.pourInto(p, cup); check('카페라떼 HOT', R('cafeLatte', 'HOT'), cup); }
// 4-b. 스팀 거품 많이로 잘못
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'); shots(cup, 2); pourAmt(p, 'milk', 340); E.steam(p, 'steamMore'); E.pourInto(p, cup); check('카페라떼 HOT 거품 많이(오답)', R('cafeLatte', 'HOT'), cup, false); }
// 5. 바닐라라떼 ICE 펌프 3번
{ const cup = E.newCtr('icecup'); pourAmt(cup, 'milk', 200); for (let i = 0; i < 3; i++) E.addCount(cup, 'vanilla'); E.addIce(cup); shots(cup, 2); check('바닐라라떼 ICE', R('vanillaLatte', 'ICE'), cup); }
// 6. 카페모카 ICE: 작은 계량컵 초코75 + 2샷 → 얼음컵 → 우유 상단 → 생크림
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureS'); pourAmt(m, 'chocoBase', 75); shots(m, 2); E.addIce(cup); E.pourInto(m, cup); pourToFill(cup, 'milk', 0.93); E.addTopping(cup, 'whip'); check('카페모카 ICE', R('mocha', 'ICE'), cup); }
// 7. 카라멜마끼아또 저울 30g
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureS'); pourAmt(m, 'caramel', 31); shots(m, 2); E.addIce(cup); E.pourInto(m, cup); pourToFill(cup, 'milk', 0.92); E.addTopping(cup, 'whip'); E.addTopping(cup, 'caramelDrizzle'); check('카라멜마끼아또', R('caramelMac', 'ICE'), cup); }
// 8. 연유라떼 ICE: 컵 준비 + 블렌더(물100 + 2샷 + 블렌딩) 붓기
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'), m = E.newCtr('measureS'); pourAmt(m, 'condBase', 75); E.pourInto(m, cup); E.addCount(cup, 'vanilla'); E.addIce(cup);
  const m2 = E.newCtr('measureL'); pourAmt(m2, 'water', 100); E.pourInto(m2, b); shots(b, 2); E.blend(b); E.pourInto(b, cup); check('연유라떼 ICE', R('condLatte', 'ICE'), cup); }
// 9. 오곡라떼 ICE: 큰 계량컵 뜨거운물70 + 오곡3S + 섞기 + 우유 300선 → 얼음컵
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); pourAmt(m, 'hotwater', 72); for (let i = 0; i < 3; i++) E.addCount(m, 'grainPowder'); E.stir(m); while (m.liquid < 298) E.pourLiquid(m, 'milk', 2); E.closePour(m);
  E.addIce(cup); E.pourInto(m, cup); check('오곡라떼 ICE', R('grainLatte', 'ICE'), cup); }
// 10. 만라떼
{ const cup = E.newCtr('icecupS'), m = E.newCtr('measureS'); E.addIce(cup); pourToFill(cup, 'milk', 0.66); E.addTopping(cup, 'whip');
  E.addCount(m, 'panela'); E.addCount(m, 'panela'); shots(m, 2); E.stir(m); E.pourInto(m, cup); E.addTopping(cup, 'whip'); E.addTopping(cup, 'sugarTop'); check('만라떼', R('manLatte', 'ICE'), cup); }
// 11. 플랫화이트 HOT (리스트레토, 코 밑 1cm, 거품 적게)
{ const cup = E.newCtr('hotcupS'), p = E.newCtr('pitcher'); shots(cup, 2, 'ristretto'); pourAmt(p, 'milk', 302); E.steam(p, 'steamLess'); E.pourInto(p, cup); check('플랫화이트 HOT', R('flatWhite', 'HOT'), cup); }
// 12. 초코베리블렌치노
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'), m = E.newCtr('measureL'); pourAmt(m, 'masterBase', 200); E.pourInto(m, b); E.addLittleWater(b); E.addIce(b); E.blend(b);
  for (let i = 0; i < 3; i++) E.addCount(b, 'cookieCrumb'); E.stir(b); pourAmt(cup, 'strawBase', 40); E.pourInto(b, cup); E.addTopping(cup, 'whip'); E.addTopping(cup, 'cookieTop'); check('초코베리블렌치노', R('chocoBerry', 'ICE'), cup); }
// 13. 코코넛블렌치노: 샷잔을 한쪽에 두어 1샷
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); pourAmt(b, 'masterBase', 200); E.addLittleWater(b); E.addIce(b); for (let i = 0; i < 4; i++) E.addCount(b, 'coconutPowder'); E.blend(b); E.pourInto(b, cup); shots(cup, 1); E.addTopping(cup, 'coconutChip'); check('코코넛블렌치노', R('coconut', 'ICE'), cup); }
// 14. 얼그레이 하이피치: 우려놓기(10초) 포함
{ const cup = E.newCtr('icecup'), a = E.newCtr('measureL'), t = E.newCtr('measureL'); E.addBag(t, 'earlgrey'); T = 0; pourAmt(t, 'hotwater', 175); T = 11000; E.tick(t);
  for (let i = 0; i < 3; i++) E.addCount(a, 'aloe'); for (let i = 0; i < 5; i++) E.addCount(a, 'peachBase'); E.pourInto(t, a); E.stir(a); E.addIce(cup); E.pourInto(a, cup); check('얼그레이 하이피치', R('highPeach', 'ICE'), cup); }
// 14-b. 안 우리고 바로
{ const cup = E.newCtr('icecup'), a = E.newCtr('measureL'), t = E.newCtr('measureL'); E.addBag(t, 'earlgrey'); T = 0; pourAmt(t, 'hotwater', 175);
  for (let i = 0; i < 3; i++) E.addCount(a, 'aloe'); for (let i = 0; i < 5; i++) E.addCount(a, 'peachBase'); E.pourInto(t, a); E.stir(a); E.addIce(cup); E.pourInto(a, cup); check('하이피치 안 우림(오답)', R('highPeach', 'ICE'), cup, false); }
// 15. 캐모마일 HOT (티백이 우러나도 HOT 레시피엔 우려놓기가 없으니 무시)
{ const cup = E.newCtr('hotcup'); T = 0; pourToFill(cup, 'hotwater', 0.9); E.addBag(cup, 'chamomile'); T = 20000; E.tick(cup); check('캐모마일 HOT', R('herb_chamomile', 'HOT'), cup); }
// 16. 레몬스파클링
{ const cup = E.newCtr('icecup'); for (let i = 0; i < 4; i++) E.addCount(cup, 'lemonBase'); E.addSoda(cup); E.stir(cup); E.addIce(cup); check('레몬스파클링', R('lemonAde', 'ICE'), cup); }
// 17. 컵 종류 틀림
{ const cup = E.newCtr('icecup'); for (let i = 0; i < 4; i++) E.addCount(cup, 'lemonBase'); E.addSoda(cup); E.stir(cup); E.addIce(cup); check('레몬스파클링 핫컵?', { ...R('lemonAde', 'ICE'), cup: 'hotcup' }, cup, false); }
// 18. 드로우라떼 ICE
{ const cup = E.newCtr('icecupS'), m = E.newCtr('measureS'); E.addCount(cup, 'sugar'); E.addIce(cup); E.addIce(cup); shots(cup, 2, 'ristretto'); pourAmt(m, 'milk', 90); E.addCount(m, 'cowhip'); E.addCount(m, 'cowhip'); E.stir(m); E.pourInto(m, cup); check('드로우라떼 ICE', R('drawLatte', 'ICE'), cup); }
// 19. 연유라떼 HOT: 스팀컵에 연유베이스 100 + 바닐라 1P + 우유 코선 + 스팀
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'), m = E.newCtr('measureS'); shots(cup, 2); pourAmt(m, 'condBase', 100); E.pourInto(m, p); E.addCount(p, 'vanilla'); while (p.liquid < 340) E.pourLiquid(p, 'milk', 2); E.closePour(p); E.steam(p, 'steam'); E.pourInto(p, cup); check('연유라떼 HOT', R('condLatte', 'HOT'), cup); }
// ---- 순서 상관없는 묶음 ----
// 20. HOT 바닐라라떼: 시럽을 샷보다 먼저 넣어도 정답
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'); for (let i = 0; i < 3; i++) E.addCount(cup, 'vanilla'); shots(cup, 2); pourAmt(p, 'milk', 340); E.steam(p, 'steam'); E.pourInto(p, cup); check('HOT 바닐라라떼 시럽 먼저', R('vanillaLatte', 'HOT'), cup); }
// 21. HOT 바닐라라떼: 스팀우유를 샷·시럽보다 먼저 → 오답
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'); pourAmt(p, 'milk', 340); E.steam(p, 'steam'); E.pourInto(p, cup); shots(cup, 2); for (let i = 0; i < 3; i++) E.addCount(cup, 'vanilla'); check('HOT 바닐라라떼 우유 먼저(오답)', R('vanillaLatte', 'HOT'), cup, false); }
// 22. 연유라떼 ICE: 블렌더에 샷 먼저, 물 나중 → 정답 / 연유·바닐라 순서 바꿔도 정답
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); E.addCount(cup, 'vanilla'); pourAmt(cup, 'condBase', 75); E.addIce(cup);
  shots(b, 2); pourAmt(b, 'water', 100); E.blend(b); E.pourInto(b, cup); check('연유라떼 ICE 블렌더 샷 먼저', R('condLatte', 'ICE'), cup); }
// 23. 연유라떼 ICE: 블렌딩을 안 함 → 오답
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); pourAmt(cup, 'condBase', 75); E.addCount(cup, 'vanilla'); E.addIce(cup);
  shots(b, 2); pourAmt(b, 'water', 100); E.pourInto(b, cup); check('연유라떼 ICE 블렌딩 빠짐(오답)', R('condLatte', 'ICE'), cup, false); }
// 24. 플레인요거트: 블렌더 재료 순서 마구 섞어도 정답
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); E.addCount(b, 'lemonBase'); E.addIce(b); for (let i = 0; i < 2; i++) E.addCount(b, 'sugar');
  pourAmt(b, 'milk', 175); for (let i = 0; i < 3; i++) E.addCount(b, 'yogurtPowder'); E.addLittleWater(b); E.blend(b); E.pourInto(b, cup); check('플레인요거트 순서 무관', R('plainYogurt', 'ICE'), cup); }
// 25. 말차플랫: 리스트레토를 우유보다 먼저(상단까지 채우는 우유는 경계) → 오답
{ const cup = E.newCtr('icecupS'); E.addCount(cup, 'sugar'); E.addCount(cup, 'sugar'); pourAmt(cup, 'matchaBase', 25); E.addIce(cup); shots(cup, 2, 'ristretto'); pourToFill(cup, 'milk', 0.93);
  check('말차플랫 샷 먼저(오답)', R('matchaFlat', 'ICE'), cup, false); }
// 26. 초코베리: 딸기베이스를 블렌더에 넣으면 오답 (컵 바닥에 따로)
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); pourAmt(b, 'masterBase', 200); pourAmt(b, 'strawBase', 40); E.addLittleWater(b); E.addIce(b); E.blend(b);
  for (let i = 0; i < 3; i++) E.addCount(b, 'cookieCrumb'); E.stir(b); E.pourInto(b, cup); E.addTopping(cup, 'whip'); E.addTopping(cup, 'cookieTop'); check('초코베리 딸기를 블렌더에(오답)', R('chocoBerry', 'ICE'), cup, false); }
// 27. 바닐라크림 콜드브루: 코휩·바닐라·우유 순서 바꿔도 정답
{ const cup = E.newCtr('icecup'); E.addCount(cup, 'vanilla'); for (let i = 0; i < 3; i++) E.addCount(cup, 'cowhip'); pourAmt(cup, 'milk', 150); E.addIce(cup); pourAmt(cup, 'coldbrew', 75); check('바닐라크림 콜드브루 순서 무관', R('vcColdbrew', 'ICE'), cup); }

// ---- 얼음 순서 ----
// 28. 아메리카노 ICE: 샷 → 얼음 → 물 200ml (모두 계량이라 정답)
{ const cup = E.newCtr('icecup'); shots(cup, 2); E.addIce(cup); pourAmt(cup, 'water', 200); check('아메리카노 ICE 샷·얼음·물 순서 무관', R('americano', 'ICE'), cup); }
// 29. 딸기라떼: 우유 상단까지 먼저 붓고 얼음 → 오답 (상단까지 채우는 우유는 얼음 다음)
{ const cup = E.newCtr('icecup'); pourAmt(cup, 'strawBase', 90); pourToFill(cup, 'milk', 0.93); E.addIce(cup); check('딸기라떼 우유 먼저 얼음 나중(오답)', R('strawLatte', 'ICE'), cup, false); }
// 30. 카페라떼 ICE: 얼음 → 샷 → 얼음(고봉) → 우유 200ml (정답)
{ const cup = E.newCtr('icecup'); E.addIce(cup); shots(cup, 2); E.addIce(cup); pourAmt(cup, 'milk', 200); check('카페라떼 ICE 얼음 나눠 넣기 → 고봉', R('cafeLatte', 'ICE'), cup); }
// 31. 카페라떼 ICE: 얼음 한 번만(고봉 아님) → 오답
{ const cup = E.newCtr('icecup'); E.addIce(cup); shots(cup, 2); pourAmt(cup, 'milk', 200); check('카페라떼 ICE 얼음 한 번(오답)', R('cafeLatte', 'ICE'), cup, false); }
// 32. 레몬스파클링: 얼음을 섞기 전에 → 오답 (섞기가 경계)
{ const cup = E.newCtr('icecup'); for (let i = 0; i < 4; i++) E.addCount(cup, 'lemonBase'); E.addIce(cup); E.addSoda(cup); E.stir(cup); check('레몬스파클링 얼음 먼저(오답)', R('lemonAde', 'ICE'), cup, false); }

// ---- 스푼으로 넣는 베이스 (병으로도 붓는 재료) ----
// 33. 딸기밀크티라떼: 밀크티베이스를 스푼으로 2번 → 2스푼 (2ml 아님)
{ const cup = E.newCtr('icecup'); pourAmt(cup, 'strawBase', 60); E.addIce(cup); pourToFill(cup, 'milk', 0.93); E.addSpoon(cup, 'milkteaBase'); E.addSpoon(cup, 'milkteaBase'); check('딸기밀크티라떼 밀크티베이스 2스푼', R('strawMilktea', 'ICE'), cup); }
// 34. 얼그레이밀크티 HOT: 스팀컵에 밀크티베이스 3스푼
{ const cup = E.newCtr('hotcup'), p = E.newCtr('pitcher'); for (let i = 0; i < 3; i++) E.addSpoon(p, 'milkteaBase'); while (p.liquid < 380) E.pourLiquid(p, 'milk', 2); E.closePour(p); E.steam(p, 'steam'); E.pourInto(p, cup); check('얼그레이밀크티 HOT 3스푼', R('egMilktea', 'HOT'), cup); }
// 35. 딸기요거트: 딸기베이스 4스푼 (4g 아님)
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); pourAmt(b, 'milk', 150); E.addLittleWater(b); E.addIce(b); for (let i = 0; i < 3; i++) E.addSpoon(b, 'yogurtPowder'); for (let i = 0; i < 4; i++) E.addSpoon(b, 'strawBase'); E.blend(b); E.pourInto(b, cup); check('딸기요거트 딸기베이스 4스푼', R('strawYogurt', 'ICE'), cup); }

// ---- 용기 구간 (계량컵 · 블렌더 · 스팀컵에서 만든 것을 붓는 순서) ----
// 36. 루이보스 ICE: 계량컵에 티백 → 뜨거운 물 200선, 컵에 얼음 → 얼음컵에 붓기 (정답)
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); E.addBag(m, 'rooibos'); while (m.liquid < 200) E.pourLiquid(m, 'hotwater', 2); E.closePour(m); E.addIce(cup); E.pourInto(m, cup); check('루이보스 ICE', R('herb_rooibos', 'ICE'), cup); }
// 37. 루이보스 ICE: 빈 컵에 티를 붓고 나서 얼음 → 오답 (얼음컵에 부어야 함)
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); E.addBag(m, 'rooibos'); while (m.liquid < 200) E.pourLiquid(m, 'hotwater', 2); E.closePour(m); E.pourInto(m, cup); E.addIce(cup); check('루이보스 ICE 얼음 나중(오답)', R('herb_rooibos', 'ICE'), cup, false); }
// 38. 루이보스 ICE: 물을 200선까지 붓고 나서 티백 → 오답 (티백 먼저)
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureL'); while (m.liquid < 200) E.pourLiquid(m, 'hotwater', 2); E.closePour(m); E.addBag(m, 'rooibos'); E.addIce(cup); E.pourInto(m, cup); check('루이보스 ICE 티백 나중(오답)', R('herb_rooibos', 'ICE'), cup, false); }
// 39. 카페모카 ICE: 초코+샷을 빈 컵에 붓고 얼음 → 오답
{ const cup = E.newCtr('icecup'), m = E.newCtr('measureS'); pourAmt(m, 'chocoBase', 75); shots(m, 2); E.pourInto(m, cup); E.addIce(cup); pourToFill(cup, 'milk', 0.93); E.addTopping(cup, 'whip'); check('카페모카 ICE 얼음 나중(오답)', R('mocha', 'ICE'), cup, false); }
// 40. 연유라떼 ICE: 블렌딩한 커피를 먼저 붓고 연유·얼음 → 오답
{ const cup = E.newCtr('icecup'), b = E.newCtr('blender'); pourAmt(b, 'water', 100); shots(b, 2); E.blend(b); E.pourInto(b, cup); pourAmt(cup, 'condBase', 75); E.addCount(cup, 'vanilla'); E.addIce(cup); check('연유라떼 ICE 블렌딩 먼저(오답)', R('condLatte', 'ICE'), cup, false); }
// 41. 드로우라떼 ICE: 컵(설탕 · 고봉 · 리스트레토) 안에서는 순서 무관, 계량컵(우유 · 코휩 · 섞기)은 그 뒤
{ const cup = E.newCtr('icecupS'), m = E.newCtr('measureS'); shots(cup, 2, 'ristretto'); E.addIce(cup); E.addCount(cup, 'sugar'); E.addIce(cup);
  E.addSpoon(m, 'cowhip'); E.addSpoon(m, 'cowhip'); pourAmt(m, 'milk', 90); E.stir(m); E.pourInto(m, cup); check('드로우라떼 ICE 구간별 순서 무관', R('drawLatte', 'ICE'), cup); }
// 42. 얼그레이 하이피치: 얼음컵 ← (큰 계량컵 알로에·복숭아 ← 우린 얼그레이) 섞기
{ const cup = E.newCtr('icecup'), a = E.newCtr('measureL'), t = E.newCtr('measureL'); T = 0; pourAmt(t, 'hotwater', 175); E.addBag(t, 'earlgrey'); T = 11000; E.tick(t);
  for (let i = 0; i < 5; i++) E.addSpoon(a, 'peachBase'); for (let i = 0; i < 3; i++) E.addSpoon(a, 'aloe'); E.pourInto(t, a); E.stir(a); E.addIce(cup); E.pourInto(a, cup); check('하이피치 구간별 순서 무관', R('highPeach', 'ICE'), cup); }

// 모든 메뉴 토큰이 tokenLabel로 읽히는지
MENU.forEach(m => ['ICE', 'HOT'].forEach(t => m[t] && m[t].steps.filter(s => s[0] !== '|').forEach(s => { const l = ctx.tokenLabel(s); if (!l || l.includes('undefined')) { fail++; console.log('라벨 오류', m.name, s); } })));
console.log('메뉴 수', MENU.length, '/ 레시피 수', MENU.reduce((a, m) => a + !!m.ICE + !!m.HOT, 0));
console.log(fail ? `실패 ${fail}` : '모두 통과'); process.exit(fail ? 1 : 0);
