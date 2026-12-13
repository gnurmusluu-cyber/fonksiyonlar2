/**
 * Moorhuhn Kod Avı — 3 Katmanlı Parallax Kış Sahnesi, Komik Tavuklar ve Parçacık Motoru
 */
window.Moorhuhn = window.Moorhuhn || {};

// Eski akıllı tahta tarayıcıları için CanvasRenderingContext2D.roundRect uyumluluk desteği
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(typeof r === "number" ? r : 8, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

const SCARF_COLORS = [
  ["#e63946", "#ffffff"],
  ["#1d4ed8", "#fde047"],
  ["#059669", "#fef3c7"],
  ["#9333ea", "#fbcfe8"],
  ["#ea580c", "#fffbeb"]
];

const PARACHUTE_PALETTES = [
  ["#ef4444", "#ffffff", "#3b82f6"],
  ["#f59e0b", "#ffffff", "#10b981"],
  ["#ec4899", "#fef08a", "#8b5cf6"]
];

class WinterScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 1280;
    this.height = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.time = 0;
    this.pointer = { x: 640, y: 360, active: false };
    this.parallax = { x: 0, y: 0, targetX: 0, targetY: 0 };

    // Çevre öğeleri
    this.snowflakes = [];
    this.clouds = [];
    this.smokePuffs = [];
    this.smokeTimer = 0;

    // Parçacıklar ve efektler
    this.feathers = [];
    this.flashes = [];
    this.popups = [];
    this.confetti = [];

    // Etkileşimli bonus hedefler
    this.snowmanHat = {
      onHead: true,
      respawnTimer: 0,
      flying: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      screenX: 0,
      screenY: 0,
      hitRadius: 34
    };

    this.zeppelin = {
      active: false,
      cooldown: 7,
      x: -180,
      y: 120,
      dir: 1,
      speed: 82,
      hitW: 118,
      hitH: 64
    };

    // Nişangâh durumu
    this.crosshairColor = "#ef4444";
    this.recoil = 0;
    this.reloadProgress = 0; // 0 = dolu/hazır, >0 = dolduruluyor
    this.ammoCount = 8;
    this.freezeRemaining = 0;
    this.screenShake = 0;

    // Aktif tavuklar
    this.chickens = [];

    this._initEnvironment();
    this.resize();
  }

  _initEnvironment() {
    this.snowflakes = [];
    for (let i = 0; i < 110; i++) {
      const layer = i < 45 ? 1 : i < 85 ? 2 : 3;
      this.snowflakes.push({
        x: Math.random() * 1400,
        y: Math.random() * 800,
        r: layer === 1 ? 1.4 + Math.random() * 1.4 : layer === 2 ? 2.4 + Math.random() * 2 : 3.5 + Math.random() * 2.5,
        speed: layer === 1 ? 18 + Math.random() * 15 : layer === 2 ? 32 + Math.random() * 24 : 52 + Math.random() * 35,
        drift: Math.random() * Math.PI * 2,
        layer
      });
    }

    this.clouds = [
      { x: 140, y: 85, scale: 1.0, speed: 9 },
      { x: 520, y: 65, scale: 1.25, speed: 6.5 },
      { x: 960, y: 98, scale: 0.9, speed: 11 },
      { x: 1260, y: 72, scale: 1.1, speed: 8 }
    ];
  }

  resize() {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : { width: window.innerWidth, height: window.innerHeight };
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(320, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  setPointer(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;
    this.parallax.targetX = ((x / Math.max(1, this.width)) - 0.5) * 2;
    this.parallax.targetY = ((y / Math.max(1, this.height)) - 0.5) * 2;
  }

  /**
   * Soru için 4 tavuk (1 doğru + 3 çeldirici) oluşturur.
   * Tavuklar farklı türlerde (uçan uzak/orta, saklanan peek-a-boo, paraşütlü/balonlu) dağıtılır.
   */
  spawnQuestionChickens(question) {
    const choices = [
      { text: question.answer, isCorrect: true },
      ...question.distractors.map((d) => ({ text: d, isCorrect: false }))
    ];

    // Karıştır
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    // 4 hareket profili: 1 uzak/orta uçan, 1 orta uçan, 1 paraşüt/balon, 1 saklanan (peek)
    const profiles = [
      { kind: "fly", scale: 0.68, distant: true },
      { kind: "fly", scale: 0.92, distant: false },
      { kind: Math.random() < 0.5 ? "parachute" : "balloon", scale: 0.88, distant: false },
      { kind: "peek", scale: 0.96, distant: false }
    ];
    for (let i = profiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [profiles[i], profiles[j]] = [profiles[j], profiles[i]];
    }

    const peekSpots = this._getPeekSpots();
    this.chickens = choices.map((choice, idx) => {
      const prof = profiles[idx];
      const scarf = SCARF_COLORS[idx % SCARF_COLORS.length];
      const paraColors = PARACHUTE_PALETTES[idx % PARACHUTE_PALETTES.length];
      const ch = {
        id: `ch_${Date.now()}_${idx}`,
        text: String(choice.text),
        isCorrect: choice.isCorrect,
        kind: prof.kind,
        scale: prof.scale,
        distant: prof.distant,
        scarf,
        paraColors,
        beanieColor: scarf[0],
        state: "alive", // 'alive' | 'hit-correct' | 'hit-wrong' | 'fleeing' | 'gone'
        stateTimer: 0,
        highlightCorrect: false,
        wingPhase: Math.random() * Math.PI * 2,
        bobPhase: Math.random() * Math.PI * 2,
        dir: idx % 2 === 0 ? 1 : -1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        rot: 0,
        vrot: 0,
        baseY: 0,
        // Peek-a-boo özellikleri
        peekSpotIdx: idx % peekSpots.length,
        peekProgress: 0, // 0 = gizli, 1 = tamamen görünür
        peekPhase: "rising", // 'rising' | 'holding' | 'hiding' | 'waiting'
        peekTimer: 0.3 + idx * 0.4,
        screenX: 0,
        screenY: 0,
        hitRx: 52,
        hitRy: 58,
        layer: 2
      };

      this._positionChickenInitial(ch, idx);
      return ch;
    });
  }

  _positionChickenInitial(ch, idx) {
    const W = this.width;
    const H = this.height;
    const topSafe = Math.max(135, H * 0.22);
    const midLow = H * 0.62;

    if (ch.kind === "fly") {
      ch.layer = ch.distant ? 1 : 2;
      ch.dir = idx % 2 === 0 ? 1 : -1;
      ch.x = W * (0.18 + ((idx * 0.22) % 0.65));
      ch.baseY = ch.distant
        ? topSafe + Math.random() * (H * 0.14)
        : topSafe + H * 0.12 + Math.random() * (midLow - topSafe - H * 0.14);
      ch.y = ch.baseY;
      const baseSpeed = ch.distant ? 115 + Math.random() * 40 : 95 + Math.random() * 45;
      ch.vx = ch.dir * baseSpeed * (W < 640 ? 0.65 : 1);
    } else if (ch.kind === "parachute" || ch.kind === "balloon") {
      ch.layer = 2;
      ch.x = W * (0.2 + Math.random() * 0.6);
      ch.y = topSafe + Math.random() * (H * 0.16);
      ch.vx = (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 18);
      ch.vy = 26 + Math.random() * 14;
      ch.dir = ch.vx >= 0 ? 1 : -1;
    } else if (ch.kind === "peek") {
      const spots = this._getPeekSpots();
      const spot = spots[ch.peekSpotIdx % spots.length];
      ch.layer = spot.layer;
      ch.x = spot.x;
      ch.y = spot.y;
      ch.peekProgress = 0.25;
      ch.peekPhase = "rising";
      ch.peekTimer = 0;
    }
  }

  _getPeekSpots() {
    const W = this.width;
    const H = this.height;
    return [
      { x: W * 0.14, y: H * 0.78, layer: 3, name: "hay-left" },
      { x: W * 0.34, y: H * 0.67, layer: 2, name: "pine-mid" },
      { x: W * 0.66, y: H * 0.68, layer: 2, name: "scarecrow" },
      { x: W * 0.85, y: H * 0.78, layer: 3, name: "hay-right" },
      { x: W * 0.50, y: H * 0.80, layer: 3, name: "fence-mid" }
    ];
  }

  triggerShotFlash(x, y) {
    this.recoil = 1;
    this.screenShake = 0.22;
    this.flashes.push({ x, y, life: 0.22, maxLife: 0.22, type: "shot" });
  }

  spawnFeatherBurst(x, y, count = 24, golden = false) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 210;
      this.feathers.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        size: 6 + Math.random() * 7,
        life: 1.4 + Math.random() * 0.9,
        maxLife: 2.3,
        flutter: Math.random() * Math.PI * 2,
        color: golden
          ? i % 2 === 0
            ? "#fde047"
            : "#f59e0b"
          : i % 5 === 0
          ? "#fef3c7"
          : "#ffffff"
      });
    }
  }

  spawnPopup(x, y, text, color = "#fde047", subtext = "") {
    this.popups.push({
      x,
      y,
      text,
      subtext,
      color,
      life: 1.35,
      maxLife: 1.35,
      vy: -62
    });
  }

  spawnConfetti(count = 60) {
    const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#a855f7", "#ec4899"];
    for (let i = 0; i < count; i++) {
      this.confetti.push({
        x: Math.random() * this.width,
        y: -20 - Math.random() * 160,
        vx: (Math.random() - 0.5) * 90,
        vy: 90 + Math.random() * 140,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        color: colors[i % colors.length],
        life: 3.5
      });
    }
  }

  /**
   * 50:50 jokeri: 2 yanlış tavuğu korkutup sahneden kaçırır.
   */
  scareTwoWrongChickens() {
    const wrongAlive = this.chickens.filter((c) => !c.isCorrect && c.state === "alive");
    const targets = wrongAlive.slice(0, 2);
    targets.forEach((c) => {
      c.state = "fleeing";
      c.stateTimer = 0;
      c.vx = (c.screenX < this.width * 0.5 ? -1 : 1) * 520;
      c.vy = -240;
      this.spawnFeatherBurst(c.screenX, c.screenY, 10);
      this.spawnPopup(c.screenX, c.screenY - 30, "GIDAAAK! 💨", "#fbbf24");
    });
    return targets.length;
  }

  highlightCorrectChicken() {
    this.chickens.forEach((c) => {
      if (c.isCorrect) c.highlightCorrect = true;
    });
  }

  /**
   * Tıklanan koordinatta (x, y) bir hedef vuruldu mu kontrol eder.
   * Öncelik: Yakın (ön plan) tavuklar -> Orta plan tavuklar -> Uzak tavuklar -> Bonus hedefler (Şapka / Zeplin).
   */
  hitTest(x, y) {
    // 1) Tavuklar (ön plandan arka plana sıralı)
    const sorted = this.chickens
      .filter((c) => c.state === "alive")
      .sort((a, b) => b.layer - a.layer || b.scale - a.scale);

    for (const c of sorted) {
      if (c.kind === "peek" && c.peekProgress < 0.28) continue;
      // Gövde elipsi + cevap tabelası kutusu hitbox kontrolü
      const dx = x - c.screenX;
      const dy = y - (c.screenY + 6 * c.scale);
      const rx = c.hitRx * c.scale;
      const ry = c.hitRy * c.scale;
      const inBody = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1.0;
      const sb = c.signBounds;
      const inSign =
        sb &&
        x >= c.screenX - sb.w / 2 - 4 &&
        x <= c.screenX + sb.w / 2 + 4 &&
        y >= c.screenY + sb.y - 4 &&
        y <= c.screenY + sb.y + sb.h + 4;
      if (inBody || inSign) {
        return { type: "chicken", target: c };
      }
    }

    // 2) Kardan Adamın Şapkası (Bonus +50 Puan)
    if (this.snowmanHat.onHead) {
      const dx = x - this.snowmanHat.screenX;
      const dy = y - this.snowmanHat.screenY;
      if (Math.hypot(dx, dy) <= this.snowmanHat.hitRadius) {
        return { type: "snowman-hat", x: this.snowmanHat.screenX, y: this.snowmanHat.screenY };
      }
    }

    // 3) Uçan Zeplin / Altın Yumurta (Bonus +10 Saniye & +50 Puan)
    if (this.zeppelin.active) {
      const zx = this.zeppelin.screenX;
      const zy = this.zeppelin.screenY;
      if (Math.abs(x - zx) <= this.zeppelin.hitW * 0.55 && Math.abs(y - zy) <= this.zeppelin.hitH * 0.72) {
        return { type: "zeppelin", x: zx, y: zy };
      }
    }

    return { type: "miss" };
  }

  knockSnowmanHat() {
    this.snowmanHat.onHead = false;
    this.snowmanHat.flying = true;
    this.snowmanHat.x = this.snowmanHat.screenX;
    this.snowmanHat.y = this.snowmanHat.screenY;
    this.snowmanHat.vx = (Math.random() < 0.5 ? -1 : 1) * 140;
    this.snowmanHat.vy = -360;
    this.snowmanHat.rot = 0;
    this.snowmanHat.vrot = 9;
    this.snowmanHat.respawnTimer = 11;
    this.spawnFeatherBurst(this.snowmanHat.screenX, this.snowmanHat.screenY, 16, true);
  }

  popZeppelin() {
    const x = this.zeppelin.screenX;
    const y = this.zeppelin.screenY;
    this.zeppelin.active = false;
    this.zeppelin.cooldown = 16 + Math.random() * 8;
    this.spawnFeatherBurst(x, y, 22, true);
  }

  update(dt, frozen = false) {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;
    this.freezeRemaining = frozen ? Math.max(0, this.freezeRemaining) : 0;

    // Yumuşak parallax takibi
    this.parallax.x += (this.parallax.targetX - this.parallax.x) * Math.min(1, safeDt * 5);
    this.parallax.y += (this.parallax.targetY - this.parallax.y) * Math.min(1, safeDt * 5);

    if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - safeDt * 5.5);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - safeDt * 1.8);

    // Bulutlar
    for (const cl of this.clouds) {
      cl.x += cl.speed * safeDt;
      if (cl.x > this.width + 180) cl.x = -180;
    }

    // Kulübe baca dumanı
    this.smokeTimer += safeDt;
    if (this.smokeTimer > 0.34) {
      this.smokeTimer = 0;
      this.smokePuffs.push({
        ox: 0,
        oy: 0,
        r: 6 + Math.random() * 4,
        alpha: 0.65,
        drift: (Math.random() - 0.3) * 18
      });
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const p = this.smokePuffs[i];
      p.oy -= 26 * safeDt;
      p.ox += p.drift * safeDt + Math.sin(this.time * 2 + i) * 6 * safeDt;
      p.r += 11 * safeDt;
      p.alpha -= 0.24 * safeDt;
      if (p.alpha <= 0) this.smokePuffs.splice(i, 1);
    }

    // Kar yağışı
    for (const s of this.snowflakes) {
      s.y += s.speed * safeDt;
      s.x += Math.sin(this.time * 1.3 + s.drift) * (12 * s.layer) * safeDt;
      if (s.y > this.height + 10) {
        s.y = -10;
        s.x = Math.random() * (this.width + 100) - 50;
      }
      if (s.x < -30) s.x = this.width + 20;
      if (s.x > this.width + 30) s.x = -20;
    }

    // Kardan adamın şapkası
    if (this.snowmanHat.flying) {
      this.snowmanHat.x += this.snowmanHat.vx * safeDt;
      this.snowmanHat.y += this.snowmanHat.vy * safeDt;
      this.snowmanHat.vy += 680 * safeDt;
      this.snowmanHat.rot += this.snowmanHat.vrot * safeDt;
      if (this.snowmanHat.y > this.height + 80) {
        this.snowmanHat.flying = false;
      }
    }
    if (!this.snowmanHat.onHead) {
      this.snowmanHat.respawnTimer -= safeDt;
      if (this.snowmanHat.respawnTimer <= 0) {
        this.snowmanHat.onHead = true;
      }
    }

    // Uçan Zeplin
    if (!this.zeppelin.active) {
      this.zeppelin.cooldown -= safeDt;
      if (this.zeppelin.cooldown <= 0) {
        this.zeppelin.active = true;
        this.zeppelin.dir = Math.random() < 0.5 ? 1 : -1;
        this.zeppelin.x = this.zeppelin.dir === 1 ? -140 : this.width + 140;
        this.zeppelin.y = Math.max(105, this.height * 0.16) + Math.random() * (this.height * 0.08);
        this.zeppelin.speed = 76 + Math.random() * 28;
      }
    } else {
      this.zeppelin.x += this.zeppelin.dir * this.zeppelin.speed * safeDt;
      if (this.zeppelin.dir === 1 && this.zeppelin.x > this.width + 170) {
        this.zeppelin.active = false;
        this.zeppelin.cooldown = 14 + Math.random() * 8;
      } else if (this.zeppelin.dir === -1 && this.zeppelin.x < -170) {
        this.zeppelin.active = false;
        this.zeppelin.cooldown = 14 + Math.random() * 8;
      }
    }

    // Tavukları güncelle
    this._updateChickens(safeDt, frozen);

    // Tüy parçacıkları
    for (let i = this.feathers.length - 1; i >= 0; i--) {
      const f = this.feathers[i];
      f.life -= safeDt;
      f.vx *= 0.965;
      f.vy += 120 * safeDt;
      f.vy = Math.min(f.vy, 75); // Tüy yavaş süzülür
      f.x += (f.vx + Math.sin(this.time * 5 + f.flutter) * 42) * safeDt;
      f.y += f.vy * safeDt;
      f.rot += f.vrot * safeDt;
      if (f.life <= 0) this.feathers.splice(i, 1);
    }

    // Patlama parlamaları
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= safeDt;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }

    // Yüzen puan metinleri
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= safeDt;
      p.y += p.vy * safeDt;
      p.vy *= 0.95;
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    // Konfeti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= safeDt;
      c.x += c.vx * safeDt;
      c.y += c.vy * safeDt;
      c.rot += c.vrot * safeDt;
      if (c.life <= 0 || c.y > this.height + 40) this.confetti.splice(i, 1);
    }
  }

  _updateChickens(dt, frozen) {
    const W = this.width;
    const H = this.height;
    const topSafe = Math.max(135, H * 0.22);
    const spots = this._getPeekSpots();

    for (const c of this.chickens) {
      if (c.state === "gone") continue;

      if (c.state === "hit-correct") {
        c.stateTimer += dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 760 * dt;
        c.rot += c.vrot * dt;
        if (c.y > H + 120) c.state = "gone";
        continue;
      }

      if (c.state === "hit-wrong") {
        c.stateTimer += dt;
        // 1.1 sn kızgın/alaycı cık-cık hareketi, sonra hızlıca kaçar
        if (c.stateTimer > 1.15) {
          c.x += c.dir * 380 * dt;
          c.y -= 180 * dt;
          if (c.x < -140 || c.x > W + 140 || c.y < -120) c.state = "gone";
        }
        continue;
      }

      if (c.state === "fleeing") {
        c.stateTimer += dt;
        c.wingPhase += dt * 26;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.x < -160 || c.x > W + 160 || c.y < -140) c.state = "gone";
        continue;
      }

      // Buzul Dondurucu aktifse canlı tavuklar havada donar!
      if (frozen) continue;

      c.wingPhase += dt * (c.kind === "fly" ? 13 : 6);
      c.bobPhase += dt * 2.5;

      if (c.kind === "fly") {
        c.x += c.vx * dt;
        c.y = c.baseY + Math.sin(c.bobPhase * 1.15) * (c.distant ? 18 : 26);

        // Ekran sınırından çıkınca ters yönden yeni yükseklikle geri girer
        const margin = 105;
        if (c.vx > 0 && c.x > W + margin) {
          c.dir = -1;
          c.vx = -Math.abs(c.vx);
          c.baseY = Math.max(topSafe, Math.min(H * 0.58, topSafe + Math.random() * (H * 0.34)));
        } else if (c.vx < 0 && c.x < -margin) {
          c.dir = 1;
          c.vx = Math.abs(c.vx);
          c.baseY = Math.max(topSafe, Math.min(H * 0.58, topSafe + Math.random() * (H * 0.34)));
        }
      } else if (c.kind === "parachute" || c.kind === "balloon") {
        c.x += (c.vx + Math.sin(c.bobPhase) * 28) * dt;
        c.y += c.vy * dt;
        if (c.x < 70) {
          c.x = 70;
          c.vx = Math.abs(c.vx);
          c.dir = 1;
        } else if (c.x > W - 70) {
          c.x = W - 70;
          c.vx = -Math.abs(c.vx);
          c.dir = -1;
        }
        // Yere yaklaşınca yukarıdan tekrar paraşütle süzülür
        if (c.y > H * 0.72) {
          c.y = topSafe - 45;
          c.x = W * (0.16 + Math.random() * 0.68);
        }
      } else if (c.kind === "peek") {
        const spot = spots[c.peekSpotIdx % spots.length];
        c.x = spot.x;
        c.y = spot.y;
        c.layer = spot.layer;

        if (c.peekPhase === "rising") {
          c.peekProgress = Math.min(1, c.peekProgress + dt * 2.1);
          if (c.peekProgress >= 1) {
            c.peekPhase = "holding";
            c.peekTimer = 2.6 + Math.random() * 1.4;
          }
        } else if (c.peekPhase === "holding") {
          c.peekTimer -= dt;
          if (c.peekTimer <= 0) c.peekPhase = "hiding";
        } else if (c.peekPhase === "hiding") {
          c.peekProgress = Math.max(0, c.peekProgress - dt * 2.3);
          if (c.peekProgress <= 0) {
            c.peekPhase = "waiting";
            c.peekTimer = 0.55;
            c.peekSpotIdx = (c.peekSpotIdx + 1 + Math.floor(Math.random() * 3)) % spots.length;
          }
        } else if (c.peekPhase === "waiting") {
          c.peekTimer -= dt;
          if (c.peekTimer <= 0) {
            c.peekPhase = "rising";
            c.dir = Math.random() < 0.5 ? 1 : -1;
          }
        }
      }
    }
  }

  /** Ana çizim döngüsü — 3 katmanlı parallax sırasıyla */
  render(isPlaying = true) {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Hafif ateş sarsıntısı
    if (this.screenShake > 0) {
      const mag = this.screenShake * 7;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const px1 = -this.parallax.x * 16;
    const py1 = -this.parallax.y * 8;
    const px2 = -this.parallax.x * 38;
    const py2 = -this.parallax.y * 14;
    const px3 = -this.parallax.x * 68;
    const py3 = -this.parallax.y * 20;

    // ========== KATMAN 1: ARKA PLAN ==========
    this._drawSkyAndSun(ctx, W, H, px1 * 0.4, py1 * 0.4);
    this._drawClouds(ctx, px1 * 0.5);
    this._drawMountains(ctx, W, H, px1, py1);
    this._drawCabin(ctx, W, H, px1, py1);
    this._drawSnowLayer(ctx, 1, px1);

    // Uçan Zeplin + Altın Yumurta (Arka/Üst Gökyüzü)
    if (this.zeppelin.active) {
      this._drawZeppelin(ctx, px1 * 0.7, py1 * 0.5);
    }

    // Uzak katman (Layer 1) uçan tavuklar
    this._drawChickensByLayer(ctx, 1, px1, py1);

    // ========== KATMAN 2: ORTA PLAN ==========
    this._drawMidHills(ctx, W, H, px2, py2);
    // Orta plandaki saklanan tavuklar çam/korkuluk arkasında çizilir
    this._drawChickensByLayer(ctx, 2, px2, py2, "peek");
    this._drawPineTrees(ctx, W, H, px2, py2);
    this._drawScarecrow(ctx, W, H, px2, py2);
    this._drawSnowman(ctx, W, H, px2, py2);
    // Orta plandaki uçan ve paraşütlü/balonlu tavuklar ağaçların önünde
    this._drawChickensByLayer(ctx, 2, px2, py2, "air");
    this._drawSnowLayer(ctx, 2, px2);

    // ========== KATMAN 3: ÖN PLAN ==========
    // Ön plan çitlerin/balyaların arkasından kafasını uzatan tavuklar
    this._drawChickensByLayer(ctx, 3, px3, py3);
    this._drawForegroundFenceAndHay(ctx, W, H, px3, py3);
    this._drawSnowLayer(ctx, 3, px3);

    // Kardan adamın uçan şapkası
    if (this.snowmanHat.flying) {
      this._drawTopHat(ctx, this.snowmanHat.x, this.snowmanHat.y, this.snowmanHat.rot, 1.0);
    }

    // Tüy parçacıkları, ateş/kar patlaması, yüzen puanlar, konfeti
    this._drawFeathers(ctx);
    this._drawFlashes(ctx);
    this._drawPopups(ctx);
    this._drawConfetti(ctx);

    // Buzul Dondurucu kenar efekti
    if (this.freezeRemaining > 0) {
      this._drawFrostOverlay(ctx, W, H);
    }

    // Özel Nişangâh (Crosshair)
    if (isPlaying && this.pointer.active) {
      this._drawCrosshair(ctx, this.pointer.x, this.pointer.y);
    }

    ctx.restore();
  }

  _drawSkyAndSun(ctx, W, H, ox, oy) {
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    grad.addColorStop(0, "#1d6fb8");
    grad.addColorStop(0.45, "#59a9e6");
    grad.addColorStop(0.8, "#b9e5fb");
    grad.addColorStop(1, "#fff1d6");
    ctx.fillStyle = grad;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    // Kış Güneşi ve halesi
    const sx = W * 0.8 + ox;
    const sy = H * 0.19 + oy;
    const halo = ctx.createRadialGradient(sx, sy, 12, sx, sy, 130);
    halo.addColorStop(0, "rgba(255, 250, 210, 0.95)");
    halo.addColorStop(0.35, "rgba(255, 232, 150, 0.42)");
    halo.addColorStop(1, "rgba(255, 232, 150, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, 130, 0, Math.PI * 2);
    ctx.fill();

    // Dönen yumuşak güneş ışınları
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.time * 0.12);
    ctx.strokeStyle = "rgba(255, 245, 190, 0.28)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(42, 0);
      ctx.lineTo(74, 0);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = "#fff8c7";
    ctx.beginPath();
    ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawClouds(ctx, ox) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    for (const c of this.clouds) {
      const x = c.x + ox;
      const y = c.y;
      const s = c.scale;
      ctx.beginPath();
      ctx.arc(x, y, 24 * s, 0, Math.PI * 2);
      ctx.arc(x + 24 * s, y - 8 * s, 28 * s, 0, Math.PI * 2);
      ctx.arc(x + 52 * s, y, 22 * s, 0, Math.PI * 2);
      ctx.arc(x + 25 * s, y + 6 * s, 22 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMountains(ctx, W, H, ox, oy) {
    const base = H * 0.62 + oy;

    // Uzak sıradağlar
    ctx.fillStyle = "#8cb7de";
    ctx.beginPath();
    ctx.moveTo(-60, H);
    const farPeaks = [
      [-60, base - 40],
      [W * 0.12, base - 185],
      [W * 0.28, base - 75],
      [W * 0.45, base - 220],
      [W * 0.64, base - 95],
      [W * 0.82, base - 205],
      [W + 80, base - 65]
    ];
    farPeaks.forEach(([px, py]) => ctx.lineTo(px + ox * 0.65, py));
    ctx.lineTo(W + 80, H);
    ctx.closePath();
    ctx.fill();

    // Karlı zirve kaplamaları
    const drawPeakSnow = (px, py, w, h) => {
      ctx.fillStyle = "#f4faff";
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - w * 0.55, py + h);
      ctx.lineTo(px - w * 0.18, py + h * 0.72);
      ctx.lineTo(px + w * 0.05, py + h * 0.96);
      ctx.lineTo(px + w * 0.52, py + h * 0.92);
      ctx.closePath();
      ctx.fill();
    };
    drawPeakSnow(W * 0.12 + ox * 0.65, base - 185, 86, 62);
    drawPeakSnow(W * 0.45 + ox * 0.65, base - 220, 108, 76);
    drawPeakSnow(W * 0.82 + ox * 0.65, base - 205, 96, 68);

    // Yakın dağ silüeti
    ctx.fillStyle = "#6b99c4";
    ctx.beginPath();
    ctx.moveTo(-80, H);
    ctx.lineTo(-40 + ox, base - 50);
    ctx.lineTo(W * 0.23 + ox, base - 140);
    ctx.lineTo(W * 0.41 + ox, base - 55);
    ctx.lineTo(W * 0.62 + ox, base - 155);
    ctx.lineTo(W * 0.85 + ox, base - 70);
    ctx.lineTo(W + 90 + ox, base - 115);
    ctx.lineTo(W + 90, H);
    ctx.closePath();
    ctx.fill();

    drawPeakSnow(W * 0.23 + ox, base - 140, 74, 48);
    drawPeakSnow(W * 0.62 + ox, base - 155, 82, 54);
  }

  _drawCabin(ctx, W, H, ox, oy) {
    const cx = W * 0.21 + ox;
    const cy = H * 0.58 + oy;

    // Arka kar tepesi (kulübenin oturduğu yer)
    ctx.fillStyle = "#e6f3fc";
    ctx.beginPath();
    ctx.ellipse(cx + 25, cy + 44, 155, 48, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Baca ve duman
    const chimX = cx + 46;
    const chimY = cy - 42;
    for (const p of this.smokePuffs) {
      ctx.fillStyle = `rgba(248, 252, 255, ${Math.max(0, p.alpha)})`;
      ctx.beginPath();
      ctx.arc(chimX + 7 + p.ox, chimY - 4 + p.oy, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#9b3b2e";
    ctx.fillRect(chimX, chimY, 15, 30);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(chimX - 2, chimY - 2, 19, 5);

    // Ahşap gövde
    ctx.fillStyle = "#8a5228";
    ctx.fillRect(cx - 34, cy - 10, 92, 52);
    // Yatay kütük çizgileri
    ctx.strokeStyle = "#6c3d1b";
    ctx.lineWidth = 2;
    for (let y = cy; y < cy + 40; y += 11) {
      ctx.beginPath();
      ctx.moveTo(cx - 34, y);
      ctx.lineTo(cx + 58, y);
      ctx.stroke();
    }

    // Kapı
    ctx.fillStyle = "#5c3114";
    ctx.fillRect(cx - 20, cy + 12, 18, 30);

    // Sıcak ışıklı pencere
    ctx.fillStyle = "#fde047";
    ctx.shadowColor = "rgba(253, 224, 71, 0.7)";
    ctx.shadowBlur = 12;
    ctx.fillRect(cx + 12, cy + 8, 28, 22);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#6c3d1b";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx + 12, cy + 8, 28, 22);
    ctx.beginPath();
    ctx.moveTo(cx + 26, cy + 8);
    ctx.lineTo(cx + 26, cy + 30);
    ctx.moveTo(cx + 12, cy + 19);
    ctx.lineTo(cx + 40, cy + 19);
    ctx.stroke();

    // Karlı çatı
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.moveTo(cx - 46, cy - 8);
    ctx.lineTo(cx + 12, cy - 48);
    ctx.lineTo(cx + 70, cy - 8);
    ctx.closePath();
    ctx.fill();

    // Kalın kar örtüsü (çatı üstü)
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 44, cy - 10);
    ctx.lineTo(cx + 12, cy - 49);
    ctx.lineTo(cx + 68, cy - 10);
    ctx.stroke();
  }

  _drawMidHills(ctx, W, H, ox, oy) {
    const grad = ctx.createLinearGradient(0, H * 0.56, 0, H);
    grad.addColorStop(0, "#eef7ff");
    grad.addColorStop(0.55, "#d8ecfb");
    grad.addColorStop(1, "#c4e0f7");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-100, H);
    ctx.quadraticCurveTo(W * 0.25 + ox, H * 0.56 + oy, W * 0.55 + ox, H * 0.67 + oy);
    ctx.quadraticCurveTo(W * 0.82 + ox, H * 0.74 + oy, W + 110, H * 0.60 + oy);
    ctx.lineTo(W + 110, H);
    ctx.closePath();
    ctx.fill();
  }

  _drawPineTrees(ctx, W, H, ox, oy) {
    const trees = [
      { x: W * 0.06, y: H * 0.70, s: 1.08 },
      { x: W * 0.34, y: H * 0.69, s: 0.92 },
      { x: W * 0.44, y: H * 0.67, s: 0.74 },
      { x: W * 0.78, y: H * 0.69, s: 1.0 },
      { x: W * 0.92, y: H * 0.71, s: 1.15 }
    ];

    for (const t of trees) {
      const sway = Math.sin(this.time * 1.4 + t.x * 0.01) * 3;
      const x = t.x + ox;
      const y = t.y + oy;
      const s = t.s * (W < 700 ? 0.78 : 1);

      // Gövde
      ctx.fillStyle = "#6d4222";
      ctx.fillRect(x - 9 * s, y - 16 * s, 18 * s, 32 * s);

      // 3 katlı karlı çam dalları
      for (let tier = 0; tier < 3; tier++) {
        const ty = y - (24 + tier * 34) * s;
        const tw = (54 - tier * 11) * s;
        const th = (48 - tier * 4) * s;
        const sw = sway * (tier + 1) * 0.45;

        ctx.fillStyle = tier === 0 ? "#14532d" : tier === 1 ? "#166534" : "#15803d";
        ctx.beginPath();
        ctx.moveTo(x + sw, ty - th);
        ctx.lineTo(x - tw, ty + 8 * s);
        ctx.lineTo(x + tw, ty + 8 * s);
        ctx.closePath();
        ctx.fill();

        // Karlı uç
        ctx.fillStyle = "#f8fcff";
        ctx.beginPath();
        ctx.moveTo(x + sw, ty - th);
        ctx.lineTo(x - tw * 0.56 + sw * 0.5, ty - th * 0.38);
        ctx.quadraticCurveTo(x + sw * 0.3, ty - th * 0.22, x + tw * 0.56 + sw * 0.5, ty - th * 0.38);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawScarecrow(ctx, W, H, ox, oy) {
    const x = W * 0.66 + ox;
    const y = H * 0.72 + oy;
    const s = W < 700 ? 0.78 : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Ahşap direk ve kollar
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -82);
    ctx.moveTo(-44, -52);
    ctx.lineTo(44, -56);
    ctx.stroke();

    // Saman püskülleri
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-44, -52);
      ctx.lineTo(-56, -52 + i * 7);
      ctx.moveTo(44, -56);
      ctx.lineTo(56, -56 + i * 7);
      ctx.stroke();
    }

    // Gömlek
    ctx.fillStyle = "#2563eb";
    ctx.beginPath();
    ctx.roundRect(-20, -64, 40, 44, 7);
    ctx.fill();

    // Kırmızı atkı
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(-16, -68, 32, 9);
    ctx.fillRect(6, -64, 9, 24);

    // Çuval kafa
    ctx.fillStyle = "#f5d08a";
    ctx.beginPath();
    ctx.arc(0, -82, 18, 0, Math.PI * 2);
    ctx.fill();

    // Düğme gözler & gülümseme
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.arc(-6, -85, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -85, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#7c2d12";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -80, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Şapka
    ctx.fillStyle = "#92400e";
    ctx.beginPath();
    ctx.ellipse(0, -96, 26, 6, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-15, -96);
    ctx.lineTo(-8, -118);
    ctx.lineTo(14, -114);
    ctx.lineTo(15, -96);
    ctx.closePath();
    ctx.fill();
    // Şapka üstü kar
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(2, -116, 11, 3.5, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawSnowman(ctx, W, H, ox, oy) {
    const x = W * 0.54 + ox;
    const y = H * 0.74 + oy;
    const s = W < 700 ? 0.78 : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Gölge
    ctx.fillStyle = "rgba(30, 64, 110, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 12, 42, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Alt top
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#bfdbfe";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -14, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Orta top
    ctx.beginPath();
    ctx.arc(0, -56, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dal kollar
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, -56);
    ctx.lineTo(-48, -72);
    ctx.moveTo(22, -56);
    ctx.lineTo(48, -70);
    ctx.stroke();

    // Kömür düğmeler
    ctx.fillStyle = "#1e293b";
    [-64, -52, -40].forEach((by) => {
      ctx.beginPath();
      ctx.arc(0, by, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Kırmızı-sarı atkı
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.roundRect(-20, -78, 40, 10, 4);
    ctx.fill();
    ctx.fillRect(9, -74, 10, 24);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(9, -62, 10, 4);

    // Kafa
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#bfdbfe";
    ctx.beginPath();
    ctx.arc(0, -94, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gözler
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-6, -98, 2.7, 0, Math.PI * 2);
    ctx.arc(6, -98, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Havuç burun
    ctx.fillStyle = "#f97316";
    ctx.beginPath();
    ctx.moveTo(0, -95);
    ctx.lineTo(18, -91);
    ctx.lineTo(0, -89);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Kardan adamın BONUS şapkası
    const hatX = x;
    const hatY = y - 115 * s;
    this.snowmanHat.screenX = hatX;
    this.snowmanHat.screenY = hatY;
    this.snowmanHat.hitRadius = 32 * s;

    if (this.snowmanHat.onHead) {
      this._drawTopHat(ctx, hatX, hatY, 0, s);
      // Hafif altın parıltı (oyuncuya bonus hedef olduğunu hissettirir)
      const glow = 0.45 + 0.55 * Math.sin(this.time * 4.5);
      ctx.save();
      ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
      ctx.beginPath();
      ctx.arc(hatX + 16 * s, hatY - 14 * s, 4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawTopHat(ctx, x, y, rot, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(s, s);

    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(0, 6, 25, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(-15, -22, 30, 28);
    // Altın şerit
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(-15, -3, 30, 6);
    // Kar şapkası
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, -22, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawZeppelin(ctx, ox, oy) {
    const z = this.zeppelin;
    const x = z.x + ox;
    const y = z.y + Math.sin(this.time * 2.4) * 7 + oy;
    z.screenX = x;
    z.screenY = y;

    ctx.save();
    ctx.translate(x, y);
    if (z.dir < 0) ctx.scale(-1, 1);

    // Arka kuyruk kanatları
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-64, -18);
    ctx.lineTo(-50, 0);
    ctx.lineTo(-64, 18);
    ctx.closePath();
    ctx.fill();

    // Gövde
    const grad = ctx.createLinearGradient(0, -24, 0, 24);
    grad.addColorStop(0, "#fbbf24");
    grad.addColorStop(0.5, "#f59e0b");
    grad.addColorStop(1, "#b45309");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Kırmızı kuşak
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(-20, -22, 18, 44);

    // "+10s" yazısı
    ctx.save();
    if (z.dir < 0) ctx.scale(-1, 1);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 13px 'Nunito', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BONUS", 4, 1);
    ctx.restore();

    // Altında sarkan Altın Yumurta!
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(0, 34);
    ctx.stroke();

    const eggGrad = ctx.createRadialGradient(-3, 39, 2, 0, 42, 12);
    eggGrad.addColorStop(0, "#fef9c3");
    eggGrad.addColorStop(0.5, "#facc15");
    eggGrad.addColorStop(1, "#ca8a04");
    ctx.fillStyle = eggGrad;
    ctx.beginPath();
    ctx.ellipse(0, 43, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawForegroundFenceAndHay(ctx, W, H, ox, oy) {
    const fy = H * 0.85 + oy;

    // Ön plan karlı zemin
    ctx.fillStyle = "#f2f9ff";
    ctx.beginPath();
    ctx.moveTo(-120, H + 40);
    ctx.lineTo(-120, fy + 16);
    ctx.quadraticCurveTo(W * 0.3 + ox, fy - 12, W * 0.65 + ox, fy + 14);
    ctx.quadraticCurveTo(W * 0.88 + ox, fy + 26, W + 120, fy + 4);
    ctx.lineTo(W + 120, H + 40);
    ctx.closePath();
    ctx.fill();

    // Ahşap Çit Yatay Tahtaları
    ctx.fillStyle = "#854d27";
    ctx.fillRect(-100 + ox, fy - 14, W + 220, 12);
    ctx.fillRect(-100 + ox, fy + 14, W + 220, 12);

    // Çit üstü kar çizgisi
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-100 + ox, fy - 18, W + 220, 6);

    // Dikey Çit Kazıkları
    const spacing = Math.max(85, W / 11);
    for (let x = -80; x <= W + 140; x += spacing) {
      const px = x + ox;
      ctx.fillStyle = "#6f3c1b";
      ctx.beginPath();
      ctx.moveTo(px - 10, fy + 55);
      ctx.lineTo(px - 10, fy - 34);
      ctx.lineTo(px, fy - 46);
      ctx.lineTo(px + 10, fy - 34);
      ctx.lineTo(px + 10, fy + 55);
      ctx.closePath();
      ctx.fill();

      // Kazık şapkası kar
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, fy - 38, 10, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Sol ve Sağ Saman Balyaları (karla örtülü)
    this._drawHayBale(ctx, W * 0.14 + ox, fy + 12, W < 700 ? 0.72 : 1);
    this._drawHayBale(ctx, W * 0.86 + ox, fy + 14, W < 700 ? 0.72 : 1);
  }

  _drawHayBale(ctx, x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Saman gövde
    ctx.fillStyle = "#eab308";
    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-62, -40, 124, 68, 12);
    ctx.fill();
    ctx.stroke();

    // Bağlama ipleri
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -40);
    ctx.lineTo(-26, 28);
    ctx.moveTo(26, -40);
    ctx.lineTo(26, 28);
    ctx.stroke();

    // Saman çizgileri
    ctx.strokeStyle = "#ca8a04";
    ctx.lineWidth = 2;
    for (let i = -48; i <= 48; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, -24);
      ctx.lineTo(i + 6, -12);
      ctx.moveTo(i - 4, 4);
      ctx.lineTo(i + 5, 16);
      ctx.stroke();
    }

    // Üst kar yığını
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(-64, -34);
    ctx.quadraticCurveTo(-30, -54, 0, -44);
    ctx.quadraticCurveTo(36, -54, 64, -34);
    ctx.quadraticCurveTo(30, -24, 0, -30);
    ctx.quadraticCurveTo(-30, -22, -64, -34);
    ctx.fill();

    ctx.restore();
  }

  _drawSnowLayer(ctx, layer, ox) {
    ctx.fillStyle = layer === 1 ? "rgba(255,255,255,0.6)" : layer === 2 ? "rgba(255,255,255,0.82)" : "rgba(255,255,255,0.95)";
    for (const s of this.snowflakes) {
      if (s.layer !== layer) continue;
      ctx.beginPath();
      ctx.arc(s.x + ox * 0.2, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawChickensByLayer(ctx, layer, ox, oy, subset = "all") {
    for (const c of this.chickens) {
      if (c.state === "gone") continue;
      if (c.layer !== layer) continue;
      if (subset === "peek" && c.kind !== "peek") continue;
      if (subset === "air" && c.kind === "peek") continue;

      let sx = c.x + ox;
      let sy = c.y + oy;

      if (c.kind === "peek") {
        // Saklanma yüksekliği: peekProgress 0 iken aşağıda, 1 iken tamamen yukarıda
        const rise = 62 * c.scale;
        sy = c.y + oy + (1 - c.peekProgress) * rise - 26 * c.scale;
      }

      c.screenX = sx;
      c.screenY = sy;

      if (c.kind === "peek" && c.peekProgress <= 0.04) continue;
      this._drawChicken(ctx, c, sx, sy);
    }
  }

  /**
   * Karikatürize, atkılı, bereli, şaşkın bakışlı Moorhuhn tavuğu + yüksek kontrastlı çıktı tabelası!
   */
  _drawChicken(ctx, c, x, y) {
    const s = c.scale * (this.width < 640 ? 0.82 : 1);
    const frozen = this.freezeRemaining > 0 && c.state === "alive";

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(c.rot);

    // Paraşüt veya Balon (tavuğun tepesinde)
    if (c.state === "alive" || c.state === "hit-wrong") {
      if (c.kind === "parachute") {
        this._drawParachute(ctx, s, c.paraColors, Math.sin(c.bobPhase) * 0.09);
      } else if (c.kind === "balloon") {
        this._drawBalloon(ctx, s, c.paraColors[0], Math.sin(c.bobPhase) * 0.08);
      }
    }

    // Doğru cevap vurgulama halkası (yanlış vurulduğunda doğru tavuk parlar!)
    if (c.highlightCorrect) {
      const pulse = 1 + Math.sin(this.time * 12) * 0.08;
      ctx.save();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 6;
      ctx.shadowColor = "#34d399";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 6 * s, 58 * s * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tavuk gövde çizimi (yönüne göre çevirilebilir, tabela her zaman düz yazılır!)
    ctx.save();
    ctx.scale(c.dir * s, s);

    // Uçuş veya cık-cık kanat açısı
    const wingAngle =
      c.state === "hit-wrong"
        ? Math.sin(this.time * 28) * 0.9
        : Math.sin(c.wingPhase) * (c.kind === "fly" ? 0.78 : 0.32);

    // Arka kanat
    ctx.save();
    ctx.translate(-8, -6);
    ctx.rotate(-0.35 - wingAngle);
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-12, 0, 22, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Kuyruk tüyleri
    ctx.fillStyle = "#f1f5f9";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.lineTo(-42, -18);
    ctx.lineTo(-34, -4);
    ctx.lineTo(-42, 6);
    ctx.lineTo(-22, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tombul Tavuk Gövdesi
    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kafa
    ctx.beginPath();
    ctx.arc(14, -22, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Kırmızı İbik
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(11, -40, 6.5, 0, Math.PI * 2);
    ctx.arc(18, -39, 5.5, 0, Math.PI * 2);
    ctx.arc(5, -37, 5, 0, Math.PI * 2);
    ctx.fill();

    // Kış Beresi (Ponponlu!)
    ctx.fillStyle = c.beanieColor;
    ctx.beginPath();
    ctx.arc(12, -31, 15, Math.PI * 1.05, Math.PI * 1.92);
    ctx.closePath();
    ctx.fill();
    // Bere kenarı
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-2, -36, 28, 6, 3);
    ctx.fill();
    // Ponpon
    ctx.beginPath();
    ctx.arc(8, -47, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Kış Atkısı (Rüzgârda dalgalanan!)
    const scarfWave = Math.sin(this.time * 10 + c.wingPhase) * 4;
    ctx.fillStyle = c.scarf[0];
    ctx.beginPath();
    ctx.roundRect(-1, -11, 28, 8, 4);
    ctx.fill();
    // Uçuşan atkı ucu
    ctx.beginPath();
    ctx.moveTo(-1, -9);
    ctx.quadraticCurveTo(-18, -8 + scarfWave, -30, -2 + scarfWave);
    ctx.lineTo(-28, 5 + scarfWave);
    ctx.quadraticCurveTo(-16, -1 + scarfWave, 1, -3);
    ctx.closePath();
    ctx.fill();
    // Atkı çizgisi
    ctx.fillStyle = c.scarf[1];
    ctx.fillRect(6, -11, 5, 8);
    ctx.fillRect(16, -11, 5, 8);

    // İri Komik Gözler (Nişangaha bakan!)
    const lookDx = (this.pointer.x - x) * c.dir;
    const lookDy = this.pointer.y - y;
    const lookAngle = Math.atan2(lookDy, lookDx);
    const pupilX = Math.cos(lookAngle) * 2.4;
    const pupilY = Math.sin(lookAngle) * 2.2;

    const drawEye = (ex, ey, r) => {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (c.state === "hit-correct") {
        // Şaşkın X / dönen gözler
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex - 3, ey - 3);
        ctx.lineTo(ex + 3, ey + 3);
        ctx.moveTo(ex + 3, ey - 3);
        ctx.lineTo(ex - 3, ey + 3);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(ex + pupilX, ey + pupilY, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ex + pupilX - 1.2, ey + pupilY - 1.2, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawEye(12, -23, 7.2);
    drawEye(23, -23, 6.2);

    // Yanlış vurulduğunda çatık kızgın/alaycı kaşlar!
    if (c.state === "hit-wrong") {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, -32);
      ctx.lineTo(18, -28);
      ctx.moveTo(29, -32);
      ctx.lineTo(19, -28);
      ctx.stroke();
    }

    // Turuncu Gaga
    ctx.fillStyle = "#f97316";
    ctx.strokeStyle = "#9a3412";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(28, -21);
    ctx.lineTo(42, -17);
    ctx.lineTo(28, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ön Kanat (yanlış vurulduğunda "cık-cık" yapar!)
    ctx.save();
    ctx.translate(2, -1);
    ctx.rotate(wingAngle);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-6, 4, 20, 10, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // Gövde yön dönüşü sonu

    // ===== YÜKSEK KONTRASTLI AHŞAP FONKSİYON ÇIKTISI TABELASI =====
    if (c.state !== "hit-correct") {
      c.signBounds = this._drawAnswerSign(ctx, c.text, s, c.highlightCorrect, c.state === "hit-wrong");
    }

    // Yanlış vurulunca alaycı konuşma baloncuğu ("Cık cık! 😜")
    if (c.state === "hit-wrong") {
      ctx.save();
      ctx.translate(0, -64 * s);
      ctx.fillStyle = "#fee2e2";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-52, -20, 104, 30, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#991b1b";
      ctx.font = "900 14px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Cık cık! 😜", 0, -5);
      ctx.restore();
    }

    // Uzak küçük tavuk rozet ipucu (hafif parlak yıldız — +150 Keskin Nişancı!)
    if (c.distant && c.state === "alive") {
      ctx.save();
      ctx.fillStyle = "#fde047";
      ctx.font = "900 11px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★ +150", 0, -44 * s);
      ctx.restore();
    }

    // Buzul Dondurucu buz küpü kaplaması
    if (frozen) {
      ctx.save();
      ctx.fillStyle = "rgba(125, 211, 252, 0.34)";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-48 * s, -48 * s, 96 * s, 102 * s, 14);
      ctx.fill();
      ctx.stroke();
      // Buz parıltı çizgileri
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-34 * s, -34 * s);
      ctx.lineTo(-14 * s, -14 * s);
      ctx.moveTo(22 * s, -36 * s);
      ctx.lineTo(34 * s, -22 * s);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawAnswerSign(ctx, text, s, isHighlighted, isWrong) {
    // Metin uzunluğuna göre tabela genişliği ve yazı boyutunu otomatik ayarla
    const len = text.length;
    const fontSize = Math.round((len <= 4 ? 22 : len <= 9 ? 18 : len <= 13 ? 15 : 13.5) * Math.max(0.84, s));
    ctx.font = `900 ${fontSize}px 'Nunito', system-ui, sans-serif`;
    const measured = ctx.measureText(text).width;
    const padX = Math.max(16, 18 * s);
    const boxW = Math.max(66 * s, measured + padX * 2);
    const boxH = Math.max(34 * s, fontSize + 15);
    const by = 22 * s;

    // Askı ipleri
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14 * s, 8 * s);
    ctx.lineTo(-18 * s, by);
    ctx.moveTo(14 * s, 8 * s);
    ctx.lineTo(18 * s, by);
    ctx.stroke();

    // Ahşap çerçeveli yüksek kontrastlı krem tabela
    ctx.save();
    ctx.shadowColor = "rgba(15, 23, 42, 0.35)";
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;

    ctx.fillStyle = isHighlighted ? "#d1fae5" : isWrong ? "#fee2e2" : "#fffbeb";
    ctx.strokeStyle = isHighlighted ? "#059669" : isWrong ? "#dc2626" : "#78350f";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, by, boxW, boxH, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Köşe çivileri
    ctx.fillStyle = "#92400e";
    [-boxW / 2 + 6, boxW / 2 - 6].forEach((nx) => {
      ctx.beginPath();
      ctx.arc(nx, by + 6, 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Net ve kalın cevap yazısı
    ctx.fillStyle = isWrong ? "#991b1b" : "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, by + boxH / 2 + 1);
    return { w: boxW, h: boxH, y: by };
  }

  _drawParachute(ctx, s, colors, sway) {
    ctx.save();
    ctx.rotate(sway);
    ctx.scale(s, s);
    // İpler
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(-34, -68);
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -72);
    ctx.moveTo(8, -16);
    ctx.lineTo(34, -68);
    ctx.stroke();

    // Kubbe (3 renkli dilim)
    const drawSlice = (a1, a2, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.arc(0, -68, 38, a1, a2);
      ctx.closePath();
      ctx.fill();
    };
    drawSlice(Math.PI, Math.PI * 1.33, colors[0]);
    drawSlice(Math.PI * 1.33, Math.PI * 1.67, colors[1]);
    drawSlice(Math.PI * 1.67, Math.PI * 2, colors[2]);

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -68, 38, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  _drawBalloon(ctx, s, color, sway) {
    ctx.save();
    ctx.rotate(sway);
    ctx.scale(s, s);

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -22);
    ctx.quadraticCurveTo(8, -42, 0, -56);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -78, 22, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Parlama
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.ellipse(-7, -86, 5, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawFeathers(ctx) {
    for (const f of this.feathers) {
      const alpha = Math.min(1, f.life / 0.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawFlashes(ctx) {
    for (const fl of this.flashes) {
      const t = fl.life / fl.maxLife;
      const r = 16 + (1 - t) * 44;
      ctx.save();
      ctx.globalAlpha = t;
      ctx.translate(fl.x, fl.y);

      // Ateş / Kar patlaması halkası
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      grad.addColorStop(0.4, "rgba(253, 224, 71, 0.85)");
      grad.addColorStop(0.75, "rgba(249, 115, 22, 0.5)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Yıldız kıvılcım çizgileri
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
        ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawPopups(ctx) {
    for (const p of this.popups) {
      const alpha = Math.min(1, p.life / 0.45);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "900 28px 'Fredoka', 'Nunito', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);

      if (p.subtext) {
        ctx.font = "800 15px 'Nunito', system-ui, sans-serif";
        ctx.lineWidth = 4;
        ctx.strokeText(p.subtext, p.x, p.y + 24);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(p.subtext, p.x, p.y + 24);
      }
      ctx.restore();
    }
  }

  _drawConfetti(ctx) {
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size / 2, -c.size / 3, c.size, c.size * 0.66);
      ctx.restore();
    }
  }

  _drawFrostOverlay(ctx, W, H) {
    const grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, "rgba(125, 211, 252, 0)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0.38)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  _drawCrosshair(ctx, x, y) {
    const col = this.ammoCount === 0 ? "#ef4444" : this.crosshairColor;
    const radius = 21 + this.recoil * 11;

    ctx.save();
    ctx.translate(x, y);

    // Koyu kontrast gölge
    ctx.strokeStyle = "rgba(15, 23, 42, 0.75)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Ana renkli halka
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 4 yön nişan çizgisi
    const inner = radius * 0.42;
    const outer = radius + 9;
    [
      [0, -outer, 0, -inner],
      [0, inner, 0, outer],
      [-outer, 0, -inner, 0],
      [inner, 0, outer, 0]
    ].forEach(([x1, y1, x2, y2]) => {
      ctx.strokeStyle = "rgba(15, 23, 42, 0.8)";
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // Merkez nokta
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Şarjör dolum halkası
    if (this.reloadProgress > 0) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 6, -Math.PI / 2, -Math.PI / 2 + this.reloadProgress * Math.PI * 2);
      ctx.stroke();
    } else if (this.ammoCount === 0) {
      ctx.font = "900 12px 'Nunito', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#991b1b";
      ctx.lineWidth = 4;
      ctx.strokeText("DOLDUR! (SPACE)", 0, radius + 22);
      ctx.fillText("DOLDUR! (SPACE)", 0, radius + 22);
    }

    ctx.restore();
  }
}

window.Moorhuhn.WinterScene = WinterScene;
