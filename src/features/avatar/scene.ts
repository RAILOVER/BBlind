import * as THREE from 'three';
import { AvatarMood, AvatarSpec } from './types';

const skinColors: Record<AvatarSpec['skin'], number> = {
  porcelain: 0xf6d9cf,
  peach: 0xeeb99e,
  tan: 0xc98762,
  bronze: 0x9a5b41,
  deep: 0x60392f,
};

const hairColors: Record<AvatarSpec['hairColor'], number> = {
  black: 0x25232b,
  brown: 0x674539,
  blonde: 0xe7bd68,
  ginger: 0xc86443,
  pink: 0xe276a3,
  blue: 0x5683d5,
};

const topColors: Record<AvatarSpec['topColor'], number> = {
  ink: 0x28263b,
  coral: 0xf06b68,
  magenta: 0xd73b83,
  cream: 0xf1e4d1,
  sky: 0x67b6df,
  mint: 0x64c7a9,
};

const blushColor = new THREE.Color(0xf27f8c);

function makeMaterial(color: THREE.ColorRepresentation, roughness = 0.52) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.01 });
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: THREE.Vector3Tuple,
  scale?: THREE.Vector3Tuple,
  rotation?: THREE.Vector3Tuple
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  if (rotation) mesh.rotation.set(...rotation);
  parent.add(mesh);
  return mesh;
}

function addCapsule(
  parent: THREE.Object3D,
  material: THREE.Material,
  position: THREE.Vector3Tuple,
  length: number,
  radius: number,
  rotation: THREE.Vector3Tuple = [0, 0, 0],
  scale: THREE.Vector3Tuple = [1, 1, 1]
) {
  return addMesh(
    parent,
    new THREE.CapsuleGeometry(radius, length, 8, 16),
    material,
    position,
    scale,
    rotation
  );
}

function heartShape() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.32);
  shape.bezierCurveTo(-0.12, -0.2, -0.37, 0.01, -0.29, 0.18);
  shape.bezierCurveTo(-0.21, 0.35, -0.04, 0.31, 0, 0.18);
  shape.bezierCurveTo(0.04, 0.31, 0.21, 0.35, 0.29, 0.18);
  shape.bezierCurveTo(0.37, 0.01, 0.12, -0.2, 0, -0.32);
  return shape;
}

function addHair(head: THREE.Group, style: AvatarSpec['hair'], material: THREE.Material) {
  const cap = () =>
    addMesh(
      head,
      new THREE.SphereGeometry(0.86, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56),
      material,
      [0, 0.02, -0.025],
      [1.03, 1.03, 1]
    );

  if (style === 'buzz') {
    cap();
    addMesh(head, new THREE.SphereGeometry(0.85, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.19), material, [0, 0.04, 0.03], [1.02, 1.02, 1]);
    return;
  }

  if (style === 'crop') {
    cap();
    for (const [x, y, tilt] of [
      [-0.42, 0.28, -0.38],
      [-0.14, 0.34, -0.18],
      [0.16, 0.33, 0.16],
      [0.43, 0.26, 0.42],
    ]) {
      addMesh(head, new THREE.SphereGeometry(0.24, 18, 14), material, [x, y, 0.62], [0.92, 0.78, 0.5], [0, 0, tilt]);
    }
    return;
  }

  if (style === 'bob' || style === 'long') {
    const isLong = style === 'long';
    addMesh(head, new THREE.SphereGeometry(0.82, 28, 22), material, [0, -0.12, -0.2], [1.12, isLong ? 1.72 : 1.15, 0.76]);
    cap();
    for (const side of [-1, 1]) {
      addCapsule(
        head,
        material,
        [side * 0.71, isLong ? -0.48 : -0.22, -0.02],
        isLong ? 0.78 : 0.42,
        isLong ? 0.18 : 0.2,
        [0, 0, side * -0.035],
        [0.9, 1, 0.9]
      );
    }
    if (!isLong) {
      addMesh(head, new THREE.SphereGeometry(0.35, 20, 16), material, [0, 0.24, 0.67], [1.8, 0.55, 0.55]);
    }
    return;
  }

  if (style === 'curls') {
    const curls: THREE.Vector3Tuple[] = [
      [-0.66, 0.34, 0.16],
      [-0.43, 0.63, 0.03],
      [-0.12, 0.76, -0.04],
      [0.22, 0.76, -0.04],
      [0.5, 0.58, 0.04],
      [0.7, 0.29, 0.16],
      [-0.75, -0.04, 0.06],
      [0.75, -0.04, 0.06],
    ];
    for (const [index, position] of curls.entries()) {
      addMesh(
        head,
        new THREE.SphereGeometry(index < 6 ? 0.29 : 0.24, 18, 16),
        material,
        position,
        [1, 0.92, 0.9]
      );
    }
    addMesh(head, new THREE.SphereGeometry(0.77, 28, 20), material, [0, 0.03, -0.12], [1, 1, 0.94]);
    return;
  }

  cap();
  addMesh(head, new THREE.SphereGeometry(0.34, 24, 20), material, [0.12, 0.79, -0.27], [1, 0.93, 0.9]);
  addMesh(head, new THREE.TorusGeometry(0.19, 0.045, 10, 22), makeMaterial(0xf0a1a7), [0.12, 0.66, -0.19], [1, 1, 0.72]);
}

function addEyewear(head: THREE.Group, style: AvatarSpec['eyewear']) {
  if (style === 'none') return;

  if (style === 'heart') {
    const frame = new THREE.MeshStandardMaterial({
      color: 0xe94c76,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const lens = new THREE.MeshStandardMaterial({
      color: 0xffc4d2,
      roughness: 0.3,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shape = heartShape();
    for (const side of [-1, 1]) {
      addMesh(head, new THREE.ShapeGeometry(shape), frame, [side * 0.3, 0.08, 0.79], [0.78, 0.78, 1]);
      addMesh(head, new THREE.ShapeGeometry(shape), lens, [side * 0.3, 0.08, 0.8], [0.59, 0.59, 1]);
    }
    addCapsule(head, frame, [0, 0.08, 0.8], 0.12, 0.018, [0, 0, Math.PI / 2]);
    return;
  }

  const frame = makeMaterial(style === 'visor' ? 0x443c51 : 0x312e3a, 0.28);
  const lens = new THREE.MeshStandardMaterial({
    color: style === 'shades' ? 0x38404b : 0x8cc7e7,
    roughness: 0.22,
    metalness: 0.08,
    transparent: style !== 'round',
    opacity: style === 'shades' ? 0.76 : 0.66,
    depthWrite: false,
  });

  if (style === 'round') {
    for (const side of [-1, 1]) {
      addMesh(head, new THREE.TorusGeometry(0.205, 0.027, 10, 28), frame, [side * 0.29, 0.08, 0.77]);
      addCapsule(head, frame, [side * 0.51, 0.08, 0.69], 0.23, 0.018, [0, 0.16 * side, Math.PI / 2]);
    }
    addCapsule(head, frame, [0, 0.09, 0.78], 0.12, 0.018, [0, 0, Math.PI / 2]);
    return;
  }

  if (style === 'shades') {
    addCapsule(head, frame, [0, 0.11, 0.78], 0.17, 0.025, [0, 0, Math.PI / 2]);
    for (const side of [-1, 1]) {
      addMesh(head, new THREE.SphereGeometry(0.24, 24, 20), frame, [side * 0.29, 0.04, 0.75], [1.16, 0.83, 0.28]);
      addMesh(head, new THREE.SphereGeometry(0.205, 22, 18), lens, [side * 0.29, 0.045, 0.79], [1.13, 0.82, 0.22]);
      addMesh(head, new THREE.SphereGeometry(0.026, 10, 10), makeMaterial(0xffffff, 0.2), [side * 0.29 - 0.065, 0.12, 0.85], [1, 1, 0.35]);
      addCapsule(head, frame, [side * 0.56, 0.08, 0.53], 0.22, 0.018, [0, side * 0.5, Math.PI / 2]);
    }
    return;
  }

  addMesh(
    head,
    new THREE.CylinderGeometry(0.9, 0.9, 0.29, 40, 1, true, -1.15, 2.3),
    lens,
    [0, 0.17, 0],
    [1, 1, 0.97]
  );
  addMesh(
    head,
    new THREE.CylinderGeometry(0.92, 0.92, 0.045, 40, 1, true, -1.15, 2.3),
    frame,
    [0, 0.33, 0],
    [1, 1, 0.97]
  );
}

function addHeadwear(head: THREE.Group, style: AvatarSpec['headwear'], accent: THREE.Material) {
  if (style === 'none') return;

  if (style === 'beanie') {
    const knit = makeMaterial(0x40374d);
    addMesh(head, new THREE.SphereGeometry(0.91, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.53), knit, [0, 0.1, -0.01], [1.08, 1, 1]);
    addMesh(head, new THREE.TorusGeometry(0.78, 0.09, 12, 32), accent, [0, 0.36, 0.02], [1, 0.48, 1]);
    return;
  }

  if (style === 'cap') {
    const cap = makeMaterial(0xed786e);
    addMesh(head, new THREE.SphereGeometry(0.86, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), cap, [0, 0.35, -0.03], [1.04, 0.86, 1]);
    addMesh(head, new THREE.SphereGeometry(0.49, 24, 16), cap, [0, 0.3, 0.49], [1.15, 0.24, 0.72]);
    addMesh(head, new THREE.SphereGeometry(0.085, 16, 12), accent, [0, 0.62, 0.53], [1, 0.65, 0.45]);
    return;
  }

  if (style === 'headphones') {
    const band = makeMaterial(0x4d465d, 0.32);
    addMesh(head, new THREE.TorusGeometry(0.78, 0.075, 14, 36, Math.PI), band, [0, 0.12, -0.07], [1.1, 1.08, 1]);
    for (const side of [-1, 1]) {
      addMesh(head, new THREE.CapsuleGeometry(0.2, 0.14, 10, 18), band, [side * 0.8, -0.04, 0.07], [0.82, 1, 0.7], [0, 0, Math.PI / 2]);
      addMesh(head, new THREE.SphereGeometry(0.12, 18, 14), accent, [side * 0.87, -0.04, 0.14], [0.34, 0.82, 0.78]);
    }
    return;
  }

  if (style === 'crown') {
    const gold = makeMaterial(0xf2c75c, 0.3);
    addMesh(head, new THREE.BoxGeometry(0.92, 0.16, 0.18), gold, [0, 0.79, 0.08]);
    for (const x of [-0.34, 0, 0.34]) {
      addMesh(head, new THREE.ConeGeometry(0.16, 0.38, 4), gold, [x, 1.03, 0.08], [1, 1, 0.62]);
      addMesh(head, new THREE.SphereGeometry(0.055, 14, 12), makeMaterial(0xe94c76, 0.28), [x, 1.24, 0.08]);
    }
    return;
  }

  addMesh(head, new THREE.TorusGeometry(0.57, 0.047, 12, 40), makeMaterial(0xf4c973, 0.26), [0, 1.02, 0], [1, 0.72, 0.68], [Math.PI / 2.15, 0, 0]);
}

function addTop(root: THREE.Group, spec: AvatarSpec, skinMaterial: THREE.Material) {
  const clothing = makeMaterial(topColors[spec.topColor], 0.68);
  const seam = makeMaterial(new THREE.Color(topColors[spec.topColor]).multiplyScalar(0.72), 0.7);
  const body = new THREE.Group();
  root.add(body);

  addMesh(body, new THREE.CylinderGeometry(0.53, 0.78, 1.2, 40), clothing, [0, -1.08, 0], [1, 1, 0.91]);
  for (const side of [-1, 1]) {
    addMesh(body, new THREE.SphereGeometry(0.36, 24, 20), clothing, [side * 0.47, -0.76, 0], [1.18, 0.86, 0.9]);
  }

  if (spec.top === 'hoodie') {
    addMesh(body, new THREE.TorusGeometry(0.34, 0.085, 12, 28), clothing, [0, -0.5, -0.08], [1, 0.88, 1], [Math.PI / 2.1, 0, 0]);
    addMesh(body, new THREE.BoxGeometry(0.62, 0.28, 0.055), seam, [0, -1.22, 0.48], [1, 0.7, 1]);
    for (const x of [-0.13, 0.13]) {
      addCapsule(body, makeMaterial(0xf5e4d9), [x, -0.81, 0.49], 0.24, 0.012, [0, 0, 0.02]);
    }
  } else if (spec.top === 'turtleneck') {
    addMesh(body, new THREE.CylinderGeometry(0.29, 0.33, 0.28, 32), clothing, [0, -0.47, 0], [1, 1, 0.92]);
    addMesh(body, new THREE.TorusGeometry(0.3, 0.018, 8, 28), seam, [0, -0.34, 0], [1, 0.9, 0.92], [Math.PI / 2, 0, 0]);
  } else if (spec.top === 'jacket') {
    const lining = makeMaterial(0xf0dfcf, 0.62);
    addMesh(body, new THREE.CylinderGeometry(0.15, 0.2, 0.68, 4), lining, [0, -0.9, 0.48], [1, 1, 0.25], [0, Math.PI / 4, 0]);
    for (const side of [-1, 1]) {
      addCapsule(body, seam, [side * 0.19, -0.88, 0.47], 0.52, 0.035, [0, 0, side * -0.28]);
      addMesh(body, new THREE.SphereGeometry(0.035, 12, 10), lining, [side * 0.29, -1.06, 0.51]);
    }
    addCapsule(body, seam, [0, -1.08, 0.5], 0.38, 0.014, [0, 0, 0]);
  } else if (spec.top === 'varsity') {
    const lining = makeMaterial(0xf0dfcf, 0.62);
    const sleeve = makeMaterial(0xf4edf0, 0.62);
    const rib = makeMaterial(0x4d3658, 0.62);
    for (const side of [-1, 1]) {
      addMesh(body, new THREE.SphereGeometry(0.34, 24, 20), sleeve, [side * 0.49, -0.78, 0.02], [1.18, 0.88, 0.94]);
      addMesh(body, new THREE.BoxGeometry(0.1, 0.5, 0.035), rib, [side * 0.57, -0.79, 0.43], [1, 1, 0.6]);
    }
    addMesh(body, new THREE.BoxGeometry(0.38, 0.62, 0.04), lining, [0, -0.88, 0.49], [1, 1, 0.6]);
    addCapsule(body, seam, [0, -0.9, 0.53], 0.54, 0.018);
    addMesh(body, new THREE.SphereGeometry(0.13, 20, 18), rib, [-0.25, -0.77, 0.53], [1, 1, 0.3]);
    addMesh(body, new THREE.BoxGeometry(0.025, 0.12, 0.015), lining, [-0.25, -0.77, 0.57]);
    addMesh(body, new THREE.BoxGeometry(0.09, 0.025, 0.015), lining, [-0.25, -0.72, 0.57]);
    addMesh(body, new THREE.BoxGeometry(0.09, 0.025, 0.015), lining, [-0.25, -0.77, 0.57]);
    addMesh(body, new THREE.BoxGeometry(0.09, 0.025, 0.015), lining, [-0.25, -0.82, 0.57]);
  } else {
    addMesh(body, new THREE.TorusGeometry(0.3, 0.035, 10, 26), makeMaterial(new THREE.Color(topColors[spec.topColor]).multiplyScalar(0.8)), [0, -0.5, 0], [1, 0.84, 0.86], [Math.PI / 2, 0, 0]);
  }

  addMesh(body, new THREE.CylinderGeometry(0.18, 0.2, 0.46, 24), skinMaterial, [0, -0.48, 0]);
  return body;
}

export function buildAvatarScene(spec: AvatarSpec) {
  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 30);
  camera.position.set(0, 0.06, 5.2);
  camera.lookAt(0, 0.06, 0);

  scene.add(new THREE.HemisphereLight(0xfff4ef, 0x6e5061, 1.45));
  const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.15);
  keyLight.position.set(-2.8, 3.2, 4);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xd6d9ff, 0.8);
  fillLight.position.set(3, 0.8, 2.2);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xff9ba6, 1.05);
  rimLight.position.set(-1.2, 2.5, -3);
  scene.add(rimLight);

  const rig = new THREE.Group();
  rig.position.set(0, 0.46, 0);
  scene.add(rig);

  const skinMaterial = makeMaterial(skinColors[spec.skin], 0.56);
  const hairMaterial = makeMaterial(hairColors[spec.hairColor], 0.68);
  const whiteMaterial = makeMaterial(0xfffdfa, 0.28);
  const inkMaterial = makeMaterial(0x352b34, 0.56);
  const blushMaterial = new THREE.MeshStandardMaterial({
    color: blushColor,
    roughness: 0.7,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  addTop(rig, spec, skinMaterial);

  const head = new THREE.Group();
  rig.add(head);
  addMesh(head, new THREE.SphereGeometry(0.83, 40, 36), skinMaterial, [0, 0, 0], [1.03, 1.09, 0.95]);
  for (const side of [-1, 1]) {
    addMesh(head, new THREE.SphereGeometry(0.16, 20, 18), skinMaterial, [side * 0.81, -0.04, -0.02], [0.72, 0.94, 0.72]);
    addMesh(head, new THREE.SphereGeometry(0.07, 16, 14), blushMaterial, [side * 0.86, -0.04, 0.08], [0.56, 0.76, 0.48]);
  }

  const eyes: THREE.Group[] = [];
  const lids: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.29, 0.105, 0.72);
    head.add(eye);
    addMesh(eye, new THREE.SphereGeometry(0.118, 22, 20), whiteMaterial, [0, 0, 0], [0.96, 1.18, 0.55]);
    addMesh(eye, new THREE.SphereGeometry(0.064, 18, 16), makeMaterial(0x513c37, 0.3), [0.014, -0.006, 0.061], [0.9, 1, 0.55]);
    addMesh(eye, new THREE.SphereGeometry(0.037, 16, 14), inkMaterial, [0.018, -0.008, 0.088], [0.9, 1, 0.48]);
    addMesh(eye, new THREE.SphereGeometry(0.027, 12, 10), whiteMaterial, [-0.019, 0.035, 0.112], [1, 1, 0.48]);
    const lid = addMesh(
      eye,
      new THREE.TorusGeometry(0.12, 0.024, 8, 20, Math.PI),
      hairMaterial,
      [0, 0, 0.075],
      [1.08, 0.9, 0.4],
      [0, 0, Math.PI]
    );
    lid.visible = false;
    eyes.push(eye);
    lids.push(lid);
  }

  const brows: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const brow = addCapsule(head, hairMaterial, [side * 0.29, 0.31, 0.81], 0.17, 0.032, [0, 0, -side * 0.1]);
    brows.push(brow);
  }

  addMesh(head, new THREE.SphereGeometry(0.072, 18, 16), skinMaterial, [0, -0.095, 0.82], [0.82, 0.82, 0.8]);
  addMesh(head, new THREE.SphereGeometry(0.105, 16, 14), blushMaterial, [-0.43, -0.2, 0.83], [1.5, 0.8, 0.3]);
  addMesh(head, new THREE.SphereGeometry(0.105, 16, 14), blushMaterial, [0.43, -0.2, 0.83], [1.5, 0.8, 0.3]);

  const mouth = new THREE.Group();
  mouth.position.set(0, -0.3, 0.85);
  head.add(mouth);
  const smile = addMesh(mouth, new THREE.TorusGeometry(0.19, 0.036, 10, 26, Math.PI), inkMaterial, [0, 0, 0], [1, 0.9, 1], [0, 0, Math.PI]);
  const neutral = addCapsule(mouth, inkMaterial, [0, -0.025, 0.012], 0.18, 0.022, [0, 0, Math.PI / 2]);
  const openMouth = addMesh(mouth, new THREE.SphereGeometry(0.19, 20, 18), inkMaterial, [0, -0.005, 0], [0.94, 1.22, 0.48]);
  const tongue = addMesh(mouth, new THREE.SphereGeometry(0.075, 16, 14), makeMaterial(0xe67878), [0, -0.1, 0.052], [1, 0.45, 0.35]);
  const mouthVariants = { smile, neutral, openMouth, tongue };

  addHair(head, spec.hair, hairMaterial);
  addEyewear(head, spec.eyewear);
  addHeadwear(head, spec.headwear, makeMaterial(topColors[spec.topColor]));

  function update(t: number, mood: AvatarMood, rotation = { x: 0, y: 0 }) {
    const blinkPhase = t % 4.8;
    const blinking = blinkPhase > 4.55 && blinkPhase < 4.72;
    const laugh = mood === 'laugh';
    const shock = mood === 'shock';
    const wink = mood === 'wink';
    const happy = mood === 'happy' || laugh || mood === 'love' || wink;

    rig.position.y = 0.46 + Math.sin(t * 1.7) * 0.018 + (laugh ? Math.abs(Math.sin(t * 10)) * 0.065 : 0);
    rig.scale.y = 1 + Math.sin(t * 1.7) * 0.012;
    head.rotation.x = Math.sin(t * 1.2) * 0.025 + (shock ? -0.08 : 0) + rotation.x;
    head.rotation.y = Math.sin(t * 0.82) * 0.105 + (mood === 'love' ? Math.sin(t * 4) * 0.1 : 0) + rotation.y;
    head.rotation.z = Math.sin(t * 0.64) * 0.022 + (laugh ? Math.sin(t * 10) * 0.09 : 0);

    eyes.forEach((eye, index) => {
      const closed = (wink && index === 1) || (blinking && !wink);
      eye.scale.y = shock ? 1.32 : happy ? 0.68 : 1;
      eye.visible = true;
      eye.children.forEach((child) => {
        child.visible = !closed;
      });
      lids[index].visible = closed;
    });

    brows.forEach((brow, index) => {
      brow.position.y = shock ? 0.47 : happy ? 0.29 : 0.31;
      brow.rotation.z = shock ? (index === 0 ? 0.2 : -0.2) : index === 0 ? 0.1 : -0.1;
    });

    const showOpen = laugh || shock;
    mouthVariants.smile.visible = happy && !laugh;
    mouthVariants.neutral.visible = !happy && !showOpen;
    mouthVariants.openMouth.visible = showOpen;
    mouthVariants.tongue.visible = laugh;
    mouthVariants.openMouth.scale.set(shock ? 0.95 : 0.94, shock ? 1.35 : 1.22, 0.48);
    blushMaterial.opacity = mood === 'love' ? 0.92 : 0;
    skinMaterial.color.set(skinColors[spec.skin]);
    if (mood === 'love') skinMaterial.color.lerp(new THREE.Color(0xf7a8ae), 0.32);
  }

  function dispose() {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          materials.add(material);
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    scene.clear();
  }

  update(0, 'idle');
  return { scene, camera, rig, update, dispose };
}
