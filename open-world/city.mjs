import * as T from "./vendor/three.module.min.js";
import { GLTFLoader } from "./vendor/GLTFLoader.js";
import { createHumanoidRig } from "./vendor/HumanoidRigController.js";
import { craftCharacter } from "./characters.mjs";
import { BOUNDS, BLOCKS, JOBS, PLACES, createCity, canStand, district, distance, step, waypoint, available, interact, toggleCart, saveState } from "./world.mjs";
import { cityChecks } from "./verify.mjs";
import { buildTown } from "./scene.mjs";

const $ = (id) => document.getElementById(id);
const key = "emberfall.greyharbor.v1";
let saved;
try { saved = JSON.parse(localStorage.getItem(key)); } catch { saved = null; }
const city = createCity(saved || {});
const view = $("world");
const scene = new T.Scene();
scene.background = new T.Color(0x8193a5);
scene.fog = new T.FogExp2(0x8193a5, 0.0115);
let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
} catch {
  $("notice").textContent = "当前浏览器无法启动 WebGL。";
  throw new Error("WebGL renderer unavailable");
}
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
view.appendChild(renderer.domElement);
const camera = new T.PerspectiveCamera(58, 1, 0.2, 220);
const cameraTarget = new T.Vector3();
const sky = new T.HemisphereLight(0xcbd5ff, 0x665864, 1.8);
const sun = new T.DirectionalLight(0xffc395, 2.0); sun.position.set(-35, 44, 28);
scene.add(sky, sun);
const town = buildTown(scene);
const loader = new GLTFLoader();
let playerRig, crowd = [], shadows = [], yaw = 0, cameraYaw = 0, zoom = 7.1, phase = "loading";
let audio, nextChime = 0;
const keys = new Set(), menu = $("map-panel"), jobs = $("jobs");
const panels = new Map();
const labels = { open: "可接取", active: "进行中", return: "待交付", done: "完成" };

function sound(frequency, length, volume, when) {
  if (!audio || audio.state !== "running") return;
  const at = when ?? audio.currentTime;
  const oscillator = audio.createOscillator(), gain = audio.createGain();
  oscillator.type = "sine"; oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(at); oscillator.stop(at + length);
}

function awaken() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch { /* 仍可静音游玩。 */ }
}

function persist() {
  try { localStorage.setItem(key, JSON.stringify(saveState(city))); } catch { /* 隔离预览可在当前会话游玩。 */ }
}

function use() {
  if (phase !== "explore" || !menu.hidden) return;
  if (interact(city)) {
    persist(); sound(392, 0.3, 0.055);
    sound(523, 0.45, 0.04, audio ? audio.currentTime + 0.12 : 0);
  }
}

function cartAction() {
  if (phase === "explore" && menu.hidden && toggleCart(city)) sound(161, 0.18, 0.04);
}

function toggleMap() {
  menu.hidden = !menu.hidden;
  keys.clear();
  if (!menu.hidden) paintMap($("large-map"));
}

for (const [id, job] of Object.entries(JOBS)) {
  const b = document.createElement("button"), title = document.createElement("span"), status = document.createElement("span");
  b.type = "button"; title.textContent = job.title; b.append(title, status); jobs.appendChild(b);
  b.onclick = () => { city.tracked = city.tracked === id ? null : id; };
  panels.set(id, { button: b, status });
}

$("interact").onclick = () => { awaken(); if (available(city)) use(); else cartAction(); };
$("close-map").onclick = toggleMap;
const accepted = new Set(["KeyW","KeyA","KeyS","KeyD","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","ShiftLeft","ShiftRight","KeyE","KeyF","KeyM","Escape","KeyQ","KeyX"]);
addEventListener("keydown", (event) => {
  if (!accepted.has(event.code)) return;
  event.preventDefault();
  awaken(); keys.add(event.code);
  if (event.repeat) return;
  if (event.code === "KeyE") use();
  if (event.code === "KeyF") cartAction();
  if (event.code === "KeyM" || (event.code === "Escape" && !menu.hidden)) toggleMap();
});
addEventListener("keyup", event => keys.delete(event.code));
addEventListener("blur", () => keys.clear());
document.addEventListener("visibilitychange", () => { if (document.hidden) keys.clear(); });
view.addEventListener("pointerdown", event => { awaken(); view.setPointerCapture(event.pointerId); });
view.addEventListener("pointermove", event => {
  if (view.hasPointerCapture(event.pointerId)) yaw -= event.movementX * 0.006;
});
view.addEventListener("wheel", event => { zoom = T.MathUtils.clamp(zoom + event.deltaY * 0.007, 5.8, 14); }, { passive: true });

function resize() {
  camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
addEventListener("resize", resize);
resize();

function paintMap(canvas) {
  const ctx = canvas.getContext("2d"), w = canvas.width, h = canvas.height;
  const mapX = x => ((x - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * (w - 22) + 11;
  const mapZ = z => ((z - BOUNDS.north) / (BOUNDS.south - BOUNDS.north)) * (h - 22) + 11;
  ctx.fillStyle = "#253031"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#24545c"; ctx.fillRect(0, 0, mapX(-62), h);
  ctx.strokeStyle = "#aa8c62"; ctx.strokeRect(9.5, 9.5, w - 19, h - 19);
  ctx.strokeStyle = "#635c56"; ctx.lineWidth = Math.max(2, w / 55);
  for (const [a,b] of [[[-60,8],[60,8]], [[-60,27],[60,27]], [[0,-60],[0,59]], [[42,-60],[42,34]], [[-60,-34],[60,-34]]]) {
    ctx.beginPath(); ctx.moveTo(mapX(a[0]),mapZ(a[1])); ctx.lineTo(mapX(b[0]),mapZ(b[1])); ctx.stroke();
  }
  ctx.fillStyle = "#9d8572";
  for (const b of BLOCKS) ctx.fillRect(mapX(b.x-b.w/2), mapZ(b.z-b.d/2), mapX(b.w)-mapX(0), mapZ(b.d)-mapZ(0));
  for (const [id, p] of Object.entries({market:PLACES.market,harbor:PLACES.harbor,heights:PLACES.heights})) {
    const task = Object.keys(JOBS).find(job => JOBS[job].start === id);
    ctx.fillStyle = city.jobs[task] === "done" ? "#a7d2aa" : "#f7c783";
    ctx.font = (w > 300 ? "bold 16px" : "11px") + " system-ui";
    ctx.fillText(p.label, mapX(p.x) - 12, mapZ(p.z) - 8);
  }
  if (city.tracked) {
    const p = waypoint(city, city.tracked);
    if (p) {
      ctx.strokeStyle = "#f9d291"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(mapX(city.player.x),mapZ(city.player.z)); ctx.lineTo(mapX(p.x),mapZ(p.z)); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.fillStyle = "#81e3d6"; ctx.beginPath(); ctx.arc(mapX(city.player.x),mapZ(city.player.z),w > 300 ? 5 : 3.5,0,Math.PI*2); ctx.fill();
}

function paintUI() {
  $("district-name").textContent = PLACES[district(city.player)].label + (city.riding ? " · 运货车" : "");
  $("notice").textContent = phase === "loading" ? "正在进入灰港…" : phase === "failed" ? "角色资源未能加载。" : city.noticeT > 0 ? city.notice : "";
  $("coins").textContent = city.coins + " 港币";
  const action = available(city), button = $("interact");
  const cartNear = city.riding || distance(city.player, city.cart) < 3.5;
  button.hidden = phase !== "explore" || !menu.hidden || (!action && !cartNear);
  if (!button.hidden) button.textContent = action ? "E " + action.text : city.riding ? "F 下车" : "F 上车";
  for (const [id,p] of panels) {
    p.button.disabled = city.jobs[id] === "done";
    p.button.setAttribute("aria-pressed", String(city.tracked === id));
    p.status.textContent = labels[city.jobs[id]];
  }
  paintMap($("minimap"));
  if (!menu.hidden) paintMap($("large-map"));
}

const desired = new T.Vector3(), focus = new T.Vector3();
function contactShadows(count) {
  const stamp = document.createElement("canvas");
  stamp.width = stamp.height = 48;
  const ctx = stamp.getContext("2d"), fade = ctx.createRadialGradient(24, 24, 1, 24, 24, 24);
  fade.addColorStop(0, "#24202dbf"); fade.addColorStop(1, "#24202d00");
  ctx.fillStyle = fade; ctx.fillRect(0, 0, 48, 48);
  const skin = new T.MeshBasicMaterial({ map: new T.CanvasTexture(stamp), transparent: true, depthWrite: false });
  return Array.from({length: count}, () => {
    const mesh = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), skin);
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    return mesh;
  });
}
function paintFrame(dt) {
  const p = city.player;
  if (playerRig) {
    const moving = !city.riding && p.speed > 0.8 && ["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].some(k => keys.has(k));
    const clip = moving ? p.speed > 8.8 ? "Running_A" : "Walking_A" : "Idle";
    playerRig.syncTransform(p.x, city.riding ? 0.95 : 0, p.z, p.yaw, dt, { speed01: moving ? Math.min(1, p.speed / 11) : 0 });
    playerRig.playClip(clip, { fade: 0.14 }); playerRig.update(dt);
  }
  crowd.forEach((rig, i) => {
    if (i >= 3) {
      const loop = city.clock * (i === 3 ? 0.18 : 0.21);
      const center = i === 3 ? { x: 7, z: 13 } : { x: -45, z: 23 };
      rig.syncTransform(center.x + Math.sin(loop) * 4.5, 0, center.z + Math.cos(loop) * 4, Math.atan2(Math.cos(loop) * 4.5, -Math.sin(loop) * 4), dt, { speed01: 0.32 });
      rig.playClip("Walking_A", { fade: 0.16 }); rig.update(dt);
      return;
    }
    const base = [PLACES.market, PLACES.harbor, PLACES.heights][i];
    const job = ["ledger", "cargo", "beacon"][i], roaming = city.jobs[job] === "done";
    const t = city.clock * 0.9 + i;
    rig.syncTransform(base.x + (roaming ? Math.sin(t) * 2 : 0), 0, base.z + (roaming ? Math.sin(t * 0.5) * 1.2 : 0), roaming ? Math.cos(t) > 0 ? Math.PI / 2 : -Math.PI / 2 : 0, dt, { speed01: roaming ? 0.37 : 0 });
    rig.playClip(roaming ? "Walking_A" : "Idle", { fade: 0.16 });
    rig.update(dt);
  });
  [playerRig, ...crowd].forEach((rig, i) => {
    if (!rig || !shadows[i]) return;
    shadows[i].visible = i !== 0 || !city.riding;
    shadows[i].position.set(rig.root.position.x, 0.03, rig.root.position.z);
  });
  town.cart.position.set(city.cart.x, 0, city.cart.z);
  town.cart.rotation.y = city.cart.yaw;
  if (city.riding) town.wheels.forEach(wheel => { wheel.rotation.x += p.speed * dt / 0.55; });
  town.crate.visible = city.jobs.cargo !== "done";
  town.crane.rotation.y = city.jobs.cargo === "done" ? Math.sin(city.clock * 0.7) * 0.8 : 0;
  town.market.visible = city.jobs.ledger === "done";
  town.barrier.visible = city.jobs.beacon !== "done";
  town.flame.visible = town.beaconLight.visible = city.jobs.beacon === "done";
  for (const [id, marker] of Object.entries(town.markers)) {
    const active = Object.keys(JOBS).some(job => {
      const target = waypoint(city, job);
      return target === PLACES[id] || (id === "cart" && target === city.cart);
    });
    marker.visible = active;
    if (active) {
      if (id === "cart") { marker.position.x = city.cart.x; marker.position.z = city.cart.z; }
      marker.position.y = 2.45 + Math.sin(city.clock * 2.8) * 0.24;
      marker.rotation.y += dt * 1.4;
    }
  }
  cameraYaw += Math.atan2(Math.sin(yaw-cameraYaw),Math.cos(yaw-cameraYaw)) * (1 - Math.exp(-dt * 12));
  const dx = Math.sin(cameraYaw), dz = Math.cos(cameraYaw);
  let range = zoom;
  for (let d = 1; d <= zoom; d += 0.8) {
    if (!canStand(city, p.x + dx*d, p.z + dz*d, 0.35)) { range = Math.max(2.6, d-0.6); break; }
  }
  desired.set(p.x + dx * range, 2.35 + range * 0.31 + (city.riding ? 0.7 : 0), p.z + dz * range);
  focus.set(p.x - dx * 3.5, 1.3, p.z - dz * 3.5);
  const blend = 1 - Math.exp(-dt * 10);
  camera.position.lerp(desired, blend);
  cameraTarget.lerp(focus, blend);
  camera.lookAt(cameraTarget);
  renderer.render(scene, camera);
}

let last = performance.now(), refresh = 0;
camera.position.set(city.player.x, 6, city.player.z + zoom);
cameraTarget.set(city.player.x, 1.3, city.player.z - 3.5);
function frame(now) {
  const dt = Math.min(0.05, (now-last) / 1000);
  last = now;
  if (menu.hidden && phase === "explore") {
    yaw += ((keys.has("KeyQ") ? 1 : 0) - (keys.has("KeyX") ? 1 : 0)) * dt * 1.5;
    step(city, {
      forward: keys.has("KeyW") || keys.has("ArrowUp"), back: keys.has("KeyS") || keys.has("ArrowDown"),
      left: keys.has("KeyA") || keys.has("ArrowLeft"), right: keys.has("KeyD") || keys.has("ArrowRight"),
      sprint: keys.has("ShiftLeft") || keys.has("ShiftRight")
    }, dt, yaw);
    if (audio?.state === "running" && audio.currentTime > nextChime) {
      nextChime = audio.currentTime + 3.5;
      const tones = [130.81, 164.81, 196, 146.83];
      const pitch = tones[Math.floor(city.clock / 3.5) % tones.length];
      sound(pitch, 2.7, 0.014); sound(pitch * 1.5, 1.4, 0.009, audio.currentTime + 0.35);
    }
  }
  paintFrame(dt);
  refresh -= dt;
  if (refresh < 0) { paintUI(); refresh = 0.12; }
  requestAnimationFrame(frame);
}

window.__omGame = {
  getState: () => ({ phase, selfId: "local", players: { local: { ...city.player } }, jobs: { ...city.jobs }, currency: city.coins, area: district(city.player), riding: city.riding }),
  getStats: () => ({ tick: Math.floor(city.clock * 60), kinematics: playerRig ? { hero: playerRig.getTelemetry() } : {} }),
  sendAction: ({ type }) => { if (type === "interact") use(); if (type === "cart") cartAction(); },
  runSelfTests: () => ({
    checks: [...cityChecks(), {
      name: "Six original skinned character models",
      passed: [playerRig, ...crowd].length === 6 && [playerRig, ...crowd].every(rig => rig?.root.getObjectByProperty("isSkinnedMesh", true)?.userData.authoredTriangles > 0)
    }]
  })
};

paintUI();
requestAnimationFrame(frame);
try {
  const motionSource = await loader.loadAsync("assets/Knight.glb");
  playerRig = createHumanoidRig(craftCharacter(motionSource, "traveler"), { height: 2.05, name: "灰港行者" });
  crowd = ["trader", "docker", "keeper", "resident", "docker"].map((role, i) =>
    createHumanoidRig(craftCharacter(motionSource, role), { height: i === 1 ? 2.02 : 1.92, name: "townsfolk-" + i }));
  for (const rig of [playerRig, ...crowd]) scene.add(rig.root);
  shadows = contactShadows(crowd.length + 1);
  paintFrame(1 / 60);
  phase = "explore";
  city.notice = "去灯市、船坞或信标岗都可以。靠近标记按 E 接任务。";
  city.noticeT = 4;
} catch (error) {
  console.error(error);
  phase = "failed";
}
