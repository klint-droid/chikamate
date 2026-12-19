import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { VRM, VRMHumanBoneName } from '@pixiv/three-vrm';

/**
 * Standard Mixamo rig bone name -> VRM Humanoid normalized bone name map.
 * Supports FBX files downloaded from mixamo.com ("Without Skin", 30/60fps).
 */
const MIXAMO_VRM_RIG_MAP: Record<string, VRMHumanBoneName> = {
  mixamorigHips: 'hips',
  mixamorigSpine: 'spine',
  mixamorigSpine1: 'chest',
  mixamorigSpine2: 'upperChest',
  mixamorigNeck: 'neck',
  mixamorigHead: 'head',
  mixamorigLeftShoulder: 'leftShoulder',
  mixamorigLeftArm: 'leftUpperArm',
  mixamorigLeftForeArm: 'leftLowerArm',
  mixamorigLeftHand: 'leftHand',
  mixamorigLeftHandThumb1: 'leftThumbMetacarpal',
  mixamorigLeftHandThumb2: 'leftThumbProximal',
  mixamorigLeftHandThumb3: 'leftThumbDistal',
  mixamorigLeftHandIndex1: 'leftIndexProximal',
  mixamorigLeftHandIndex2: 'leftIndexIntermediate',
  mixamorigLeftHandIndex3: 'leftIndexDistal',
  mixamorigLeftHandMiddle1: 'leftMiddleProximal',
  mixamorigLeftHandMiddle2: 'leftMiddleIntermediate',
  mixamorigLeftHandMiddle3: 'leftMiddleDistal',
  mixamorigLeftHandRing1: 'leftRingProximal',
  mixamorigLeftHandRing2: 'leftRingIntermediate',
  mixamorigLeftHandRing3: 'leftRingDistal',
  mixamorigLeftHandPinky1: 'leftLittleProximal',
  mixamorigLeftHandPinky2: 'leftLittleIntermediate',
  mixamorigLeftHandPinky3: 'leftLittleDistal',
  mixamorigRightShoulder: 'rightShoulder',
  mixamorigRightArm: 'rightUpperArm',
  mixamorigRightForeArm: 'rightLowerArm',
  mixamorigRightHand: 'rightHand',
  mixamorigRightHandThumb1: 'rightThumbMetacarpal',
  mixamorigRightHandThumb2: 'rightThumbProximal',
  mixamorigRightHandThumb3: 'rightThumbDistal',
  mixamorigRightHandIndex1: 'rightIndexProximal',
  mixamorigRightHandIndex2: 'rightIndexIntermediate',
  mixamorigRightHandIndex3: 'rightIndexDistal',
  mixamorigRightHandMiddle1: 'rightMiddleProximal',
  mixamorigRightHandMiddle2: 'rightMiddleIntermediate',
  mixamorigRightHandMiddle3: 'rightMiddleDistal',
  mixamorigRightHandRing1: 'rightRingProximal',
  mixamorigRightHandRing2: 'rightRingIntermediate',
  mixamorigRightHandRing3: 'rightRingDistal',
  mixamorigRightHandPinky1: 'rightLittleProximal',
  mixamorigRightHandPinky2: 'rightLittleIntermediate',
  mixamorigRightHandPinky3: 'rightLittleDistal',
  mixamorigLeftUpLeg: 'leftUpperLeg',
  mixamorigLeftLeg: 'leftLowerLeg',
  mixamorigLeftFoot: 'leftFoot',
  mixamorigLeftToeBase: 'leftToes',
  mixamorigRightUpLeg: 'rightUpperLeg',
  mixamorigRightLeg: 'rightLowerLeg',
  mixamorigRightFoot: 'rightFoot',
  mixamorigRightToeBase: 'rightToes',
};

export type VrmAnimKey = 'idle' | 'walk' | 'sit' | 'wave' | 'laugh';

export const MIXAMO_CLIP_URLS: Record<VrmAnimKey, string> = {
  idle: '/animations/idle.fbx',
  walk: '/animations/walk.fbx',
  sit: '/animations/sit.fbx',
  wave: '/animations/wave.fbx',
  laugh: '/animations/laugh.fbx',
};

// Cache raw loaded FBX groups (or null if file not present in client/public/animations/)
const fbxGroupCache = new Map<string, Promise<THREE.Group | null>>();

function fetchFbxGroup(url: string): Promise<THREE.Group | null> {
  const existing = fbxGroupCache.get(url);
  if (existing) return existing;

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) return null;
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 32) return null;
      const loader = new FBXLoader();
      return loader.parse(buf, '');
    })
    .catch(() => null);

  fbxGroupCache.set(url, promise);
  return promise;
}

/**
 * Loads an optional Mixamo FBX animation from client/public/animations/
 * and retargets its tracks onto the given VRM humanoid skeleton.
 */
export async function loadMixamoAnimationForVrm(
  key: VrmAnimKey,
  vrm: VRM
): Promise<THREE.AnimationClip | null> {
  const url = MIXAMO_CLIP_URLS[key];
  const asset = await fetchFbxGroup(url);
  if (!asset || !asset.animations.length) return null;

  const clip =
    THREE.AnimationClip.findByName(asset.animations, 'mixamo.com') || asset.animations[0];
  if (!clip) return null;

  const tracks: THREE.KeyframeTrack[] = [];
  const restRotationInverse = new THREE.Quaternion();
  const parentRestWorldRotation = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const vec3 = new THREE.Vector3();

  const mixamoHips = asset.getObjectByName('mixamorigHips');
  const motionHipsHeight = mixamoHips ? mixamoHips.position.y : 100;
  const vrmHipsNode = vrm.humanoid?.getNormalizedBoneNode('hips');
  const vrmHipsY = vrmHipsNode ? vrmHipsNode.getWorldPosition(vec3).y : 1;
  const vrmRootY = vrm.scene.getWorldPosition(new THREE.Vector3()).y;
  const vrmHipsHeight = Math.abs(vrmHipsY - vrmRootY) || 1;
  const hipsPositionScale = motionHipsHeight > 0 ? vrmHipsHeight / motionHipsHeight : 0.01;
  const isVrm0 = vrm.meta?.metaVersion === '0';

  clip.tracks.forEach((track) => {
    const [mixamoRigName, propertyName] = track.name.split('.');
    const cleanBoneName = mixamoRigName.replace(/^.*:/, '');
    const vrmBoneName = MIXAMO_VRM_RIG_MAP[cleanBoneName];
    if (!vrmBoneName) return;

    const vrmNode = vrm.humanoid?.getNormalizedBoneNode(vrmBoneName);
    const mixamoRigNode = asset.getObjectByName(mixamoRigName);
    if (!vrmNode || !mixamoRigNode || !mixamoRigNode.parent) return;

    mixamoRigNode.getWorldQuaternion(restRotationInverse).invert();
    mixamoRigNode.parent.getWorldQuaternion(parentRestWorldRotation);

    if (track instanceof THREE.QuaternionKeyframeTrack) {
      const values = Array.from(track.values);
      for (let i = 0; i < values.length; i += 4) {
        q.fromArray(values, i);
        q.premultiply(parentRestWorldRotation).multiply(restRotationInverse);
        q.toArray(values, i);
      }

      tracks.push(
        new THREE.QuaternionKeyframeTrack(
          `${vrmNode.name}.${propertyName}`,
          Array.from(track.times),
          values.map((v, i) => (isVrm0 && i % 2 === 0 ? -v : v))
        )
      );
    } else if (track instanceof THREE.VectorKeyframeTrack && vrmBoneName === 'hips') {
      // Only retarget hips vertical/lateral displacement scaled to VRM height
      const values = Array.from(track.values).map((v, i) => {
        const sign = isVrm0 && i % 3 !== 1 ? -1 : 1;
        return sign * v * hipsPositionScale;
      });
      tracks.push(
        new THREE.VectorKeyframeTrack(
          `${vrmNode.name}.${propertyName}`,
          Array.from(track.times),
          values
        )
      );
    }
  });

  if (!tracks.length) return null;
  return new THREE.AnimationClip(`mixamo-${key}`, clip.duration, tracks);
}
