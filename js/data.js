/* =========================================================
   10000LAB COFFEE — 재료 · 용기 · 레시피 데이터
   레시피 토큰 표기
     'milk:200'        우유 200ml
     'caramel:30g'     카라멜시럽 30g (저울)
     'vanilla:3P'      바닐라시럽 3펌프
     'cowhip:3S'       코휩 3스푼
     'shot:2'          에스프레소 2샷 / 'ristretto:2' 리스트레토 2샷
     'milk:top'        컵 상단까지
     'milk:2/3'        컵 3분의 2 높이까지
     'milk:line300'    (계량컵) 300ml 선까지
     'milk:nose' / 'milk:nose+1' / 'milk:nose-1' / 'milk:nose+1.5'  스팀컵 코 기준
     'ice' 얼음(상단까지) / 'iceHeap' 얼음고봉 / 'iceScoop:1' 블렌더 얼음 1스쿱
     'steam' / 'steamMore' / 'steamLess' / 'stir' / 'blend' / 'steep'
     'bag:earlgrey' 티백 / 토핑은 재료 id 그대로
   ========================================================= */

const CONTAINERS = {
  icecup:   { name: '아이스컵 20oz',    short: '아이스컵',     cap: 590, cup: true, kind: 'ice' },
  icecupS:  { name: '작은 아이스컵 13oz', short: '작은 아이스컵', cap: 385, cup: true, kind: 'ice' },
  hotcup:   { name: '핫컵 16oz',        short: '핫컵',        cap: 470, cup: true, kind: 'hot' },
  hotcupS:  { name: '작은 핫컵 13oz',    short: '작은 핫컵',    cap: 385, cup: true, kind: 'hot' },
  shotglass:{ name: '샷잔',             short: '샷잔',        cap: 90,  tool: true },
  measureS: { name: '작은 계량컵',       short: '작은 계량컵',   cap: 120, marks: [25, 50, 75, 100], tool: true, measure: true },
  measureL: { name: '큰 계량컵',         short: '큰 계량컵',    cap: 340, marks: [50, 100, 150, 200, 250, 300], tool: true, measure: true },
  pitcher:  { name: '스팀컵 20oz',       short: '스팀컵',       cap: 590, tool: true, pitcher: true },
  blender:  { name: '블렌더 용기',        short: '블렌더',       cap: 1000, tool: true },
};

/* 스팀컵 코 기준 높이(ml) */
const PITCHER_LEVEL = { 'nose-1': 300, 'nose': 340, 'nose+1': 380, 'nose+1.5': 400 };
const PITCHER_LABEL = { 'nose-1': '코 밑 1cm', 'nose': '코에 닿게', 'nose+1': '코 위 1cm', 'nose+1.5': '코 위 1.5cm' };

/* 재료
   how: pour(병을 끌어 붓기, ml) / weigh(병을 끌어 붓기, g·저울) / pump / spoon / topping / bag / special */
const ING = {
  // ---- 액체 (계량해서 붓기)
  milk:        { name: '우유',        how: 'pour', unit: 'ml', color: '#fbefd6' },
  water:       { name: '물',          how: 'pour', unit: 'ml', color: '#dff0fa' },
  hotwater:    { name: '뜨거운 물',    how: 'tap',  unit: 'ml', color: '#e8f4fb' },
  coldbrew:    { name: '콜드브루',     how: 'pour', unit: 'ml', color: '#4a2614' },
  chocoBase:   { name: '초코베이스',   how: 'pour', unit: 'ml', color: '#5b3420' },
  matchaBase:  { name: '말차베이스',   how: 'pour', unit: 'ml', color: '#7aa344' },
  condBase:    { name: '연유베이스',   how: 'pour', unit: 'ml', color: '#f6e7c4' },
  masterBase:  { name: '마스터베이스', how: 'pour', unit: 'ml', color: '#f3ecdf' },
  milkteaBase: { name: '밀크티베이스', how: 'pour', unit: 'ml', color: '#c89a6a', spoon: true },
  caramel:     { name: '카라멜시럽',   how: 'weigh', unit: 'g', color: '#c98543' },
  strawBase:   { name: '딸기베이스',   how: 'weigh', unit: 'g', color: '#e0404f', spoon: true },
  soda:        { name: '탄산수',       how: 'special', unit: 'ml', color: '#eef8fd' },
  littleWater: { name: '물 조금',      how: 'special', color: '#dff0fa' },
  // ---- 샷
  shot:        { name: '에스프레소',   how: 'machine', unit: 'shot', color: '#5a2c14', ml: 30 },
  ristretto:   { name: '리스트레토',   how: 'machine', unit: 'shot', color: '#3e1c0b', ml: 20 },
  // ---- 펌프
  vanilla:     { name: '바닐라시럽',   how: 'pump', unit: 'P', color: '#f3dc9a', ml: 10, bottle: '#f6e3a2' },
  sugar:       { name: '설탕시럽',     how: 'pump', unit: 'P', color: '#fbf6e8', ml: 10, bottle: '#f4f1e8' },
  // ---- 스푼 (파우더)
  yogurtPowder:{ name: '요거트파우더', how: 'spoon', unit: 'S', color: '#fbfaf3', ml: 10 },
  grainPowder: { name: '오곡파우더',   how: 'spoon', unit: 'S', color: '#d7c3a0', ml: 10 },
  icedteaPowder:{name: '아이스티파우더', how: 'spoon', unit: 'S', color: '#e9a467', ml: 10 },
  matchaPowder:{ name: '말차파우더',   how: 'spoon', unit: 'S', color: '#8db55a', ml: 10 },
  cncPowder:   { name: '쿠앤크파우더', how: 'spoon', unit: 'S', color: '#8a8580', ml: 10 },
  mintPowder:  { name: '민트초코파우더', how: 'spoon', unit: 'S', color: '#9fdcc8', ml: 10 },
  coconutPowder:{name: '코코넛파우더', how: 'spoon', unit: 'S', color: '#f7f1e3', ml: 10 },
  javachip:    { name: '자바칩',       how: 'spoon', unit: 'S', color: '#3b2216', ml: 10 },
  chunkchip:   { name: '청크칩',       how: 'spoon', unit: 'S', color: '#4a2a1a', ml: 10 },
  cookieCrumb: { name: '쿠키분태',     how: 'spoon', unit: 'S', color: '#4a4440', ml: 10 },
  cowhip:      { name: '코휩',         how: 'spoon', unit: 'S', color: '#fffdf8', ml: 10 },
  panela:      { name: '파넬라설탕',   how: 'spoon', unit: 'S', color: '#b98a4f', ml: 8 },
  // ---- 스푼 (베이스 · 청)
  lemonBase:   { name: '레몬베이스',   how: 'spoon', unit: 'S', color: '#f6e27a', ml: 12 },
  grapeBase:   { name: '청포도베이스', how: 'spoon', unit: 'S', color: '#b9dc7a', ml: 12 },
  gfBase:      { name: '자몽베이스',   how: 'spoon', unit: 'S', color: '#f28a72', ml: 12 },
  blueBase:    { name: '블루베리베이스', how: 'spoon', unit: 'S', color: '#5b4b9a', ml: 12 },
  peachBase:   { name: '복숭아베이스', how: 'spoon', unit: 'S', color: '#f7b48e', ml: 12 },
  lemonCheong: { name: '레몬청',       how: 'spoon', unit: 'S', color: '#f2d65c', ml: 12 },
  gfCheong:    { name: '자몽청',       how: 'spoon', unit: 'S', color: '#ee7b63', ml: 12 },
  yujaCheong:  { name: '유자청',       how: 'spoon', unit: 'S', color: '#f5c542', ml: 12 },
  aloe:        { name: '알로에토핑',   how: 'spoon', unit: 'S', color: '#e3f3d4', ml: 12 },
  // ---- 토핑
  whip:        { name: '생크림',       how: 'topping', color: '#ffffff' },
  caramelDrizzle:{name: '카라멜 드리즐', how: 'topping', color: '#c98543' },
  cinnamon:    { name: '시나몬가루',   how: 'topping', color: '#a0612e' },
  beanCrumb:   { name: '원두분태',     how: 'topping', color: '#4b2a17' },
  cookieTop:   { name: '쿠키분태 토핑', how: 'topping', color: '#3d3733' },
  chunkTop:    { name: '청크칩 토핑',  how: 'topping', color: '#4a2a1a' },
  coconutChip: { name: '코코넛칩',     how: 'topping', color: '#faf5ea' },
  sugarTop:    { name: '설탕 토핑',    how: 'topping', color: '#e9d7b0' },
  oreo:        { name: '오레오쿠키',   how: 'topping', color: '#2b2523' },
};

const BAGS = {
  earlgrey: { name: '얼그레이 티백', color: '#b98552' },
  hibiscus: { name: '히비스커스 티백', color: '#c2344c' },
  peppermint: { name: '페퍼민트레몬 티백', color: '#b9d77d' },
  chamomile: { name: '캐모마일 티백', color: '#f1d277' },
  rooibos: { name: '루이보스 티백', color: '#c9643a' },
};

const ACTIONS = {
  ice: '얼음', iceHeap: '얼음고봉', iceScoop: '얼음', steam: '스팀', steamMore: '스팀(거품 많이)', steamLess: '스팀(거품 적게)',
  stir: '바스푼으로 섞기', blend: '블렌딩', steep: '티 우려놓기', soda: '탄산수 한 캔', littleWater: '물 조금',
};

const CATEGORIES = [
  { id: 'coffee', name: 'COFFEE', color: '#2f5aa8' },
  { id: 'latte', name: 'LATTE', color: '#7d5bb5' },
  { id: 'premium', name: 'PREMIUM LATTE', color: '#e0667a' },
  { id: 'signature', name: 'SIGNATURE', color: '#7aa344' },
  { id: 'smoothie', name: 'SMOOTHIE & YOGURT', color: '#ec7d2c' },
  { id: 'blend', name: 'BLENDCCINO', color: '#2e7d8f' },
  { id: 'sparkling', name: 'SPARKLING', color: '#2f9e8f' },
  { id: 'tea', name: 'TEA', color: '#d8a32b' },
];

/* 메뉴: price(원), card(레시피 카드 원문), ICE/HOT: { cup, steps } */
const MENU = [
  // ---------------- COFFEE
  { id: 'americano', cat: 'coffee', name: '아메리카노', price: 2800,
    ICE: { cup: 'icecup', steps: ['water:200', 'ice', 'shot:2'], card: '아이스컵에 물 200ml + 얼음 + 2shot' },
    HOT: { cup: 'hotcup', steps: ['shot:2', 'hotwater:top'], card: '핫컵에 2shot + 뜨거운 물' } },
  { id: 'coldbrew', cat: 'coffee', name: '콜드브루', price: 4200,
    ICE: { cup: 'icecup', steps: ['water:200', 'ice', 'coldbrew:75'], card: '아이스컵에 물 200ml + 얼음 + 콜드브루 75ml' } },
  { id: 'coldbrewLatte', cat: 'coffee', name: '콜드브루라떼', price: 4500,
    ICE: { cup: 'icecup', steps: ['milk:200', 'ice', 'coldbrew:75'], card: '아이스컵에 우유 200ml + 얼음 + 콜드브루 75ml' } },
  { id: 'vcColdbrew', cat: 'coffee', name: '바닐라크림 콜드브루라떼', price: 4900,
    ICE: { cup: 'icecup', steps: ['milk:150', 'cowhip:3S', 'vanilla:1P', 'ice', 'coldbrew:75'], card: '아이스컵에 우유 150ml + 코휩 3S + 바닐라시럽 1p + 얼음 + 콜드브루 75ml' } },
  // ---------------- LATTE
  { id: 'cafeLatte', cat: 'latte', name: '카페라떼', price: 4200,
    ICE: { cup: 'icecup', steps: ['milk:200', 'iceHeap', 'shot:2'], card: '아이스컵에 우유 200ml + 얼음고봉 + 2shot' },
    HOT: { cup: 'hotcup', steps: ['shot:2', '|스팀컵 → 스팀 후 핫컵에 붓기', 'milk:nose', 'steam'], card: '스팀컵에 코 닿게 우유 + 스팀 + 2shot' } },
  { id: 'vanillaLatte', cat: 'latte', name: '바닐라라떼', price: 4500,
    ICE: { cup: 'icecup', steps: ['milk:200', 'vanilla:3P', 'ice', 'shot:2'], card: '아이스컵에 우유 200ml + 바닐라시럽 3P + 얼음 + 2shot' },
    HOT: { cup: 'hotcup', steps: ['shot:2', 'vanilla:3P', '|스팀컵 → 스팀 후 핫컵에 붓기', 'milk:nose', 'steam'], card: '핫컵에 2shot + 바닐라시럽 3p + 스팀 우유(양은 라떼와 동일)' } },
  { id: 'cappuccino', cat: 'latte', name: '카푸치노', price: 4200,
    HOT: { cup: 'hotcup', steps: ['shot:2', '|스팀컵 → 거품 많이 스팀 후 핫컵에 붓기', 'milk:nose', 'steamMore', '|핫컵', 'cinnamon'], card: '핫컵에 2shot + 스팀 우유(양은 라떼와 동일) 거품은 더 많이 + 시나몬가루 토핑' } },
  { id: 'mocha', cat: 'latte', name: '카페모카', price: 4500,
    ICE: { cup: 'icecup', steps: ['ice', '|작은 계량컵 → 얼음컵에 붓기', 'chocoBase:75', 'shot:2', '|아이스컵', 'milk:top', 'whip'], card: '작은 계량컵에 초코베이스 75ml + 2shot + 얼음 가득 → 얼음컵에 붓고 우유 + 생크림 토핑' },
    HOT: { cup: 'hotcup', steps: ['chocoBase:75', 'shot:2', '|스팀컵 → 스팀 후 핫컵에 붓기', 'milk:nose', 'steam', '|핫컵', 'whip'], card: '핫컵에 초코베이스 75ml + 2shot + 스팀컵에 우유(라떼와 동일), 우유 붓고 생크림 토핑' } },
  { id: 'caramelMac', cat: 'latte', name: '카라멜크림 마끼아또', price: 4500,
    ICE: { cup: 'icecup', steps: ['ice', '|계량컵 → 얼음컵에 붓기', 'caramel:30g', 'shot:2', '|아이스컵', 'milk:top', 'whip', 'caramelDrizzle'], card: '계량컵에 카라멜시럽 30g + 2shot + 얼음 가득 컵에 부어주고 + 우유 + 생크림 토핑 + 카라멜 드리즐' } },
  { id: 'condLatte', cat: 'latte', name: '연유라떼', price: 4500,
    ICE: { cup: 'icecup', steps: ['condBase:75', 'vanilla:1P', 'ice', '|블렌더 → 블렌딩 후 아이스컵에 붓기', 'water:100', 'shot:2', 'blend'], card: '아이스컵에 연유베이스 75ml + 바닐라시럽 1p + 얼음 / 블렌더에 물 100ml + 2shot 블렌딩 후 붓기' },
    HOT: { cup: 'hotcup', steps: ['shot:2', '|스팀컵 → 스팀 후 핫컵에 붓기', 'condBase:100', 'vanilla:1P', 'milk:nose', 'steam'], card: '핫컵에 2shot + 스팀컵에 연유베이스 100ml + 바닐라시럽 1P + 우유(코선까지)' } },
  // ---------------- PREMIUM LATTE
  { id: 'strawLatte', cat: 'premium', name: '딸기라떼', price: 4800,
    ICE: { cup: 'icecup', steps: ['strawBase:90g', 'ice', 'milk:top'], card: '아이스컵에 딸기베이스 90g + 얼음 + 우유' } },
  { id: 'strawCream', cat: 'premium', name: '딸기크림라떼', price: 5500,
    ICE: { cup: 'icecup', steps: ['strawBase:90g', 'ice', 'milk:top', 'whip'], card: '아이스컵에 딸기베이스 90g + 얼음 + 우유 + 생크림' } },
  { id: 'strawMilktea', cat: 'premium', name: '딸기밀크티라떼', price: 5500,
    ICE: { cup: 'icecup', steps: ['strawBase:60g', 'ice', 'milk:top', 'milkteaBase:2S'], card: '아이스컵에 딸기베이스 60g + 얼음 + 우유 + 밀크티베이스 2S' } },
  { id: 'realChoco', cat: 'premium', name: '리얼쇼콜라라떼', price: 4800,
    ICE: { cup: 'icecup', steps: ['chocoBase:125', 'ice', 'milk:top'], card: '아이스컵에 초코베이스 125ml + 얼음 + 우유' },
    HOT: { cup: 'hotcup', steps: ['|스팀컵 → 스팀 후 핫컵에 붓기', 'chocoBase:125', 'milk:nose+1', 'steam'], card: '스팀컵에 초코베이스 125ml + 스팀컵 코 위 1cm까지 우유 + 스팀' } },
  { id: 'matchaLatte', cat: 'premium', name: '말차라떼', price: 4800,
    ICE: { cup: 'icecup', steps: ['matchaBase:100', 'sugar:2P', 'ice', 'milk:top'], card: '아이스컵에 말차베이스 100ml + 설탕시럽 2p + 얼음 + 우유' },
    HOT: { cup: 'hotcup', steps: ['|스팀컵 → 스팀 후 핫컵에 붓기', 'matchaBase:100', 'sugar:2P', 'milk:nose+1', 'steam'], card: '스팀컵에 말차베이스 100ml + 설탕시럽 2p + 스팀컵 코 위 1cm 우유 + 스팀' } },
  { id: 'egMilktea', cat: 'premium', name: '얼그레이밀크티', price: 4800,
    ICE: { cup: 'icecup', steps: ['ice', 'milk:top', 'milkteaBase:3S'], card: '아이스컵에 얼음 가득 + 우유 + 밀크티베이스 3S' },
    HOT: { cup: 'hotcup', steps: ['|스팀컵 → 스팀 후 핫컵에 붓기', 'milkteaBase:3S', 'milk:nose+1', 'steam'], card: '스팀컵에 밀크티베이스 3S + 스팀컵 코 위 1cm까지 우유 + 스팀' } },
  { id: 'grainLatte', cat: 'premium', name: '오곡라떼', price: 4300,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'hotwater:70', 'grainPowder:3S', 'stir', 'milk:line300'], card: '큰 계량컵에 뜨거운 물 70ml 정도 + 오곡파우더 3S + 우유 300ml 선 → 얼음컵에 붓기' },
    HOT: { cup: 'hotcup', steps: ['|스팀컵 → 섞고 스팀 후 핫컵에 붓기', 'hotwater:70', 'grainPowder:3S', 'milk:nose+1.5', 'stir', 'steam'], card: '스팀컵에 뜨거운 물 70ml + 오곡파우더 3S + 스팀컵 코 위 1.5cm까지 우유 붓고 섞고 스팀' } },
  // ---------------- SIGNATURE
  { id: 'manLatte', cat: 'signature', name: '만라떼', price: 3800,
    ICE: { cup: 'icecupS', steps: ['ice', 'milk:2/3', 'whip', '|계량컵 → 반 정도 섞고 아이스컵에 붓기', 'panela:2S', 'shot:2', 'stir', '|아이스컵', 'whip', 'sugarTop'], card: '작은 아이스컵에 얼음 + 우유 3분의 2 + 생크림 조금 / 계량컵에 파넬라설탕 2S + 2shot 반 정도 섞고 아이스컵에 붓기 / 생크림 한 번 더 토핑 후 설탕 토핑' } },
  { id: 'einspanner', cat: 'signature', name: '아인슈페너', price: 4200,
    ICE: { cup: 'icecupS', steps: ['water:125', 'ice', 'ristretto:2', 'whip', 'beanCrumb'], card: '작은 아이스컵에 물 125ml + 얼음 + 리스트레토 2shot + 생크림 + 원두분태 토핑' } },
  { id: 'flatWhite', cat: 'signature', name: '플랫화이트', price: 3800,
    ICE: { cup: 'icecupS', steps: ['ice', 'milk:top', 'ristretto:2'], card: '작은 아이스컵에 얼음 가득 + 우유 + 리스트레토 2shot' },
    HOT: { cup: 'hotcupS', steps: ['ristretto:2', '|스팀컵 → 거품 적게 스팀 후 붓기', 'milk:nose-1', 'steamLess'], card: '작은 핫컵에 리스트레토 2shot + 스팀컵에 우유 코 밑 1cm + 거품 적게 스팀 후 붓기' } },
  { id: 'matchaFlat', cat: 'signature', name: '말차플랫', price: 4200,
    ICE: { cup: 'icecupS', steps: ['sugar:2P', 'matchaBase:25', 'ice', 'milk:top', 'ristretto:2'], card: '작은 아이스컵에 설탕시럽 2p + 말차베이스 25ml + 얼음 가득 + 우유 + 리스트레토 2shot' } },
  { id: 'egMelange', cat: 'signature', name: '얼그레이멜랑주', price: 4200,
    ICE: { cup: 'icecupS', steps: ['milkteaBase:25', 'ice', 'milk:top', 'ristretto:2', 'whip', 'beanCrumb'], card: '작은 아이스컵에 밀크티베이스 25ml + 얼음 + 우유 + 리스트레토 2shot + 생크림 + 원두분태 토핑' } },
  { id: 'drawLatte', cat: 'signature', name: '드로우라떼', price: 4200,
    ICE: { cup: 'icecupS', steps: ['sugar:1P', 'iceHeap', 'ristretto:2', '|계량컵 → 섞고 붓기', 'milk:90', 'cowhip:2S', 'stir'], card: '작은 아이스컵에 설탕시럽 1p + 얼음고봉 + 리스트레토 2shot 붓고 준비 → 계량컵에 우유 90ml + 코휩 2S 섞고 붓기' },
    HOT: { cup: 'hotcupS', steps: ['ristretto:2', '|스팀컵 → 거품 적게 스팀 후 붓기', 'milk:150', 'cowhip:3S', 'steamLess'], card: '작은 핫컵에 리스트레토 2shot + 스팀컵에 우유 150ml + 코휩 3S 거품 적게 스팀 후 붓기' } },
  // ---------------- SMOOTHIE
  { id: 'plainYogurt', cat: 'smoothie', name: '플레인요거트', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'milk:175', 'littleWater', 'iceScoop:1', 'yogurtPowder:3S', 'sugar:2P', 'lemonBase:1S', 'blend'], card: '블렌더에 우유 175ml + 물 조금 + 얼음 1스쿱 + 요거트파우더 3S + 설탕시럽 2p + 레몬베이스 1S + 블렌딩' } },
  { id: 'strawYogurt', cat: 'smoothie', name: '딸기요거트', price: 5800,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'milk:150', 'littleWater', 'iceScoop:1', 'yogurtPowder:3S', 'strawBase:4S', 'blend'], card: '블렌더에 우유 150ml + 물 조금 + 얼음 1스쿱 + 요거트파우더 3S + 딸기베이스 4S + 블렌딩' } },
  { id: 'blueYogurt', cat: 'smoothie', name: '블루베리요거트', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'milk:150', 'littleWater', 'iceScoop:1', 'yogurtPowder:3S', 'blueBase:4S', 'blend'], card: '블렌더에 우유 150ml + 물 조금 + 얼음 1스쿱 + 요거트파우더 3S + 블루베리베이스 4S + 블렌딩' } },
  // ---------------- BLENDCCINO
  { id: 'chocoBerry', cat: 'blend', name: '초코베리블렌치노', price: 5800,
    ICE: { cup: 'icecup', steps: ['strawBase:40g', '|블렌더 → 블렌딩 후 쿠키분태 섞어 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'blend', 'cookieCrumb:3S', 'stir', '|아이스컵', 'whip', 'cookieTop'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 블렌딩 후 쿠키분태 3S 넣고 섞기 → 아이스컵에 딸기베이스 40g + 블렌딩한 거 붓기 → 생크림 토핑 + 쿠키분태 토핑' } },
  { id: 'javachip', cat: 'blend', name: '자바칩블렌치노', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'javachip:3S', 'chunkchip:1S', 'blend', '|아이스컵', 'whip', 'chunkTop'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 자바칩 3S + 청크칩 1S + 블렌딩 → 아이스컵에 붓고 생크림 토핑 + 청크칩 토핑' } },
  { id: 'cnc', cat: 'blend', name: '쿠앤크블렌치노', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'cncPowder:3S', 'blend', '|아이스컵', 'whip', 'oreo', 'cookieTop'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 쿠앤크파우더 3S + 블렌딩 → 아이스컵에 붓고 생크림 토핑 + 오레오쿠키 1개 + 쿠키분태 토핑' } },
  { id: 'mintchoco', cat: 'blend', name: '민트초코블렌치노', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'mintPowder:3S', 'chunkchip:1S', 'blend', '|아이스컵', 'whip', 'chunkTop'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 민트초코파우더 3S + 청크칩 1S + 블렌딩 → 아이스컵에 붓고 생크림 토핑 + 청크칩 토핑' } },
  { id: 'matchaBlend', cat: 'blend', name: '말차블렌치노', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'sugar:2P', 'matchaPowder:1S', 'blend', '|아이스컵', 'matchaBase:25', 'whip'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 설탕시럽 2P + 말차파우더 1S + 블렌딩 → 아이스컵에 붓고 말차베이스 25ml + 생크림 토핑' } },
  { id: 'coconut', cat: 'blend', name: '코코넛블렌치노', price: 5300,
    ICE: { cup: 'icecup', steps: ['|블렌더 → 블렌딩 후 아이스컵에 붓기', 'masterBase:200', 'littleWater', 'iceScoop:1', 'coconutPowder:4S', 'blend', '|아이스컵', 'shot:1', 'coconutChip'], card: '블렌더에 마스터베이스 200ml + 물 조금 + 얼음 1스쿱 + 코코넛파우더 4S + 블렌딩 → 아이스컵에 붓고 에스프레소 1shot + 코코넛칩 토핑' } },
  // ---------------- SPARKLING
  { id: 'lemonAde', cat: 'sparkling', name: '레몬스파클링', price: 4300,
    ICE: { cup: 'icecup', steps: ['lemonBase:4S', 'soda', 'stir', 'ice'], card: '아이스컵에 레몬베이스 4S + 탄산수 + 섞고 얼음' } },
  { id: 'grapeAde', cat: 'sparkling', name: '청포도스파클링', price: 4300,
    ICE: { cup: 'icecup', steps: ['grapeBase:4S', 'soda', 'stir', 'ice'], card: '아이스컵에 청포도베이스 4S + 탄산수 + 섞고 얼음' } },
  { id: 'gfAde', cat: 'sparkling', name: '자몽스파클링', price: 4300,
    ICE: { cup: 'icecup', steps: ['gfBase:4S', 'soda', 'stir', 'ice'], card: '아이스컵에 자몽베이스 4S + 탄산수 + 섞고 얼음' } },
  // ---------------- TEA
  { id: 'peachTea', cat: 'tea', name: '피치아이스티', price: 3900,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'icedteaPowder:3S', 'hotwater:line200'], card: '큰 계량컵에 아이스티파우더 3S + 뜨거운 물 200ml 선 → 얼음컵에 붓기' } },
  { id: 'highPeach', cat: 'tea', name: '얼그레이 하이피치', price: 4500,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵', 'aloe:3S', 'peachBase:5S', '|계량컵에 얼그레이 우려서 큰 계량컵에 붓기', 'bag:earlgrey', 'hotwater:175', 'steep', '|큰 계량컵 → 섞고 얼음컵에 붓기', 'stir'], card: '계량컵에 얼그레이티백 + 뜨거운 물 175ml 넣고 우려놓기 / 큰 계량컵에 알로에토핑 3S + 복숭아베이스 5S + 우려놓은 얼그레이티와 섞고 얼음컵에 붓기' } },
  { id: 'honeyLemon', cat: 'tea', name: '허니레몬티', price: 3900,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'lemonCheong:3S', 'lemonBase:1S', 'hotwater:line250'], card: '큰 계량컵에 레몬청 3S + 레몬베이스 1S + 뜨거운 물 250ml 선 → 얼음컵에 붓기' },
    HOT: { cup: 'hotcup', steps: ['lemonCheong:2S', 'lemonBase:1S', 'hotwater:top'], card: '핫컵에 레몬청 2S + 레몬베이스 1S + 뜨거운 물' } },
  { id: 'redGf', cat: 'tea', name: '레드자몽티', price: 3900,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'gfCheong:3S', 'gfBase:2S', 'hotwater:line250'], card: '큰 계량컵에 자몽청 3S + 자몽베이스 2S + 뜨거운 물 250ml 선 → 얼음컵에 붓기' } },
  { id: 'hibiscusYuja', cat: 'tea', name: '히비스커스유자', price: 3900,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'yujaCheong:3S', 'bag:hibiscus', 'hotwater:line250'], card: '큰 계량컵에 유자청 3S + 히비스커스티백 + 뜨거운 물 250ml 선 → 얼음컵에 붓기' },
    HOT: { cup: 'hotcup', steps: ['yujaCheong:3S', 'bag:hibiscus', 'hotwater:top'], card: '핫컵에 유자청 3S + 히비스커스티백 + 뜨거운 물' } },
  { id: 'yujaTea', cat: 'tea', name: '유자차', price: 3900,
    ICE: { cup: 'icecup', steps: ['ice', '|큰 계량컵 → 얼음컵에 붓기', 'yujaCheong:4S', 'hotwater:line250'], card: '큰 계량컵에 유자청 4S + 뜨거운 물 250ml 선 → 얼음컵에 붓기' },
    HOT: { cup: 'hotcup', steps: ['yujaCheong:4S', 'hotwater:top'], card: '핫컵에 유자청 4S + 뜨거운 물' } },
  ...['peppermint', 'chamomile', 'earlgrey', 'rooibos', 'hibiscus'].map(b => ({
    id: 'herb_' + b, cat: 'tea', name: BAGS[b].name.replace(' 티백', ''), herb: true, price: 3200,
    ICE: { cup: 'icecup', steps: ['ice', '|계량컵 → 얼음컵에 붓기', 'bag:' + b, 'hotwater:line200'], card: `계량컵에 ${BAGS[b].name} + 뜨거운 물 200ml 선 → 얼음컵에 붓기` },
    HOT: { cup: 'hotcup', steps: ['hotwater:top', 'bag:' + b], card: `핫컵에 뜨거운 물 + ${BAGS[b].name}` },
  })),
];

/* 토큰 → 사람이 읽는 글자 */
function tokenLabel(t) {
  const [k, v] = t.split(':');
  if (k === 'bag') return BAGS[v].name;
  if (ACTIONS[k] && !v) return ACTIONS[k];
  if (k === 'iceScoop') return `얼음 ${v}스쿱`;
  const ing = ING[k]; const n = ing ? ing.name : k;
  if (!v) return n;
  if (v === 'top') return `${n} (컵 상단까지)`;
  if (v === '2/3') return `${n} (컵 3분의 2)`;
  if (v.startsWith('line')) return `${n} (${v.slice(4)}ml 선까지)`;
  if (v.startsWith('nose')) return `${n} (스팀컵 ${PITCHER_LABEL[v]})`;
  if (v.endsWith('g')) return `${n} ${v}`;
  if (v.endsWith('P')) return `${n} ${v.slice(0, -1)}펌프`;
  if (v.endsWith('S')) return `${n} ${v.slice(0, -1)}스푼`;
  if (ing && ing.unit === 'shot') return `${n} ${v}shot`;
  return `${n} ${v}ml`;
}
