/* =========================================================
   소리: 효과음(Web Audio) + 배경음악(<audio>)
   모든 소리는 freesound.org 의 CC0(퍼블릭 도메인) 녹음 — assets/CREDITS.md 참고
   ========================================================= */
const Sound = (() => {
  const NAMES = ['extract', 'steam', 'pour', 'blender', 'iceScoop', 'iceGlass', 'pump', 'stir', 'whip', 'powder',
                 'teabag', 'bell', 'door', 'canOpen', 'register', 'beep', 'trash'];
  let ctx = null, master = null; const buf = {}; const loops = {};
  let sfxOn = true, bgmOn = true, bgmEl = null, track = 0;
  const TRACKS = ['assets/bgm/bgm1.mp3', 'assets/bgm/bgm2.mp3'];

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      NAMES.forEach(n => fetch(`assets/sfx/${n}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; }).catch(() => {}));
    } catch (e) { ctx = null; }
    bgmEl = new Audio(); bgmEl.volume = 0.32; bgmEl.preload = 'auto';
    bgmEl.addEventListener('ended', () => { track = (track + 1) % TRACKS.length; bgmEl.src = TRACKS[track]; if (bgmOn) bgmEl.play().catch(() => {}); });
    bgmEl.src = TRACKS[0];
    if (bgmOn) bgmEl.play().catch(() => {});
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function play(n, vol = 1, rate = 1) {
    if (!sfxOn || !ctx || !buf[n]) return;
    resume();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(master); s.start();
  }
  /* 계속 나는 소리(붓기·추출·스팀·블렌더) */
  function loop(n, key = n, vol = 1) {
    if (!sfxOn || !ctx || !buf[n] || loops[key]) return;
    resume();
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf[n]; s.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.08);
    s.connect(g); g.connect(master); s.start(); loops[key] = { s, g };
  }
  function stop(key) {
    const l = loops[key]; if (!l) return; delete loops[key];
    try { l.g.gain.cancelScheduledValues(ctx.currentTime); l.g.gain.setValueAtTime(l.g.gain.value, ctx.currentTime); l.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.12); l.s.stop(ctx.currentTime + 0.15); } catch (e) {}
  }
  function setSfx(v) { sfxOn = v; if (!v) Object.keys(loops).forEach(stop); }
  function setBgm(v) { bgmOn = v; if (!bgmEl) return; if (v) bgmEl.play().catch(() => {}); else bgmEl.pause(); }
  return { init, play, loop, stop, setSfx, setBgm, get sfx() { return sfxOn; }, get bgm() { return bgmOn; } };
})();
