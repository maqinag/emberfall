import * as T from "./vendor/three.module.min.js";
import { mergeGeometries } from "./vendor/BufferGeometryUtils.js";
import { clone } from "./vendor/SkeletonUtils.js";

const STYLES = {
  traveler: { coat: 0x23545a, liner: 0xc39155, seam: 0x557f7d, trousers: 0x33383d, hair: 0x38292a, skin: 0xc69373, headwear: "hood" },
  trader: { coat: 0x85453f, liner: 0xc79a66, seam: 0xb46a51, trousers: 0x554444, hair: 0x3d2626, skin: 0xab7458, headwear: "wrap" },
  docker: { coat: 0x52677d, liner: 0xb59c7d, seam: 0x768b9a, trousers: 0x353c46, hair: 0x3b352d, skin: 0xbd886a, headwear: "cap" },
  keeper: { coat: 0x46415d, liner: 0xc6a75b, seam: 0x65617b, trousers: 0x343142, hair: 0x746765, skin: 0xcb9c84, headwear: "wrap" },
  resident: { coat: 0x776444, liner: 0x8a6448, seam: 0xa49165, trousers: 0x4b474b, hair: 0x4b372e, skin: 0xb9826b, headwear: "cap" }
};

const V = (...vals) => new T.Vector3(...vals);
const UP = V(0, 1, 0), DARK = 0x292c32, LEATHER = 0x583c30, BRASS = 0xc69551;
const meshMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
const boneName = (name) => name.toLowerCase().replace(/[^a-z]/g, "");
const FRAME = {
  hips: [0, 0.97, 0], spine: [0, 1.15, 0], chest: [0, 1.37, 0], head: [0, 1.58, 0.018]
};
for (const [side, sign] of [["l", 1], ["r", -1]]) {
  for (const [name, x, y, z] of [
    ["upperarm", 0.245, 1.48, 0], ["lowerarm", 0.53, 1.46, -0.018], ["wrist", 0.765, 1.455, 0], ["hand", 0.817, 1.45, 0],
    ["upperleg", 0.116, 0.98, 0], ["lowerleg", 0.116, 0.53, 0.017], ["foot", 0.119, 0.12, -0.018], ["toes", 0.119, 0.043, 0.13]
  ]) FRAME[name + side] = [x * sign, y, z];
}

function restructure(base) {
  const scene = clone(base.scene), byName = new Map(), oldMesh = [];
  let sourceBones;
  scene.traverse(node => {
    if (node.isBone) byName.set(boneName(node.name), node);
    if (node.isSkinnedMesh && !sourceBones) sourceBones = node.skeleton.bones;
    if (node.isMesh) oldMesh.push(node);
  });
  if (!sourceBones || !byName.has("hips") || !byName.has("head")) throw new Error("灰港角色骨骼不完整");
  const translations = new Map();
  const armCorrections = new Map();
  const convert = node => {
    const name = boneName(node.name), position = FRAME[name];
    if (node.isBone && position) {
      const target = node.parent.worldToLocal(V(...position));
      const offset = target.clone().sub(node.position);
      translations.set(node.name, offset);
      translations.set(name, offset);
      node.position.copy(target);
      node.updateWorldMatrix(true, false);
      if (name === "upperarml" || name === "upperarmr") {
        const axis = V(0, 0, 1).applyQuaternion(node.parent.getWorldQuaternion(new T.Quaternion()).invert());
        armCorrections.set(node.name, new T.Quaternion().setFromAxisAngle(axis, name.endsWith("l") ? -0.29 : 0.29));
      }
    }
    node.children.forEach(convert);
  };
  scene.updateWorldMatrix(true, true);
  convert(scene);
  oldMesh.forEach(mesh => mesh.removeFromParent());
  const clips = base.animations.map(original => {
    const clip = original.clone();
    for (const track of clip.tracks) {
      if (track.name.endsWith(".quaternion") && /^(Idle|Walking_A|Running_A)$/.test(clip.name)) {
        const correction = armCorrections.get(track.name.slice(0, -".quaternion".length));
        if (correction) {
          const rotation = new T.Quaternion();
          for (let i = 0; i < track.values.length; i += 4) rotation.fromArray(track.values, i).premultiply(correction).normalize().toArray(track.values, i);
        }
      }
      if (!track.name.endsWith(".position")) continue;
      const target = track.name.slice(0, -".position".length);
      const offset = translations.get(target) || translations.get(boneName(target));
      if (!offset) continue;
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] += offset.x;
        track.values[i + 1] += offset.y;
        track.values[i + 2] += offset.z;
      }
    }
    return clip;
  });
  return { scene, sourceBones, byName, clips };
}

export function craftCharacter(base, role) {
  const style = STYLES[role] || STYLES.resident;
  const { scene, sourceBones, byName, clips } = restructure(base), parts = [];

  function add(shape, groupedBone, color, center, scale = [1, 1, 1], rotation = new T.Quaternion(), blend = null) {
    let part = shape;
    if (shape.index) { part = shape.toNonIndexed(); shape.dispose(); }
    const owner = byName.get(groupedBone), joint = sourceBones.indexOf(owner);
    if (joint < 0) throw new Error("无法绑定角色部件 " + groupedBone);
    part.deleteAttribute("uv");
    part.applyMatrix4(new T.Matrix4().compose(V(...center), rotation, V(...scale)));
    const count = part.attributes.position.count;
    const rgb = new T.Color(color);
    const palette = new Float32Array(count * 3);
    const joints = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    const vertices = part.attributes.position;
    for (let i = 0; i < count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const patina = 0.97 + Math.sin(x * 53 + y * 26 + z * 84) * 0.047 + Math.sin(x * 113 + y * 113) * 0.016;
      palette[i * 3] = rgb.r * patina;
      palette[i * 3 + 1] = rgb.g * patina;
      palette[i * 3 + 2] = rgb.b * patina;
      const influence = blend?.(x, y);
      joints[i * 4] = joint;
      weights[i * 4] = 1 - (influence?.weight ?? 0);
      if (influence) {
        joints[i * 4 + 1] = influence.joint;
        weights[i * 4 + 1] = influence.weight;
      }
    }
    part.setAttribute("color", new T.BufferAttribute(palette, 3));
    part.setAttribute("skinIndex", new T.BufferAttribute(joints, 4));
    part.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
    parts.push(part);
  }

  function sphere(bone, color, x, y, z, a, b, c) {
    add(new T.SphereGeometry(1, 10, 7), bone, color, [x, y, z], [a, b, c]);
  }
  function ovalCylinder(bone, color, center, top, bottom, height, depth = 1, sides = 10) {
    add(new T.CylinderGeometry(top, bottom, height, sides), bone, color, center, [1, 1, depth]);
  }
  function box(bone, color, center, dims) {
    add(new T.BoxGeometry(1, 1, 1), bone, color, center, dims);
  }
  function span(bone, color, first, last, startRadius, endRadius, depth = 1) {
    const delta = V(...last).sub(V(...first)), midpoint = V(...first).addScaledVector(delta, 0.5);
    const rotation = new T.Quaternion().setFromUnitVectors(UP, delta.clone().normalize());
    add(new T.CylinderGeometry(endRadius, startRadius, delta.length(), 9), bone, color, midpoint.toArray(), [1, 1, depth], rotation);
  }

  const coatRings = [
    [0.79, 0.206, 0.121], [0.88, 0.195, 0.126], [0.99, 0.175, 0.132],
    [1.12, 0.154, 0.125], [1.25, 0.172, 0.136], [1.39, 0.195, 0.132],
    [1.46, 0.224, 0.121], [1.54, 0.095, 0.084]
  ];
  const longCoat = role === "traveler" || role === "keeper";
  const coat = new T.LatheGeometry(coatRings.map(([height, width]) => new T.Vector2(width, height)), 22);
  const coatVertices = coat.attributes.position;
  for (let i = 0; i < coatVertices.count; i++) {
    const [height, width, depth] = coatRings[i % coatRings.length];
    const z = coatVertices.getZ(i) * depth / width;
    const fold = 0.004 * Math.sin(i / coatRings.length * 2.7);
    const hem = i % coatRings.length < 2 && !longCoat ? (0.99 - height) * 0.64 : 0;
    coatVertices.setXYZ(i, coatVertices.getX(i), height + hem, z + fold);
  }
  coat.computeVertexNormals();
  const jointIndex = name => sourceBones.indexOf(byName.get(name));
  const hipsJoint = jointIndex("hips"), chestJoint = jointIndex("chest");
  const leftLeg = jointIndex("upperlegl"), rightLeg = jointIndex("upperlegr");
  add(coat, "spine", style.coat, [0, 0, 0], undefined, undefined, (x, y) => {
    if (y > 1.2) return { joint: chestJoint, weight: T.MathUtils.smoothstep(y, 1.2, 1.43) };
    if (y >= 0.97) return { joint: hipsJoint, weight: 1 - T.MathUtils.smoothstep(y, 0.97, 1.12) };
    return { joint: x < 0 ? rightLeg : leftLeg, weight: 0.40 + 0.4 * T.MathUtils.smoothstep(0.97 - y, 0, 0.17) };
  });

  ovalCylinder("hips", style.trousers, [0, 0.96, 0], 0.17, 0.175, 0.22, 0.66);
  ovalCylinder("chest", style.liner, [0, 1.52, 0.002], 0.096, 0.155, 0.05, 0.74);
  ovalCylinder("hips", LEATHER, [0, 1.021, 0.002], 0.173, 0.173, 0.045, 0.82);
  box("hips", BRASS, [0, 1.022, 0.137], [0.064, 0.044, 0.021]);
  for (const sign of [-1, 1]) {
    span("chest", style.liner, [sign * 0.13, 1.5, 0.092], [sign * 0.02, 1.29, 0.123], 0.022, 0.018, 0.44);
  }
  for (let i = 0; i < 4; i++) sphere(i > 1 ? "spine" : "chest", BRASS, -0.018, 1.40 - i * 0.045, 0.136, 0.01, 0.01, 0.006);
  if (role === "traveler" || role === "keeper") {
    span("chest", LEATHER, [-0.17, 1.47, -0.106], [0.13, 1.23, -0.125], 0.037, 0.033, 0.42);
    span("chest", LEATHER, [-0.17, 1.47, 0.096], [0.13, 1.23, 0.123], 0.034, 0.03, 0.4);
    box("spine", LEATHER, [0.062, 1.18, -0.18], [0.24, 0.32, 0.12]);
    box("spine", style.liner, [0.062, 1.25, -0.245], [0.24, 0.14, 0.031]);
    box("spine", BRASS, [0.062, 1.19, -0.26], [0.036, 0.039, 0.017]);
  } else {
    box("hips", LEATHER, [0.156, 0.962, 0.049], [0.103, 0.15, 0.11]);
    box("hips", style.liner, [0.16, 1.019, 0.072], [0.105, 0.044, 0.12]);
  }

  for (const [side, sign] of [["l", 1], ["r", -1]]) {
    const x = sign * 0.116;
    const from = FRAME["upperarm" + side], elbow = FRAME["lowerarm" + side], wrist = FRAME["wrist" + side];
    sphere("upperarm" + side, style.coat, ...from, 0.086, 0.095, 0.088);
    span("upperarm" + side, style.coat, from, elbow, 0.082, 0.059, 1.0);
    sphere("lowerarm" + side, style.coat, ...elbow, 0.063, 0.059, 0.061);
    span("lowerarm" + side, style.coat, elbow, wrist, 0.064, 0.046, 0.92);
    span("lowerarm" + side, style.liner, [wrist[0] - sign * 0.061, wrist[1], 0], wrist, 0.052, 0.049, 0.98);
    sphere("hand" + side, style.skin, sign * 0.818, 1.449, 0.008, 0.075, 0.036, 0.041);
    sphere("hand" + side, style.skin, sign * 0.789, 1.433, 0.039, 0.031, 0.022, 0.023);
    span("upperleg" + side, style.trousers, [x,0.98,0], [x,0.53,0.017], 0.093, 0.068, 0.89);
    sphere("lowerleg" + side, style.trousers, x, 0.53, 0.017, 0.068, 0.065, 0.068);
    span("lowerleg" + side, style.trousers, [x,0.53,0.017], [x,0.13,-0.018], 0.073, 0.052, 0.91);
    span("lowerleg" + side, LEATHER, [x,0.33,-0.001], [x,0.116,-0.019], 0.064, 0.06, 0.94);
    box("foot" + side, DARK, [x,0.029,0.062], [0.132,0.043,0.26]);
    sphere("foot" + side, LEATHER, x, 0.077, 0.043, 0.071, 0.057, 0.128);
  }

  ovalCylinder("head", style.skin, [0, 1.571, 0.012], 0.066, 0.061, 0.113, 0.91, 9);
  sphere("head", style.skin, 0, 1.704, 0.02, 0.103, 0.141, 0.097);
  sphere("head", style.skin, 0, 1.683, 0.111, 0.024, 0.042, 0.032);
  sphere("head", style.hair, 0, 1.778, -0.009, 0.105, 0.084, 0.105);
  for (const s of [-1, 1]) {
    sphere("head", style.skin, s * 0.095, 1.694, 0.016, 0.024, 0.038, 0.022);
    sphere("head", 0xe3d4bc, s * 0.039, 1.708, 0.109, 0.021, 0.009, 0.008);
    sphere("head", style.hair, s * 0.04, 1.708, 0.115, 0.007, 0.008, 0.004);
    box("head", style.hair, [s * 0.042, 1.728, 0.108], [0.037,0.009,0.009]);
  }
  box("head", 0x85534b, [0, 1.643, 0.11], [0.039, 0.007, 0.011]);
  if (style.headwear === "hood") {
    const shell = new T.SphereGeometry(1, 17, 13, Math.PI * 0.7, Math.PI * 1.6, 0.2, 2.46);
    add(shell, "head", style.coat, [0, 1.697, 0.012], [0.123, 0.174, 0.12]);
    ovalCylinder("chest", style.coat, [0, 1.537, -0.013], 0.091, 0.134, 0.083, 0.91, 13);
    for (const s of [-1, 1]) span("head", style.seam, [s * 0.095, 1.753, 0.077], [s * 0.082, 1.617, 0.055], 0.009, 0.008, 0.74);
  } else {
    ovalCylinder("head", style.coat, [0, 1.774, 0.019], 0.108, 0.119, 0.053, 0.94, 10);
    sphere("head", style.coat, 0, 1.818, 0.017, 0.104, style.headwear === "cap" ? 0.035 : 0.06, 0.1);
    if (style.headwear === "cap") box("head", style.seam, [0,1.762,0.103], [0.131,0.019,0.115]);
  }

  const geometry = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  if (!geometry) throw new Error("无法合并灰港角色网格");
  geometry.computeBoundingBox();
  const character = new T.SkinnedMesh(geometry, meshMaterial);
  character.name = "Greyharbor-" + role;
  character.frustumCulled = false;
  scene.add(character);
  scene.updateMatrixWorld(true);
  character.bind(new T.Skeleton(sourceBones));
  character.userData.authoredTriangles = geometry.attributes.position.count / 3;
  return { scene, animations: clips, model: character };
}
