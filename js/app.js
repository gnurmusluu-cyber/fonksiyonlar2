/**
 * Moorhuhn Kod Avı — Ana Uygulama, Arayüz, Canlı Podyum ve Öğretmen Paneli (PIN: 1234)
 */
(function () {
  const TEACHER_PIN = "1234";

  const $ = (id) => document.getElementById(id);

  const escapeHtml = (str) =>
    String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const makeSafeKey = (branch, name) => {
    const trMap = { ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", İ: "i", ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u" };
    const clean = (s) =>
      String(s || "")
        .replace(/[çÇğĞıİöÖşŞüÜ]/g, (ch) => trMap[ch] || ch)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 28);
    return `${clean(branch) || "sinif"}__${clean(name) || "oyuncu"}`;
  };

  const formatDuration = (ms) => {
    const totalSec = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return m > 0 ? `${m}dk ${String(s).padStart(2, "0")}sn` : `${s}sn`;
  };

  // ==================== UYGULAMA DURUMU ====================
  let selectedBranch = "9-A";
  let isCustomBranch = false;
  let selectedColor = "#ef4444";
  let currentPlayer = null;
  let lastResult = null;
  let resultsFilterMode = "branch"; // 'branch' | 'all'
  let teacherUnlocked = false;
  let teacherBranchFilter = "ALL";

  // ==================== SAHNE & OYUN MOTORU ====================
  const canvas = $("game-canvas");
  const scene = new window.Moorhuhn.WinterScene(canvas);

  const renderMagazine = (ammo, maxAmmo, reloading, flashEmpty) => {
    const row = $("shells-row");
    row.innerHTML = "";
    for (let i = 0; i < maxAmmo; i++) {
      const div = document.createElement("div");
      div.className = "shell" + (i >= ammo ? " spent" : "");
      row.appendChild(div);
    }
    $("ammo-label").textContent = reloading ? "DOLDURULUYOR..." : `${ammo} / ${maxAmmo}`;
    const box = $("magazine-box");
    if (flashEmpty) {
      box.classList.remove("empty-flash");
      void box.offsetWidth;
      box.classList.add("empty-flash");
    }
  };

  const game = new window.Moorhuhn.GameController(scene, {
    onHUD(data) {
      $("hud-score").textContent = data.score;
      $("hud-round-badge").textContent = `Tur ${data.round} / ${data.totalRounds}`;
      if (data.question) {
        $("hud-category-badge").textContent = data.question.category;
        $("hud-question-text").textContent = data.question.question;
      }

      // Canlar (kalpler)
      let hearts = "";
      for (let i = 0; i < data.maxLives; i++) {
        hearts += i < data.lives ? "❤️" : "🖤";
      }
      $("hud-lives").textContent = hearts;

      // Kombo göstergesi
      const comboEl = $("hud-combo-badge");
      if (data.multiplier >= 3) {
        comboEl.classList.remove("hidden");
        $("hud-combo-text").textContent = `x3 SÜPER ATEŞ! (${data.streak} Seri)`;
      } else if (data.multiplier === 2) {
        comboEl.classList.remove("hidden");
        $("hud-combo-text").textContent = `x2 KESKİN NİŞANCI ATEŞİ! (${data.streak} Seri)`;
      } else {
        comboEl.classList.add("hidden");
      }

      // Joker butonları
      $("btn-joker-freeze").disabled = !data.jokers.freeze;
      $("btn-joker-fifty").disabled = !data.jokers.fifty;

      renderMagazine(data.ammo, data.maxAmmo, data.reloading, false);
    },

    onTimer(left, limit, freezeLeft) {
      const sec = Math.ceil(left);
      const timeEl = $("hud-timer-text");
      timeEl.textContent = freezeLeft > 0 ? `❄️ ${sec}s` : `⏱️ ${sec}s`;
      timeEl.classList.toggle("danger", left <= 5 && freezeLeft <= 0);

      const pct = Math.max(0, Math.min(100, (left / limit) * 100));
      const fill = $("hud-timer-fill");
      fill.style.width = `${pct}%`;
      fill.classList.toggle("low", left <= 5);
    },

    onAmmo(ammo, maxAmmo, reloading, flashEmpty) {
      renderMagazine(ammo, maxAmmo, reloading, flashEmpty);
    },

    onHint(text) {
      const banner = $("hud-hint-banner");
      if (!text) {
        banner.classList.add("hidden");
        return;
      }
      $("hud-hint-text").textContent = text;
      banner.classList.remove("hidden");
    },

    onFinish(result) {
      lastResult = result;
      showResultsScreen(true);
    }
  });

  // ==================== EKRAN GEÇİŞLERİ ====================
  const showScreen = (name) => {
    $("screen-lobby").classList.toggle("hidden", name !== "lobby");
    $("screen-hud").classList.toggle("hidden", name !== "game");
    $("screen-results").classList.toggle("hidden", name !== "results");
    document.body.classList.toggle("playing-cursor", name === "game");
  };

  const showResultsScreen = (fromFinishedGame = false) => {
    showScreen("results");
    const sumStrip = $("my-summary-strip");
    const badgesRow = $("my-badges-row");

    if (fromFinishedGame && lastResult) {
      $("results-title").textContent = lastResult.completedAllRounds
        ? "🏆 AV TAMAMLANDI!"
        : "💔 CANLAR BİTTİ — AV SONA ERDİ!";
      $("results-subtitle").textContent = `${lastResult.name} (${lastResult.branch}) • Skorun veritabanına kalıcı olarak kaydedildi!`;
      sumStrip.classList.remove("hidden");
      $("sum-score").textContent = lastResult.score;
      $("sum-accuracy").textContent = `%${lastResult.accuracy}`;
      $("sum-time").textContent = formatDuration(lastResult.elapsedMs);
      $("sum-cw").textContent = `${lastResult.correct} / ${lastResult.wrong}`;

      // Rozetleri canlı liderlik listesinden al (Şimşek Tetik dahil!)
      const board = window.Moorhuhn.db.getLeaderboard("ALL");
      const me = board.find((p) => p.id === lastResult.playerId);
      const myBadges = me ? me.displayBadges : lastResult.badges;
      if (myBadges && myBadges.length > 0) {
        badgesRow.classList.remove("hidden");
        badgesRow.innerHTML = myBadges
          .map((bk) => {
            const meta = window.Moorhuhn.BADGE_META[bk];
            return meta
              ? `<span class="badge-chip" title="${escapeHtml(meta.desc)}">${meta.icon} ${escapeHtml(meta.label)}</span>`
              : "";
          })
          .join("");
      } else {
        badgesRow.classList.add("hidden");
      }
      resultsFilterMode = "branch";
    } else {
      $("results-title").textContent = "🏆 CANLI SINIF LİDERLİK TABLOSU";
      $("results-subtitle").textContent = "Tüm skorlar ve rozetler gerçek zamanlı olarak senkronize edilir.";
      sumStrip.classList.add("hidden");
      badgesRow.classList.add("hidden");
      resultsFilterMode = "all";
    }

    const activeBranch = currentPlayer ? currentPlayer.branch : getChosenBranch();
    $("lb-branch-label").textContent = activeBranch;
    $("btn-lb-mybranch").classList.toggle("active", resultsFilterMode === "branch");
    $("btn-lb-all").classList.toggle("active", resultsFilterMode === "all");

    renderAllLeaderboards();
  };

  // ==================== PODYUM & TABLO OLUŞTURUCULAR ====================
  const renderBadgeMiniHtml = (badges) => {
    if (!badges || badges.length === 0) return '<span style="color:#94a3b8">—</span>';
    return badges
      .map((bk) => {
        const m = window.Moorhuhn.BADGE_META[bk];
        return m ? `<span class="badge-mini" title="${escapeHtml(m.label)}: ${escapeHtml(m.desc)}">${m.icon} ${escapeHtml(m.label)}</span>` : "";
      })
      .join("");
  };

  const renderPodium = (containerEl, players) => {
    if (!players || players.length === 0) {
      containerEl.innerHTML = `<div class="podium-empty">❄️ Henüz kayıtlı oyuncu yok. İlk avcı sen ol!</div>`;
      return;
    }

    const top3 = players.slice(0, 3);
    const medals = ["🥇", "🥈", "🥉"];
    containerEl.innerHTML = top3
      .map((p, i) => {
        const rank = i + 1;
        return `
          <div class="podium-slot rank-${rank}">
            <div class="podium-medal">${medals[i]}</div>
            <div class="podium-name">
              <span class="avatar-dot" style="display:inline-block;vertical-align:middle;margin-right:5px;background:${escapeHtml(p.color || "#ef4444")}"></span>
              ${escapeHtml(p.name)}
            </div>
            <div class="podium-branch">${escapeHtml(p.branch)} • %${Number(p.accuracy || 0)} İsabet</div>
            <div class="podium-score">${Number(p.score || 0)} P</div>
          </div>
        `;
      })
      .join("");
  };

  const renderTableRows = (tbodyEl, players, includeStatus = false) => {
    if (!players || players.length === 0) {
      const cols = includeStatus ? 8 : 7;
      tbodyEl.innerHTML = `<tr><td colspan="${cols}" style="text-align:center;color:#64748b;padding:18px">Henüz oyuncu kaydı bulunmuyor.</td></tr>`;
      return;
    }

    tbodyEl.innerHTML = players
      .map((p, idx) => {
        const isMe = currentPlayer && p.id === currentPlayer.id;
        const statusCell = includeStatus
          ? `<td>${
              p.status === "finished"
                ? '<span class="status-tag-finished">🏁 Bitti</span>'
                : `<span class="status-tag-playing">🎯 Tur ${Number(p.round || 1)}/${Number(p.totalRounds || 12)}</span>`
            }</td>`
          : "";

        return `
          <tr class="${isMe ? "is-me" : ""}">
            <td><strong>${idx + 1}</strong></td>
            <td>
              <span class="player-cell">
                <span class="avatar-dot" style="background:${escapeHtml(p.color || "#ef4444")}"></span>
                ${escapeHtml(p.name)}
              </span>
            </td>
            <td>${escapeHtml(p.branch)}</td>
            ${statusCell}
            <td><strong>${Number(p.score || 0)}</strong></td>
            <td>%${Number(p.accuracy || 0)}</td>
            <td>${formatDuration(p.elapsedMs)}</td>
            <td>${renderBadgeMiniHtml(p.displayBadges)}</td>
          </tr>
        `;
      })
      .join("");
  };

  const renderAllLeaderboards = () => {
    const db = window.Moorhuhn.db;
    const allPlayers = db.getLeaderboard("ALL");
    $("lobby-player-count").textContent = allPlayers.length;

    // 1) Sonuç Ekranı Podyum & Tablo
    const activeBranch = currentPlayer ? currentPlayer.branch : getChosenBranch();
    const resPlayers = resultsFilterMode === "branch" ? db.getLeaderboard(activeBranch) : allPlayers;
    renderPodium($("results-podium"), resPlayers);
    renderTableRows($("results-lb-body"), resPlayers, false);

    // Eğer sonuç ekranındaysak ve yeni bitirdiysek kendi rozetlerimizi de canlı yenile (Şimşek Tetik için)
    if (lastResult && !$("screen-results").classList.contains("hidden")) {
      const me = allPlayers.find((p) => p.id === lastResult.playerId);
      if (me && me.displayBadges && me.displayBadges.length > 0) {
        const badgesRow = $("my-badges-row");
        badgesRow.classList.remove("hidden");
        badgesRow.innerHTML = me.displayBadges
          .map((bk) => {
            const meta = window.Moorhuhn.BADGE_META[bk];
            return meta
              ? `<span class="badge-chip" title="${escapeHtml(meta.desc)}">${meta.icon} ${escapeHtml(meta.label)}</span>`
              : "";
          })
          .join("");
      }
    }

    // 2) Öğretmen Paneli & Akıllı Tahta Şube Listelerini Güncelle
    const branches = db.getAvailableBranches();
    const updateSelect = (sel) => {
      const prev = sel.value || teacherBranchFilter;
      sel.innerHTML =
        `<option value="ALL">🌍 Tüm Şubeler / Odalar</option>` +
        branches.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join("");
      sel.value = branches.includes(prev) || prev === "ALL" ? prev : "ALL";
    };
    updateSelect($("teacher-branch-select"));
    updateSelect($("sb-branch-select"));

    // 3) Öğretmen Paneli Tablosu & Akıllı Tahta Projeksiyonu
    const tPlayers = db.getLeaderboard(teacherBranchFilter);
    $("t-stat-total").textContent = tPlayers.length;
    $("t-stat-playing").textContent = tPlayers.filter((p) => p.status !== "finished").length;
    $("t-stat-finished").textContent = tPlayers.filter((p) => p.status === "finished").length;

    renderPodium($("teacher-podium"), tPlayers);
    renderTableRows($("teacher-lb-body"), tPlayers, true);

    // Akıllı Tahta Tam Ekran
    $("sb-title").textContent =
      teacherBranchFilter === "ALL"
        ? "🏆 CANLI LİDERLİK TABLOSU — TÜM SINIFLAR"
        : `🏆 CANLI LİDERLİK TABLOSU — ${teacherBranchFilter}`;
    renderPodium($("sb-podium"), tPlayers);
    renderTableRows($("sb-lb-body"), tPlayers, true);
  };

  // ==================== LOBİ & GİRİŞ OLAYLARI ====================
  const getChosenBranch = () => {
    if (isCustomBranch) {
      const custom = $("input-custom-room").value.trim().toUpperCase();
      return custom || "OZEL-ODA";
    }
    return selectedBranch;
  };

  $("branch-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".branch-btn");
    if (!btn) return;
    document.querySelectorAll(".branch-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const val = btn.dataset.branch;
    if (val === "CUSTOM") {
      isCustomBranch = true;
      $("input-custom-room").classList.remove("hidden");
      $("input-custom-room").focus();
    } else {
      isCustomBranch = false;
      selectedBranch = val;
      $("input-custom-room").classList.add("hidden");
    }
  });

  $("color-grid").addEventListener("click", (e) => {
    const sw = e.target.closest(".color-swatch");
    if (!sw) return;
    document.querySelectorAll(".color-swatch").forEach((s) => s.classList.remove("active"));
    sw.classList.add("active");
    selectedColor = sw.dataset.color;
    scene.crosshairColor = selectedColor;
  });

  $("join-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("input-name").value.trim();
    if (!name) {
      $("input-name").focus();
      return;
    }
    const branch = getChosenBranch();
    currentPlayer = {
      id: makeSafeKey(branch, name),
      name,
      branch,
      color: selectedColor
    };

    window.Moorhuhn.audio.init();
    $("hud-avatar-dot").style.background = currentPlayer.color;
    $("hud-player-name").textContent = currentPlayer.name;
    $("hud-player-branch").textContent = currentPlayer.branch;

    showScreen("game");
    game.startGame(currentPlayer);
  });

  $("btn-lobby-leaderboard").addEventListener("click", () => {
    showResultsScreen(false);
  });

  // ==================== OYUN İÇİ KONTROLLER ====================
  const getCanvasPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  window.addEventListener("mousemove", (e) => {
    const pt = getCanvasPoint(e);
    scene.setPointer(pt.x, pt.y);
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (game.state !== "playing") return;
    if (e.button === 2) return; // Sağ tık ayrı ele alınır
    e.preventDefault();
    const pt = getCanvasPoint(e);
    scene.setPointer(pt.x, pt.y);
    game.shoot(pt.x, pt.y);
  });

  // Sağ tık ile klasik Moorhuhn şarjör doldurma!
  window.addEventListener("contextmenu", (e) => {
    if (game.state === "playing" || game.state === "transition") {
      e.preventDefault();
      game.reload();
    }
  });

  $("magazine-box").addEventListener("click", (e) => {
    e.stopPropagation();
    game.reload();
  });

  $("btn-joker-freeze").addEventListener("click", (e) => {
    e.stopPropagation();
    game.useFreezeJoker();
  });

  $("btn-joker-fifty").addEventListener("click", (e) => {
    e.stopPropagation();
    game.useFiftyJoker();
  });

  $("btn-quit-game").addEventListener("click", () => {
    game.stopGame();
    showScreen("lobby");
  });

  window.addEventListener("keydown", (e) => {
    // Input içindeyken kısayolları engelle
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) {
      if (e.key === "Enter" && e.target.id === "input-teacher-pin") {
        $("btn-pin-submit").click();
      }
      return;
    }

    if (e.code === "Space" && (game.state === "playing" || game.state === "transition")) {
      e.preventDefault();
      game.reload();
    } else if (e.key === "1" && game.state === "playing") {
      game.useFreezeJoker();
    } else if (e.key === "2" && game.state === "playing") {
      game.useFiftyJoker();
    } else if (e.key === "Escape") {
      $("smartboard-overlay").classList.add("hidden");
      $("modal-reset-confirm").classList.add("hidden");
      $("modal-teacher").classList.add("hidden");
    }
  });

  // ==================== SONUÇ EKRANI OLAYLARI ====================
  $("btn-lb-mybranch").addEventListener("click", () => {
    resultsFilterMode = "branch";
    $("btn-lb-mybranch").classList.add("active");
    $("btn-lb-all").classList.remove("active");
    renderAllLeaderboards();
  });

  $("btn-lb-all").addEventListener("click", () => {
    resultsFilterMode = "all";
    $("btn-lb-all").classList.add("active");
    $("btn-lb-mybranch").classList.remove("active");
    renderAllLeaderboards();
  });

  $("btn-play-again").addEventListener("click", () => {
    if (!currentPlayer) {
      showScreen("lobby");
      return;
    }
    showScreen("game");
    game.startGame(currentPlayer);
  });

  $("btn-back-lobby").addEventListener("click", () => {
    game.stopGame();
    showScreen("lobby");
  });

  // ==================== SES AÇ / KAPAT ====================
  $("btn-mute").addEventListener("click", () => {
    const muted = window.Moorhuhn.audio.toggleMute();
    $("btn-mute").textContent = muted ? "🔇" : "🔊";
    $("btn-mute").title = muted ? "Sesi Aç" : "Sesi Kapat";
  });

  // ==================== ÖĞRETMEN KONTROL PANELİ (PIN: 1234) ====================
  const updateShareLink = () => {
    const base = window.location.origin + window.location.pathname;
    const params = new URLSearchParams();
    const st = window.Moorhuhn.db.getStatus();
    if (st.firebaseUrl) params.set("db", st.firebaseUrl);
    if (teacherBranchFilter && teacherBranchFilter !== "ALL") params.set("oda", teacherBranchFilter);
    const qs = params.toString();
    $("input-share-link").value = qs ? `${base}?${qs}` : base;
  };

  const openTeacherModal = () => {
    $("modal-teacher").classList.remove("hidden");
    if (teacherUnlocked) {
      $("teacher-pin-view").classList.add("hidden");
      $("teacher-dashboard").classList.remove("hidden");
      $("input-firebase-url").value = window.Moorhuhn.db.getStatus().firebaseUrl || "";
      updateShareLink();
      renderAllLeaderboards();
    } else {
      $("teacher-pin-view").classList.remove("hidden");
      $("teacher-dashboard").classList.add("hidden");
      $("pin-error-msg").classList.add("hidden");
      $("input-teacher-pin").value = "";
      setTimeout(() => $("input-teacher-pin").focus(), 60);
    }
  };

  $("btn-teacher-open").addEventListener("click", openTeacherModal);
  $("db-status-pill").addEventListener("click", openTeacherModal);
  $("db-status-pill").style.cursor = "pointer";

  $("btn-teacher-close").addEventListener("click", () => {
    $("modal-teacher").classList.add("hidden");
  });

  $("btn-pin-submit").addEventListener("click", () => {
    const pin = $("input-teacher-pin").value.trim();
    if (pin === TEACHER_PIN) {
      teacherUnlocked = true;
      $("pin-error-msg").classList.add("hidden");
      $("teacher-pin-view").classList.add("hidden");
      $("teacher-dashboard").classList.remove("hidden");
      $("input-firebase-url").value = window.Moorhuhn.db.getStatus().firebaseUrl || "";
      updateShareLink();
      renderAllLeaderboards();
    } else {
      $("pin-error-msg").classList.remove("hidden");
      $("input-teacher-pin").select();
    }
  });

  // Öğretmen sekmeleri
  document.querySelectorAll(".t-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      document.querySelectorAll(".t-tab").forEach((b) => b.classList.remove("active"));
      tabBtn.classList.add("active");
      const target = tabBtn.dataset.tab;
      $("tab-live").classList.toggle("hidden", target !== "live");
      $("tab-firebase").classList.toggle("hidden", target !== "firebase");
      if (target === "firebase") updateShareLink();
    });
  });

  $("teacher-branch-select").addEventListener("change", (e) => {
    teacherBranchFilter = e.target.value;
    $("sb-branch-select").value = teacherBranchFilter;
    updateShareLink();
    renderAllLeaderboards();
  });

  $("sb-branch-select").addEventListener("change", (e) => {
    teacherBranchFilter = e.target.value;
    $("teacher-branch-select").value = teacherBranchFilter;
    updateShareLink();
    renderAllLeaderboards();
  });

  // Akıllı Tahta Tam Ekran Projeksiyon
  $("btn-smartboard-mode").addEventListener("click", () => {
    $("smartboard-overlay").classList.remove("hidden");
    renderAllLeaderboards();
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });

  $("btn-sb-exit").addEventListener("click", () => {
    $("smartboard-overlay").classList.add("hidden");
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Yalnızca Öğretmen "Sıfırla" Butonu (Çift Onaylı)
  $("btn-teacher-reset").addEventListener("click", () => {
    const label = teacherBranchFilter === "ALL" ? "TÜM SINIFLAR" : teacherBranchFilter;
    $("reset-confirm-text").textContent =
      teacherBranchFilter === "ALL"
        ? "Tüm şubelerdeki öğrenci skorları, isabet oranları ve rozetleri veritabanından kalıcı olarak silinecektir. Emin misiniz?"
        : `"${label}" şubesindeki tüm öğrenci skorları veritabanından kalıcı olarak silinecektir. Emin misiniz?`;
    $("btn-reset-confirm-branch").classList.toggle("hidden", teacherBranchFilter === "ALL");
    $("btn-reset-confirm-branch").textContent = `"${label}" Şubesini Sıfırla`;
    $("modal-reset-confirm").classList.remove("hidden");
  });

  $("btn-reset-cancel").addEventListener("click", () => {
    $("modal-reset-confirm").classList.add("hidden");
  });

  $("btn-reset-confirm-branch").addEventListener("click", async () => {
    await window.Moorhuhn.db.clearPlayers(teacherBranchFilter);
    $("modal-reset-confirm").classList.add("hidden");
  });

  $("btn-reset-confirm-all").addEventListener("click", async () => {
    await window.Moorhuhn.db.clearPlayers("ALL");
    $("modal-reset-confirm").classList.add("hidden");
  });

  // Firebase Bağlantı Testi ve Kaydetme
  $("btn-firebase-connect").addEventListener("click", async () => {
    const url = $("input-firebase-url").value.trim();
    const fb = $("fb-connect-feedback");
    if (!url) {
      await window.Moorhuhn.db.disconnectFirebase();
      fb.style.color = "#b45309";
      fb.textContent = "ℹ️ Firebase bağlantısı kaldırıldı, yerel önizleme moduna geçildi.";
      updateShareLink();
      return;
    }

    fb.style.color = "#0369a1";
    fb.textContent = "⏳ Firebase Realtime Database bağlantısı test ediliyor...";
    const res = await window.Moorhuhn.db.connectFirebase(url);
    if (res.ok) {
      fb.style.color = "#059669";
      fb.textContent = "✅ Firebase Realtime Database bağlantısı başarılı! Tüm sınıf canlı senkronize ediliyor.";
      updateShareLink();
    } else {
      fb.style.color = "#dc2626";
      fb.textContent = `❌ Bağlantı başarısız: ${res.error}`;
    }
  });

  $("btn-copy-link").addEventListener("click", async () => {
    const link = $("input-share-link").value;
    try {
      await navigator.clipboard.writeText(link);
      $("btn-copy-link").textContent = "✅ Kopyalandı!";
      setTimeout(() => ($("btn-copy-link").textContent = "📋 Kopyala"), 1800);
    } catch (_) {
      $("input-share-link").select();
      document.execCommand("copy");
    }
  });

  // ==================== VERİTABANI & BAŞLATMA ====================
  window.Moorhuhn.db.subscribe(() => {
    renderAllLeaderboards();
  });

  window.Moorhuhn.db.subscribeStatus((st) => {
    const pill = $("db-status-pill");
    pill.classList.remove("status-cloud", "status-preview", "status-error");
    if (st.isCloud) {
      pill.classList.add("status-cloud");
    } else if (st.error) {
      pill.classList.add("status-error");
    } else {
      pill.classList.add("status-preview");
    }
    $("db-status-text").textContent = st.message;
    updateShareLink();
  });

  window.addEventListener("resize", () => scene.resize());

  // URL'den gelen ?oda= parametresini otomatik seç
  const initParams = new URLSearchParams(window.location.search);
  const presetRoom = (initParams.get("oda") || "").trim();
  if (presetRoom) {
    const matchBtn = Array.from(document.querySelectorAll(".branch-btn")).find(
      (b) => b.dataset.branch.toUpperCase() === presetRoom.toUpperCase()
    );
    if (matchBtn) {
      matchBtn.click();
    } else {
      const customBtn = document.querySelector('.branch-btn[data-branch="CUSTOM"]');
      if (customBtn) customBtn.click();
      $("input-custom-room").value = presetRoom.toUpperCase();
    }
  }

  // Başlangıç
  showScreen("lobby");
  window.Moorhuhn.db.init();
})();
