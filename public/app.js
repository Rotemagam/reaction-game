// תגובה מהירה – לוגיקת המשחק + Firebase (Auth אנונימי + Firestore)
import { firebaseConfig } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/10.12.2";

// ---------- הגדרות משחק ----------
const GAME_MS = 30_000;
const LIFE_START = 1200;   // כמה זמן מטרה נשארת בתחילת המשחק
const LIFE_END = 650;      // ובסוף המשחק
const BASE_POINTS = 50;
const SPEED_BONUS = 50;
const MISS_PENALTY = 10;
const STREAK_FOR_DOUBLE = 5;
const MAX_SCORE = 20_000;  // תואם ל-firestore.rules
const LB_SIZE = 10;

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const screens = {
  home: $("screen-home"),
  game: $("screen-game"),
  result: $("screen-result"),
  leaderboard: $("screen-leaderboard"),
};
const arena = $("arena");
const target = $("target");
const countdownEl = $("countdown");

function show(name) {
  for (const [key, el] of Object.entries(screens)) el.classList.toggle("active", key === name);
  if (name === "leaderboard") loadLeaderboard();
  window.scrollTo(0, 0);
}

document.querySelectorAll("[data-go]").forEach((btn) =>
  btn.addEventListener("click", () => show(btn.dataset.go))
);

// ---------- כינוי ----------
const NICK_KEY = "rt.nickname";
const PB_KEY = "rt.best";
const nickInput = $("nickname");
const nickError = $("nick-error");

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }

nickInput.value = safeGet(NICK_KEY) || "";

function cleanNick(raw) {
  return raw.replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim();
}

let nickname = "";

$("nick-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const n = cleanNick(nickInput.value);
  if (n.length < 2 || n.length > 16) {
    nickError.textContent = "הכינוי צריך להיות באורך 2–16 תווים.";
    nickError.hidden = false;
    nickInput.focus();
    return;
  }
  nickError.hidden = true;
  nickname = n;
  safeSet(NICK_KEY, n);
  startGame();
});

$("play-again").addEventListener("click", startGame);
$("lb-play").addEventListener("click", () => {
  if (nickname) startGame();
  else { show("home"); nickInput.focus(); }
});

// ---------- Firebase ----------
const fb = { ready: false, db: null, uid: null, api: null };
const configured = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_");
const connStatus = $("conn-status");

function setStatus(el, text, kind = "") {
  el.textContent = text;
  el.className = "conn" + (kind ? " " + kind : "");
}

const fbReady = (async () => {
  if (!configured) {
    setStatus(connStatus, "לוח המובילים עוד לא מחובר (חסר firebase-config). אפשר לשחק בכל זאת.", "warn");
    return false;
  }
  try {
    const [{ initializeApp }, auth, fs] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
      import(`${SDK}/firebase-firestore.js`),
    ]);
    const app = initializeApp(firebaseConfig);
    const a = auth.getAuth(app);
    const cred = await auth.signInAnonymously(a);
    fb.uid = cred.user.uid;
    fb.db = fs.getFirestore(app);
    fb.api = fs;
    fb.ready = true;
    setStatus(connStatus, "מחובר ללוח המובילים ✓", "ok");
    return true;
  } catch (err) {
    console.error("Firebase init failed:", err);
    setStatus(connStatus, "לא הצלחנו להתחבר ללוח המובילים. אפשר לשחק בכל זאת.", "warn");
    return false;
  }
})();

const retryBtn = $("save-retry");
let pendingScore = null;
retryBtn.addEventListener("click", () => { if (pendingScore !== null) saveScore(pendingScore); });

async function saveScore(score) {
  const el = $("save-status");
  pendingScore = score;
  retryBtn.hidden = true;
  if (!(await fbReady)) { setStatus(el, "התוצאה לא נשמרה – לוח המובילים לא מחובר.", "warn"); return; }
  const { doc, getDoc, setDoc, serverTimestamp } = fb.api;
  const ref = doc(fb.db, "scores", fb.uid);
  let lastErr = null;
  // עד 3 ניסיונות – בטלפון החיבור לפעמים נקטע לרגע בסוף המשחק
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      setStatus(el, attempt === 1 ? "שומר…" : `שומר… (ניסיון ${attempt})`);
      const snap = await getDoc(ref);
      const prev = snap.exists() ? snap.data().score : -1;
      if (score <= prev) {
        setStatus(el, `השיא שלך בלוח נשאר ${prev}.`);
        pendingScore = null;
        return;
      }
      await setDoc(ref, { nickname, score, updatedAt: serverTimestamp() });
      setStatus(el, "התוצאה נשמרה בלוח המובילים ✓", "ok");
      pendingScore = null;
      return;
    } catch (err) {
      lastErr = err;
      console.error(`Save attempt ${attempt} failed:`, err);
      if (err?.code === "permission-denied") break; // אין טעם לנסות שוב
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  setStatus(el, `שמירת התוצאה נכשלה (${lastErr?.code || lastErr?.message || "שגיאה לא ידועה"}).`, "warn");
  retryBtn.hidden = false;
}

async function loadLeaderboard() {
  const list = $("lb-list");
  const status = $("lb-status");
  list.replaceChildren();
  if (!(await fbReady)) {
    setStatus(status, "לוח המובילים לא מחובר.", "warn");
    renderEmpty(list, "אין נתונים להצגה");
    return;
  }
  setStatus(status, "טוען…");
  const { collection, query, orderBy, limit, getDocs } = fb.api;
  try {
    const snap = await getDocs(query(collection(fb.db, "scores"), orderBy("score", "desc"), limit(LB_SIZE)));
    setStatus(status, "");
    if (snap.empty) { renderEmpty(list, "עוד אין תוצאות – תהיו הראשונים!"); return; }
    snap.forEach((d) => {
      const { nickname: n, score } = d.data();
      const li = document.createElement("li");
      if (d.id === fb.uid) li.classList.add("me");
      const name = document.createElement("span");
      name.className = "name";
      name.textContent = n;               // textContent – בלי הזרקת HTML
      const pts = document.createElement("span");
      pts.className = "pts";
      pts.textContent = score;
      li.append(name, pts);
      list.append(li);
    });
  } catch (err) {
    console.error("Leaderboard failed:", err);
    setStatus(status, "טעינת הלוח נכשלה.", "warn");
  }
}

function renderEmpty(list, text) {
  const li = document.createElement("li");
  li.className = "empty";
  li.textContent = text;
  list.append(li);
}

// ---------- המשחק ----------
const hud = { time: $("hud-time"), score: $("hud-score"), streak: $("hud-streak"), bar: $("timebar-fill") };
let s = null; // מצב המשחק הנוכחי

function startGame() {
  clearGame();
  s = {
    running: false, start: 0, score: 0, hits: 0, misses: 0,
    streak: 0, bestStreak: 0, rts: [], spawnedAt: 0, life: LIFE_START,
    timers: new Set(), raf: 0,
  };
  updateHud(GAME_MS);
  show("game");
  runCountdown(3);
}

function later(fn, ms) {
  const id = setTimeout(() => { s?.timers.delete(id); fn(); }, ms);
  s.timers.add(id);
  return id;
}

function clearGame() {
  if (!s) return;
  s.running = false;
  s.timers.forEach(clearTimeout);
  cancelAnimationFrame(s.raf);
  target.hidden = true;
  arena.querySelectorAll(".pop").forEach((p) => p.remove());
}

function runCountdown(n) {
  countdownEl.textContent = n > 0 ? n : "!";
  if (n > 0) later(() => runCountdown(n - 1), 700);
  else later(() => { countdownEl.textContent = ""; beginPlay(); }, 400);
}

function beginPlay() {
  s.running = true;
  s.start = performance.now();
  spawn();
  tick();
}

function tick() {
  if (!s.running) return;
  const left = Math.max(0, GAME_MS - (performance.now() - s.start));
  updateHud(left);
  if (left <= 0) return endGame();
  s.raf = requestAnimationFrame(tick);
}

function updateHud(leftMs) {
  hud.time.textContent = (leftMs / 1000).toFixed(1);
  hud.score.textContent = s.score;
  hud.streak.textContent = s.streak;
  hud.streak.classList.toggle("hot", s.streak >= STREAK_FOR_DOUBLE);
  hud.bar.style.transform = `scaleX(${leftMs / GAME_MS})`;
}

function currentLife() {
  const p = Math.min(1, (performance.now() - s.start) / GAME_MS);
  return Math.round(LIFE_START - (LIFE_START - LIFE_END) * p);
}

let expireTimer = 0;

function spawn() {
  if (!s.running) return;
  const rect = arena.getBoundingClientRect();
  const size = target.offsetWidth || 64;
  target.hidden = false;
  const realSize = target.offsetWidth || size;
  const pad = 6;
  const x = pad + Math.random() * Math.max(0, rect.width - realSize - pad * 2);
  const y = pad + Math.random() * Math.max(0, rect.height - realSize - pad * 2);
  s.life = currentLife();
  target.style.left = `${x}px`;
  target.style.top = `${y}px`;
  target.style.setProperty("--life", `${s.life}ms`);
  target.classList.toggle("double", s.streak >= STREAK_FOR_DOUBLE);
  // הפעלה מחדש של האנימציה
  target.style.animation = "none";
  void target.offsetWidth;
  target.style.animation = "";
  s.spawnedAt = performance.now();
  expireTimer = later(() => onExpire(), s.life);
}

function nextSpawn() {
  target.hidden = true;
  later(spawn, 120 + Math.random() * 280);
}

function onHit(ev) {
  if (!s?.running || target.hidden) return;
  ev.preventDefault();
  ev.stopPropagation();
  clearTimeout(expireTimer);
  s.timers.delete(expireTimer);
  const rt = performance.now() - s.spawnedAt;
  const bonus = Math.round(SPEED_BONUS * Math.max(0, 1 - rt / s.life));
  s.streak += 1;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  const mult = s.streak > STREAK_FOR_DOUBLE ? 2 : 1;
  const pts = (BASE_POINTS + bonus) * mult;
  s.score = Math.min(MAX_SCORE, s.score + pts);
  s.hits += 1;
  s.rts.push(rt);
  popText(ev, `+${pts}`, "good");
  nextSpawn();
}

function penalize(ev) {
  s.misses += 1;
  s.streak = 0;
  s.score = Math.max(0, s.score - MISS_PENALTY);
  arena.classList.remove("flash-miss");
  void arena.offsetWidth;
  arena.classList.add("flash-miss");
  if (ev) popText(ev, `-${MISS_PENALTY}`, "bad");
}

function onExpire() {
  if (!s?.running) return;
  const r = target.getBoundingClientRect();
  penalize({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 });
  nextSpawn();
}

function onArenaDown(ev) {
  if (!s?.running || ev.target === target) return;
  penalize(ev);
}

function popText(ev, text, kind) {
  const a = arena.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = `pop ${kind}`;
  el.textContent = text;
  el.style.right = `${a.right - ev.clientX}px`;
  el.style.top = `${ev.clientY - a.top}px`;
  arena.append(el);
  setTimeout(() => el.remove(), 650);
}

target.addEventListener("pointerdown", onHit);
arena.addEventListener("pointerdown", onArenaDown);
arena.addEventListener("contextmenu", (e) => e.preventDefault());

function endGame() {
  const final = s.score;
  const stats = { ...s };
  clearGame();
  updateHud(0);

  const total = stats.hits + stats.misses;
  const avg = stats.rts.length ? Math.round(stats.rts.reduce((a, b) => a + b, 0) / stats.rts.length) : null;
  const prevBest = Number(safeGet(PB_KEY)) || 0;
  const isBest = final > prevBest;
  if (isBest) safeSet(PB_KEY, String(final));

  $("res-score").textContent = final;
  $("res-hits").textContent = stats.hits;
  $("res-misses").textContent = stats.misses;
  $("res-acc").textContent = total ? `${Math.round((stats.hits / total) * 100)}%` : "0%";
  $("res-rt").textContent = avg ? `${avg}ms` : "–";
  $("res-streak").textContent = stats.bestStreak;
  $("res-pb").textContent = Math.max(final, prevBest);
  $("res-best").hidden = !(isBest && final > 0);
  setStatus($("save-status"), "");

  show("result");
  saveScore(final);
}

// עצירה כשעוזבים את הלשונית באמצע משחק
document.addEventListener("visibilitychange", () => {
  if (document.hidden && s?.running) endGame();
});
