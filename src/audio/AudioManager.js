// Global AudioManager DUY NHẤT (Phase 1 hoàn thiện, mục 10). Một AudioContext, 5 bus: Master → BGM / UI SFX / Narration / Environment.
// • BGM: chỉ assets/audio/music/bgm-rotunda-of-life.mp3 (manifest AU-BGM), lặp, KHÔNG khởi động lại khi đổi phòng/mở UI/màn tải;
//   giảm (duck) khi có thuyết minh (TTS hoặc audio thuyết minh của V5), TẠM DỪNG khi phát phim (video) rồi phát tiếp đúng vị trí.
// • Chính sách autoplay: không phát gì trước thao tác đầu tiên của người dùng; AudioContext mở khoá ở pointerdown/keydown đầu tiên.
// • 36 UI SFX (assets/audio/ui, manifest SFX-*): đăng ký đủ; Phase 1 gắn sự kiện thật, SFX của chức năng Phase 2/3 chỉ phát khi
//   chức năng đó phát sinh sự kiện (feature tồn tại). Click chung KHÔNG phát chồng lên SFX chuyên biệt (data-sfx / selector riêng).
// • 02/12 đợt 2: tắt bộ 36 SFX cũ. Master Directive 02/12: bật bộ 10 SFX chính thức (OFFICIAL_SFX, assets/audio/ui/sfx-*.mp3);
//   sự kiện cũ ánh xạ qua SFX_ALIAS, sự kiện không có âm chính thức thì im lặng. BGM có reverb không gian lớn (ConvolverNode, IR tổng hợp).
// • Thiết lập lưu ở localStorage 'rotunda-audio-v1' (không đụng key học tập rotunda-learning-*).
import { assets } from '../core/AssetManager.js';

const PREF_KEY = 'rotunda-audio-v1';
export const AUDIO_DEFAULTS = Object.freeze({ master: 0.8, bgm: 0.25, ui: 0.6, narration: 1, env: 0.35, muted: false, hover: true });
const HOVER_COOLDOWN_MS = 110;
const DUCK = 0.3; // BGM còn 30 % khi có thuyết minh
/** UI SFX: bật lại cho ĐÚNG bộ 10 SFX chính thức (Master Directive 02/12, mục 13). Bộ 36 SFX cũ không khôi phục. */
export const UI_SFX_ENABLED = true;

/** 10 SFX chính thức (manifest SFX-01..10). File thật nằm ở assets/audio/ui/ — không di chuyển. */
export const OFFICIAL_SFX = Object.freeze({
  click: 'assets/audio/ui/sfx-click.mp3',
  'panel-open': 'assets/audio/ui/sfx-panel-open.mp3',
  'panel-close': 'assets/audio/ui/sfx-panel-close.mp3',
  'answer-correct': 'assets/audio/ui/sfx-answer-correct.mp3',
  'answer-incorrect': 'assets/audio/ui/sfx-answer-incorrect.mp3',
  'fieldbook-stamp': 'assets/audio/ui/sfx-fieldbook-stamp.mp3',
  'reward-unlock': 'assets/audio/ui/sfx-reward-unlock.mp3',
  completion: 'assets/audio/ui/sfx-completion.mp3',
  achievement: 'assets/audio/ui/sfx-achievement.mp3',
  'trex-assembly': 'assets/audio/ui/sfx-trex-assembly.mp3',
});

/**
 * Sự kiện giao diện cũ -> SFX chính thức. null = im lặng có chủ đích (rê chuột, bật/tắt, đi lại, toast, chuyển cảnh…
 * không có âm trong bộ mới, tránh lặp và gây ồn).
 */
export const SFX_ALIAS = Object.freeze({
  confirm: 'click', 'answer-select': 'click', submit: 'click', inspect: 'click', retry: 'click',
  back: 'panel-close', 'book-close': 'panel-close', 'film-close': 'panel-close',
  'book-open': 'panel-open', 'fieldbook-open': 'panel-open', 'film-open': 'panel-open', 'collection-open': 'panel-open',
  pass: 'fieldbook-stamp', 'artifact-unlock': 'reward-unlock', 'bone-piece-unlock': 'reward-unlock',
  'collection-complete': 'completion', milestone: 'achievement', certificate: 'achievement',
  hover: null, 'toggle-on': null, 'toggle-off': null, disabled: null, 'loading-ready': null, 'page-turn': null,
  'enter-museum': null, 'enter-room': null, 'return-hall': null, 'move-target': null, notification: null, bookmark: null, compare: null,
});
/** id bất kỳ -> id chính thức (hoặc null nếu im lặng / không đăng ký). */
export const officialSfx = (id) => (id in OFFICIAL_SFX ? id : SFX_ALIAS[id] ?? null);
/** Reverb nhạc nền: sảnh đá lớn kiểu bảo tàng (RT60 ≈ 3.4 s, pre-delay 28 ms, tắt dần tần cao). */
export const BGM_REVERB = Object.freeze({ rt60: 3.4, preDelay: 0.028, dry: 0.74, wet: 0.46, damping: 0.55 });

/** Đáp ứng xung (IR) tổng hợp cho không gian lớn: nhiễu stereo giải tương quan × đường bao suy giảm mũ, phản xạ sớm thưa,
 *  lọc thông thấp tăng dần theo thời gian (đá/thạch cao hấp thụ tần cao). Không cần file IR. */
function hallImpulse(ctx, { rt60, preDelay, damping }) {
  const sr = ctx.sampleRate, len = Math.ceil(sr * (rt60 + preDelay + 0.2)), ir = ctx.createBuffer(2, len, sr);
  const k = Math.log(1000) / rt60; // -60 dB sau rt60
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch); let lp = 0;
    const early = [0.011, 0.019, 0.027, 0.041, 0.053, 0.067].map((t) => t + ch * 0.0037);
    for (let i = 0; i < len; i++) {
      const t = i / sr - preDelay; if (t < 0) continue;
      const a = Math.min(1, 0.4 + 0.6 * (1 - damping * Math.min(1, t / rt60))); // hệ số lọc giảm dần -> tối dần
      lp += a * (rnd() - lp);
      d[i] = lp * Math.exp(-k * t) * (t < 0.08 ? t / 0.08 : 1) * 0.6;
    }
    for (const t of early) { const i = Math.round((t + preDelay) * sr); if (i < len) d[i] += (ch ? -0.38 : 0.42) * Math.exp(-k * t); }
  }
  return ir;
}

/**
 * Danh mục 36 SFX. phase: 1 = gắn sự kiện Phase 1; 3 = chức năng Phase 3 (Sổ giám định, Legacy of Life, My Museum…):
 * đăng ký sẵn, chỉ phát khi sự kiện của chức năng đó xảy ra. trigger mô tả nơi phát (để báo cáo/kiểm thử).
 */
export const SFX_REGISTRY = [
  ['click', 1, 'Nút bấm thông thường (uỷ quyền, không chồng SFX riêng)'],
  ['hover', 1, 'Rê chuột lên nút (cooldown 110 ms, tắt được)'],
  ['confirm', 1, 'Nút chính/xác nhận (.primary, nút Tiếp tục ở màn tải)'],
  ['back', 1, 'Đóng/quay lại (nút ×, Esc đóng lớp phủ)'],
  ['panel-open', 1, 'Mở Navigation / Hồ sơ phòng / Thiết lập / menu chọn phòng / hộp thoại'],
  ['panel-close', 1, 'Đóng các lớp phủ trên'],
  ['toggle-on', 1, 'Bật công tắc thiết lập'],
  ['toggle-off', 1, 'Tắt công tắc thiết lập'],
  ['disabled', 1, 'Bấm vào nút đang bị khoá'],
  ['loading-ready', 1, 'Tải xong THẬT (sảnh chờ hoàn tất các bước; màn chuyển cảnh đóng do sẵn sàng)'],
  ['book-open', 1, 'Bìa sổ tay khảo cổ mở (sảnh chờ)'],
  ['page-turn', 1, 'Lật trang: trang sổ tay hiện ra; điểm dừng thuyết minh trước/sau'],
  ['fieldbook-open', 1, 'Trở về sổ tay khảo cổ (menu V5) từ bảo tàng'],
  ['enter-museum', 1, 'Bước vào bảo tàng'],
  ['enter-room', 1, 'Vào phòng (cửa, thẻ ngữ cảnh, menu chọn phòng)'],
  ['return-hall', 1, 'Trở về sảnh'],
  ['move-target', 1, 'Click-to-move hợp lệ (có đường đi)'],
  ['inspect', 1, 'Tương tác hiện vật (thẻ ngữ cảnh E / click hiện vật)'],
  ['notification', 1, 'Thông báo toast (cooldown 4 s)'],
  ['film-open', 1, 'Mở thước phim tư liệu (video)'],
  ['film-close', 1, 'Đóng thước phim'],
  ['book-close', 3, 'Đóng sổ (dành cho Sổ giám định — Phase 3)'],
  ['bookmark', 2, 'Đánh dấu trang/điểm dừng (Phase 2)'],
  ['compare', 2, 'So sánh mẫu vật (Phase 2)'],
  ['answer-select', 3, 'Chọn đáp án trong Sổ giám định (.answer)'],
  ['submit', 3, 'Nộp bài giám định'],
  ['answer-correct', 3, 'Đáp án đúng'],
  ['answer-incorrect', 3, 'Đáp án sai'],
  ['pass', 3, 'Đạt bài giám định'],
  ['retry', 3, 'Làm lại'],
  ['artifact-unlock', 3, 'Mở khoá hiện vật (Legacy of Life)'],
  ['bone-piece-unlock', 3, 'Mở khoá mảnh xương'],
  ['collection-open', 3, 'Mở bộ sưu tập / My Museum'],
  ['collection-complete', 3, 'Hoàn thành bộ sưu tập'],
  ['milestone', 3, 'Cột mốc hành trình'],
  ['certificate', 3, 'Chứng nhận'],
].map(([id, phase, trigger]) => ({ id, phase, trigger, asset: `SFX-${id}` }));

function loadPrefs() { try { return { ...AUDIO_DEFAULTS, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch { return { ...AUDIO_DEFAULTS }; } }

class AudioManager {
  constructor() {
    if (AudioManager.instance) return AudioManager.instance; // không bao giờ có hai AudioManager
    AudioManager.instance = this;
    this.prefs = loadPrefs();
    this.ctx = null; this.bus = null; this.unlocked = false;
    this.buffers = new Map(); this.loading = new Map();
    this.counts = new Map(); this.last = new Map();
    this.bgm = null; this.bgmState = 'idle'; this.film = 0; this.narr = 0; this.restarts = 0;
    this.log = [];
  }

  // ---------- Khởi động / mở khoá ----------
  init() {
    if (this.inited || typeof window === 'undefined') return this;
    this.inited = true;
    const unlock = () => this.unlock();
    addEventListener('pointerdown', unlock, { capture: true, passive: true });
    addEventListener('keydown', unlock, { capture: true });
    this.#hookMedia(); this.#hookSpeech(); this.#hookDom();
    addEventListener('rotunda:sfx', (e) => this.play(e.detail?.id, e.detail));
    // V2.0 mục 34/37: sự kiện đặc biệt (phục dựng T. rex) giảm BGM rồi khôi phục đúng mức cũ; không khởi động lại BGM.
    addEventListener('rotunda:duck', (e) => { this.ducks = Math.max(0, (this.ducks || 0) + (e.detail?.on ? 1 : -1)); this.apply(); });
    window.rotundaAudio = () => this.report();
    return this;
  }

  unlock() {
    if (this.unlocked) { if (this.ctx?.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const g = (dest) => { const n = this.ctx.createGain(); n.connect(dest); return n; };
    const master = g(this.ctx.destination);
    this.bus = { master, bgm: g(master), ui: g(master), narration: g(master), env: g(master) };
    this.unlocked = true;
    this.apply();
    // Tải trước SFX Phase 1 (nhỏ), các SFX khác tải khi cần.
    if (UI_SFX_ENABLED) for (const id of ['click', 'panel-open', 'panel-close']) this.#buffer(id); // 3 âm hay dùng; 7 âm còn lại tải khi cần
    this.startBgm();
  }

  // ---------- BGM ----------
  startBgm() {
    if (!this.unlocked || this.bgm) return;
    const url = assets.byId?.get('AU-BGM')?.path || 'assets/audio/music/bgm-rotunda-of-life.mp3';
    const a = new Audio(); a.src = url; a.loop = true; a.preload = 'auto'; a.crossOrigin = 'anonymous';
    a.dataset.rotundaBgm = '1';
    try {
      // Nguồn -> khô (dry) + vang (ConvolverNode, IR sảnh lớn) -> bus BGM. Âm lượng/duck vẫn điều khiển ở bus BGM.
      const src = this.ctx.createMediaElementSource(a), R = BGM_REVERB;
      const dry = this.ctx.createGain(), wet = this.ctx.createGain(), conv = this.ctx.createConvolver();
      dry.gain.value = R.dry; wet.gain.value = R.wet; conv.buffer = hallImpulse(this.ctx, R);
      src.connect(dry).connect(this.bus.bgm);
      src.connect(conv).connect(wet).connect(this.bus.bgm);
      this.reverb = { type: 'convolver (IR tổng hợp)', ...R, irSeconds: +conv.buffer.duration.toFixed(2) };
    } catch { /* fallback: âm lượng phần tử, không vang */ a.volume = this.prefs.bgm * this.prefs.master; this.reverb = null; }
    this.bgm = a; this.bgmUrl = url;
    a.addEventListener('playing', () => { this.bgmState = 'playing'; });
    a.addEventListener('pause', () => { this.bgmState = this.film ? 'paused-film' : 'paused'; });
    this.#resumeBgm();
  }

  #resumeBgm() {
    if (!this.bgm || this.film > 0) return;
    if (this.ctx?.state === 'suspended') this.ctx.resume();
    const p = this.bgm.play(); p?.catch?.(() => { this.bgmState = 'blocked'; });
  }

  // ---------- Âm lượng ----------
  apply() {
    const P = this.prefs, t = this.ctx?.currentTime ?? 0;
    if (!this.bus) return;
    const set = (n, v, tc = 0.06) => n.gain.setTargetAtTime(v, t, tc);
    set(this.bus.master, P.muted ? 0 : P.master);
    const ducked = this.narr > 0 || (this.ducks || 0) > 0;
    set(this.bus.bgm, P.bgm * (ducked ? DUCK : 1), ducked ? 0.12 : 0.35);
    set(this.bus.ui, P.ui); set(this.bus.narration, P.narration); set(this.bus.env, P.env);
  }

  set(key, value) {
    if (!(key in AUDIO_DEFAULTS)) return;
    this.prefs[key] = typeof AUDIO_DEFAULTS[key] === 'boolean' ? !!value : Math.max(0, Math.min(1, Number(value)));
    this.#save(); this.apply();
  }

  reset() { this.prefs = { ...AUDIO_DEFAULTS }; this.#save(); this.apply(); }
  #save() { try { localStorage.setItem(PREF_KEY, JSON.stringify(this.prefs)); } catch { /* chế độ riêng tư */ } }

  // ---------- SFX ----------
  #buffer(id) {
    if (this.buffers.has(id)) return Promise.resolve(this.buffers.get(id));
    if (this.loading.has(id)) return this.loading.get(id);
    const url = OFFICIAL_SFX[id];
    if (!url) return Promise.resolve(null);
    const job = fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); })
      .then((b) => this.ctx.decodeAudioData(b)).then((buf) => { this.buffers.set(id, buf); return buf; })
      .catch((e) => { this.loading.delete(id); this.errors = { ...(this.errors || {}), [id]: e.message }; return null; });
    this.loading.set(id, job);
    return job;
  }

  /** Phát một SFX đã đăng ký. Trả false nếu bị chặn (chưa mở khoá, tắt tiếng, cooldown, không đăng ký). */
  play(id, { cooldown = 0, volume = 1 } = {}) {
    const req = id; id = officialSfx(id);
    if (!UI_SFX_ENABLED || !id) { this.suppressed = (this.suppressed || 0) + 1; return false; } // không thuộc bộ 10 SFX chính thức -> im lặng
    const now = performance.now();
    if (cooldown && now - (this.last.get(id) || 0) < cooldown) return false;
    if (!this.unlocked) return false; // chính sách autoplay: chưa có thao tác người dùng -> im lặng
    this.last.set(id, now);
    this.counts.set(id, (this.counts.get(id) || 0) + 1);
    this.log.push({ id, from: req === id ? undefined : req, t: Math.round(now) }); if (this.log.length > 60) this.log.shift();
    if (this.prefs.muted) return true;
    this.#buffer(id).then((buf) => {
      if (!buf) return;
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const g = this.ctx.createGain(); g.gain.value = volume;
      src.connect(g).connect(this.bus.ui); src.start();
    });
    return true;
  }

  // ---------- Phim & thuyết minh ----------
  #hookMedia() {
    const self = this, origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      if (!this.dataset?.rotundaBgm) self.#mediaStart(this);
      return origPlay.apply(this, a);
    };
  }

  #mediaStart(el) {
    if (el.__rotundaTracked) return;
    el.__rotundaTracked = true;
    const isFilm = el.tagName === 'VIDEO';
    const begin = () => {
      if (el.__rotundaActive) return; el.__rotundaActive = true;
      if (isFilm) { this.film++; this.bgm?.pause(); this.play('film-open'); }
      else if (el.dataset?.rotundaMusic) { this.film++; this.bgm?.pause(); el.volume = this.prefs.muted ? 0 : Math.min(1, this.prefs.master * this.prefs.bgm * 2); } // nhạc người dùng nạp thay BGM, không phát chồng
      else { this.narr++; this.apply(); el.volume = this.prefs.muted ? 0 : Math.min(1, this.prefs.master * this.prefs.narration); }
    };
    const end = () => {
      if (!el.__rotundaActive) return; el.__rotundaActive = false;
      if (isFilm || el.dataset?.rotundaMusic) { this.film = Math.max(0, this.film - 1); if (!this.film) this.#resumeBgm(); } else { this.narr = Math.max(0, this.narr - 1); this.apply(); }
    };
    el.addEventListener('playing', begin); el.addEventListener('pause', end); el.addEventListener('ended', end); el.addEventListener('emptied', end);
    // Phần tử bị gỡ khỏi DOM (đóng hộp thoại) mà không phát sự kiện pause.
    if (isFilm) { const mo = new MutationObserver(() => { if (!el.isConnected) { end(); mo.disconnect(); } }); mo.observe(document.body, { childList: true, subtree: true }); }
    begin();
  }

  #hookSpeech() {
    const ss = window.speechSynthesis;
    if (!ss) return;
    const orig = ss.speak.bind(ss), self = this;
    ss.speak = (u) => {
      try { u.volume = Math.max(0, Math.min(1, (self.prefs.muted ? 0 : self.prefs.master) * self.prefs.narration)); } catch { /* chỉ đọc */ }
      let done = false; const fin = () => { if (done) return; done = true; self.narr = Math.max(0, self.narr - 1); self.apply(); };
      u.addEventListener('end', fin); u.addEventListener('error', fin);
      self.narr++; self.apply();
      return orig(u);
    };
    const cancel = ss.cancel.bind(ss);
    ss.cancel = () => { cancel(); if (self.narr) { self.narr = 0; self.apply(); } };
  }

  // ---------- Ánh xạ sự kiện giao diện ----------
  #hookDom() {
    const special = [
      ['#enterBtn', 'enter-museum'], ['[data-sfx]', null], ['.hp-room-card', 'enter-room'], ['#prevBtn, #nextBtn', 'page-turn'],
      ['.close, .hp-drawer-head button, .hp-roommenu-head button, #closeDialog', 'back'], ['.answer', 'answer-select'],
      ['#collectionBtn, #menuMuseum', 'collection-open'], ['.hp-context-go', 'inspect'], ['.hp-switch, input[type=checkbox], input[type=range]', 'none'],
      ['#navToggle, #roomToggle, #settingsToggle, #roomsToggle', 'none'], // âm mở/đóng do panel-open/close phát
      ['.primary, .lobby-skip, #loadingScreen button', 'confirm'],
    ];
    document.addEventListener('click', (e) => {
      const b = e.target.closest?.('button, [role=button], a[href], .hp-room-card');
      if (!b || b.disabled) return;
      for (const [sel, id] of special) {
        if (!b.matches(sel)) continue;
        const sid = id ?? b.dataset.sfx;
        if (sid && sid !== 'none') this.play(sid, { cooldown: 60 });
        if (sid === 'enter-room') this.suppressZone = performance.now();
        return; // đã có SFX riêng (hoặc cố ý im lặng) -> không phát click chung
      }
      this.play('click', { cooldown: 40 });
    }, true);
    document.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('button'); if (b?.disabled) this.play('disabled', { cooldown: 300 }); }, true);
    document.addEventListener('pointerover', (e) => {
      const b = e.target.closest?.('button:not([disabled]), .hp-room-card'); if (!b || b.contains(e.relatedTarget)) return;
      this.play('hover', { cooldown: HOVER_COOLDOWN_MS, volume: 0.7 });
    }, true);
    document.addEventListener('change', (e) => { const c = e.target; if (c?.type === 'checkbox' && c.closest('#settingsDrawer')) this.play(c.checked ? 'toggle-on' : 'toggle-off'); }, true);
    const dialog = () => document.getElementById('dialog');
    let dlgOpen = false, zone = null, menuShown = null, walk = false, toastText = '', loadOpen = false;
    const poll = () => {
      const d = dialog(), on = !!d?.classList.contains('open');
      if (on !== dlgOpen) {
        const film = !!d?.querySelector('video');
        if (on) this.play(performance.now() - (this.lastCanvasDown || 0) < 400 ? 'inspect' : 'panel-open', { cooldown: 120 });
        else this.play(this.hadFilm ? 'film-close' : 'panel-close', { cooldown: 120 });
        this.hadFilm = on && film; dlgOpen = on;
      } else if (on && d.querySelector('video')) this.hadFilm = true;
      const z = window.rotundaDiagnostics?.().zone;
      if (z != null && zone != null && z !== zone && performance.now() - (this.suppressZone || 0) > 1500) this.play(z === 0 ? 'return-hall' : 'enter-room');
      if (z != null) zone = z;
      const mm = document.getElementById('mainMenu'), shown = !!mm && !mm.hidden && !document.querySelector('#lobby.open');
      if (menuShown === false && shown) this.play('fieldbook-open');
      menuShown = shown;
      const ws = document.getElementById('walkStatus'), w = !!ws && !ws.hidden;
      if (w && !walk) this.play('move-target', { cooldown: 250 });
      walk = w;
      const t = document.getElementById('toast'), tt = t?.classList.contains('show') ? t.textContent : '';
      if (tt && tt !== toastText && !document.querySelector('#loadingScreen.open')) this.play('notification', { cooldown: 4000, volume: 0.6 });
      toastText = tt;
      const ls = document.querySelector('#loadingScreen'), lo = !!ls?.classList.contains('open');
      if (loadOpen && !lo && !this.loadSkipped) this.play('loading-ready', { cooldown: 800 });
      if (!lo) this.loadSkipped = false;
      loadOpen = lo;
    };
    setInterval(poll, 120);
    document.addEventListener('click', (e) => { if (e.target.closest?.('#loadingScreen button')) this.loadSkipped = true; }, true);
    document.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS') this.lastCanvasDown = performance.now(); }, true);
    addEventListener('rotunda:panel', (e) => this.play(e.detail?.open ? 'panel-open' : 'panel-close', { cooldown: 80 }));
  }

  report() {
    const reg = Object.entries(OFFICIAL_SFX).map(([id, path]) => ({ id, path, asset: assets.byPath?.get(path)?.id || null, aliases: Object.keys(SFX_ALIAS).filter((k) => SFX_ALIAS[k] === id), loaded: this.buffers.has(id), played: this.counts.get(id) || 0 }));
    return {
      uiSfx: UI_SFX_ENABLED ? 'on' : 'off', suppressed: this.suppressed || 0, reverb: this.reverb || null,
      unlocked: this.unlocked, ctx: this.ctx?.state || 'none', prefs: { ...this.prefs }, registered: reg.length, silent: Object.keys(SFX_ALIAS).filter((k) => SFX_ALIAS[k] === null),
      inManifest: reg.filter((r) => r.asset).length, loaded: reg.filter((r) => r.loaded).length, errors: this.errors || {},
      bgm: this.bgm ? { url: this.bgmUrl, state: this.bgmState, paused: this.bgm.paused, time: +this.bgm.currentTime.toFixed(2), loop: this.bgm.loop, restarts: this.restarts, ducked: this.narr > 0 || (this.ducks || 0) > 0, ducks: this.ducks || 0, film: this.film } : null,
      buses: this.bus ? Object.fromEntries(Object.entries(this.bus).map(([k, n]) => [k, +n.gain.value.toFixed(3)])) : null,
      log: this.log.slice(-25), sfx: reg,
    };
  }
}

export const audio = new AudioManager();
