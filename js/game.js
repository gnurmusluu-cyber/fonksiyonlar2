/**
 * Moorhuhn Kod Avı — Oyun Mekaniği, Skor/Kombo, Şarjör, Jokerler ve Rozet Motoru
 */
window.Moorhuhn = window.Moorhuhn || {};

window.Moorhuhn.BADGE_META = {
  sniper: {
    icon: "🎯",
    label: "Keskin Nişancı",
    desc: "Hiç yanlış tavuk vurmadan 12 turu tamamladı!"
  },
  lightning: {
    icon: "⚡",
    label: "Şimşek Tetik",
    desc: "Yarışı en hızlı bitiren ilk 3 öğrenciden biri!"
  },
  wordhunter: {
    icon: "🔤",
    label: "Kelime Avcısı",
    desc: "Tüm metin/dizi fonksiyonlarını hatasız vurdu!"
  },
  lastbullet: {
    icon: "❤️‍🔥",
    label: "Son Mermi Kahramanı",
    desc: "Son canıyla 12 turu tamamlamayı başardı!"
  }
};

class GameController {
  constructor(scene, callbacks) {
    this.scene = scene;
    this.callbacks = callbacks || {};

    this.state = "idle"; // 'idle' | 'playing' | 'transition' | 'finished'
    this.player = null;
    this.questions = [];
    this.roundIndex = 0;
    this.totalRounds = 12;

    // İstatistikler
    this.score = 0;
    this.lives = 3;
    this.maxLives = 3;
    this.ammo = 8;
    this.maxAmmo = 8;
    this.reloading = false;
    this.reloadTimer = 0;
    this.reloadDuration = 0.55;

    this.streak = 0;
    this.maxStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.totalShots = 0;
    this.stringAsked = 0;
    this.stringCorrect = 0;
    this.bonusHits = 0;

    // Süreler
    this.roundTimeLimit = 20;
    this.roundTimeLeft = 20;
    this.lastTickSecond = 6;
    this.gameStartTime = 0;
    this.elapsedMs = 0;

    // Jokerler (Oyun başına 1'er kez)
    this.jokers = {
      freeze: true,
      fifty: true
    };
    this.freezeTimer = 0;

    // Geçiş ve ipucu zamanlayıcıları
    this.transitionTimer = null;
    this.hintTimer = null;

    // Döngü
    this._raf = null;
    this._lastFrame = performance.now();
    this._startLoop();
  }

  _startLoop() {
    const step = (now) => {
      const dt = Math.min(0.05, (now - this._lastFrame) / 1000);
      this._lastFrame = now;
      this._tick(dt);
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  startGame(playerProfile) {
    this.player = { ...playerProfile };
    this.scene.crosshairColor = playerProfile.color || "#ef4444";

    this.questions = window.Moorhuhn.pickGameQuestions(this.totalRounds);
    this.roundIndex = 0;
    this.score = 0;
    this.lives = this.maxLives;
    this.ammo = this.maxAmmo;
    this.reloading = false;
    this.reloadTimer = 0;

    this.streak = 0;
    this.maxStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.totalShots = 0;
    this.stringAsked = 0;
    this.stringCorrect = 0;
    this.bonusHits = 0;

    this.jokers = { freeze: true, fifty: true };
    this.freezeTimer = 0;
    this.gameStartTime = Date.now();
    this.elapsedMs = 0;

    if (this.transitionTimer) clearTimeout(this.transitionTimer);
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this._emitHint("");

    this.state = "playing";
    this._loadRound(0);
    this._syncPlayerToDB("playing", false);
    this._emitHUD();
  }

  stopGame() {
    if (this.transitionTimer) clearTimeout(this.transitionTimer);
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.state = "idle";
    this.scene.chickens = [];
    this.freezeTimer = 0;
    this.scene.freezeRemaining = 0;
  }

  _loadRound(idx) {
    this.roundIndex = idx;
    const q = this.questions[idx];
    if (!q) {
      this._finishGame(true);
      return;
    }

    this.roundTimeLeft = this.roundTimeLimit;
    this.lastTickSecond = 6;
    this.freezeTimer = 0;
    this.scene.freezeRemaining = 0;
    this.scene.spawnQuestionChickens(q);
    this.state = "playing";
    this._emitHUD();
  }

  _tick(dt) {
    // Şarjör dolumu
    if (this.reloading) {
      this.reloadTimer += dt;
      const p = Math.min(1, this.reloadTimer / this.reloadDuration);
      this.scene.reloadProgress = p;
      const filled = Math.min(this.maxAmmo, Math.ceil(p * this.maxAmmo));
      if (filled !== this.ammo) {
        this.ammo = filled;
        this._emitAmmo();
      }
      if (this.reloadTimer >= this.reloadDuration) {
        this.reloading = false;
        this.ammo = this.maxAmmo;
        this.scene.reloadProgress = 0;
        this._emitAmmo();
      }
    }

    this.scene.ammoCount = this.ammo;

    // Buzul Dondurucu geri sayım
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      this.scene.freezeRemaining = this.freezeTimer;
    }

    // Aktif tur geri sayımı
    if (this.state === "playing") {
      this.elapsedMs = Date.now() - this.gameStartTime;
      this.roundTimeLeft = Math.max(0, this.roundTimeLeft - dt);

      // Son 5 saniye tik sesi
      const sec = Math.ceil(this.roundTimeLeft);
      if (sec <= 5 && sec > 0 && sec < this.lastTickSecond) {
        this.lastTickSecond = sec;
        window.Moorhuhn.audio.playTick();
      }

      if (this.roundTimeLeft <= 0) {
        this._handleTimeout();
      }

      if (this.callbacks.onTimer) {
        this.callbacks.onTimer(this.roundTimeLeft, this.roundTimeLimit, this.freezeTimer);
      }
    }

    this.scene.update(dt, this.freezeTimer > 0);
    this.scene.render(this.state === "playing" || this.state === "transition");
  }

  /** Ateş et (Sol tık veya dokunma) */
  shoot(x, y) {
    if (this.state !== "playing") return;
    window.Moorhuhn.audio.init();

    if (this.reloading) return;

    if (this.ammo <= 0) {
      window.Moorhuhn.audio.playEmptyClick();
      this.scene.spawnPopup(x, y - 16, "ŞARJÖR BOŞ!", "#f87171", "SPACE veya Şarjöre Tıkla");
      this._emitAmmo(true);
      return;
    }

    // Mermi harca & ateş efekti
    this.ammo -= 1;
    this.totalShots += 1;
    this._emitAmmo();

    window.Moorhuhn.audio.playShot();
    this.scene.triggerShotFlash(x, y);

    const hit = this.scene.hitTest(x, y);

    if (hit.type === "snowman-hat") {
      this.bonusHits += 1;
      this.score += 50;
      this.scene.knockSnowmanHat();
      window.Moorhuhn.audio.playBonus();
      this.scene.spawnPopup(hit.x, hit.y - 24, "+50 BONUS!", "#fde047", "☃️ Kardan Adam Şapkası!");
      this._emitHUD();
      return;
    }

    if (hit.type === "zeppelin") {
      this.bonusHits += 1;
      this.score += 50;
      this.roundTimeLeft = Math.min(30, this.roundTimeLeft + 10);
      this.scene.popZeppelin();
      window.Moorhuhn.audio.playBonus();
      this.scene.spawnPopup(hit.x, hit.y - 18, "+10 SN & +50!", "#fde047", "🎈 Altın Yumurta Bonusu!");
      this._emitHUD();
      return;
    }

    if (hit.type === "chicken") {
      const ch = hit.target;
      const currentQ = this.questions[this.roundIndex];
      if (ch.isCorrect) {
        this._handleCorrectHit(ch, currentQ);
      } else {
        this._handleWrongHit(ch, currentQ);
      }
      return;
    }

    // Boşa atış — kombo serisi kırılır! ("Iskalamadan üst üste 3 doğru tavuk...")
    if (this.streak > 0) {
      this.streak = 0;
      this.scene.spawnPopup(x, y - 12, "ISKA!", "#cbd5e1", "Kombo Sıfırlandı");
      this._emitHUD();
    }
  }

  _handleCorrectHit(ch, q) {
    this.state = "transition";
    this.correctCount += 1;
    if (q.isString) {
      this.stringAsked += 1;
      this.stringCorrect += 1;
    }

    // Kombo güncelle
    this.streak += 1;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    const mult = this.getComboMultiplier();

    // Taban puan (+150 uzak keskin nişancı tavuğu, +100 normal tavuk) + Hız Bonusu
    const basePts = ch.distant ? 150 : 100;
    const speedBonus = Math.round(this.roundTimeLeft * 5);
    const earned = (basePts + speedBonus) * mult;
    this.score += earned;

    // Tavuk takla ve tüy patlaması animasyonu
    ch.state = "hit-correct";
    ch.stateTimer = 0;
    ch.vx = (Math.random() - 0.5) * 140;
    ch.vy = -260;
    ch.vrot = (Math.random() < 0.5 ? -1 : 1) * 14;

    this.scene.spawnFeatherBurst(ch.screenX, ch.screenY, 26);

    const subtitleParts = [];
    if (ch.distant) subtitleParts.push("Keskin Nişancı +150!");
    if (speedBonus > 0) subtitleParts.push(`Hız +${speedBonus}`);
    if (mult > 1) subtitleParts.push(`🔥 x${mult} ATEŞ!`);

    this.scene.spawnPopup(
      ch.screenX,
      ch.screenY - 26,
      `+${earned}`,
      mult >= 3 ? "#fb923c" : mult === 2 ? "#fde047" : "#4ade80",
      subtitleParts.join(" • ")
    );

    window.Moorhuhn.audio.playChickenCluck();
    window.Moorhuhn.audio.playFeathers();
    window.Moorhuhn.audio.playCorrectDing(this.streak);
    if (this.streak === 3 || this.streak === 5) {
      window.Moorhuhn.audio.playCombo();
    }

    this._emitHUD();
    this._syncPlayerToDB("playing", false);

    this.transitionTimer = setTimeout(() => {
      if (this.roundIndex + 1 >= this.totalRounds) {
        this._finishGame(true);
      } else {
        this._loadRound(this.roundIndex + 1);
      }
    }, 820);
  }

  _handleWrongHit(ch, q) {
    this.state = "transition";
    this.wrongCount += 1;
    if (q.isString) {
      this.stringAsked += 1;
    }

    this.streak = 0;
    this.score = Math.max(0, this.score - 50);
    this.lives = Math.max(0, this.lives - 1);

    // Yanlış tavuk kızgın/alaycı cık-cık tepkisi
    ch.state = "hit-wrong";
    ch.stateTimer = 0;
    this.scene.highlightCorrectChicken();

    this.scene.spawnPopup(ch.screenX, ch.screenY - 30, "-50", "#f87171", "Yanlış Tavuk! -1 ❤️");
    window.Moorhuhn.audio.playChickenAngry();

    // Ekranın altında 1 cümlelik öğretici ipucu!
    this._emitHint(q.hint);
    this._emitHUD();
    this._syncPlayerToDB("playing", false);

    this.transitionTimer = setTimeout(() => {
      if (this.lives <= 0) {
        this._finishGame(false);
      } else if (this.roundIndex + 1 >= this.totalRounds) {
        this._finishGame(true);
      } else {
        this._loadRound(this.roundIndex + 1);
      }
    }, 1850);
  }

  _handleTimeout() {
    if (this.state !== "playing") return;
    this.state = "transition";
    const q = this.questions[this.roundIndex];
    if (q && q.isString) {
      this.stringAsked += 1;
    }
    this.streak = 0;
    this.scene.highlightCorrectChicken();
    window.Moorhuhn.audio.playChickenAngry();
    this.scene.spawnPopup(this.scene.width / 2, this.scene.height * 0.42, "SÜRE DOLDU!", "#fbbf24");
    if (q) this._emitHint(`⏱️ Süre bitti! ${q.hint}`);
    this._emitHUD();
    this._syncPlayerToDB("playing", false);

    this.transitionTimer = setTimeout(() => {
      if (this.roundIndex + 1 >= this.totalRounds) {
        this._finishGame(true);
      } else {
        this._loadRound(this.roundIndex + 1);
      }
    }, 1750);
  }

  /** Şarjör doldur (SPACE, Sağ Tık veya Buton) */
  reload() {
    if (this.state !== "playing" && this.state !== "transition") return;
    if (this.reloading || this.ammo >= this.maxAmmo) return;

    window.Moorhuhn.audio.init();
    window.Moorhuhn.audio.playReload();
    this.reloading = true;
    this.reloadTimer = 0;
    this._emitAmmo();
  }

  /** Joker 1: Buzul Dondurucu (4 saniye tüm tavukları havada dondurur) */
  useFreezeJoker() {
    if (this.state !== "playing" || !this.jokers.freeze) return false;
    this.jokers.freeze = false;
    this.freezeTimer = 4.0;
    this.scene.freezeRemaining = 4.0;
    window.Moorhuhn.audio.playFreeze();
    this.scene.spawnPopup(this.scene.width / 2, this.scene.height * 0.36, "❄️ BUZUL DONDURUCU!", "#38bdf8", "4 Saniye Dondu!");
    this._emitHUD();
    return true;
  }

  /** Joker 2: Hedef İşaretleyici (50:50 — 2 yanlış tavuğu korkutup kaçırır) */
  useFiftyJoker() {
    if (this.state !== "playing" || !this.jokers.fifty) return false;
    const scared = this.scene.scareTwoWrongChickens();
    if (scared === 0) return false;
    this.jokers.fifty = false;
    window.Moorhuhn.audio.playFiftyFifty();
    this._emitHUD();
    return true;
  }

  getComboMultiplier() {
    if (this.streak >= 5) return 3;
    if (this.streak >= 3) return 2;
    return 1;
  }

  getAccuracy() {
    const attempts = this.correctCount + this.wrongCount;
    if (this.totalShots === 0 && attempts === 0) return 0;
    // İsabet oranı: doğru vuruşların toplam atışlara (veya en az toplam denemeye) oranı
    const denom = Math.max(this.totalShots, attempts, 1);
    return Math.min(100, Math.round(((this.correctCount + this.bonusHits) / denom) * 100));
  }

  _computeBadges(completedAllRounds) {
    const badges = [];
    // 🎯 Keskin Nişancı: Hiç yanlış tavuk vurmadan 12 turu bitirenler
    if (completedAllRounds && this.wrongCount === 0 && this.correctCount > 0) {
      badges.push("sniper");
    }
    // 🔤 Kelime Avcısı: Dizi/metin fonksiyonlarını hatasız vuranlar
    if (this.stringAsked > 0 && this.stringCorrect === this.stringAsked) {
      badges.push("wordhunter");
    }
    // ❤️‍🔥 Son Mermi Kahramanı: Son canıyla 12 turu tamamlayanlar
    if (completedAllRounds && this.lives === 1) {
      badges.push("lastbullet");
    }
    // ⚡ Şimşek Tetik: En hızlı bitiren ilk 3 öğrenci (liderlik tablosunda canlı hesaplanır!)
    return badges;
  }

  async _finishGame(completedAllRounds) {
    this.state = "finished";
    this.elapsedMs = Date.now() - this.gameStartTime;
    this.scene.chickens = [];
    this.scene.spawnConfetti(80);
    window.Moorhuhn.audio.playVictory();

    const badges = this._computeBadges(completedAllRounds);
    await this._syncPlayerToDB("finished", completedAllRounds, badges);

    if (this.callbacks.onFinish) {
      this.callbacks.onFinish({
        playerId: this.player.id,
        name: this.player.name,
        branch: this.player.branch,
        color: this.player.color,
        score: this.score,
        correct: this.correctCount,
        wrong: this.wrongCount,
        totalShots: this.totalShots,
        accuracy: this.getAccuracy(),
        elapsedMs: this.elapsedMs,
        livesLeft: this.lives,
        completedAllRounds,
        badges
      });
    }
  }

  async _syncPlayerToDB(status, completedAllRounds = false, badges = null) {
    if (!this.player) return;
    const payload = {
      id: this.player.id,
      name: this.player.name,
      branch: this.player.branch,
      color: this.player.color,
      score: this.score,
      correct: this.correctCount,
      wrong: this.wrongCount,
      totalShots: this.totalShots,
      accuracy: this.getAccuracy(),
      round: Math.min(this.totalRounds, this.roundIndex + 1),
      totalRounds: this.totalRounds,
      elapsedMs: Date.now() - this.gameStartTime,
      livesLeft: this.lives,
      status,
      completedAllRounds,
      badges: badges || this._computeBadges(completedAllRounds),
      finishedAt: status === "finished" ? Date.now() : null
    };
    await window.Moorhuhn.db.savePlayer(payload);
  }

  _emitHUD() {
    if (!this.callbacks.onHUD) return;
    const q = this.questions[this.roundIndex] || null;
    this.callbacks.onHUD({
      round: this.roundIndex + 1,
      totalRounds: this.totalRounds,
      question: q,
      score: this.score,
      lives: this.lives,
      maxLives: this.maxLives,
      streak: this.streak,
      multiplier: this.getComboMultiplier(),
      jokers: { ...this.jokers },
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      reloading: this.reloading
    });
  }

  _emitAmmo(flashEmpty = false) {
    if (this.callbacks.onAmmo) {
      this.callbacks.onAmmo(this.ammo, this.maxAmmo, this.reloading, flashEmpty);
    }
  }

  _emitHint(text) {
    if (this.hintTimer) clearTimeout(this.hintTimer);
    if (this.callbacks.onHint) this.callbacks.onHint(text);
    if (text) {
      this.hintTimer = setTimeout(() => {
        if (this.callbacks.onHint) this.callbacks.onHint("");
      }, 5200);
    }
  }
}

window.Moorhuhn.GameController = GameController;
