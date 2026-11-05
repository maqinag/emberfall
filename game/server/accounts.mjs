// ⚠️ SECURITY-SENSITIVE：账号、密码、会话和云存档。零依赖，lan.mjs 把 /api/ 转到这里。
// 局域网是明文 HTTP，上公网前必须换 HTTPS。密码和令牌不进日志
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BODY = 1024 * 1024;
const SESSION_MS = 30 * 86400000;
const MAX_SESSIONS = 10;
const HISTORY = 5;
const HASH_SLOTS = 2, HASH_QUEUE = 32; // scrypt 占线程池，不限并发文件读写也会跟着卡死
const DAILY_KEEP = 7;
const FAIL_LIMIT = 5, FAIL_LOCK_MS = 60000;
const REGISTER_LIMIT = 10, REGISTER_WINDOW_MS = 3600000;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LEN = 64;
const HEROES = ["vanguard", "ranger", "mage"];
const LOGIN_FAILED = "用户名或密码不对";

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function sha256(text) { return createHash("sha256").update(text).digest("hex"); }

function derive(password, salt) {
  return new Promise((ok, no) => {
    scrypt(password, salt, KEY_LEN, SCRYPT, (err, key) => (err ? no(err) : ok(key)));
  });
}

// 大小写和全半角不同的名字算同一个人，防止冒名
function nameKey(name) { return sha256(name.normalize("NFKC").toLowerCase()); }

function validName(name) {
  return typeof name === "string" && name.length >= 2 && name.length <= 16 && /^[\p{L}\p{N}_-]+$/u.test(name);
}

function validPassword(pw) { return typeof pw === "string" && pw.length >= 6 && pw.length <= 128; }

function objectJson(text) {
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

// 存档只当不透明数据保管，这里只确认结构，不让任意东西进来
function validSaves(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return false;
  if (d.active !== null && typeof d.active !== "string") return false;
  if (d.account !== null && typeof d.account !== "string") return false;
  if (!d.slots || typeof d.slots !== "object" || Array.isArray(d.slots)) return false;
  if (d.active !== null) {
    const a = objectJson(d.active);
    if (!a || !HEROES.includes(a.hero)) return false;
  }
  if (d.account !== null && !objectJson(d.account)) return false;
  return Object.keys(d.slots).every((h) => {
    if (!HEROES.includes(h) || typeof d.slots[h] !== "string") return false;
    const s = objectJson(d.slots[h]);
    return !!s && s.hero === h;
  });
}

function readBody(req) {
  return new Promise((ok, no) => {
    const parts = [];
    let size = 0;
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) { no(new HttpError(413, "数据太大")); req.destroy(); return; }
      parts.push(c);
    });
    req.on("end", () => {
      try { ok(JSON.parse(Buffer.concat(parts).toString("utf8") || "{}")); } catch { no(new HttpError(400, "请求格式不对")); }
    });
    req.on("error", no);
  });
}

// 写到临时文件再改名：崩溃时要么是旧文件，要么是新文件，不会写一半
async function writeAtomic(file, text) {
  const tmp = file + "." + randomBytes(6).toString("hex") + ".tmp";
  await writeFile(tmp, text, "utf8");
  // Windows 上文件正被读取时改名会失败，稍等重试
  for (let i = 0; ; i++) {
    try {
      await rename(tmp, file);
      return;
    } catch (err) {
      if (i >= 4 || (err.code !== "EPERM" && err.code !== "EBUSY" && err.code !== "EACCES")) {
        await rm(tmp, { force: true });
        throw err;
      }
      await new Promise((ok) => setTimeout(ok, 30 * (i + 1)));
    }
  }
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // 浏览器的同源 GET 不一定带，令牌才是真正的门槛
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

export function createAccounts({ dir, now = Date.now }) {
  const fails = new Map(), registers = new Map(), queues = new Map(), hashWait = [];
  let hashing = 0;
  const dummySalt = randomBytes(16);
  const file = (key) => path.join(dir, key + ".json");
  const savesFile = (key) => path.join(dir, key + ".saves.json");

  async function hash(password, salt) {
    if (hashing >= HASH_SLOTS) {
      if (hashWait.length >= HASH_QUEUE) throw new HttpError(503, "服务器忙，稍后再试");
      await new Promise((ok) => hashWait.push(ok));
    }
    hashing++;
    try { return await derive(password, salt); } finally {
      hashing--;
      const next = hashWait.shift();
      if (next) next();
    }
  }

  async function load(key) {
    try { return JSON.parse(await readFile(file(key), "utf8")); } catch (err) {
      if (err.code === "ENOENT") return null;
      throw err;
    }
  }

  const store = (user) => writeAtomic(file(user.key), JSON.stringify(user));

  // 存档和账号分文件：校验令牌只读几 KB，不用解析存档
  async function loadSaves(key) {
    try { return JSON.parse(await readFile(savesFile(key), "utf8")); } catch (err) {
      if (err.code === "ENOENT") return { data: null, history: [] };
      throw err;
    }
  }

  // 最近 5 版全留，更早的每天留一份。连续刷写也冲不掉几天前的存档
  function trim(history) {
    const recent = history.slice(0, HISTORY), days = new Set(recent.map((h) => Math.floor(h.at / 86400000))), older = [];
    for (const h of history.slice(HISTORY)) {
      const d = Math.floor(h.at / 86400000);
      if (!days.has(d) && older.length < DAILY_KEEP) { days.add(d); older.push(h); }
    }
    return recent.concat(older);
  }

  // 同一账号的读改写排队，两台设备同时上传不能互相盖掉
  function locked(key, fn) {
    const run = (queues.get(key) || Promise.resolve()).catch(() => {}).then(fn);
    queues.set(key, run);
    run.finally(() => { if (queues.get(key) === run) queues.delete(key); }).catch(() => {});
    return run;
  }

  function prune(map) {
    if (map.size < 10000) return;
    const t = now();
    for (const [k, v] of map) if (v.until <= t) map.delete(k);
  }

  function checkLock(id) {
    const f = fails.get(id);
    if (f && f.until > now() && f.n >= FAIL_LIMIT) throw new HttpError(429, "试太多次了，一分钟后再来");
  }

  function noteFail(id) {
    const t = now(), f = fails.get(id);
    const n = f && f.until > t ? f.n + 1 : 1;
    fails.set(id, { n, until: t + FAIL_LOCK_MS });
    prune(fails);
  }

  function issue(user) {
    const token = user.key + "." + randomBytes(32).toString("hex");
    const t = now();
    user.sessions = user.sessions.filter((s) => s.exp > t).slice(-(MAX_SESSIONS - 1));
    user.sessions.push({ h: sha256(token), exp: t + SESSION_MS });
    return token;
  }

  async function authed(req) {
    const m = /^Bearer ([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(req.headers.authorization || "");
    if (!m) throw new HttpError(401, "请先登录");
    const user = await load(m[1]), h = Buffer.from(sha256(m[1] + "." + m[2]));
    const hit = user && user.sessions.find((s) => s.exp > now() && timingSafeEqual(Buffer.from(s.h), h));
    if (!hit) throw new HttpError(401, "请先登录");
    return { key: m[1], hash: hit.h };
  }

  async function register(req) {
    const { name, password } = await readBody(req);
    const ip = req.socket.remoteAddress, t = now(), r = registers.get(ip);
    if (r && r.until > t && r.n >= REGISTER_LIMIT) throw new HttpError(429, "注册太频繁了，晚点再来");
    if (!validName(name)) throw new HttpError(400, "用户名要 2 到 16 个字，只能用文字、数字、下划线和短横线");
    if (!validPassword(password)) throw new HttpError(400, "密码要 6 到 128 位");
    registers.set(ip, r && r.until > t ? { n: r.n + 1, until: r.until } : { n: 1, until: t + REGISTER_WINDOW_MS });
    prune(registers);
    const key = nameKey(name), salt = randomBytes(16), derived = await hash(password, salt);
    return locked(key, async () => {
      if (await load(key)) throw new HttpError(409, "这个用户名已经有人用了");
      const user = { key, name, salt: salt.toString("hex"), hash: derived.toString("hex"), sessions: [], rev: 0, updatedAt: 0 };
      const token = issue(user);
      await store(user);
      return { status: 201, body: { name, token, rev: 0 } };
    });
  }

  async function login(req) {
    const { name, password } = await readBody(req);
    if (typeof name !== "string" || typeof password !== "string" || password.length > 128 || name.length > 64) throw new HttpError(401, LOGIN_FAILED);
    const key = nameKey(name), id = req.socket.remoteAddress + "|" + key;
    // 先记一次失败再验密码，并发请求都要占额度，不能在 await 期间一起溜过去
    checkLock(id);
    noteFail(id);
    const user = await load(key);
    // 账号不存在也算一次哈希，响应时间不暴露用户名是否存在
    const got = await hash(password, user ? Buffer.from(user.salt, "hex") : dummySalt);
    if (!user || !timingSafeEqual(got, Buffer.from(user.hash, "hex"))) throw new HttpError(401, LOGIN_FAILED);
    fails.delete(id);
    return locked(key, async () => {
      const fresh = await load(key), token = issue(fresh);
      await store(fresh);
      return { status: 200, body: { name: fresh.name, token, rev: fresh.rev } };
    });
  }

  async function logout(req) {
    const who = await authed(req);
    return locked(who.key, async () => {
      const user = await load(who.key);
      user.sessions = user.sessions.filter((s) => s.h !== who.hash);
      await store(user);
      return { status: 200, body: { ok: true } };
    });
  }

  async function getSaves(req) {
    const who = await authed(req), user = await load(who.key), saves = await loadSaves(who.key);
    return { status: 200, body: { rev: user.rev, data: saves.data, updatedAt: user.updatedAt } };
  }

  async function putSaves(req) {
    const who = await authed(req), body = await readBody(req);
    if (!Number.isInteger(body.rev) || !validSaves(body.data)) throw new HttpError(400, "存档格式不对");
    return locked(who.key, async () => {
      const user = await load(who.key);
      if (body.rev !== user.rev) return { status: 409, body: { error: "别的设备刚更新过", rev: user.rev } };
      // 旧版本留着，覆盖错了还能从服务器文件里找回
      const saves = await loadSaves(who.key);
      if (saves.data) saves.history = trim([{ rev: user.rev, at: user.updatedAt, data: saves.data }, ...saves.history]);
      saves.data = body.data;
      await writeAtomic(savesFile(who.key), JSON.stringify(saves));
      user.rev += 1;
      user.updatedAt = now();
      await store(user);
      return { status: 200, body: { rev: user.rev, updatedAt: user.updatedAt } };
    });
  }

  const ROUTES = {
    "POST /api/register": register,
    "POST /api/login": login,
    "POST /api/logout": logout,
    "GET /api/saves": getSaves,
    "PUT /api/saves": putSaves
  };

  function reply(res, status, body) {
    if (res.headersSent || res.destroyed) return;
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    res.end(JSON.stringify(body));
  }

  return {
    async handle(req, res, url) {
      try {
        if (!sameOrigin(req)) throw new HttpError(403, "来源不对");
        const route = ROUTES[req.method + " " + url.pathname];
        if (!route) throw new HttpError(404, "没有这个接口");
        await mkdir(dir, { recursive: true });
        const out = await route(req);
        reply(res, out.status, out.body);
      } catch (err) {
        if (err instanceof HttpError) { reply(res, err.status, { error: err.message }); return; }
        // 只记错误类型，请求内容里可能有密码
        console.error("[accounts]", err.code || err.name);
        reply(res, 500, { error: "服务器出错了" });
      }
    }
  };
}
