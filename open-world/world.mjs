export const BOUNDS = { west: -65, east: 64, north: -63, south: 62 };
export const START = { x: 0, z: 31 };

export const PLACES = {
  market: { x: 3, z: 18, label: "灯市" },
  harbor: { x: -46, z: 19, label: "船坞" },
  heights: { x: 42, z: -35, label: "信标岗" },
  ledger: { x: -43, z: 31, label: "失落账本" },
  switch: { x: 34, z: 3, label: "备用灯芯" },
  cart: { x: -50, z: 9, label: "运货车" },
  unload: { x: 10, z: 26, label: "卸货点" }
};

export const BLOCKS = [
  { x: -16, z: 18, w: 13, d: 13, h: 8 }, { x: -16, z: 40, w: 14, d: 12, h: 9 },
  { x: 20, z: 19, w: 12, d: 12, h: 7 }, { x: 24, z: 44, w: 15, d: 10, h: 9 },
  { x: -38, z: 39, w: 13, d: 9, h: 7 }, { x: -50, z: 41, w: 12, d: 8, h: 6 },
  { x: -40, z: -4, w: 14, d: 10, h: 10 }, { x: -53, z: -17, w: 10, d: 11, h: 7 },
  { x: -19, z: -21, w: 13, d: 18, h: 10 }, { x: -20, z: -46, w: 17, d: 12, h: 8 },
  { x: 15, z: -18, w: 13, d: 12, h: 9 }, { x: 15, z: -44, w: 14, d: 12, h: 11 },
  { x: 51, z: -49, w: 12, d: 9, h: 10 }, { x: 49, z: -14, w: 13, d: 12, h: 8 }
];

export const JOBS = {
  ledger: { title: "灯市失物", start: "market", item: "ledger", reward: 35, ask: "去船坞找回丢失的账本。", return: "把账本交给灯市商人。", done: "摊主找回账本，整条灯市重新开张。" },
  cargo: { title: "最后一车货", start: "harbor", reward: 45, ask: "骑运货车把货送到灯市卸货点。", done: "货物送达，灯市与船坞之间开通了运输线。" },
  beacon: { title: "重燃信标", start: "heights", item: "switch", reward: 50, ask: "取回街角的备用灯芯。", return: "回信标岗点亮信标。", done: "信标恢复，靠水的旧栈桥已经开放。" }
};

export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (a, b, radius = 4.4) => distance(a, b) < radius;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function createCity(save = {}) {
  const jobs = Object.fromEntries(Object.keys(JOBS).map(id => [id, ["open", "active", "return", "done"].includes(save.jobs?.[id]) ? save.jobs[id] : "open"]));
  return {
    player: { ...START, yaw: Math.PI, speed: 0 },
    cart: { ...(jobs.cargo === "done" ? PLACES.unload : PLACES.cart), yaw: Math.PI / 2 },
    jobs, coins: Object.keys(JOBS).reduce((sum, id) => sum + (jobs[id] === "done" ? JOBS[id].reward : 0), 0),
    riding: false, tracked: null, notice: "", noticeT: 0, clock: 0,
    discovered: { market: true }
  };
}

export function canStand(city, x, z, radius = 1) {
  if (x - radius < BOUNDS.west || x + radius > BOUNDS.east || z - radius < BOUNDS.north || z + radius > BOUNDS.south) return false;
  if (city.jobs.beacon !== "done" && x < -56 && z < 2 && z > -33) return false;
  if (Math.abs(x - 41) < 2.8 + radius && Math.abs(z + 40) < 2.7 + radius) return false;
  return !BLOCKS.some(b => Math.abs(x - b.x) < b.w / 2 + radius && Math.abs(z - b.z) < b.d / 2 + radius);
}

export function step(city, input, dt, yaw) {
  dt = clamp(dt, 0, 0.05);
  city.clock += dt;
  city.noticeT = Math.max(0, city.noticeT - dt);
  const p = city.player, radius = city.riding ? 1.6 : 0.85;
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const z = (input.back ? 1 : 0) - (input.forward ? 1 : 0);
  const length = Math.hypot(x, z);
  const target = length ? (city.riding ? 17 : input.sprint ? 11 : 7) : 0;
  p.speed += (target - p.speed) * (1 - Math.exp(-dt * (length ? 9 : 13)));
  if (length) {
    const dx = (x * Math.cos(yaw) + z * Math.sin(yaw)) / length;
    const dz = (z * Math.cos(yaw) - x * Math.sin(yaw)) / length;
    const heading = Math.atan2(dx, dz);
    p.yaw += Math.atan2(Math.sin(heading - p.yaw), Math.cos(heading - p.yaw)) * (1 - Math.exp(-dt * 17));
    const nx = p.x + dx * p.speed * dt, nz = p.z + dz * p.speed * dt;
    if (canStand(city, nx, p.z, radius)) p.x = nx;
    if (canStand(city, p.x, nz, radius)) p.z = nz;
    if (city.riding) Object.assign(city.cart, { x: p.x, z: p.z, yaw: p.yaw });
  }
  city.discovered[district(p)] = true;
}

export function district(p) {
  if (p.x < -28) return "harbor";
  if (p.z < -9 || p.x > 30) return "heights";
  return "market";
}

function announce(city, message) {
  city.notice = message;
  city.noticeT = 4.3;
}

export function waypoint(city, id) {
  const job = JOBS[id];
  if (!job || city.jobs[id] === "done") return null;
  if (city.jobs[id] === "open" || city.jobs[id] === "return") return PLACES[job.start];
  if (id === "cargo") return city.riding ? PLACES.unload : city.cart;
  return PLACES[job.item];
}

export function available(city) {
  const p = city.player;
  const ids = Object.keys(JOBS).filter(id => city.jobs[id] !== "done");
  const at = ids.map(id => ({ id, target: waypoint(city, id) }))
    .filter(({ id, target }) => !(id === "cargo" && city.jobs.cargo === "active" && !city.riding) && near(p, target))
    .sort((a, b) => distance(a.target, p) - distance(b.target, p))[0];
  if (!at) return null;
  const id = at.id, phase = city.jobs[id];
  const verbs = phase === "open" ? "接取" : phase === "return" ? "交付" : id === "cargo" ? "卸货" : "拾取";
  return { id, phase, text: verbs + " · " + (phase === "active" && id !== "cargo" ? PLACES[JOBS[id].item].label : JOBS[id].title) };
}

export function interact(city) {
  const action = available(city);
  if (!action) return false;
  const { id, phase } = action, job = JOBS[id];
  if (phase === "open") {
    city.jobs[id] = "active";
    city.tracked = id;
    announce(city, job.ask);
  } else if (phase === "active" && id !== "cargo") {
    city.jobs[id] = "return";
    city.tracked = id;
    announce(city, job.return);
  } else {
    city.jobs[id] = "done";
    city.coins += job.reward;
    if (city.tracked === id) city.tracked = null;
    announce(city, job.done);
  }
  return true;
}

export function toggleCart(city) {
  if (city.riding) {
    city.riding = false;
    city.player.speed = 0;
    announce(city, "已下车");
    return true;
  }
  if (!near(city.player, city.cart, 3.5)) return false;
  Object.assign(city.player, { x: city.cart.x, z: city.cart.z, speed: 0 });
  city.riding = true;
  announce(city, "已上车 · F 下车");
  return true;
}

export function saveState(city) {
  return { jobs: { ...city.jobs } };
}
