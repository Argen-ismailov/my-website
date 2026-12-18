// Мастерок — локальный сервер без внешних зависимостей.
// Запуск: npm start  →  http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

// ---------- Хранилище: один JSON-файл ----------
function loadDb() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch {
    return { jobs: [], bookings: [], applications: [] };
  }
}
let db = loadDb();
function saveDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

const adminTokens = new Set();
const id = () => crypto.randomBytes(8).toString("hex");
const str = (v, max) => String(v ?? "").trim().slice(0, max);
const validPhone = (p) => /^[+\d][\d\s()-]{8,}$/.test(p);

// ---------- HTTP helpers ----------
function send(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 100_000) { reject(new Error("too large")); req.destroy(); }
    });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error("bad json")); }
    });
  });
}
const isAdmin = (req) => adminTokens.has(req.headers["x-admin-token"]);

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon" };
function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.normalize(path.join(PUBLIC_DIR, urlPath === "/" ? "index.html" : urlPath));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Не найдено"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}

// ---------- API ----------
async function api(req, res, p) {
  const m = req.method;

  // Заявки на доске
  if (p === "/api/jobs" && m === "GET") {
    return send(res, 200, db.jobs.map(({ deleteKey, ...j }) => j));
  }
  if (p === "/api/jobs" && m === "POST") {
    const b = await readBody(req);
    const job = {
      id: id(), title: str(b.title, 80), cat: str(b.cat, 20), reg: str(b.reg, 20), dist: str(b.dist, 80),
      desc: str(b.desc, 600), budget: Math.max(0, Math.round(+b.budget || 0)),
      phone: str(b.phone, 30), highlight: !!b.highlight, createdAt: Date.now(), deleteKey: id(),
    };
    if (job.title.length < 5) return send(res, 400, { error: "Опишите задачу хотя бы в нескольких словах." });
    if (!validPhone(job.phone)) return send(res, 400, { error: "Укажите телефон полностью." });
    db.jobs.unshift(job);
    db.jobs = db.jobs.slice(0, 500);
    saveDb();
    return send(res, 201, { id: job.id, deleteKey: job.deleteKey });
  }
  const jobDel = p.match(/^\/api\/jobs\/([a-f0-9]+)$/);
  if (jobDel && m === "DELETE") {
    const key = req.headers["x-delete-key"];
    const i = db.jobs.findIndex((j) => j.id === jobDel[1]);
    if (i < 0) return send(res, 404, { error: "Заявка не найдена." });
    if (!isAdmin(req) && db.jobs[i].deleteKey !== key) return send(res, 403, { error: "Удалить может только автор или владелец." });
    db.jobs.splice(i, 1);
    saveDb();
    return send(res, 200, { ok: true });
  }

  // Занятые окна записи (без контактов)
  if (p === "/api/slots" && m === "GET") {
    return send(res, 200, db.bookings.map((b) => b.slot));
  }
  if (p === "/api/bookings" && m === "POST") {
    const b = await readBody(req);
    const booking = {
      id: id(), master: str(b.master, 20), date: str(b.date, 10), time: str(b.time, 5),
      name: str(b.name, 60), phone: str(b.phone, 30), addr: str(b.addr, 120), task: str(b.task, 400), at: Date.now(),
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.date) || !/^\d{2}:\d{2}$/.test(booking.time)) return send(res, 400, { error: "Выберите день и время." });
    if (!booking.name) return send(res, 400, { error: "Укажите имя." });
    if (!validPhone(booking.phone)) return send(res, 400, { error: "Укажите телефон полностью." });
    booking.slot = `${booking.master}_${booking.date}_${booking.time.replace(":", "")}`;
    // Node однопоточный: проверка и запись идут подряд, двойной записи на одно окно не будет
    if (db.bookings.some((x) => x.slot === booking.slot)) return send(res, 409, { error: "Это время только что заняли. Выберите другое окно." });
    db.bookings.push(booking);
    saveDb();
    return send(res, 201, { id: booking.id, slot: booking.slot });
  }

  // Анкеты мастеров
  if (p === "/api/applications" && m === "POST") {
    const b = await readBody(req);
    const a = { id: id(), name: str(b.name, 60), phone: str(b.phone, 30), cat: str(b.cat, 20), plan: str(b.plan, 20), about: str(b.about, 500), at: Date.now() };
    if (!a.name) return send(res, 400, { error: "Укажите имя." });
    if (!validPhone(a.phone)) return send(res, 400, { error: "Укажите телефон полностью." });
    db.applications.unshift(a);
    saveDb();
    return send(res, 201, { ok: true });
  }

  // Кабинет владельца
  if (p === "/api/admin/login" && m === "POST") {
    const b = await readBody(req);
    if (String(b.password || "") !== ADMIN_PASSWORD) return send(res, 401, { error: "Неверный пароль." });
    const t = crypto.randomBytes(24).toString("hex");
    adminTokens.add(t);
    return send(res, 200, { token: t });
  }
  if (p.startsWith("/api/admin/") && !isAdmin(req)) return send(res, 401, { error: "Войдите как владелец." });
  if (p === "/api/admin/bookings" && m === "GET") return send(res, 200, [...db.bookings].sort((a, b) => b.at - a.at));
  if (p === "/api/admin/applications" && m === "GET") return send(res, 200, db.applications);
  const bDel = p.match(/^\/api\/admin\/bookings\/([a-f0-9]+)$/);
  if (bDel && m === "DELETE") {
    db.bookings = db.bookings.filter((x) => x.id !== bDel[1]);
    saveDb();
    return send(res, 200, { ok: true });
  }

  send(res, 404, { error: "Нет такого адреса API." });
}

http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  if (!p.startsWith("/api/")) return serveStatic(req, res);
  try { await api(req, res, p); }
  catch (e) { send(res, 400, { error: "Некорректный запрос." }); }
}).listen(PORT, () => {
  console.log(`\n  Мастерок запущен:  http://localhost:${PORT}`);
  console.log(`  Пароль владельца:  ${ADMIN_PASSWORD}  (поменяйте через ADMIN_PASSWORD)`);
  console.log(`  Данные хранятся в: ${DB_FILE}\n`);
});
