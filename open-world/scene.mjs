import * as T from "./vendor/three.module.min.js";
import { BLOCKS, PLACES } from "./world.mjs";

const mats = {
  slate: new T.MeshStandardMaterial({ color: 0x574f50, roughness: 0.87 }),
  stone: new T.MeshStandardMaterial({ color: 0x827162, roughness: 0.9 }),
  pale: new T.MeshStandardMaterial({ color: 0xa28e75, roughness: 0.84 }),
  timber: new T.MeshStandardMaterial({ color: 0x513831, roughness: 0.9 }),
  copper: new T.MeshStandardMaterial({ color: 0x406b65, roughness: 0.78 }),
  roof: new T.MeshStandardMaterial({ color: 0x754448, roughness: 0.83 }),
  cloth: new T.MeshStandardMaterial({ color: 0xad513c, roughness: 1 }),
  brass: new T.MeshStandardMaterial({ color: 0xc68a50, roughness: 0.66, metalness: 0.18 }),
  glass: new T.MeshStandardMaterial({ color: 0xe2ae75, emissive: 0xb77532, emissiveIntensity: 0.55, roughness: 0.5 }),
  dark: new T.MeshStandardMaterial({ color: 0x332d34, roughness: 0.78 })
};

function paving() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#434146";
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
    const x = col * 32 + row % 2 * 16, y = row * 32;
    const tone = Math.round(89 + Math.sin(row * 22.7 + col * 31.1) * 12);
    ctx.fillStyle = `rgb(${tone + 9},${tone + 3},${tone})`;
    ctx.fillRect(x + 1, y + 1, 30, 30);
    ctx.fillStyle = "#ffffff14";
    ctx.fillRect(x + 2, y + 1, 28, 2);
    ctx.fillStyle = "#23202826";
    ctx.fillRect(x + 1, y + 29, 30, 2);
  }
  for (let i = 0; i < 9000; i++) {
    const x = (i * 9719 % 99991) / 99991 * 256;
    const y = (i * 7211 % 76343) / 76343 * 256;
    ctx.fillStyle = i % 2 ? "#e9dac32b" : "#25232738";
    ctx.fillRect(x, y, i % 3 + 1, 1);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(23, 23);
  texture.anisotropy = 4;
  return new T.MeshStandardMaterial({ map: texture, roughness: 0.98 });
}

export function buildTown(scene) {
  const cube = new T.BoxGeometry(), groups = new Map(), movingGroups = new Map(), helper = new T.Object3D();
  function block(kind, x, y, z, w, h, d) {
    const list = groups.get(kind) || [];
    list.push([x, y, z, w, h, d]); groups.set(kind, list);
  }
  function movingBlock(parent, kind, x, y, z, w, h, d) {
    const transform = new T.Object3D();
    transform.position.set(x, y, z); transform.scale.set(w, h, d);
    if (!movingGroups.has(parent)) movingGroups.set(parent, new Map());
    const materials = movingGroups.get(parent), list = materials.get(kind) || [];
    list.push(transform); materials.set(kind, list);
    return transform;
  }
  const angled = new Map();
  function timber(kind, x, y, z, w, h, d, angle, axis = "z") {
    const list = angled.get(kind) || [];
    list.push([x, y, z, w, h, d, axis, angle]); angled.set(kind, list);
  }
  const road = new T.Mesh(new T.PlaneGeometry(135, 135), paving());
  road.rotation.x = -Math.PI / 2; road.position.set(2.5, -0.035, 0); scene.add(road);
  const water = new T.Mesh(new T.PlaneGeometry(40, 170), new T.MeshStandardMaterial({ color: 0x2e6f79, roughness: 0.36, metalness: 0.24 }));
  water.rotation.x = -Math.PI / 2; water.position.set(-84, -0.8, 0); scene.add(water);
  for (const x of [-8.65, 8.65]) for (let z = -60; z < 63; z += 1.7) {
    if (Math.abs(z - 8) > 5.5 && Math.abs(z - 27) > 7.5) block("slate", x, 0.02, z, 0.32, 0.14, 1.68);
  }
  BLOCKS.forEach((b, index) => {
    const dock = b.x < -28, high = !dock && b.z < -9;
    const kind = dock ? "slate" : high ? "stone" : index % 3 === 0 ? "pale" : "stone";
    block(kind, b.x, b.h / 2, b.z, b.w, b.h, b.d);
    block("dark", b.x, 0.25, b.z, b.w + 0.45, 0.5, b.d + 0.45);
    block("timber", b.x, b.h - 0.2, b.z, b.w + 0.62, 0.55, b.d + 0.62);
    block("timber", b.x, b.h * 0.51, b.z, b.w + 0.15, 0.2, b.d + 0.15);
    const rise = dock ? 1.9 : high ? 3.4 : 2.65;
    const half = b.w / 2 + 0.45, pitch = Math.atan2(rise, half);
    const roofLength = Math.hypot(half, rise);
    for (const side of [-1, 1]) {
      const material = dock || high ? "slate" : "roof";
      timber(material, b.x + side * half / 2, b.h + rise / 2, b.z, roofLength, 0.19, b.d + 0.92, -side * pitch);
      for (let z = -b.d / 2 - 0.26; z <= b.d / 2 + 0.3; z += dock ? 1.05 : 0.62) {
        timber(dock ? "dark" : material, b.x + side * half / 2, b.h + rise / 2 + 0.11, b.z + z, roofLength, 0.075, 0.14, -side * pitch);
      }
    }
    const gable = new T.Shape().moveTo(-b.w / 2, 0).lineTo(b.w / 2, 0).lineTo(0, rise).closePath();
    const gables = new T.Mesh(new T.ExtrudeGeometry(gable, { depth: b.d, bevelEnabled: false }), mats[kind]);
    gables.position.set(b.x, b.h - 0.035, b.z - b.d / 2); scene.add(gables);
    block("dark", b.x, b.h + rise + 0.08, b.z, 0.25, 0.22, b.d + 1.03);
    if (!dock) {
      block("slate", b.x + 1.3, b.h + rise - 0.1, b.z - 2, 0.75, 1.8, 0.7);
      block("dark", b.x + 1.3, b.h + rise + 0.8, b.z - 2, 0.9, 0.23, 0.86);
    }
    for (const side of [-1, 1]) {
      const front = b.z + side * (b.d / 2 + 0.08);
      const doorWidth = dock ? 3.1 : 1.36;
      const doorHeight = dock ? 3.15 : 2.55;
      block("dark", b.x, doorHeight / 2, front, doorWidth + 0.25, doorHeight + 0.2, 0.28);
      for (let x = -doorWidth / 2 + 0.17; x < doorWidth / 2; x += 0.28) {
        block("timber", b.x + x, doorHeight / 2, front + side * 0.16, 0.245, doorHeight, 0.14);
      }
      block("pale", b.x, doorHeight + 0.18, front + side * 0.13, doorWidth + 0.62, 0.27, 0.42);
      if (dock || high) {
        for (const edge of [-1, 1]) for (let y = 0.44; y < b.h - 0.35; y += 0.51) {
          block(y % 1 > 0.5 ? "stone" : "pale", b.x + edge * (b.w / 2 - 0.54), y, front + side * 0.17, y % 1 > 0.5 ? 1.1 : 0.67, 0.34, 0.52);
        }
      } else {
        for (const edge of [-1, 1]) {
          timber("timber", b.x + edge * b.w * 0.31, b.h * 0.51 - 1.0, front + side * 0.06, 0.16, 2.55, 0.23, -edge * 0.64);
          block("timber", b.x + edge * b.w * 0.35, b.h * 0.38, front, 0.17, b.h * 0.72, 0.25);
        }
        block("timber", b.x, b.h * 0.51, front + side * 0.46, b.w * 0.59, 0.19, 0.91);
        block("timber", b.x, b.h * 0.51 + 0.79, front + side * 0.85, b.w * 0.59, 0.11, 0.16);
        for (let x = -b.w * 0.28; x <= b.w * 0.3; x += 0.44) block("timber", b.x + x, b.h * 0.51 + 0.42, front + side * 0.85, 0.085, 0.73, 0.11);
      }
      for (const edge of [-1, 1]) block("slate", b.x + edge * (b.w / 2 - 0.24), b.h / 2, front, 0.48, b.h, 0.31);
      for (let x = -b.w / 2 + 2; x < b.w / 2 - 1; x += 2.8) {
        for (const y of [b.h * 0.64, b.h * 0.84]) {
          block("timber", b.x + x, y, front, 0.94, 1.36, 0.23);
          block(index % 3 ? "glass" : "dark", b.x + x, y, front + side * 0.12, 0.71, 1.08, 0.09);
          block("timber", b.x + x, y, front + side * 0.19, 0.055, 1.08, 0.07);
          block("timber", b.x + x, y + 0.1, front + side * 0.19, 0.71, 0.055, 0.07);
          block("pale", b.x + x, y - 0.65, front + side * 0.12, 1.08, 0.12, 0.34);
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let z = -b.d / 2 + 2; z < b.d / 2 - 1; z += 2.9) {
        block("glass", b.x + side * (b.w / 2 + 0.08), b.h * 0.66, b.z + z, 0.16, 1.15, 0.75);
      }
    }
  });
  for (const z of [-52, -38, -23, -8, 6, 19, 35, 51]) {
    for (const x of [-10, 10, -57, 39]) {
      if (BLOCKS.some(b => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2)) continue;
      block("dark", x, 1.7, z, 0.21, 3.4, 0.21);
      block("glass", x, 3.3, z, 0.66, 0.58, 0.66);
      block("copper", x, 3.61, z, 0.84, 0.13, 0.84);
    }
  }
  for (let z = -39; z < 47; z += 2) {
    block("timber", -61, -0.08, z, 5.7, 0.38, 1.86);
    if (z % 4 === -1 || z % 4 === 3) block("timber", -64.2, 0.45, z, 0.29, 2.1, 0.29);
    block("timber", -64.2, 1.16, z, 0.18, 0.19, 2.04);
  }
  const vessel = new T.Group(); vessel.position.set(-70.5, -0.5, 15); scene.add(vessel);
  const hull = new T.Shape().moveTo(0, -8.8).bezierCurveTo(2.15, -6, 2.95, -3, 2.85, 1).bezierCurveTo(2.75, 4.3, 2, 7.4, 0, 9.2)
    .bezierCurveTo(-2, 7.4, -2.75, 4.3, -2.85, 1).bezierCurveTo(-2.95, -3, -2.15, -6, 0, -8.8);
  const hullMesh = new T.Mesh(new T.ExtrudeGeometry(hull, { depth: 1.28, bevelSize: 0.29, bevelThickness: 0.24, bevelSegments: 2, curveSegments: 10 }), mats.timber);
  hullMesh.rotation.x = -Math.PI / 2; vessel.add(hullMesh);
  movingBlock(vessel, "timber", 0, 5, 1, 0.25, 7.8, 0.25);
  const rigging = new T.Group(); rigging.position.z = 1; rigging.rotation.y = 0.98; vessel.add(rigging);
  movingBlock(rigging, "timber", 0, 7.52, 0, 4.9, 0.14, 0.14);
  for (const side of [-1, 1]) {
    movingBlock(rigging, "pale", side * 1.23, 8.13, 0, 2.72, 0.045, 0.043).rotation.z = -side * 0.46;
    movingBlock(rigging, "pale", side * 2.02, 4.78, 0.065, 0.041, 5.48, 0.04).rotation.z = -side * 0.14;
  }
  const sail = new T.PlaneGeometry(4.55, 4.3, 12, 9);
  const verts = sail.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i), y = verts.getY(i);
    verts.setXYZ(i, x * (0.89 + y * 0.04), y + 0.25 * (x / 2.3) ** 2, Math.cos(x * 0.68) * (0.68 - y * 0.21));
  }
  sail.computeVertexNormals();
  const sailMesh = new T.Mesh(sail, new T.MeshStandardMaterial({ color: 0xb2a38f, roughness: 1, side: T.DoubleSide }));
  sailMesh.position.set(0, 5.34, 0.08); rigging.add(sailMesh);
  for (const side of [-1, 1]) {
    for (let z = -4; z <= 5; z += 1.5) movingBlock(vessel, "timber", side * 2, 1.9, z, 0.14, 0.8, 0.14);
    movingBlock(vessel, "pale", side * 2, 2.27, 0.56, 0.17, 0.13, 9.2);
  }
  for (let z = -25; z < 56; z += 5) {
    block("stone", 62, 1.2, z, 2.1, 2.4, 5.1);
    block("pale", 62, 2.53, z, 2.35, 0.25, 5.12);
  }
  const market = new T.Group(), crane = new T.Group(), barrier = new T.Group(), beacon = new T.Group();
  scene.add(market, crane, barrier, beacon);
  for (const [x, z] of [[-6, 17], [-6, 23], [11, 18], [9, 13]]) {
    movingBlock(market, "timber", x, 0.84, z, 2.2, 0.2, 1.5);
    for (const dx of [-1, 1]) movingBlock(market, "timber", x + dx, 1.25, z, 0.13, 2.5, 0.19);
    movingBlock(market, z % 2 ? "cloth" : "copper", x, 2.51, z, 2.55, 0.13, 2);
    movingBlock(market, "glass", x, 1.1, z, 0.43, 0.34, 0.44);
  }
  for (const s of [-1, 1]) {
    block("timber", s * 6.5, 2.7, 27, 0.32, 5.4, 0.33);
    block("pale", s * 6.5, 0.45, 27, 0.72, 0.9, 0.72);
    block("glass", s * 6.5, 4.72, 27, 0.54, 0.72, 0.52);
    block("cloth", s * 4.7, 4.33, 27, 0.83, 1.35, 0.09);
    block("brass", s * 4.7, 4.7, 27.07, 0.54, 0.12, 0.02);
  }
  block("timber", 0, 5.52, 27, 13.3, 0.24, 0.33);
  crane.position.set(-57, 0, -5);
  movingBlock(crane, "timber", 0, 3.3, 0, 0.46, 6.6, 0.64);
  movingBlock(crane, "timber", 0.9, 6.3, 0, 7, 0.45, 0.56);
  movingBlock(crane, "dark", -2.4, 5, 0, 0.1, 2.55, 0.1);
  movingBlock(crane, "timber", -2.4, 3.4, 0, 1.1, 0.9, 0.98);
  for (const z of [1, -32]) movingBlock(barrier, "timber", -60.8, 0.95, z, 6, 1.9, 0.25);
  beacon.position.set(41, 0, -40);
  function tier(kind, bottom, top, y, height) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, height, 8), mats[kind]);
    mesh.position.y = y; mesh.rotation.y = Math.PI / 8; beacon.add(mesh);
  }
  tier("slate", 2.88, 2.63, 1.27, 2.54);
  tier("pale", 2.63, 2.02, 7.53, 10.04);
  for (const y of [2.65, 5.25, 8.1, 10.92, 12.59]) {
    const radius = 2.8 - y * 0.045;
    tier(y === 12.59 ? "slate" : "stone", radius + 0.17, radius + 0.12, y, 0.22);
    if (y < 12) for (const side of [-1, 1]) {
      movingBlock(beacon, "dark", 0, y + 0.96, side * (radius * 0.905), 0.34, 1.13, 0.13);
      movingBlock(beacon, "dark", side * (radius * 0.905), y + 0.96, 0, 0.13, 1.13, 0.34);
    }
  }
  tier("stone", 2.36, 3.07, 13.28, 1.14);
  tier("slate", 3.06, 3.06, 13.95, 0.27);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    movingBlock(beacon, "copper", Math.sin(angle) * 1.7, 15.1, Math.cos(angle) * 1.7, 0.14, 2.45, 0.14);
  }
  const flame = new T.Group(); beacon.add(flame);
  movingBlock(flame, "glass", 0, 15.1, 0, 0.65, 1.4, 0.65);
  tier("copper", 2.19, 0.14, 17.04, 1.72);
  tier("brass", 0.27, 0.05, 18.19, 0.63);
  const beaconLight = new T.PointLight(0xf6b27c, 39, 26);
  beaconLight.position.set(0, 15.1, 0); beacon.add(beaconLight);
  const cart = new T.Group(), wheels = [];
  scene.add(cart);
  for (let x = -0.92; x < 1.0; x += 0.26) movingBlock(cart, "timber", x, 0.78, 0, 0.235, 0.13, 2.85);
  movingBlock(cart, "dark", 0, 0.63, 0, 2.02, 0.17, 2.61);
  movingBlock(cart, "copper", 0, 1.16, 0.77, 1.2, 0.21, 0.57);
  const rim = new T.TorusGeometry(0.48, 0.065, 6, 22);
  rim.rotateY(Math.PI / 2);
  for (const sign of [-1, 1]) {
    for (const z of [-1.27, -0.33, 0.48]) movingBlock(cart, "dark", sign * 1.04, 1.04, z, 0.115, 0.62, 0.13);
    for (const y of [0.94, 1.27]) movingBlock(cart, "timber", sign * 1.04, y, -0.39, 0.11, 0.12, 1.89);
    movingBlock(cart, "timber", sign * 0.48, 0.69, 1.49, 0.14, 0.14, 0.83);
    for (const z of [-0.88, 0.88]) {
      const wheel = new T.Group(); wheel.position.set(sign * 1.13, 0.545, z);
      wheel.add(new T.Mesh(rim, mats.dark));
      for (let i = 0; i < 4; i++) movingBlock(wheel, "timber", 0, 0, 0, 0.094, 0.94, 0.078).rotation.x = i * Math.PI / 4;
      movingBlock(wheel, "brass", sign * 0.03, 0, 0, 0.21, 0.18, 0.19);
      cart.add(wheel); wheels.push(wheel);
    }
  }
  const crate = new T.Group(); crate.position.set(0, 1.13, -0.63); cart.add(crate);
  movingBlock(crate, "pale", 0, 0, 0, 1.29, 0.61, 1.08);
  for (const x of [-0.43, 0.43]) {
    movingBlock(crate, "timber", x, 0.32, 0, 0.12, 0.07, 1.14);
    for (const z of [-0.55, 0.55]) movingBlock(crate, "timber", x, 0, z, 0.12, 0.65, 0.053);
  }
  for (const [x, z] of [[-48, 28], [-44, 30], [-51, 21], [-47, -12], [34, 4], [30, 7]]) {
    block("timber", x, 0.55, z, 1.55, 1.1, 1.28);
    for (const side of [-1, 1]) {
      block("pale", x, 0.55 + side * 0.38, z, 1.62, 0.1, 1.35);
      for (const edge of [-1, 1]) block("pale", x + side * 0.57, 0.55, z + edge * 0.64, 0.11, 1.1, 0.05);
    }
  }
  for (const [kind, list] of groups) {
    const mesh = new T.InstancedMesh(cube, mats[kind], list.length);
    list.forEach(([x, y, z, w, h, d], i) => {
      helper.position.set(x, y, z); helper.scale.set(w, h, d); helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    scene.add(mesh);
  }
  for (const [kind, list] of angled) {
    const mesh = new T.InstancedMesh(cube, mats[kind], list.length);
    list.forEach(([x, y, z, w, h, d, axis, angle], i) => {
      helper.position.set(x, y, z); helper.scale.set(w, h, d); helper.rotation.set(0, 0, 0); helper.rotation[axis] = angle;
      helper.updateMatrix(); mesh.setMatrixAt(i, helper.matrix);
    });
    scene.add(mesh);
  }
  for (const [parent, materials] of movingGroups) for (const [kind, list] of materials) {
    const mesh = new T.InstancedMesh(cube, mats[kind], list.length);
    list.forEach((transform, i) => {
      transform.updateMatrix(); mesh.setMatrixAt(i, transform.matrix);
    });
    parent.add(mesh);
  }
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x28263a, transparent: true, opacity: 0.38, depthWrite: false }), BLOCKS.length);
  BLOCKS.forEach((b, i) => {
    helper.position.set(b.x + 3, 0.03, b.z - 2.5); helper.rotation.x = -Math.PI / 2;
    helper.scale.set(b.w + 6, b.d + 5, 1); helper.updateMatrix();
    shadows.setMatrixAt(i, helper.matrix);
  });
  scene.add(shadows);
  const markers = {};
  for (const [id, p] of Object.entries(PLACES)) {
    const light = new T.Mesh(new T.OctahedronGeometry(0.36), new T.MeshBasicMaterial({ color: ["ledger", "switch"].includes(id) ? 0x83e4d2 : 0xffc47a }));
    light.position.set(p.x, 2.45, p.z); scene.add(light); markers[id] = light;
  }
  return { cart, wheels, markers, market, crane, barrier, flame, beaconLight, crate };
}
