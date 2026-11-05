// 账号接口测试：起真实的 lan.mjs，用临时数据目录。运行：node game/tests/accounts.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import http from "node:http";
import net from "node:net";

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "emberfall-acct-"));
const PORT = 5197, base = "http://127.0.0.1:" + PORT;
const srv = spawn(process.execPath, [join(here, "..", "server", "lan.mjs")], { env: { ...process.env, PORT: String(PORT), EMBERFALL_DATA: dir }, stdio: "pipe" });
let log = "";
srv.stdout.on("data", (d) => { log += d; });
srv.stderr.on("data", (d) => { log += d; });

let passed = 0, failed = 0;
function check(name, ok, info) {
  if (ok) passed++; else failed++;
  console.log((ok ? "ok   " : "FAIL ") + name + (ok ? "" : "  -> " + info));
}
async function api(method, p, body, token, headers) {
  const h = { ...(headers || {}) };
  if (token) h.Authorization = "Bearer " + token;
  const r = await fetch(base + p, { method, headers: h, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  let json = null;
  try { json = await r.json(); } catch { /* 非 JSON */ }
  return { status: r.status, json };
}
const save = (hero, souls) => JSON.stringify({ hero, souls });
const pack = (souls) => ({ active: save("mage", souls), slots: { vanguard: save("vanguard", 1) }, account: "{}" });

try {
  for (let i = 0; i < 40; i++) {
    try { await fetch(base + "/net/info"); break; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }

  /* 注册 */
  let r = await api("POST", "/api/register", { name: "阿苔", password: "ember-secret-1" });
  check("注册成功", r.status === 201 && r.json.token, r.status);
  const t1 = r.json.token;
  r = await api("POST", "/api/register", { name: "阿苔", password: "another-pass" });
  check("重名被拒", r.status === 409, r.status);
  r = await api("POST", "/api/register", { name: "ＡＢ", password: "secret12" });
  check("全角名能注册", r.status === 201, r.status);
  r = await api("POST", "/api/register", { name: "ab", password: "secret12" });
  check("全半角大小写算同一人", r.status === 409, r.status);
  for (const [name, password, why] of [["a", "secret12", "名字太短"], ["x".repeat(17), "secret12", "名字太长"], ["../../evil", "secret12", "路径穿越名"], ["a b", "secret12", "带空格"], ["ok名", "12345", "密码太短"], ["ok名", "x".repeat(129), "密码太长"], [null, "secret12", "空名"], ["ok名", 123456, "密码类型"]]) {
    r = await api("POST", "/api/register", { name, password });
    check("拒绝" + why, r.status === 400, r.status);
  }
  r = await api("POST", "/api/register", "不是 JSON");
  check("坏 JSON 返回 400", r.status === 400, r.status);

  /* 登录 */
  r = await api("POST", "/api/login", { name: "阿苔", password: "ember-secret-1" });
  check("登录成功", r.status === 200 && r.json.token && r.json.token !== t1, r.status);
  const t2 = r.json.token;
  const wrong = await api("POST", "/api/login", { name: "阿苔", password: "wrong-password" });
  const none = await api("POST", "/api/login", { name: "没这个人", password: "wrong-password" });
  check("错密码和无账号提示相同", wrong.status === 401 && none.status === 401 && wrong.json.error === none.json.error, wrong.json?.error);
  r = await api("POST", "/api/login", { name: { a: 1 }, password: [] });
  check("登录参数类型不对不崩", r.status === 401, r.status);
  for (let i = 0; i < 5; i++) await api("POST", "/api/login", { name: "ab", password: "bad-password" });
  r = await api("POST", "/api/login", { name: "ab", password: "secret12" });
  check("连续失败后锁定，对的密码也不行", r.status === 429, r.status);

  r = await api("POST", "/api/register", { name: "并发", password: "right-password" });
  const burst = await Promise.all(Array.from({ length: 12 }, () => api("POST", "/api/login", { name: "并发", password: "wrong-pass" })));
  check("并发爆破也受限速", burst.filter((x) => x.status === 401).length <= 5 && burst.filter((x) => x.status === 429).length >= 7, burst.map((x) => x.status).join());

  /* 令牌 */
  r = await api("GET", "/api/saves");
  check("没令牌不能读", r.status === 401, r.status);
  r = await api("GET", "/api/saves", undefined, "abc");
  check("乱写的令牌不行", r.status === 401, r.status);
  r = await api("GET", "/api/saves", undefined, t1.slice(0, 65) + "0".repeat(64));
  check("用户部分对、随机部分错也不行", r.status === 401, r.status);
  r = await api("GET", "/api/saves", undefined, "../../" + "a".repeat(58) + "." + "b".repeat(64));
  check("令牌里路径穿越不行", r.status === 401, r.status);

  /* 存档 */
  r = await api("GET", "/api/saves", undefined, t1);
  check("新账号没有存档", r.status === 200 && r.json.rev === 0 && r.json.data === null, JSON.stringify(r.json));
  r = await api("PUT", "/api/saves", { rev: 0, data: pack(100) }, t1);
  check("上传成功", r.status === 200 && r.json.rev === 1, r.status);
  r = await api("GET", "/api/saves", undefined, t2);
  check("另一台设备读到", r.json.rev === 1 && JSON.parse(r.json.data.active).souls === 100, r.status);
  r = await api("PUT", "/api/saves", { rev: 0, data: pack(1) }, t2);
  check("旧版本号被拒，不覆盖", r.status === 409 && r.json.rev === 1, r.status);
  r = await api("GET", "/api/saves", undefined, t1);
  check("被拒后数据没变", JSON.parse(r.json.data.active).souls === 100);
  const two = await Promise.all([api("PUT", "/api/saves", { rev: 1, data: pack(2) }, t1), api("PUT", "/api/saves", { rev: 1, data: pack(3) }, t2)]);
  check("同时上传只成功一个", two.filter((x) => x.status === 200).length === 1 && two.filter((x) => x.status === 409).length === 1, two.map((x) => x.status).join());
  for (const [data, why] of [[null, "空"], [{ active: "x", slots: {}, account: null }, "坏存档"], [{ active: save("hacker", 1), slots: {}, account: null }, "假英雄"], [{ active: null, slots: { vanguard: save("mage", 1) }, account: null }, "格子英雄不符"], [{ active: null, slots: { "__proto__x": "{}" }, account: null }, "未知格子"], [{ active: null, slots: {}, account: "[1]" }, "名册不是对象"]]) {
    r = await api("PUT", "/api/saves", { rev: 2, data }, t1);
    check("拒绝" + why, r.status === 400, r.status);
  }
  r = await api("PUT", "/api/saves", { rev: "2", data: pack(1) }, t1);
  check("版本号类型不对被拒", r.status === 400, r.status);
  const big = await fetch(base + "/api/saves", { method: "PUT", headers: { Authorization: "Bearer " + t1 }, body: "x".repeat(1100000) }).catch(() => ({ status: 413 }));
  check("超大请求被拒", big.status === 413, big.status);
  let rev = 2;
  for (let i = 0; i < 8; i++) { r = await api("PUT", "/api/saves", { rev, data: pack(10 + i) }, t1); rev = r.json.rev; }
  const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
  const users = files.filter((f) => !f.includes(".saves."));
  const mine = users.map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))).find((u) => u.name === "阿苔");
  const hist = JSON.parse(readFileSync(join(dir, mine.key + ".saves.json"), "utf8")).history;
  check("历史最近 5 版都在", hist.length >= 5 && hist.length <= 12, hist.length);
  check("账号文件不含存档", !("data" in mine) && readFileSync(join(dir, mine.key + ".json"), "utf8").length < 5000);
  check("没有残留临时文件", !readdirSync(dir).some((f) => f.endsWith(".tmp")));

  /* 隔离 */
  r = await api("POST", "/api/register", { name: "别人", password: "secret-other" });
  const other = r.json.token;
  r = await api("GET", "/api/saves", undefined, other);
  check("别人读不到我的存档", r.json.data === null, JSON.stringify(r.json));
  r = await api("GET", "/api/saves?user=阿苔", undefined, other);
  check("查询参数不能越权", r.json.data === null);

  /* 同源 */
  r = await api("PUT", "/api/saves", { rev, data: pack(1) }, t1, { Origin: "http://evil.example" });
  check("别的网站来源被拒", r.status === 403, r.status);
  r = await api("POST", "/api/login", { name: "阿苔", password: "ember-secret-1" }, undefined, { Origin: "null" });
  check("null 来源被拒", r.status === 403, r.status);

  /* 退出 */
  r = await api("POST", "/api/logout", {}, t2);
  check("退出成功", r.status === 200, r.status);
  r = await api("GET", "/api/saves", undefined, t2);
  check("退出后令牌失效", r.status === 401, r.status);
  r = await api("GET", "/api/saves", undefined, t1);
  check("别的设备不受影响", r.status === 200, r.status);

  /* 落盘内容 */
  const raw = readdirSync(dir).map((f) => readFileSync(join(dir, f), "utf8")).join("");
  check("明文密码不落盘", !raw.includes("ember-secret-1") && !raw.includes("secret-other"));
  check("明文令牌不落盘", !raw.includes(t1.split(".")[1]));
  check("文件名不含用户名", files.every((f) => /^[0-9a-f]{64}(\.saves)?\.json$/.test(f)), files[0]);
  check("密码和令牌不进日志", !log.includes("ember-secret-1") && !log.includes(t1), log.slice(0, 200));

  /* 服务器文件不外露 */
  for (const p of ["/server/accounts.mjs", "/SERVER/accounts.mjs", "/server./accounts.mjs", "/Server%2Faccounts.mjs", "/server%20/accounts.mjs", "/..%2f..%2fetc", "/%2e%2e/%2e%2e/package.json", "/server::$INDEX_ALLOCATION/accounts.mjs", "/tests/run.mjs", "/server%3A%3A$INDEX_ALLOCATION/accounts.mjs"]) {
    const res = await fetch(base + p);
    check("不能下载 " + p, res.status !== 200, res.status);
  }
  r = await api("DELETE", "/api/saves", undefined, t1);
  check("没有的路由返回 404", r.status === 404, r.status);
  check("游戏页面照常", (await fetch(base + "/")).status === 200);
  check("脚本照常", (await fetch(base + "/js/world/cloud.js")).status === 200);

  /* 畸形请求不能把服务器带崩 */
  await new Promise((ok) => {
    const s = net.connect(PORT, "127.0.0.1", () => s.write("GET /ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: x\r\nOrigin: foo\r\n\r\n"));
    s.on("close", ok); s.on("error", ok); setTimeout(ok, 500);
  });
  await new Promise((r) => setTimeout(r, 150));
  check("坏 Origin 的升级请求不崩", (await fetch(base + "/net/info")).status === 200);
  const rebind = await new Promise((ok) => {
    http.get({ port: PORT, host: "127.0.0.1", path: "/api/saves", headers: { Host: "evil.example:" + PORT, Authorization: "Bearer " + t1 } }, (res) => { res.resume(); ok(res.statusCode); });
  });
  check("陌生 Host 被拒（防 DNS 重绑定）", rebind === 403, rebind);
} catch (err) {
  failed++;
  console.log("FAIL 测试中断 -> " + err.stack);
} finally {
  srv.kill();
  await new Promise((r) => setTimeout(r, 200));
  rmSync(dir, { recursive: true, force: true });
  console.log("\n" + passed + " passed, " + failed + " failed");
  process.exit(failed ? 1 : 0);
}
