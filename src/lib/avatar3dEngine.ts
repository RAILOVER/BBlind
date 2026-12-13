import * as THREE from 'three';
import { AvatarConfig, AvatarReaction } from '@/types';

let sharedRenderer: THREE.WebGLRenderer | null = null;
const snapshotCache = new Map<string, string>();

function getRenderer(size: number): THREE.WebGLRenderer | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  try {
    if (!sharedRenderer) {
      sharedRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      sharedRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      sharedRenderer.toneMappingExposure = 1.08;
    }
    sharedRenderer.setSize(size, size, false);
    return sharedRenderer;
  } catch {
    return null;
  }
}

export function buildAvatar3DScene(config: AvatarConfig) {
  const scene = new THREE.Scene();

  const isDarkBg =
    config.background === 'noir_eclipse' || config.background === 'ink_moon';
  scene.background = new THREE.Color(isDarkBg ? 0x1b162a : 0xfef2f7);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.25, 4.35);
  camera.lookAt(0, 0.15, 0);

  // Focus-Flight / Apple Memoji-style warm 3-point clay studio lighting
  const hemi = new THREE.HemisphereLight(0xfff7fa, 0x4b3f66, 1.25);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbf5, 1.6);
  keyLight.position.set(2.4, 3.6, 3.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff8fab, 0.95);
  rimLight.position.set(-2.8, 2.2, -2.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffe4ef, 0.55, 10);
  fillLight.position.set(-1.6, -0.4, 2.4);
  scene.add(fillLight);

  // Materials — warm soft matte 3D clay (Focus Flight / Memoji vibe)
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffdfc4,
    roughness: 0.46,
    metalness: 0.03,
  });
  const inkMat = new THREE.MeshStandardMaterial({
    color: 0x262134,
    roughness: 0.36,
    metalness: 0.06,
  });
  const glossyInkMat = new THREE.MeshStandardMaterial({
    color: 0x181424,
    roughness: 0.12,
    metalness: 0.3,
  });
  const charcoalMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    roughness: 0.42,
    metalness: 0.06,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.24,
    metalness: 0.45,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.05,
  });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xff8fab,
    roughness: 0.65,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xff5263,
    roughness: 0.42,
    metalness: 0.04,
  });
  const magentaMat = new THREE.MeshStandardMaterial({
    color: 0xed1876,
    roughness: 0.38,
    metalness: 0.06,
  });

  const root = new THREE.Group();
  scene.add(root);

  // Subtle 3D background accents
  if (config.background === 'ink_moon') {
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), whiteMat);
    moon.position.set(1.05, 1.0, -1.6);
    root.add(moon);
  } else if (config.background === 'noir_eclipse') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.028, 12, 48),
      silverMat
    );
    ring.position.set(0, 0.2, -1.2);
    root.add(ring);
  } else if (config.background === 'starburst' || config.background === 'halftone') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.28, 0.02, 12, 48),
      charcoalMat
    );
    halo.position.set(0, 0.2, -1.2);
    root.add(halo);
  }

  // BODY / TORSO
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const outfitMat =
    config.outfit === 'hoodie'
      ? coralMat
      : config.outfit === 'striped'
        ? whiteMat
        : config.outfit === 'trench_silver'
          ? charcoalMat
          : config.outfit === 'cape_gold'
            ? magentaMat
            : inkMat;

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.72, 1.05, 32),
    outfitMat
  );
  torso.position.set(0, -1.02, 0);
  bodyGroup.add(torso);

  // Rounded 3D shoulders
  const shoulderGeo = new THREE.SphereGeometry(0.32, 20, 20);
  const leftShoulder = new THREE.Mesh(shoulderGeo, outfitMat);
  leftShoulder.position.set(-0.5, -0.78, 0);
  const rightShoulder = new THREE.Mesh(shoulderGeo, outfitMat);
  rightShoulder.position.set(0.5, -0.78, 0);
  bodyGroup.add(leftShoulder, rightShoulder);

  if (config.outfit === 'turtleneck') {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.31, 0.28, 24),
      inkMat
    );
    collar.position.set(0, -0.48, 0);
    bodyGroup.add(collar);
  } else if (config.outfit === 'hoodie') {
    const hoodRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.09, 14, 28),
      skinMat
    );
    hoodRing.rotation.x = Math.PI / 2.2;
    hoodRing.position.set(0, -0.52, -0.02);
    bodyGroup.add(hoodRing);
    for (const x of [-0.14, 0.14]) {
      const string = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.36, 10),
        inkMat
      );
      string.position.set(x, -0.76, 0.44);
      bodyGroup.add(string);
    }
  } else if (config.outfit === 'jacket' || config.outfit === 'trench_silver') {
    const shirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.56, 4),
      skinMat
    );
    shirt.rotation.z = Math.PI;
    shirt.position.set(0, -0.74, 0.43);
    bodyGroup.add(shirt);
  } else if (config.outfit === 'striped') {
    for (const y of [-0.72, -0.94, -1.16]) {
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.52 + (-0.72 - y) * 0.22, 0.042, 10, 32),
        inkMat
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.set(0, y, 0);
      bodyGroup.add(stripe);
    }
  } else if (config.outfit === 'cape_gold') {
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), silverMat);
    clasp.position.set(0, -0.6, 0.46);
    bodyGroup.add(clasp);
  }

  // NECK
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.32, 20),
    skinMat
  );
  neck.position.set(0, -0.42, 0);
  bodyGroup.add(neck);

  // HEAD GROUP (animates independently for lively Focus-Flight head turns!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.36, 0);
  root.add(headGroup);

  const headScale =
    config.face === 'oval'
      ? [0.88, 1.04, 0.9]
      : config.face === 'square'
        ? [0.98, 0.94, 0.92]
        : config.face === 'pointed'
          ? [0.9, 1.0, 0.88]
          : [1.0, 0.96, 0.94];

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.84, 36, 36), skinMat);
  head.scale.set(headScale[0], headScale[1], headScale[2]);
  headGroup.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.15, 16, 16);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.82 * headScale[0], -0.02, -0.04);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.82 * headScale[0], -0.02, -0.04);
  headGroup.add(leftEar, rightEar);

  // Subtle 3D cheek blush discs
  const cheekGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const leftCheek = new THREE.Mesh(cheekGeo, blushMat);
  leftCheek.scale.set(1.2, 0.7, 0.35);
  leftCheek.position.set(-0.44, -0.14, 0.68);
  const rightCheek = new THREE.Mesh(cheekGeo, blushMat);
  rightCheek.scale.set(1.2, 0.7, 0.35);
  rightCheek.position.set(0.44, -0.14, 0.68);
  headGroup.add(leftCheek, rightCheek);

  // EYES (expressive 3D glossy chibi eyes)
  const addEye = (x: number, closed = false) => {
    if (closed) {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.032, 10, 20, Math.PI),
        inkMat
      );
      arc.position.set(x, 0.04, 0.75);
      headGroup.add(arc);
      return;
    }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 20), glossyInkMat);
    eye.scale.set(1, config.eyes === 'sleepy' ? 0.65 : 1.05, 0.6);
    eye.position.set(x, 0.05, 0.74);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), whiteMat);
    glint.position.set(x - 0.035, 0.09, 0.81);
    headGroup.add(glint);
  };

  addEye(-0.28, config.eyes === 'happy');
  addEye(0.28, config.eyes === 'happy' || config.eyes === 'wink');

  // Eyebrows
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.14, 6, 12),
      inkMat
    );
    brow.rotation.z =
      Math.PI / 2 + (config.eyes === 'intense' ? side * 0.28 : -side * 0.08);
    brow.position.set(side * 0.28, 0.24, 0.74);
    headGroup.add(brow);
  }

  // Cute sculpted 3D nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), skinMat);
  nose.scale.set(1, 0.85, 1.1);
  nose.position.set(0, -0.06, 0.82);
  headGroup.add(nose);

  // MOUTH
  if (config.mouth === 'grin') {
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.045, 12, 24, Math.PI),
      inkMat
    );
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, -0.22, 0.72);
    headGroup.add(mouth);
  } else if (config.mouth === 'neutral') {
    const mouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.025, 0.18, 6, 12),
      inkMat
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, -0.28, 0.74);
    headGroup.add(mouth);
  } else {
    const mouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.032, 10, 20, Math.PI),
      inkMat
    );
    mouth.rotation.z = Math.PI + (config.mouth === 'smirk' ? 0.22 : 0);
    mouth.position.set(0, -0.23, 0.74);
    headGroup.add(mouth);
  }

  // HAIR (3D sculpted Focus-Flight silhouettes!)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.89, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.44),
    inkMat
  );
  hairCap.scale.set(headScale[0], headScale[1], headScale[2]);
  hairCap.position.set(0, 0.08, -0.02);
  headGroup.add(hairCap);

  if (config.hair === 'bob' || config.hair === 'long_wavy') {
    const len = config.hair === 'long_wavy' ? 1.15 : 0.72;
    for (const side of [-1, 1]) {
      const lock = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.24, len, 12, 20),
        inkMat
      );
      lock.position.set(side * 0.74, -0.18 - (len - 0.72) * 0.3, -0.08);
      lock.rotation.z = side * 0.12;
      headGroup.add(lock);
    }
    const backHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 24, 24),
      inkMat
    );
    backHair.scale.set(1.04, config.hair === 'long_wavy' ? 1.3 : 0.95, 0.7);
    backHair.position.set(0, -0.18, -0.34);
    headGroup.add(backHair);
  } else if (config.hair === 'spiky') {
    const spikes = [
      [-0.45, 0.85, 0.1, 0.45],
      [-0.12, 0.98, 0.15, 0.12],
      [0.24, 0.95, 0.12, -0.22],
      [0.52, 0.78, 0.08, -0.55],
    ];
    for (const [x, y, z, rz] of spikes) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 16), inkMat);
      tuft.position.set(x, y, z);
      tuft.rotation.z = rz;
      headGroup.add(tuft);
    }
  } else if (config.hair === 'curls') {
    const puffs = [
      [-0.72, 0.36, 0.05],
      [0.72, 0.36, 0.05],
      [-0.56, 0.74, 0.08],
      [0.56, 0.74, 0.08],
      [0, 0.86, 0.1],
      [-0.76, -0.05, -0.05],
      [0.76, -0.05, -0.05],
    ];
    for (const [x, y, z] of puffs) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 18), inkMat);
      puff.position.set(x, y, z);
      headGroup.add(puff);
    }
  } else if (config.hair === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 20), inkMat);
    tail.scale.set(0.85, 1.35, 0.9);
    tail.position.set(0.68, 0.45, -0.52);
    tail.rotation.z = -0.45;
    headGroup.add(tail);
  } else if (config.hair === 'bangs') {
    const bang = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.28, 0.24),
      inkMat
    );
    bang.position.set(0, 0.44, 0.68);
    headGroup.add(bang);
  }

  // GLASSES (3D sculpted glossy sunglasses!)
  if (config.glasses === 'bblind_shades' || config.glasses === 'cat_eye') {
    const bar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.04, 1.12, 8, 16),
      glossyInkMat
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.13, 0.84);
    headGroup.add(bar);

    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 24),
        glossyInkMat
      );
      lens.scale.set(1.12, 0.86, 0.3);
      lens.position.set(side * 0.31, 0.04, 0.82);
      if (config.glasses === 'cat_eye') {
        lens.rotation.z = side * 0.18;
      }
      headGroup.add(lens);

      const gloss = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.016, 0.12, 6, 10),
        whiteMat
      );
      gloss.rotation.z = 0.55;
      gloss.position.set(side * 0.31 - 0.05, 0.06, 0.9);
      headGroup.add(gloss);
    }
  } else if (config.glasses === 'round_ink') {
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.032, 12, 28),
        glossyInkMat
      );
      frame.position.set(side * 0.3, 0.05, 0.83);
      headGroup.add(frame);
    }
    const bridge = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.025, 0.14, 6, 10),
      glossyInkMat
    );
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.07, 0.83);
    headGroup.add(bridge);
  } else if (config.glasses === 'monocle_bronze') {
    const monocle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.038, 14, 28),
      silverMat
    );
    monocle.position.set(0.3, 0.05, 0.84);
    headGroup.add(monocle);
  } else if (config.glasses === 'visor_gold') {
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.28, 32, 1, true, -Math.PI * 0.32, Math.PI * 0.64),
      glossyInkMat
    );
    visor.position.set(0, 0.06, 0.02);
    headGroup.add(visor);
  }

  // ACCESSORIES / HATS (Focus Plane's iconic 3D bucket hat, beret, headphones, crown, halo!)
  if (config.accessory === 'bucket_hat') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.86, 0.52, 32),
      skinMat
    );
    crown.position.set(0, 0.72, 0);
    headGroup.add(crown);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.87, 0.89, 0.09, 32),
      inkMat
    );
    band.position.set(0, 0.52, 0);
    headGroup.add(band);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 1.2, 0.16, 36),
      skinMat
    );
    brim.position.set(0, 0.44, 0);
    headGroup.add(brim);
  } else if (config.accessory === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.82, 28, 28), inkMat);
    beret.scale.set(1.15, 0.36, 1.08);
    beret.position.set(0.14, 0.78, 0);
    beret.rotation.z = -0.18;
    headGroup.add(beret);
  } else if (config.accessory === 'beanie') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 28, 28, 0, Math.PI * 2, 0, Math.PI * 0.5),
      inkMat
    );
    beanie.position.set(0, 0.2, 0);
    headGroup.add(beanie);
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.11, 14, 32),
      skinMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.44, 0);
    headGroup.add(cuff);
  } else if (config.accessory === 'headphones') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.075, 14, 32, Math.PI),
      inkMat
    );
    band.position.set(0, 0.08, 0);
    headGroup.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.18, 24),
        glossyInkMat
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.92, 0.04, 0);
      headGroup.add(cup);
    }
  } else if (config.accessory === 'crown_gold') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 0.34, 6),
      silverMat
    );
    crown.position.set(0, 1.0, 0);
    headGroup.add(crown);
  } else if (config.accessory === 'halo_silver') {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.05, 14, 36),
      silverMat
    );
    halo.rotation.x = Math.PI / 2.2;
    halo.position.set(0, 1.16, 0);
    headGroup.add(halo);
  }

  // EFFECTS (floating 3D ink orbs / aura)
  const effectGroup = new THREE.Group();
  root.add(effectGroup);
  if (config.effect !== 'none') {
    const orbPositions = [
      [-1.15, 0.85, 0.2],
      [1.18, 0.65, 0.1],
      [-1.08, -0.35, 0.3],
      [1.12, -0.25, 0.25],
    ];
    for (const [x, y, z] of orbPositions) {
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(config.effect === 'noir_aura' ? 0.12 : 0.09),
        isDarkBg ? whiteMat : inkMat
      );
      orb.position.set(x, y, z);
      effectGroup.add(orb);
    }
  }

  return { scene, camera, root, headGroup, effectGroup };
}

export function renderAvatar3DSnapshot(
  config: AvatarConfig,
  pixelSize = 256
): string | null {
  const key = `${JSON.stringify(config)}_${pixelSize}`;
  const cached = snapshotCache.get(key);
  if (cached) return cached;

  const renderer = getRenderer(pixelSize);
  if (!renderer) return null;

  const { scene, camera, headGroup } = buildAvatar3DScene(config);
  // Signature Focus-Flight 3/4 friendly angle
  headGroup.rotation.y = 0.2;
  headGroup.rotation.x = -0.04;
  renderer.render(scene, camera);

  const url = renderer.domElement.toDataURL('image/png');
  if (snapshotCache.size > 60) {
    const first = snapshotCache.keys().next().value;
    if (first) snapshotCache.delete(first);
  }
  snapshotCache.set(key, url);
  return url;
}

export function renderAvatar3DFrameToCanvas(
  targetCanvas: HTMLCanvasElement,
  built: ReturnType<typeof buildAvatar3DScene>,
  tSec: number,
  reaction: AvatarReaction,
  pixelSize: number
) {
  const renderer = getRenderer(pixelSize);
  if (!renderer) return;

  // Idle Focus-Flight gentle float + curious 3D head look
  built.root.position.y = Math.sin(tSec * 2.1) * 0.06;
  built.headGroup.rotation.y = Math.sin(tSec * 1.1) * 0.24;
  built.headGroup.rotation.x = Math.sin(tSec * 1.6) * 0.05;
  built.headGroup.rotation.z = Math.cos(tSec * 0.9) * 0.04;

  // Reaction overrides
  if (reaction === 'laugh') {
    built.root.position.y += Math.abs(Math.sin(tSec * 12)) * 0.14;
    built.headGroup.rotation.z = Math.sin(tSec * 12) * 0.16;
  } else if (reaction === 'wave') {
    built.headGroup.rotation.z = Math.sin(tSec * 9) * 0.22;
  } else if (reaction === 'shock') {
    built.root.position.y += 0.12;
    built.headGroup.rotation.x = -0.18;
  } else if (reaction === 'love') {
    built.headGroup.rotation.y = Math.sin(tSec * 5) * 0.4;
  } else if (reaction === 'cool') {
    built.headGroup.rotation.y = -0.35;
    built.headGroup.rotation.x = -0.12;
  }

  built.effectGroup.rotation.z = tSec * 0.45;

  renderer.render(built.scene, built.camera);

  const ctx = targetCanvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}
