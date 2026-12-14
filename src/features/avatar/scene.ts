import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { supabase, supabaseUrl } from '@/lib/supabase';
import {
  AVATAR_ASSET_BUCKET,
  COZY_ASSETS,
  COZY_HAIR_PALETTE,
  COZY_MODEL_PATHS,
  COZY_SKIN_PALETTE,
  SIGNED_URL_TTL_SECONDS,
} from './manifest';
import type { AvatarMood, AvatarSpec } from './types';

interface AvatarPairOptions {
  spec: AvatarSpec;
  mood?: AvatarMood;
  speaking?: boolean;
  voiceLevel?: number;
}

interface SceneOptions {
  partner?: AvatarPairOptions;
  stageZoom?: number;
  stageOffset?: number;
}

interface SceneRotation {
  x: number;
  y: number;
}

interface MorphMesh extends THREE.Mesh {
  morphTargetDictionary?: Record<string, number>;
  morphTargetInfluences?: number[];
}

interface AvatarModel {
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  morphMeshes: MorphMesh[];
  nextBlinkAt: number;
  blinkStartedAt: number | null;
  voiceLevel: number | null;
  speaking: boolean;
  mouthValue: number;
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
  resize: (width: number, height: number) => void;
  setTalking: (level: number) => void;
  setSpeaking: (speaking: boolean, voiceLevel?: number) => void;
  setMood: (mood: AvatarMood) => void;
  setPartnerSpeaking: (speaking: boolean, voiceLevel?: number) => void;
  setPartnerMood: (mood: AvatarMood) => void;
  blink: () => void;
  getStats: () => AvatarSceneStats;
  dispose: () => void;
}

const bufferCache = new Map<string, Promise<ArrayBuffer>>();
const gltfCache = new Map<string, Promise<GLTF>>();
let signedUrlsCache: Promise<Map<string, string>> | null = null;

function signedUrl(value: string) {
  if (value.startsWith('http://') || value.startsWith('https://')) return value;
  const path = value.replace(/^\/?storage\/v1\//, '').replace(/^\/+/, '');
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/${path}`;
}

async function getSignedUrls() {
  if (!signedUrlsCache) {
    signedUrlsCache = (async () => {
      const { data, error } = await supabase
        .storage
        .from(AVATAR_ASSET_BUCKET)
        .createSignedUrls([...COZY_MODEL_PATHS], SIGNED_URL_TTL_SECONDS);
      if (error) throw error;
      const urls = new Map<string, string>();
      for (const entry of data ?? []) {
        if (entry.error || !entry.path || !entry.signedUrl) {
          throw new Error(`Unable to sign avatar asset ${entry.path ?? ''}`);
        }
        urls.set(entry.path, signedUrl(entry.signedUrl));
      }
      if (urls.size !== COZY_MODEL_PATHS.length) {
        throw new Error('Avatar asset signing returned an incomplete list');
      }
      return urls;
    })().catch((error) => {
      signedUrlsCache = null;
      throw error;
    });
  }
  return signedUrlsCache;
}

function fetchModel(path: string) {
  let cached = bufferCache.get(path);
  if (!cached) {
    cached = (async () => {
      const urls = await getSignedUrls();
      const url = urls.get(path);
      if (!url) throw new Error(`No signed URL for ${path}`);
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Avatar asset request failed (${response.status})`);
      return response.arrayBuffer();
    })().catch((error) => {
      bufferCache.delete(path);
      throw error;
    });
    bufferCache.set(path, cached);
  }
  return cached;
}

function parseModel(path: string) {
  let cached = gltfCache.get(path);
  if (!cached) {
    cached = fetchModel(path).then(
      (buffer) =>
        new Promise<GLTF>((resolve, reject) => {
          new GLTFLoader().parse(buffer, '', resolve, reject);
        })
    ).catch((error) => {
      gltfCache.delete(path);
      throw error;
    });
    gltfCache.set(path, cached);
  }
  return cached;
}

export function clearAvatarAssetCache() {
  bufferCache.clear();
  gltfCache.clear();
  signedUrlsCache = null;
}

function cloneMaterials(root: THREE.Object3D, spec: AvatarSpec) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.material = Array.isArray(object.material)
      ? object.material.map((material) => material.clone())
      : object.material.clone();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      const standardMaterial = material as THREE.MeshStandardMaterial;
      if (material.name === 'CozyChibi_SkinTint') {
        standardMaterial.color.set(COZY_SKIN_PALETTE[spec.skin]);
        standardMaterial.roughness = 0.88;
      } else if (material.name === 'hair_tint') {
        standardMaterial.color.set(COZY_HAIR_PALETTE[spec.hairColor]);
        standardMaterial.roughness = 0.9;
      }
    }
  });
}

function bindPartToBase(part: THREE.Object3D, baseBones: Map<string, THREE.Bone>) {
  part.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const source = object.skeleton;
    const bones = source.bones.map((bone) => {
      const match = baseBones.get(bone.name);
      if (!match) throw new Error(`Avatar skeleton is missing bone ${bone.name}`);
      return match;
    });
    object.bind(new THREE.Skeleton(bones, source.boneInverses), object.bindMatrix.clone());
  });
}

function collectMorphMeshes(root: THREE.Object3D) {
  const meshes: MorphMesh[] = [];
  root.traverse((object) => {
    const mesh = object as MorphMesh;
    if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) meshes.push(mesh);
  });
  return meshes;
}

async function createAvatar(spec: AvatarSpec): Promise<AvatarModel> {
  const paths = [
    COZY_ASSETS.hair[spec.hairStyle],
    COZY_ASSETS.eyes[spec.eyes],
    ...COZY_ASSETS.outfit,
  ];
  const [base, ...parts] = await Promise.all([
    parseModel(COZY_ASSETS.baseBody),
    ...paths.map(parseModel),
  ]);
  const root = cloneSkeleton(base.scene) as THREE.Group;
  const baseBones = new Map<string, THREE.Bone>();
  root.traverse((object) => {
    if (object instanceof THREE.Bone) baseBones.set(object.name, object);
    if (
      object instanceof THREE.Mesh &&
      [
        'bottom_charcoal_cuffs',
        'brows.001',
        'buzz_cut',
        'eyes.001',
        'shoe_default_l',
        'shoe_default_r',
        'socks',
        'top_white_pocket_tee',
      ].includes(object.name)
    ) {
      object.visible = false;
    }
  });
  cloneMaterials(root, spec);

  for (const source of parts) {
    const part = cloneSkeleton(source.scene) as THREE.Group;
    bindPartToBase(part, baseBones);
    cloneMaterials(part, spec);
    root.add(part);
  }

  const mixer = new THREE.AnimationMixer(root);
  const idle = base.animations.find((clip) => clip.name === 'chair_sit_idle');
  if (!idle) throw new Error('The avatar asset is missing chair_sit_idle');
  mixer.clipAction(idle).setLoop(THREE.LoopRepeat, Infinity).play();

  return {
    root,
    mixer,
    morphMeshes: collectMorphMeshes(root),
    nextBlinkAt: 3 + Math.random() * 2,
    blinkStartedAt: null,
    voiceLevel: null,
    speaking: false,
    mouthValue: 0,
  };
}

function setMorph(model: AvatarModel, name: string, value: number) {
  for (const mesh of model.morphMeshes) {
    const index = mesh.morphTargetDictionary?.[name];
    if (index !== undefined && mesh.morphTargetInfluences) {
      mesh.morphTargetInfluences[index] = value;
    }
  }
}

function applyMood(model: AvatarModel, mood: AvatarMood) {
  setMorph(model, 'brow_raise', mood === 'surprised' ? 0.85 : mood === 'happy' ? 0.3 : 0);
}

function startBlink(model: AvatarModel, elapsedSeconds: number) {
  model.blinkStartedAt = elapsedSeconds;
  model.nextBlinkAt = elapsedSeconds + 3 + Math.random() * 2;
}

function updateAvatar(model: AvatarModel, elapsedSeconds: number, delta: number) {
  model.mixer.update(delta);
  if (elapsedSeconds >= model.nextBlinkAt) startBlink(model, elapsedSeconds);
  let blink = 0;
  if (model.blinkStartedAt !== null) {
    const phase = (elapsedSeconds - model.blinkStartedAt) / 0.16;
    if (phase < 1) blink = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    else model.blinkStartedAt = null;
  }
  setMorph(model, 'blink', blink);

  const voice = model.voiceLevel;
  const target = voice === null
    ? model.speaking
      ? 0.15 + (Math.sin(elapsedSeconds * 7) + 1) * 0.3
      : 0
    : Math.max(0, Math.min(1, voice));
  model.mouthValue += (target - model.mouthValue) * Math.min(1, delta * 10);
  setMorph(model, 'mouth_open', model.mouthValue);
}

function createContactShadow(): THREE.Mesh<
  THREE.PlaneGeometry,
  THREE.ShaderMaterial
> {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.32),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      uniforms: { opacity: { value: 0.18 } },
      vertexShader: `
        varying vec2 shadowUv;
        void main() {
          shadowUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 shadowUv;
        uniform float opacity;
        void main() {
          float radius = length((shadowUv - vec2(0.5)) * 2.0);
          float alpha = opacity * (1.0 - smoothstep(0.15, 1.0, radius));
          gl_FragColor = vec4(0.07, 0.065, 0.06, alpha);
        }
      `,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

export async function buildAvatarScene(
  spec: AvatarSpec,
  options: SceneOptions = {}
): Promise<BuiltAvatarScene> {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xF5EDE2, 0x75808A, 1.9));
  const key = new THREE.DirectionalLight(0xFFF1DF, 2.1);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xC3D1E0, 0.55);
  fill.position.set(3, 2, -2);
  scene.add(fill);

  const rig = new THREE.Group();
  scene.add(rig);
  const local = await createAvatar(spec);
  rig.add(local.root);
  const models = [local];
  let partner: AvatarModel | null = null;

  if (options.partner) {
    partner = await createAvatar(options.partner.spec);
    local.root.scale.setScalar(0.88);
    partner.root.scale.setScalar(0.88);
    local.root.position.x = -0.31;
    partner.root.position.x = 0.31;
    local.root.rotation.y = 0.92;
    partner.root.rotation.y = -0.92;
    partner.speaking = options.partner.speaking ?? false;
    partner.voiceLevel = options.partner.voiceLevel ?? null;
    applyMood(partner, options.partner.mood ?? 'neutral');
    rig.add(partner.root);
    models.push(partner);
  }

  const camera = new THREE.PerspectiveCamera(options.partner ? 42 : 34, 1, 0.02, 100);
  rig.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(rig);
  const center = bounds.getCenter(new THREE.Vector3());
  const dimensions = bounds.getSize(new THREE.Vector3());
  const verticalCenter = center.y;
  const shadows: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];

  if (partner) {
    for (const model of [local, partner]) {
      model.root.updateWorldMatrix(true, true);
      const modelBounds = new THREE.Box3().setFromObject(model.root);
      const shadow = createContactShadow();
      const shadowCenter = modelBounds.getCenter(new THREE.Vector3());
      shadow.position.set(shadowCenter.x, modelBounds.min.y - 0.025, shadowCenter.z);
      rig.add(shadow);
      shadows.push(shadow);
    }
  }

  const resize = (width: number, height: number) => {
    const aspect = Math.max(0.1, width / Math.max(1, height));
    const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const verticalDistance = dimensions.y / (2 * tangent) * 1.18;
    const horizontalDistance = dimensions.x / (2 * aspect * tangent) * 1.18;
    const targetY = verticalCenter + (options.stageOffset ?? 0);
    const stageZoom = options.partner ? Math.max(0.1, options.stageZoom ?? 1) : 1;
    camera.aspect = aspect;
    camera.position.set(
      center.x,
      targetY + dimensions.y * 0.045,
      center.z + Math.max(verticalDistance, horizontalDistance) / stageZoom
    );
    camera.lookAt(center.x, targetY, center.z);
    camera.updateProjectionMatrix();
  };
  resize(1, 1);

  let lastElapsed = 0;
  const update = (elapsedSeconds: number, rotation?: SceneRotation) => {
    const delta = Math.max(0, Math.min(0.1, elapsedSeconds - lastElapsed));
    lastElapsed = elapsedSeconds;
    if (rotation) rig.rotation.set(rotation.x, rotation.y, 0);
    for (const model of models) updateAvatar(model, elapsedSeconds, delta);
  };
  const blink = () => startBlink(local, lastElapsed);
  const setMood = (mood: AvatarMood) => applyMood(local, mood);
  const setTalking = (level: number) => {
    local.voiceLevel = Math.max(0, Math.min(1, level));
  };
  const setSpeaking = (speaking: boolean, voiceLevel?: number) => {
    local.speaking = speaking;
    local.voiceLevel = voiceLevel === undefined ? null : Math.max(0, Math.min(1, voiceLevel));
  };
  const setPartnerSpeaking = (speaking: boolean, voiceLevel?: number) => {
    if (!partner) return;
    partner.speaking = speaking;
    partner.voiceLevel = voiceLevel === undefined ? null : Math.max(0, Math.min(1, voiceLevel));
  };
  const setPartnerMood = (mood: AvatarMood) => {
    if (partner) applyMood(partner, mood);
  };

  return {
    scene,
    camera,
    rig,
    update,
    resize,
    setTalking,
    setSpeaking,
    setMood,
    setPartnerSpeaking,
    setPartnerMood,
    blink,
    getStats: () => {
      let triangles = 0;
      let drawCalls = 0;
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !object.visible) return;
        const position = object.geometry.getAttribute('position');
        if (position) {
          triangles += object.geometry.index
            ? object.geometry.index.count / 3
            : position.count / 3;
        }
        drawCalls += Array.isArray(object.material) ? object.material.length : 1;
      });
      return { triangles, drawCalls, maxDrawCalls: drawCalls };
    },
    dispose: () => {
      for (const model of models) {
        model.mixer.stopAllAction();
        model.root.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) material.dispose();
        });
      }
      for (const shadow of shadows) {
        shadow.geometry.dispose();
        shadow.material.dispose();
      }
      scene.clear();
    },
  };
}
