import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { AvatarMood, AvatarSpec, Facing, HairStyle } from './types';

type Tuple3 = readonly [number, number, number];

interface SceneRotation {
  x: number;
  y: number;
}

export interface AvatarSceneStats {
  triangles: number;
  drawCalls: number;
  maxDrawCalls: number;
}

export interface BuiltAvatarScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  rig: THREE.Group;
  update: (elapsedSeconds: number, rotation?: SceneRotation) => void;
  setTalking: (level: number) => void;
  setMood: (mood: AvatarMood) => void;
  blink: () => void;
  getStats: () => AvatarSceneStats;
  dispose: () => void;
}

class GeometryBatch {
  private readonly entries = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: Tuple3 = [0, 0, 0],
    scale: Tuple3 = [1, 1, 1],
    rotation: Tuple3 = [0, 0, 0]
  ) {
    const transform = new THREE.Matrix4().compose(
      new THREE.Vector3(position[0], position[1], position[2]),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(rotation[0], rotation[1], rotation[2])
      ),
      new THREE.Vector3(scale[0], scale[1], scale[2])
    );
    geometry.applyMatrix4(transform);
    const materialEntries = this.entries.get(material);
    if (materialEntries) materialEntries.push(geometry);
    else this.entries.set(material, [geometry]);
  }

  flush(parent: THREE.Object3D) {
    for (const [material, geometries] of this.entries) {
      const nonIndexed = geometries.map((geometry) => {
        if (!geometry.index) return geometry;
        const converted = geometry.toNonIndexed();
        geometry.dispose();
        return converted;
      });
      const merged = mergeGeometries(nonIndexed, false);
      for (const geometry of nonIndexed) geometry.dispose();
      if (!merged) throw new Error('Avatar geometry could not be merged');
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, material);
      mesh.frustumCulled = true;
      parent.add(mesh);
    }
    this.entries.clear();
  }
}

const palette: Record<string, string> = {
  porcelain: '#FBE1D8',
  light: '#F0C1A9',
  warm: '#E6A27D',
  tan: '#C98965',
  brown: '#965C44',
  deep: '#673F34',
  black: '#28252B',
  dark_brown: '#42302B',
  ginger: '#B95F3D',
  blonde: '#D4AE68',
  pink: '#D975A6',
  lilac: '#8C6CB8',
  blue: '#4775AE',
  white: '#FFFDFB',
  cream: '#F4E9D3',
  navy: '#344B69',
  sage: '#8BA78B',
  sky: '#75A9D1',
  coral: '#E77673',
  magenta: '#D94D91',
  mustard: '#D0A343',
};

function lambert(
  color: string,
  options: Partial<THREE.MeshLambertMaterialParameters> = {}
) {
  return new THREE.MeshLambertMaterial({
    color,
    flatShading: false,
    ...options,
  });
}

function addSphere(
  batch: GeometryBatch,
  material: THREE.Material,
  position: Tuple3,
  scale: Tuple3,
  segments = 14,
  rings = 10,
  rotation: Tuple3 = [0, 0, 0]
) {
  batch.add(
    new THREE.SphereGeometry(1, segments, rings),
    material,
    position,
    scale,
    rotation
  );
}

function addCapsule(
  batch: GeometryBatch,
  material: THREE.Material,
  position: Tuple3,
  radius: number,
  length: number,
  rotation: Tuple3 = [0, 0, 0],
  radialSegments = 8
) {
  batch.add(
    new THREE.CapsuleGeometry(radius, length, 3, radialSegments),
    material,
    position,
    [1, 1, 1],
    rotation
  );
}

function ellipseShape(radiusX: number, radiusY: number) {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);
  return shape;
}

function heartShape(size: number) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -size * 0.48);
  shape.bezierCurveTo(-size * 0.08, -size * 0.3, -size * 0.58, size * 0.06, -size * 0.45, size * 0.42);
  shape.bezierCurveTo(-size * 0.33, size * 0.75, -size * 0.04, size * 0.62, 0, size * 0.43);
  shape.bezierCurveTo(size * 0.04, size * 0.62, size * 0.33, size * 0.75, size * 0.45, size * 0.42);
  shape.bezierCurveTo(size * 0.58, size * 0.06, size * 0.08, -size * 0.3, 0, -size * 0.48);
  return shape;
}

function curveRibbon(
  start: [number, number],
  control: [number, number],
  end: [number, number],
  width: number,
  steps = 12
) {
  const points: [number, number][] = [];
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const inverse = 1 - t;
    points.push([
      inverse * inverse * start[0] + 2 * inverse * t * control[0] + t * t * end[0],
      inverse * inverse * start[1] + 2 * inverse * t * control[1] + t * t * end[1],
    ]);
  }
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const length = Math.hypot(dx, dy) || 1;
    const offsetX = (-dy / length) * width * 0.5;
    const offsetY = (dx / length) * width * 0.5;
    left.push([point[0] + offsetX, point[1] + offsetY]);
    right.push([point[0] - offsetX, point[1] - offsetY]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(left[0][0], left[0][1]);
  for (let index = 1; index < left.length; index += 1) shape.lineTo(left[index][0], left[index][1]);
  for (let index = right.length - 1; index >= 0; index -= 1) shape.lineTo(right[index][0], right[index][1]);
  shape.closePath();
  return shape;
}

function projectedFaceGeometry(
  shape: THREE.Shape,
  centerX: number,
  centerY: number,
  depth: number,
  radii: Tuple3 = [0.82, 0.8, 0.68]
) {
  const geometry = new THREE.ShapeGeometry(shape, 12);
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const normals = new Float32Array(position.count * 3);
  const vertices = position.array as Float32Array;
  for (let index = 0; index < position.count; index += 1) {
    const x = vertices[index * 3] + centerX;
    const y = vertices[index * 3 + 1] + centerY;
    const ellipse = Math.max(
      0.02,
      1 - (x * x) / (radii[0] * radii[0]) - (y * y) / (radii[1] * radii[1])
    );
    vertices[index * 3] = x;
    vertices[index * 3 + 1] = y;
    vertices[index * 3 + 2] = Math.sqrt(ellipse) * radii[2] + depth;
    normals[index * 3] = 0;
    normals[index * 3 + 1] = 0;
    normals[index * 3 + 2] = 1;
  }
  position.needsUpdate = true;
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function addFaceShape(
  batch: GeometryBatch,
  material: THREE.Material,
  shape: THREE.Shape,
  centerX: number,
  centerY: number,
  depth = 0.012
) {
  batch.add(projectedFaceGeometry(shape, centerX, centerY, depth), material);
}

function makeRoundedRect(width: number, height: number, radius: number) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-halfWidth + radius, -halfHeight);
  shape.lineTo(halfWidth - radius, -halfHeight);
  shape.quadraticCurveTo(halfWidth, -halfHeight, halfWidth, -halfHeight + radius);
  shape.lineTo(halfWidth, halfHeight - radius);
  shape.quadraticCurveTo(halfWidth, halfHeight, halfWidth - radius, halfHeight);
  shape.lineTo(-halfWidth + radius, halfHeight);
  shape.quadraticCurveTo(-halfWidth, halfHeight, -halfWidth, halfHeight - radius);
  shape.lineTo(-halfWidth, -halfHeight + radius);
  shape.quadraticCurveTo(-halfWidth, -halfHeight, -halfWidth + radius, -halfHeight);
  shape.closePath();
  return shape;
}

function addGlasses(
  frameBatch: GeometryBatch,
  lensBatch: GeometryBatch,
  style: AvatarSpec['glasses'],
  frameMaterial: THREE.Material,
  lensMaterial: THREE.Material
) {
  if (style === 'none') return;
  const isSquare = style === 'square';
  const isShade = style === 'sunglasses';
  const outer = isSquare ? makeRoundedRect(0.38, 0.35, 0.08) : ellipseShape(0.2, 0.18);
  const inner = isSquare ? makeRoundedRect(0.27, 0.24, 0.05) : ellipseShape(0.145, 0.125);
  outer.holes.push(inner);
  for (const side of [-1, 1]) {
    const x = side * 0.285;
    const frameGeometry = projectedFaceGeometry(outer, x, 0.015, 0.045);
    frameBatch.add(frameGeometry, frameMaterial);
    if (isShade) {
      lensBatch.add(
        projectedFaceGeometry(isSquare ? makeRoundedRect(0.27, 0.24, 0.05) : ellipseShape(0.145, 0.125), x, 0.015, 0.041),
        lensMaterial
      );
    }
  }
  const bridge = new THREE.Shape();
  bridge.moveTo(-0.09, 0.025);
  bridge.lineTo(-0.04, 0.045);
  bridge.lineTo(0.04, 0.045);
  bridge.lineTo(0.09, 0.025);
  bridge.lineTo(0.085, -0.015);
  bridge.lineTo(0.035, 0.005);
  bridge.lineTo(-0.035, 0.005);
  bridge.lineTo(-0.085, -0.015);
  bridge.closePath();
  frameBatch.add(projectedFaceGeometry(bridge, 0, 0.015, 0.05), frameMaterial);
}

function addFringe(batch: GeometryBatch, hairMaterial: THREE.Material, compression: number) {
  addSphere(batch, hairMaterial, [-0.3, 0.52 * compression, 0.43], [0.34, 0.17 * compression, 0.22], 14, 10, [0, 0, -0.08]);
  addSphere(batch, hairMaterial, [0, 0.55 * compression, 0.49], [0.33, 0.17 * compression, 0.23], 14, 10, [0, 0, 0.02]);
  addSphere(batch, hairMaterial, [0.29, 0.5 * compression, 0.43], [0.34, 0.16 * compression, 0.22], 14, 10, [0, 0, 0.1]);
}

function addHair(batch: GeometryBatch, style: HairStyle, material: THREE.Material, underHat: boolean) {
  const compression = underHat ? 0.78 : 1;
  const capY = 0.12 * compression;
  const capScaleY = 0.78 * compression;
  const cap = new THREE.SphereGeometry(1, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.43);
  batch.add(cap, material, [0, capY, -0.015], [0.8, capScaleY, 0.72]);

  if (style === 'long' || style === 'wavy_long' || style === 'bob' || style === 'ponytail' || style === 'bun' || style === 'curls' || style === 'pigtails') {
    addSphere(batch, material, [0, -0.12, -0.23], [0.79, 0.83 * compression, 0.47], 18, 14);
  }

  switch (style) {
    case 'buzz':
      break;
    case 'short':
      addSphere(batch, material, [-0.64, -0.02, 0.02], [0.2, 0.36, 0.35]);
      addSphere(batch, material, [0.64, -0.02, 0.02], [0.2, 0.36, 0.35]);
      addFringe(batch, material, compression);
      break;
    case 'bob':
      addSphere(batch, material, [-0.65, -0.4, 0.02], [0.27, 0.53, 0.31]);
      addSphere(batch, material, [0.65, -0.4, 0.02], [0.27, 0.53, 0.31]);
      addFringe(batch, material, compression);
      break;
    case 'long':
      addSphere(batch, material, [-0.64, -0.52, -0.02], [0.28, 0.88, 0.3], 18, 14);
      addSphere(batch, material, [0.64, -0.52, -0.02], [0.28, 0.88, 0.3], 18, 14);
      addFringe(batch, material, compression);
      break;
    case 'wavy_long':
      addSphere(batch, material, [-0.63, -0.52, -0.02], [0.25, 0.85, 0.3], 18, 14, [0, 0, -0.05]);
      addSphere(batch, material, [0.63, -0.52, -0.02], [0.25, 0.85, 0.3], 18, 14, [0, 0, 0.05]);
      addSphere(batch, material, [-0.7, -0.93, 0.03], [0.2, 0.23, 0.26]);
      addSphere(batch, material, [0.7, -0.93, 0.03], [0.2, 0.23, 0.26]);
      addFringe(batch, material, compression);
      break;
    case 'ponytail':
      addSphere(batch, material, [0, -0.45, -0.4], [0.2, 0.65, 0.22], 16, 12, [0, 0, -0.12]);
      addSphere(batch, material, [0.62, -0.06, -0.2], [0.15, 0.15, 0.16]);
      addSphere(batch, material, [-0.62, -0.3, 0.02], [0.2, 0.48, 0.28], 16, 12);
      addSphere(batch, material, [0.62, -0.3, 0.02], [0.2, 0.48, 0.28], 16, 12);
      addFringe(batch, material, compression);
      break;
    case 'bun':
      addSphere(batch, material, [0, 0.73 * compression, -0.24], [0.34, 0.32 * compression, 0.32]);
      addFringe(batch, material, compression);
      break;
    case 'curls':
      for (const [x, y, z, radius] of [
        [-0.58, 0.34, 0.2, 0.25],
        [-0.3, 0.55, 0.17, 0.24],
        [0.04, 0.62, 0.12, 0.24],
        [0.38, 0.5, 0.15, 0.25],
        [0.64, 0.27, 0.12, 0.23],
        [-0.65, -0.15, -0.02, 0.2],
        [0.65, -0.15, -0.02, 0.2],
      ] as const) {
        addSphere(batch, material, [x, y * compression, z], [radius, radius * 0.9 * compression, radius], 12, 9);
      }
      addFringe(batch, material, compression);
      break;
    case 'spiky':
      for (let index = 0; index < 5; index += 1) {
        const x = (index - 2) * 0.27;
        const spike = new THREE.ConeGeometry(0.19, 0.52, 10, 3);
        batch.add(spike, material, [x, 0.69 * compression, -0.02], [1, 1, 0.82], [0, 0, x * 0.32]);
      }
      addFringe(batch, material, compression);
      break;
    case 'pigtails':
      addSphere(batch, material, [-0.78, 0.06, -0.02], [0.32, 0.32, 0.31]);
      addSphere(batch, material, [0.78, 0.06, -0.02], [0.32, 0.32, 0.31]);
      addSphere(batch, material, [-0.82, -0.45, -0.08], [0.18, 0.52, 0.22], 16, 12, [0, 0, -0.12]);
      addSphere(batch, material, [0.82, -0.45, -0.08], [0.18, 0.52, 0.22], 16, 12, [0, 0, 0.12]);
      addFringe(batch, material, compression);
      break;
  }
}

function addHat(batch: GeometryBatch, style: AvatarSpec['hat'], material: THREE.Material, accent: THREE.Material) {
  switch (style) {
    case 'none':
      return;
    case 'bucket':
      batch.add(
        new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        material,
        [0, 0.6, -0.02],
        [0.88, 0.46, 0.82]
      );
      batch.add(new THREE.CylinderGeometry(0.82, 0.86, 0.1, 28), material, [0, 0.51, 0], [1.14, 1, 1.08]);
      batch.add(new THREE.TorusGeometry(0.78, 0.025, 6, 24), accent, [0, 0.455, 0], [1, 0.82, 1], [Math.PI / 2, 0, 0]);
      return;
    case 'beanie':
      batch.add(
        new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
        material,
        [0, 0.51, -0.04],
        [0.82, 0.62, 0.75]
      );
      batch.add(new THREE.TorusGeometry(0.73, 0.09, 8, 24), accent, [0, 0.28, 0], [1, 0.9, 1], [Math.PI / 2, 0, 0]);
      addSphere(batch, accent, [0, 1.02, -0.04], [0.13, 0.13, 0.13], 12, 8);
      return;
    case 'cap_front':
    case 'cap_back': {
      batch.add(
        new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
        material,
        [0, 0.48, -0.04],
        [0.78, 0.5, 0.72]
      );
      const brimZ = style === 'cap_front' ? 0.52 : -0.5;
      batch.add(
        new THREE.SphereGeometry(1, 18, 10),
        material,
        [0, 0.42, brimZ],
        [0.63, 0.07, 0.36]
      );
      return;
    }
    case 'beret':
      batch.add(new THREE.SphereGeometry(1, 24, 14), material, [0, 0.72, -0.08], [0.83, 0.2, 0.74], [0, 0, -0.12]);
      addSphere(batch, accent, [0.12, 0.91, -0.08], [0.12, 0.08, 0.12], 12, 8);
  }
}

function facingAngle(facing: Facing) {
  if (facing === 'left') return -0.38;
  if (facing === 'right') return 0.38;
  return 0;
}

export function buildAvatarScene(spec: AvatarSpec): BuiltAvatarScene {
  const scene = new THREE.Scene();
  scene.background = null;
  const camera = new THREE.PerspectiveCamera(31, 1, 0.1, 30);
  camera.position.set(0, 0.57, 7);
  camera.lookAt(0, 0.55, 0.1);

  scene.add(new THREE.HemisphereLight('#FFF2DF', '#A18B8E', 1.55));
  const keyLight = new THREE.DirectionalLight('#FFE0B9', 1.36);
  keyLight.position.set(-3.5, 5.5, 5);
  scene.add(keyLight);
  const materials = new Set<THREE.Material>();
  const createMaterial = (
    color: string,
    options: Partial<THREE.MeshLambertMaterialParameters> = {}
  ) => {
    const material = lambert(color, options);
    materials.add(material);
    return material;
  };

  const skinMaterial = createMaterial(palette[spec.skin]);
  const hairMaterial = createMaterial(palette[spec.hairColor]);
  const topMaterial = createMaterial(palette[spec.topColor]);
  const bottomMaterial = createMaterial(palette[spec.bottomColor]);
  const shoeMaterial = createMaterial('#FFFDFB');
  const soleMaterial = createMaterial('#D9D5D1');
  const accentMaterial = createMaterial(
    spec.topColor === 'white' || spec.topColor === 'cream' ? '#E6D8C6' : '#F3D7C9'
  );
  const darkMaterial = createMaterial('#29232B');
  const highlightMaterial = createMaterial('#FFFFFF');
  const blushMaterial = createMaterial('#F18792', {
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const lensMaterial = createMaterial('#382D37', {
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const heartMaterial = createMaterial('#E65383', {
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });

  const avatarRoot = new THREE.Group();
  avatarRoot.name = 'avatar_root';
  scene.add(avatarRoot);
  const bodyRig = new THREE.Group();
  bodyRig.name = 'body_rig';
  avatarRoot.add(bodyRig);
  const headPivot = new THREE.Group();
  headPivot.name = 'head_pivot';
  headPivot.position.set(0, 1.43, 0);
  avatarRoot.add(headPivot);

  const bodyBatch = new GeometryBatch();
  addCapsule(bodyBatch, skinMaterial, [0, 0.85, 0], 0.16, 0.18, [0, 0, 0]);
  addSphere(bodyBatch, topMaterial, [0, 0.32, 0], [0.48, 0.58, 0.34], 20, 14);
  addSphere(bodyBatch, topMaterial, [-0.36, 0.52, 0], [0.29, 0.24, 0.3]);
  addSphere(bodyBatch, topMaterial, [0.36, 0.52, 0], [0.29, 0.24, 0.3]);
  addSphere(bodyBatch, topMaterial, [-0.5, 0.24, 0.05], [0.18, 0.3, 0.21], 16, 12, [0, 0, -0.26]);
  addSphere(bodyBatch, topMaterial, [0.5, 0.24, 0.05], [0.18, 0.3, 0.21], 16, 12, [0, 0, 0.26]);
  addSphere(bodyBatch, skinMaterial, [-0.36, -0.01, 0.27], [0.13, 0.19, 0.14]);
  addSphere(bodyBatch, skinMaterial, [0.36, -0.01, 0.27], [0.13, 0.19, 0.14]);
  addSphere(bodyBatch, skinMaterial, [-0.105, -0.14, 0.44], [0.14, 0.095, 0.13]);
  addSphere(bodyBatch, skinMaterial, [0.105, -0.14, 0.44], [0.14, 0.095, 0.13]);
  if (spec.bottom === 'skirt') {
    bodyBatch.add(
      new THREE.CylinderGeometry(0.34, 0.5, 0.38, 22),
      bottomMaterial,
      [0, -0.25, 0.42],
      [1, 1, 0.82]
    );
    addSphere(bodyBatch, skinMaterial, [-0.22, -0.35, 0.67], [0.16, 0.15, 0.35]);
    addSphere(bodyBatch, skinMaterial, [0.22, -0.35, 0.67], [0.16, 0.15, 0.35]);
    addCapsule(bodyBatch, skinMaterial, [-0.22, -0.62, 0.86], 0.15, 0.27, [0, 0, 0], 10);
    addCapsule(bodyBatch, skinMaterial, [0.22, -0.62, 0.86], 0.15, 0.27, [0, 0, 0], 10);
  } else if (spec.bottom === 'shorts') {
    addSphere(bodyBatch, bottomMaterial, [-0.22, -0.28, 0.46], [0.22, 0.15, 0.48], 18, 12);
    addSphere(bodyBatch, bottomMaterial, [0.22, -0.28, 0.46], [0.22, 0.15, 0.48], 18, 12);
    addCapsule(bodyBatch, skinMaterial, [-0.22, -0.62, 0.86], 0.15, 0.27, [0, 0, 0], 10);
    addCapsule(bodyBatch, skinMaterial, [0.22, -0.62, 0.86], 0.15, 0.27, [0, 0, 0], 10);
  } else {
    addSphere(bodyBatch, bottomMaterial, [-0.22, -0.26, 0.46], [0.22, 0.2, 0.52], 18, 12);
    addSphere(bodyBatch, bottomMaterial, [0.22, -0.26, 0.46], [0.22, 0.2, 0.52], 18, 12);
    addCapsule(bodyBatch, bottomMaterial, [-0.22, -0.62, 0.86], 0.16, 0.27, [0, 0, 0], 10);
    addCapsule(bodyBatch, bottomMaterial, [0.22, -0.62, 0.86], 0.16, 0.27, [0, 0, 0], 10);
  }
  addSphere(bodyBatch, shoeMaterial, [-0.22, -0.91, 1.03], [0.22, 0.15, 0.3]);
  addSphere(bodyBatch, shoeMaterial, [0.22, -0.91, 1.03], [0.22, 0.15, 0.3]);
  addSphere(bodyBatch, soleMaterial, [-0.22, -1.01, 1.04], [0.22, 0.055, 0.29]);
  addSphere(bodyBatch, soleMaterial, [0.22, -1.01, 1.04], [0.22, 0.055, 0.29]);
  bodyBatch.flush(bodyRig);

  const clothingDetailBatch = new GeometryBatch();
  if (spec.top === 'hoodie') {
    addCapsule(clothingDetailBatch, accentMaterial, [0, 0.68, -0.06], 0.2, 0.16, [Math.PI / 2, 0, 0], 10);
    addCapsule(clothingDetailBatch, accentMaterial, [-0.075, 0.29, 0.315], 0.018, 0.22, [0, 0, -0.02], 6);
    addCapsule(clothingDetailBatch, accentMaterial, [0.075, 0.29, 0.315], 0.018, 0.22, [0, 0, 0.02], 6);
  } else if (spec.top === 'sweater') {
    addCapsule(clothingDetailBatch, topMaterial, [0, 0.75, 0], 0.19, 0.12, [0, 0, 0], 12);
    addCapsule(clothingDetailBatch, accentMaterial, [0, 0.7, 0.03], 0.19, 0.035, [0, 0, 0], 12);
  } else if (spec.top === 'shirt') {
    const leftCollar = new THREE.Shape();
    leftCollar.moveTo(0, 0);
    leftCollar.lineTo(-0.16, 0.18);
    leftCollar.lineTo(-0.03, 0.22);
    leftCollar.lineTo(0.035, 0.05);
    leftCollar.closePath();
    const rightCollar = new THREE.Shape();
    rightCollar.moveTo(0, 0);
    rightCollar.lineTo(0.16, 0.18);
    rightCollar.lineTo(0.03, 0.22);
    rightCollar.lineTo(-0.035, 0.05);
    rightCollar.closePath();
    clothingDetailBatch.add(new THREE.ShapeGeometry(leftCollar), accentMaterial, [-0.05, 0.55, 0.32]);
    clothingDetailBatch.add(new THREE.ShapeGeometry(rightCollar), accentMaterial, [0.05, 0.55, 0.32]);
  } else if (spec.top === 'jacket') {
    addSphere(clothingDetailBatch, createMaterial('#F4E9D3'), [0, 0.3, 0.31], [0.29, 0.38, 0.045], 18, 12);
    const lapel = new THREE.Shape();
    lapel.moveTo(0, 0);
    lapel.lineTo(0.2, 0.19);
    lapel.lineTo(0.1, 0.27);
    lapel.lineTo(-0.03, 0.11);
    lapel.closePath();
    clothingDetailBatch.add(new THREE.ShapeGeometry(lapel), accentMaterial, [-0.22, 0.43, 0.34]);
    const otherLapel = new THREE.Shape();
    otherLapel.moveTo(0, 0);
    otherLapel.lineTo(-0.2, 0.19);
    otherLapel.lineTo(-0.1, 0.27);
    otherLapel.lineTo(0.03, 0.11);
    otherLapel.closePath();
    clothingDetailBatch.add(new THREE.ShapeGeometry(otherLapel), accentMaterial, [0.22, 0.43, 0.34]);
  } else {
    addCapsule(clothingDetailBatch, accentMaterial, [0, 0.67, 0.02], 0.18, 0.035, [0, 0, 0], 12);
  }
  clothingDetailBatch.flush(bodyRig);

  const headBatch = new GeometryBatch();
  addSphere(headBatch, skinMaterial, [0, 0, 0], [0.82, 0.8, 0.68], 30, 22);
  if (spec.hairStyle === 'buzz' || spec.hairStyle === 'short' || spec.hairStyle === 'spiky') {
    addSphere(headBatch, skinMaterial, [-0.76, -0.1, -0.05], [0.14, 0.2, 0.14]);
    addSphere(headBatch, skinMaterial, [0.76, -0.1, -0.05], [0.14, 0.2, 0.14]);
  }
  headBatch.flush(headPivot);

  const hairBatch = new GeometryBatch();
  addHair(hairBatch, spec.hairStyle, hairMaterial, spec.hat !== 'none');
  hairBatch.flush(headPivot);

  const hatBatch = new GeometryBatch();
  addHat(hatBatch, spec.hat, topMaterial, accentMaterial);
  hatBatch.flush(headPivot);

  const openEyesGroup = new THREE.Group();
  const closedEyesGroup = new THREE.Group();
  const heartEyesGroup = new THREE.Group();
  const mouthSmileGroup = new THREE.Group();
  const talkingMouthGroup = new THREE.Group();
  const laughMouthGroup = new THREE.Group();
  const surprisedMouthGroup = new THREE.Group();
  const blushGroup = new THREE.Group();
  const browGroup = new THREE.Group();
  const glassesGroup = new THREE.Group();
  const lensGroup = new THREE.Group();
  for (const group of [
    openEyesGroup,
    closedEyesGroup,
    heartEyesGroup,
    mouthSmileGroup,
    talkingMouthGroup,
    laughMouthGroup,
    surprisedMouthGroup,
    blushGroup,
    browGroup,
    glassesGroup,
    lensGroup,
  ]) {
    headPivot.add(group);
  }
  openEyesGroup.position.y = 0.015;
  closedEyesGroup.position.y = 0.015;
  closedEyesGroup.visible = false;
  heartEyesGroup.visible = false;
  talkingMouthGroup.visible = false;
  laughMouthGroup.visible = false;
  surprisedMouthGroup.visible = false;

  const eyeBatch = new GeometryBatch();
  const closedEyeBatch = new GeometryBatch();
  const heartEyeBatch = new GeometryBatch();
  const mouthSmileBatch = new GeometryBatch();
  const talkingMouthBatch = new GeometryBatch();
  const laughMouthBatch = new GeometryBatch();
  const surprisedMouthBatch = new GeometryBatch();
  const blushBatch = new GeometryBatch();
  const browBatch = new GeometryBatch();
  const glassesBatch = new GeometryBatch();
  const lensBatch = new GeometryBatch();

  const eyeHeight =
    spec.eyes === 'sleepy' ? 0.15 : spec.eyes === 'round' ? 0.205 : 0.23;
  const eyeWidth = spec.eyes === 'sleepy' ? 0.16 : 0.17;
  for (const side of [-1, 1]) {
    const centerX = side * 0.285;
    addFaceShape(eyeBatch, darkMaterial, ellipseShape(eyeWidth, eyeHeight), centerX, 0.015, 0.026);
    addFaceShape(
      eyeBatch,
      highlightMaterial,
      ellipseShape(0.046, 0.055),
      centerX - 0.035,
      0.075,
      0.041
    );
    if (spec.eyes === 'sparkle') {
      addFaceShape(
        eyeBatch,
        highlightMaterial,
        ellipseShape(0.021, 0.026),
        centerX + 0.052,
        -0.005,
        0.042
      );
    }
    if (spec.eyes === 'lashes') {
      addFaceShape(
        eyeBatch,
        darkMaterial,
        curveRibbon(
          [centerX + side * 0.095, 0.11],
          [centerX + side * 0.16, 0.22],
          [centerX + side * 0.19, 0.19],
          0.035,
          6
        ),
        0,
        0,
        0.035
      );
    }
    addFaceShape(
      closedEyeBatch,
      darkMaterial,
      curveRibbon([centerX - 0.13, -0.005], [centerX, 0.105], [centerX + 0.13, -0.005], 0.034),
      0,
      0,
      0.035
    );
    addFaceShape(
      heartEyeBatch,
      heartMaterial,
      heartShape(0.27),
      centerX,
      0.005,
      0.04
    );
    addFaceShape(
      heartEyeBatch,
      highlightMaterial,
      ellipseShape(0.027, 0.032),
      centerX - 0.045,
      0.09,
      0.05
    );
    addFaceShape(
      blushBatch,
      blushMaterial,
      ellipseShape(0.14, 0.07),
      side * 0.47,
      -0.24,
      0.026
    );
    addFaceShape(
      browBatch,
      darkMaterial,
      curveRibbon(
        [centerX - 0.11, 0.28],
        [centerX, 0.34],
        [centerX + 0.11, 0.28],
        0.018,
        8
      ),
      0,
      0,
      0.018
    );
  }
  addFaceShape(
    mouthSmileBatch,
    darkMaterial,
    curveRibbon([-0.16, -0.39], [0, -0.52], [0.16, -0.39], 0.035),
    0,
    0,
    0.026
  );
  addFaceShape(
    talkingMouthBatch,
    darkMaterial,
    ellipseShape(0.105, 0.13),
    0,
    -0.43,
    0.032
  );
  addFaceShape(
    laughMouthBatch,
    darkMaterial,
    ellipseShape(0.16, 0.17),
    0,
    -0.42,
    0.034
  );
  addFaceShape(
    laughMouthBatch,
    createMaterial('#EF8690'),
    ellipseShape(0.095, 0.04),
    0,
    -0.51,
    0.045
  );
  addFaceShape(
    surprisedMouthBatch,
    darkMaterial,
    ellipseShape(0.075, 0.105),
    0,
    -0.42,
    0.034
  );

  eyeBatch.flush(openEyesGroup);
  closedEyeBatch.flush(closedEyesGroup);
  heartEyeBatch.flush(heartEyesGroup);
  mouthSmileBatch.flush(mouthSmileGroup);
  talkingMouthBatch.flush(talkingMouthGroup);
  laughMouthBatch.flush(laughMouthGroup);
  surprisedMouthBatch.flush(surprisedMouthGroup);
  blushBatch.flush(blushGroup);
  browBatch.flush(browGroup);
  addGlasses(glassesBatch, lensBatch, spec.glasses, createMaterial('#352D32'), lensMaterial);
  glassesBatch.flush(glassesGroup);
  lensBatch.flush(lensGroup);
  lensGroup.renderOrder = 2;
  glassesGroup.renderOrder = 3;
  blushGroup.renderOrder = 2;
  openEyesGroup.renderOrder = 3;
  closedEyesGroup.renderOrder = 3;
  heartEyesGroup.renderOrder = 3;
  mouthSmileGroup.renderOrder = 3;
  talkingMouthGroup.renderOrder = 3;
  laughMouthGroup.renderOrder = 3;
  surprisedMouthGroup.renderOrder = 3;

  const bodyFacing = facingAngle(spec.facing) * 0.42;
  bodyRig.rotation.y = bodyFacing;
  const faceFacing = facingAngle(spec.facing);

  let mood: AvatarMood = 'neutral';
  let talkingLevel = 0;
  let blinkStartedAt = Number.NEGATIVE_INFINITY;
  let blinkDuration = 0.12;
  let nextBlinkAt = performance.now() / 1000 + 2.7 + Math.random() * 2.3;
  let moodOpacity = 1;

  const setTalking = (level: number) => {
    talkingLevel = Math.max(0, Math.min(1, level));
  };
  const setMood = (nextMood: AvatarMood) => {
    mood = nextMood;
    if (mood === 'laugh') {
      mouthSmileGroup.visible = false;
      talkingMouthGroup.visible = false;
      laughMouthGroup.visible = true;
      surprisedMouthGroup.visible = false;
      openEyesGroup.visible = false;
      closedEyesGroup.visible = true;
      heartEyesGroup.visible = false;
      moodOpacity = 1.15;
    } else if (mood === 'love') {
      mouthSmileGroup.visible = true;
      talkingMouthGroup.visible = false;
      laughMouthGroup.visible = false;
      surprisedMouthGroup.visible = false;
      openEyesGroup.visible = false;
      closedEyesGroup.visible = false;
      heartEyesGroup.visible = true;
      moodOpacity = 1.35;
    } else if (mood === 'surprised') {
      mouthSmileGroup.visible = false;
      talkingMouthGroup.visible = false;
      laughMouthGroup.visible = false;
      surprisedMouthGroup.visible = true;
      openEyesGroup.visible = true;
      closedEyesGroup.visible = false;
      heartEyesGroup.visible = false;
      openEyesGroup.scale.set(1.08, 1.16, 1);
      moodOpacity = 0.35;
    } else {
      mouthSmileGroup.visible = talkingLevel < 0.05;
      talkingMouthGroup.visible = talkingLevel >= 0.05;
      laughMouthGroup.visible = false;
      surprisedMouthGroup.visible = false;
      openEyesGroup.visible = true;
      closedEyesGroup.visible = false;
      heartEyesGroup.visible = false;
      openEyesGroup.scale.set(1, 1, 1);
      moodOpacity = mood === 'happy' ? 1.25 : 1;
    }
  };
  const blink = () => {
    blinkStartedAt = performance.now() / 1000;
    blinkDuration = 0.12;
    nextBlinkAt = blinkStartedAt + 2.5 + Math.random() * 2.5;
  };
  setMood('neutral');

  const update = (elapsedSeconds: number, rotation?: SceneRotation) => {
    const blinkNow = performance.now() / 1000;
    if (blinkNow >= nextBlinkAt) {
      blinkStartedAt = blinkNow;
      blinkDuration = 0.12;
      nextBlinkAt = blinkNow + 2.5 + Math.random() * 2.5;
    }
    const blinkElapsed = blinkNow - blinkStartedAt;
    const blinking = blinkElapsed >= 0 && blinkElapsed < blinkDuration;
    if (mood !== 'laugh' && mood !== 'love') {
      if (blinking) {
        const progress = blinkElapsed / blinkDuration;
        const closing = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
        const fullScale = mood === 'surprised' ? 1.16 : 1;
        const eyeScale = fullScale * (1 - closing * 0.94);
        openEyesGroup.scale.set(mood === 'surprised' ? 1.08 : 1, eyeScale, 1);
        openEyesGroup.visible = closing < 0.82;
        closedEyesGroup.visible = closing >= 0.82;
      } else {
        openEyesGroup.visible = true;
        closedEyesGroup.visible = false;
        openEyesGroup.scale.set(
          mood === 'surprised' ? 1.08 : 1,
          mood === 'surprised' ? 1.16 : 1,
          1
        );
        if (blinkStartedAt !== Number.NEGATIVE_INFINITY && blinkElapsed >= blinkDuration) {
          blinkStartedAt = Number.NEGATIVE_INFINITY;
        }
      }
    }
    if (mood === 'neutral' || mood === 'happy') {
      mouthSmileGroup.visible = talkingLevel < 0.05;
      talkingMouthGroup.visible = talkingLevel >= 0.05;
      talkingMouthGroup.scale.y = 0.22 + talkingLevel * 0.78;
    }
    if (mood === 'surprised') {
      openEyesGroup.scale.set(1.08, 1.16, 1);
    }
    const breath = Math.sin(elapsedSeconds * 1.8) * 0.012;
    bodyRig.scale.y = 1 + breath;
    bodyRig.rotation.z = Math.sin(elapsedSeconds * 0.65) * 0.009;
    headPivot.position.y = 1.43 + Math.sin(elapsedSeconds * 1.7) * 0.012 + talkingLevel * 0.018;
    headPivot.rotation.set(
      Math.sin(elapsedSeconds * 1.12) * 0.016 + (rotation?.x ?? 0),
      faceFacing + Math.sin(elapsedSeconds * 0.62) * 0.035 + (rotation?.y ?? 0),
      Math.sin(elapsedSeconds * 0.73) * 0.012
    );
    blushMaterial.opacity = Math.max(0.2, Math.min(0.72, 0.52 * moodOpacity));
  };

  const getStats = (): AvatarSceneStats => {
    let triangles = 0;
    let drawCalls = 0;
    let maxDrawCalls = 0;
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const geometry = object.geometry as THREE.BufferGeometry;
      const count = geometry.index
        ? geometry.index.count / 3
        : geometry.getAttribute('position').count / 3;
      triangles += count;
      maxDrawCalls += 1;
    });
    scene.traverseVisible((object) => {
      if (object instanceof THREE.Mesh) drawCalls += 1;
    });
    return { triangles, drawCalls, maxDrawCalls };
  };

  const dispose = () => {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    for (const material of materials) material.dispose();
    scene.clear();
  };

  return {
    scene,
    camera,
    rig: avatarRoot,
    update,
    setTalking,
    setMood,
    blink,
    getStats,
    dispose,
  };
}
