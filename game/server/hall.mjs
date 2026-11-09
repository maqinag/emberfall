// 营地大厅和匹配。只管在线玩家、排队和配对；对局消息原样转发给配对的队友，这里不解释
const MAX_PLAYERS = 32, MAX_NAME = 16;
const HEROES = new Set(["vanguard", "ranger", "mage"]);
const WEAPONS = new Set(["iron_sword", "greatsword", "spear", "twin_daggers", "bow", "staff", "frost_wand"]);
const skinId = (v) => typeof v === "string" && /^[a-z0-9_]{1,64}$/.test(v) ? v : null;
const RUNS = new Set(["corridor1", "corridor2", "arena", "deep", "rush", "duel"]);
const CONTROL = new Set(["hall", "leave", "queue", "unqueue", "endmatch", "chat"]);
const MAX_TEXT = 120, MAX_IMG = 96 * 1024, EMOTES = 16, TEXT_GAP = 1000, IMG_GAP = 5000;
// 不接受 SVG：它能带脚本。限长在前，超长的不走正则
const IMG_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

function num(v) { return typeof v === "number" && Number.isFinite(v) ? v : 0; }

export function createHall(send, reject) {
  const players = new Set();
  let nextId = 1, nextTurn = 1;

  function each(fn) { for (const p of players) fn(p); }

  function counts() {
    const q = {};
    each((p) => { if (p.queue) q[p.queue] = (q[p.queue] || 0) + 1; });
    return q;
  }

  function sayQueues() {
    const q = counts();
    each((p) => send(p, { t: "queues", q }));
  }

  function leaveHall(peer) {
    if (!peer.inHall) return;
    peer.inHall = false;
    each((p) => { if (p !== peer && p.inHall) send(p, { t: "gone", id: peer.id }); });
  }

  function pair(a, b) {
    a.queue = b.queue = null;
    a.mate = b; b.mate = a;
    leaveHall(a); leaveHall(b);
  }

  // 同一项挑战里排得最早的两人配对，先到的当房主
  function tryMatch(run) {
    const list = [...players].filter((p) => p.queue === run).sort((x, y) => x.turn - y.turn);
    if (list.length < 2) return;
    const [host, guest] = list;
    pair(host, guest);
    send(host, { t: "match", role: "host", run, hero: guest.hero });
    send(guest, { t: "match", role: "guest", run, hero: host.hero });
  }

  function unpair(peer) {
    const mate = peer.mate;
    if (!mate) return;
    peer.mate = null; mate.mate = null;
    send(mate, { t: "peer", on: false });
  }

  // 校验并限频。不合格返回 null，只有合格的消息才计入频率
  function clean(peer, m) {
    const now = Date.now();
    if (typeof m.img === "string") {
      if (m.img.length > MAX_IMG || !IMG_OK.test(m.img) || now - peer.imgAt < IMG_GAP) return null;
      peer.imgAt = now;
      return { img: m.img };
    }
    if (now - peer.textAt < TEXT_GAP) return null;
    if (Number.isInteger(m.emo) && m.emo >= 0 && m.emo < EMOTES) { peer.textAt = now; return { emo: m.emo }; }
    if (m.emo !== undefined) return null;
    const text = Array.from(String(m.text || "").trim()).slice(0, MAX_TEXT).join("");
    if (!text) return null;
    peer.textAt = now;
    return { text };
  }

  const on = {
    hall(peer, m) {
      if (peer.mate) return;
      peer.inHall = true;
      peer.name = String(m.name || "").slice(0, MAX_NAME);
      if (HEROES.has(m.hero)) peer.hero = m.hero;
      const out = { t: "hall", id: peer.id, name: peer.name, hero: peer.hero, ts: num(m.ts), x: num(m.x), y: num(m.y), vx: num(m.vx), vy: num(m.vy), flip: m.flip === -1 ? -1 : 1, air: !!m.air, onGround: !!m.onGround };
      out.w = WEAPONS.has(m.w) ? m.w : null;
      const look = m.appearance && typeof m.appearance === "object" ? m.appearance : {};
      out.appearance = { hero: skinId(look.hero), weapon: skinId(look.weapon) };
      each((p) => { if (p !== peer && p.inHall) send(p, out); });
    },
    leave(peer) { leaveHall(peer); },
    queue(peer, m) {
      if (peer.mate || !RUNS.has(m.run)) return;
      if (HEROES.has(m.hero)) peer.hero = m.hero;
      peer.queue = m.run;
      peer.turn = nextTurn++;
      tryMatch(m.run);
      sayQueues();
    },
    unqueue(peer) { peer.queue = null; sayQueues(); },
    endmatch(peer) { unpair(peer); },
    chat(peer, m) {
      if (!peer.mate && !peer.inHall) return;
      const body = clean(peer, m);
      if (!body) return;
      // id 和名字由服务器填，客户端发来的一律不用
      const out = { t: "chat", id: peer.id, name: peer.name, ...body };
      if (peer.mate) { send(peer.mate, out); return; }
      each((p) => { if (p !== peer && p.inHall) send(p, out); });
    }
  };

  return {
    // 满了返回 false，调用方负责断开
    join(peer) {
      if (players.size >= MAX_PLAYERS) { reject(peer); return false; }
      Object.assign(peer, { id: nextId++, name: "", hero: "vanguard", inHall: false, queue: null, turn: 0, mate: null, textAt: 0, imgAt: 0 });
      players.add(peer);
      send(peer, { t: "hello", id: peer.id });
      send(peer, { t: "queues", q: counts() });
      return true;
    },

    drop(peer) {
      if (!players.delete(peer)) return;
      leaveHall(peer);
      unpair(peer);
      if (peer.queue) { peer.queue = null; sayQueues(); }
    },

    // 外部输入：解析失败或不是对象都直接丢掉
    message(peer, text, relay) {
      let m;
      try { m = JSON.parse(text); } catch { return; }
      if (!m || typeof m !== "object") return;
      if (CONTROL.has(m.t)) { on[m.t](peer, m); return; }
      if (peer.mate) relay(peer.mate, text);
    },

    size() { return players.size; }
  };
}
