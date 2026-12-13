/**
 * Moorhuhn Kod Avı — Gerçek Zamanlı Kalıcı Veritabanı Katmanı
 *
 * - Öncelik 1: Firebase Realtime Database (Resmi SDK veya REST + SSE EventSource)
 *   Farklı ağlardan ve farklı cihazlardan tüm öğrencileri gerçek zamanlı senkronize eder.
 *   Sayfa yenilense veya tarayıcı kapansa bile veriler Firebase'de kalıcı saklanır,
 *   yalnızca Öğretmen Panelindeki (PIN: 1234) "Sıfırla" butonu ile silinir.
 *
 * - Öncelik 2 (Firebase URL'si henüz girilmediyse): IndexedDB + BroadcastChannel
 *   Önizleme/test amaçlı yerel kalıcı depolama; Firebase URL'si girildiği anda
 *   tamamen bulut Firebase Realtime Database moduna geçer.
 */
window.Moorhuhn = window.Moorhuhn || {};

const DB_ROOT = "moorhuhn_kod_avi";
const IDB_NAME = "MoorhuhnKodAviDB";
const IDB_VERSION = 1;

class RealtimeDBService {
  constructor() {
    this.mode = "initializing"; // 'firebase-sdk' | 'firebase-sse' | 'preview-idb'
    this.firebaseUrl = "";
    this.sdkDb = null;
    this.sdkRef = null;
    this.eventSource = null;
    this.pollTimer = null;
    this.players = {}; // { [id]: playerObj }
    this.listeners = new Set();
    this.statusListeners = new Set();
    this.channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("moorhuhn_kod_avi_sync") : null;
    this.idb = null;
    this.connectionMessage = "Bağlanıyor...";
    this.lastError = null;
  }

  /** URL parametresinden veya yapılandırma dosyasından Firebase bağlantısını başlatır */
  async init() {
    await this._openIDB();

    const params = new URLSearchParams(window.location.search);
    const paramDb = (params.get("db") || "").trim();
    const config = window.MOORHUHN_FIREBASE_CONFIG || {};
    const savedUrl = await this._getConfigSetting("firebaseDatabaseURL");

    let resolvedUrl = this._normalizeUrl(paramDb || config.databaseURL || savedUrl || "");

    if (paramDb && resolvedUrl) {
      await this._setConfigSetting("firebaseDatabaseURL", resolvedUrl);
    }

    if (resolvedUrl) {
      await this.connectFirebase(resolvedUrl, config);
    } else {
      await this._startPreviewMode();
    }

    if (this.channel) {
      this.channel.onmessage = async (ev) => {
        if (ev.data && ev.data.type === "players-updated" && this.mode === "preview-idb") {
          await this._loadIDBPlayers();
          this._notify();
        }
      };
    }
  }

  _normalizeUrl(url) {
    if (!url) return "";
    let cleaned = url.trim().replace(/\/+$/, "");
    if (cleaned && !/^https?:\/\//i.test(cleaned)) {
      cleaned = "https://" + cleaned;
    }
    return cleaned;
  }

  /** Firebase Realtime Database'e bağlanır (SDK veya REST+SSE) */
  async connectFirebase(databaseURL, fullConfig = null) {
    this._cleanupConnections();
    const url = this._normalizeUrl(databaseURL);
    if (!url) {
      await this._startPreviewMode();
      return { ok: false, error: "Geçersiz veritabanı adresi." };
    }

    this.firebaseUrl = url;
    await this._setConfigSetting("firebaseDatabaseURL", url);

    // 1) Eğer resmi Firebase SDK yüklüyse ve tam config (apiKey + databaseURL) verilmişse SDK kullan
    const cfg = fullConfig || window.MOORHUHN_FIREBASE_CONFIG || {};
    const hasSdk = typeof window.firebase !== "undefined" && window.firebase.database;
    if (hasSdk && cfg.apiKey && (cfg.databaseURL || url)) {
      try {
        const sdkCfg = { ...cfg, databaseURL: url };
        const app = window.firebase.apps.length
          ? window.firebase.apps[0]
          : window.firebase.initializeApp(sdkCfg);
        this.sdkDb = window.firebase.database(app);
        this.sdkRef = this.sdkDb.ref(`${DB_ROOT}/players`);
        this.mode = "firebase-sdk";
        this.lastError = null;
        this.connectionMessage = "Firebase Canlı Bağlı";
        this._notifyStatus();

        this.sdkRef.on(
          "value",
          (snapshot) => {
            this.players = snapshot.val() || {};
            this.connectionMessage = "Firebase Canlı Bağlı";
            this.lastError = null;
            this._notifyStatus();
            this._notify();
          },
          (err) => {
            this.lastError = err.message;
            this.connectionMessage = "Firebase İzin/Bağlantı Hatası";
            this._notifyStatus();
          }
        );
        return { ok: true, mode: this.mode };
      } catch (err) {
        console.warn("Firebase SDK bağlantısı başarısız, REST+SSE deneniyor:", err);
      }
    }

    // 2) Firebase Realtime Database REST + Server-Sent Events (Sadece databaseURL ile çalışır!)
    try {
      const testRes = await fetch(`${url}/${DB_ROOT}/players.json`, {
        method: "GET",
        headers: { Accept: "application/json" }
      });

      if (!testRes.ok) {
        throw new Error(`HTTP ${testRes.status} — Firebase veritabanı okuma kurallarını kontrol edin.`);
      }

      const initialData = await testRes.json();
      this.players = initialData && typeof initialData === "object" ? initialData : {};
      this.mode = "firebase-sse";
      this.lastError = null;
      this.connectionMessage = "Firebase Canlı Bağlı";
      this._notifyStatus();
      this._notify();

      this._startFirebaseSSE(url);
      return { ok: true, mode: this.mode };
    } catch (err) {
      this.lastError = err.message || "Firebase bağlantısı kurulamadı.";
      console.error("Firebase bağlantı hatası:", err);
      await this._startPreviewMode(`Firebase Hatası: ${this.lastError}`);
      return { ok: false, error: this.lastError };
    }
  }

  _startFirebaseSSE(url) {
    // Gerçek zamanlı akış (Firebase RTDB SSE protokolü)
    try {
      const es = new EventSource(`${url}/${DB_ROOT}/players.json`);
      this.eventSource = es;

      const applyPatch = (path, data) => {
        if (path === "/" || path === "") {
          this.players = data && typeof data === "object" ? data : {};
        } else {
          const parts = path.replace(/^\/+/, "").split("/");
          if (parts.length === 1) {
            const key = parts[0];
            if (data === null) {
              delete this.players[key];
            } else {
              this.players[key] = data;
            }
          } else if (parts.length >= 2) {
            const key = parts[0];
            if (!this.players[key] || typeof this.players[key] !== "object") {
              this.players[key] = {};
            }
            const prop = parts[1];
            if (data === null) {
              delete this.players[key][prop];
            } else {
              this.players[key][prop] = data;
            }
          }
        }
        this._notify();
      };

      es.addEventListener("put", (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          applyPatch(payload.path, payload.data);
        } catch (_) {}
      });

      es.addEventListener("patch", (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload.path === "/" && payload.data && typeof payload.data === "object") {
            Object.entries(payload.data).forEach(([k, v]) => {
              if (v === null) delete this.players[k];
              else this.players[k] = { ...(this.players[k] || {}), ...v };
            });
            this._notify();
          } else {
            applyPatch(payload.path, payload.data);
          }
        } catch (_) {}
      });

      es.onerror = () => {
        // Bazı okul ağlarında SSE kısıtlıysa otomatik hafif yedek senkronizasyon devreye girer
        this._ensureFallbackPolling(url);
      };
    } catch (_) {
      this._ensureFallbackPolling(url);
    }

    // Yedek bütünlük kontrolü (her 8 sn'de bir hafif kontrol)
    this._ensureFallbackPolling(url, 8000);
  }

  _ensureFallbackPolling(url, intervalMs = 3000) {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = setInterval(async () => {
      if (this.mode !== "firebase-sse") return;
      try {
        const res = await fetch(`${url}/${DB_ROOT}/players.json`);
        if (res.ok) {
          const data = await res.json();
          this.players = data && typeof data === "object" ? data : {};
          this._notify();
        }
      } catch (_) {}
    }, intervalMs);
  }

  async disconnectFirebase() {
    this._cleanupConnections();
    this.firebaseUrl = "";
    await this._setConfigSetting("firebaseDatabaseURL", "");
    await this._startPreviewMode();
  }

  _cleanupConnections() {
    if (this.sdkRef) {
      try {
        this.sdkRef.off();
      } catch (_) {}
      this.sdkRef = null;
    }
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch (_) {}
      this.eventSource = null;
    }
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  async _startPreviewMode(customMessage = null) {
    this._cleanupConnections();
    this.mode = "preview-idb";
    this.connectionMessage = customMessage || "Yerel Önizleme (Firebase Ayarlanmadı)";
    await this._loadIDBPlayers();
    this._notifyStatus();
    this._notify();
  }

  /** Oyuncu kaydını kalıcı olarak oluşturur veya günceller */
  async savePlayer(playerData) {
    const id = playerData.id;
    if (!id) return;

    const existing = this.players[id] || {};
    const merged = {
      ...existing,
      ...playerData,
      bestScore: Math.max(Number(existing.bestScore || 0), Number(playerData.score || 0)),
      updatedAt: Date.now()
    };

    // Anlık yerel önbellek güncelle (akıcı UI için)
    this.players[id] = merged;
    this._notify();

    if (this.mode === "firebase-sdk" && this.sdkDb) {
      await this.sdkDb.ref(`${DB_ROOT}/players/${id}`).set(merged);
      return;
    }

    if (this.mode === "firebase-sse" && this.firebaseUrl) {
      try {
        await fetch(`${this.firebaseUrl}/${DB_ROOT}/players/${encodeURIComponent(id)}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged)
        });
      } catch (err) {
        console.error("Firebase yazma hatası:", err);
      }
      return;
    }

    // Yerel önizleme (IndexedDB)
    await this._putIDBPlayer(merged);
    if (this.channel) {
      this.channel.postMessage({ type: "players-updated" });
    }
  }

  /**
   * Öğretmen Kontrol Paneli — YALNIZCA "Sıfırla" butonu çağırır!
   * branch === "ALL" ise tüm verileri, değilse yalnızca o şubeyi temizler.
   */
  async clearPlayers(branch = "ALL") {
    if (branch === "ALL") {
      this.players = {};
      this._notify();

      if (this.mode === "firebase-sdk" && this.sdkDb) {
        await this.sdkDb.ref(`${DB_ROOT}/players`).remove();
      } else if (this.mode === "firebase-sse" && this.firebaseUrl) {
        await fetch(`${this.firebaseUrl}/${DB_ROOT}/players.json`, { method: "DELETE" });
      } else {
        await this._clearIDBPlayers();
        if (this.channel) this.channel.postMessage({ type: "players-updated" });
      }
      return;
    }

    // Belirli bir şube/odayı temizle
    const toDelete = Object.values(this.players)
      .filter((p) => p && p.branch === branch)
      .map((p) => p.id);

    toDelete.forEach((id) => delete this.players[id]);
    this._notify();

    if (this.mode === "firebase-sdk" && this.sdkDb) {
      const updates = {};
      toDelete.forEach((id) => {
        updates[`${DB_ROOT}/players/${id}`] = null;
      });
      await this.sdkDb.ref().update(updates);
    } else if (this.mode === "firebase-sse" && this.firebaseUrl) {
      await Promise.all(
        toDelete.map((id) =>
          fetch(`${this.firebaseUrl}/${DB_ROOT}/players/${encodeURIComponent(id)}.json`, {
            method: "DELETE"
          })
        )
      );
    } else {
      for (const id of toDelete) {
        await this._deleteIDBPlayer(id);
      }
      if (this.channel) this.channel.postMessage({ type: "players-updated" });
    }
  }

  /**
   * Sıralanmış liderlik listesini ve dinamik rozetleri (Şimşek Tetik — en hızlı ilk 3) döndürür.
   */
  getLeaderboard(branchFilter = "ALL") {
    const rawList = Object.values(this.players).filter((p) => p && p.name);
    const filtered =
      branchFilter && branchFilter !== "ALL"
        ? rawList.filter((p) => p.branch === branchFilter)
        : rawList;

    // En hızlı bitiren ilk 3 öğrenci (12 turu tamamlayanlar arasından) -> Şimşek Tetik rozeti!
    const completed = filtered
      .filter((p) => p.status === "finished" && p.completedAllRounds && Number(p.elapsedMs) > 0)
      .sort((a, b) => Number(a.elapsedMs) - Number(b.elapsedMs));
    const fastestTop3Ids = new Set(completed.slice(0, 3).map((p) => p.id));

    const enriched = filtered.map((p) => {
      const baseBadges = Array.isArray(p.badges) ? p.badges.slice() : [];
      if (fastestTop3Ids.has(p.id) && !baseBadges.includes("lightning")) {
        baseBadges.push("lightning");
      }
      return {
        ...p,
        displayBadges: baseBadges
      };
    });

    // Sıralama: Yüksek puan -> Yüksek isabet % -> Kısa süre
    enriched.sort((a, b) => {
      const scoreDiff = Number(b.score || 0) - Number(a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      const accDiff = Number(b.accuracy || 0) - Number(a.accuracy || 0);
      if (accDiff !== 0) return accDiff;
      return Number(a.elapsedMs || 9999999) - Number(b.elapsedMs || 9999999);
    });

    return enriched;
  }

  /** Veritabanında kayıtlı tüm şube/oda isimlerini döndürür */
  getAvailableBranches() {
    const preset = ["9-A", "9-B", "9-C", "9-D", "9-E", "9-F"];
    const found = new Set(preset);
    Object.values(this.players).forEach((p) => {
      if (p && p.branch) found.add(p.branch);
    });
    return Array.from(found);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.players);
    return () => this.listeners.delete(fn);
  }

  subscribeStatus(fn) {
    this.statusListeners.add(fn);
    fn(this.getStatus());
    return () => this.statusListeners.delete(fn);
  }

  getStatus() {
    return {
      mode: this.mode,
      isCloud: this.mode === "firebase-sdk" || this.mode === "firebase-sse",
      firebaseUrl: this.firebaseUrl,
      message: this.connectionMessage,
      error: this.lastError
    };
  }

  _notify() {
    this.listeners.forEach((fn) => {
      try {
        fn(this.players);
      } catch (e) {
        console.error(e);
      }
    });
  }

  _notifyStatus() {
    const st = this.getStatus();
    this.statusListeners.forEach((fn) => {
      try {
        fn(st);
      } catch (e) {
        console.error(e);
      }
    });
  }

  // --- IndexedDB yardımcıları (Sadece bağlantı ayarı ve çevrimdışı önizleme için) ---
  _openIDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("players")) {
          db.createObjectStore("players", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
      };
      req.onsuccess = (e) => {
        this.idb = e.target.result;
        resolve(this.idb);
      };
      req.onerror = () => resolve(null);
    });
  }

  _getConfigSetting(key) {
    return new Promise((resolve) => {
      if (!this.idb) return resolve(null);
      const tx = this.idb.transaction("settings", "readonly");
      const req = tx.objectStore("settings").get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : null);
      req.onerror = () => resolve(null);
    });
  }

  _setConfigSetting(key, value) {
    return new Promise((resolve) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction("settings", "readwrite");
      tx.objectStore("settings").put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  _loadIDBPlayers() {
    return new Promise((resolve) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction("players", "readonly");
      const req = tx.objectStore("players").getAll();
      req.onsuccess = () => {
        const map = {};
        (req.result || []).forEach((p) => {
          if (p && p.id) map[p.id] = p;
        });
        this.players = map;
        resolve();
      };
      req.onerror = () => resolve();
    });
  }

  _putIDBPlayer(player) {
    return new Promise((resolve) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction("players", "readwrite");
      tx.objectStore("players").put(player);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  _deleteIDBPlayer(id) {
    return new Promise((resolve) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction("players", "readwrite");
      tx.objectStore("players").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }

  _clearIDBPlayers() {
    return new Promise((resolve) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction("players", "readwrite");
      tx.objectStore("players").clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
}

window.Moorhuhn.db = new RealtimeDBService();
