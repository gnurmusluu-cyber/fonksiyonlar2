/**
 * Moorhuhn Kod Avı — Web Audio API Arcade Ses Motoru
 * Harici ses dosyası gerektirmez; tüm efektler anlık sentezlenir.
 */
window.Moorhuhn = window.Moorhuhn || {};

class ArcadeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  setMuted(muted) {
    this.muted = !!muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _ready() {
    if (this.muted) return null;
    return this.init();
  }

  /** Klasik Moorhuhn av tüfeği atış sesi */
  playShot() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) Patlama gürültüsü
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.24);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.6, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.27);

    // 2) Dip bas vuruş (punch)
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.55, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Boş şarjör tetik "tık" sesi */
  playEmptyClick() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Klasik şarjör yenileme "çıt-çıt" (pompalı) sesi */
  playReload() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const click = (offset, f1, f2) => {
      const t = now + offset;
      // Mekanik klik
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + 0.075);

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1600, t);
      filter.Q.setValueAtTime(3, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);

      // Hafif metal sürtünme
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = "highpass";
      nFilter.frequency.setValueAtTime(2200, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.14, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      noise.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(t);
      noise.stop(t + 0.075);
    };

    // Çıt - Çıt - Şak!
    click(0.0, 520, 1180);
    click(0.14, 780, 420);
    click(0.27, 920, 1480);
  }

  /** Komik tavuk gıdaklaması (doğru vuruşta!) */
  playChickenCluck() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { t: 0.0, f1: 620, f2: 980, d: 0.08 },
      { t: 0.09, f1: 540, f2: 1120, d: 0.09 },
      { t: 0.19, f1: 880, f2: 420, d: 0.16 }
    ];

    notes.forEach(({ t, f1, f2, d }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f1, start);
      osc.frequency.exponentialRampToValueAtTime(f2, start + d);

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1300, start);
      filter.Q.setValueAtTime(4.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.28, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + d);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + d + 0.01);
    });
  }

  /** Tüy uçuşma hışırtısı */
  playFeathers() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.linearRampToValueAtTime(900, now + 0.35);
    filter.Q.setValueAtTime(1.5, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.38);
  }

  /** Doğru vuruş neşeli "ding!" puan sesi */
  playCorrectDing(combo = 1) {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime + 0.06;
    const base = 523.25 * Math.pow(1.06, Math.min(combo, 6)); // C5 ve komboya göre tizleşir

    [1, 1.25, 1.5].forEach((mult, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base * mult, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  /** Yanlış tavuk alaycı "cık-cık" & komik hata sesi */
  playChickenAngry() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // İki alaycı "cık-cık" + düşen komik trombon
    [0, 0.13].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.linearRampToValueAtTime(210, t + 0.09);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });

    // Komik "wah-wah"
    const w = ctx.createOscillator();
    w.type = "sawtooth";
    w.frequency.setValueAtTime(230, now + 0.25);
    w.frequency.linearRampToValueAtTime(145, now + 0.52);
    const wf = ctx.createBiquadFilter();
    wf.type = "lowpass";
    wf.frequency.setValueAtTime(700, now + 0.25);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.16, now + 0.25);
    wg.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    w.connect(wf);
    wf.connect(wg);
    wg.connect(ctx.destination);
    w.start(now + 0.25);
    w.stop(now + 0.55);
  }

  /** Bonus hedef (kardan adam şapkası / zeplin) sesi */
  playBonus() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [587.33, 783.99, 987.77, 1174.66];
    freqs.forEach((f, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  /** Buzul Dondurucu joker efekti */
  playFreeze() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chimes = [1318.5, 1568, 1975.5, 2637, 2093];
    chimes.forEach((f, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  /** 50:50 Hedef İşaretleyici — korkup kaçan tavuklar */
  playFiftyFifty() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(750 + i * 110, t);
      osc.frequency.exponentialRampToValueAtTime(1400 + i * 120, t + 0.055);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    }
  }

  /** Kombo ateş seviyesi açıldığında fanfar */
  playCombo() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f, t);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2200, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /** Son 5 saniye uyarı tıkı */
  playTick() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** 12 tur sonu klasik arcade zafer müziği */
  playVictory() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.0, d: 0.14 },   // C5
      { f: 659.25, t: 0.14, d: 0.14 },  // E5
      { f: 783.99, t: 0.28, d: 0.14 },  // G5
      { f: 1046.5, t: 0.42, d: 0.26 },  // C6
      { f: 783.99, t: 0.70, d: 0.14 },  // G5
      { f: 1046.5, t: 0.86, d: 0.50 }   // C6!
    ];
    melody.forEach(({ f, t, d }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, start);

      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(f * 0.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + d);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      osc2.start(start);
      osc.stop(start + d + 0.02);
      osc2.stop(start + d + 0.02);
    });
  }
}

window.Moorhuhn.audio = new ArcadeAudio();
