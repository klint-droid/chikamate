import React, { useEffect, useRef, useState } from 'react';
import { createPortal, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { VRM, VRMHumanBoneName, VRMUtils } from '@pixiv/three-vrm';
import { AvatarGender, PropType } from '../../../types';
import { loadVrmInstance } from './vrmCache';
import { loadMixamoAnimationForVrm, VrmAnimKey } from './mixamoRetarget';
import { HandheldPropMesh } from './HandheldPropMesh';

export type VrmLoadState = 'loading' | 'ready' | 'missing';

interface VrmAvatarRendererProps {
  url: string;
  gender: AvatarGender;
  anim: 'idle' | 'walk' | 'sit';
  emote: string;
  heldProp: PropType;
  isSpeaking: boolean;
  liveAnimRef?: React.MutableRefObject<'idle' | 'walk' | 'sit'>;
  liveEmoteRef?: React.MutableRefObject<string>;
  onLoadState?: (state: VrmLoadState) => void;
}

function lerpBoneRot(
  vrm: VRM,
  bone: VRMHumanBoneName,
  x: number,
  y: number,
  z: number,
  factor: number
) {
  const node = vrm.humanoid?.getNormalizedBoneNode(bone);
  if (!node) return;
  node.rotation.x = THREE.MathUtils.lerp(node.rotation.x, x, factor);
  node.rotation.y = THREE.MathUtils.lerp(node.rotation.y, y, factor);
  node.rotation.z = THREE.MathUtils.lerp(node.rotation.z, z, factor);
}

export const VrmAvatarRenderer: React.FC<VrmAvatarRendererProps> = ({
  url,
  gender,
  anim,
  emote,
  heldProp,
  isSpeaking,
  liveAnimRef,
  liveEmoteRef,
  onLoadState,
}) => {
  const [vrm, setVrm] = useState<VRM | null>(null);
  const [rightHandNode, setRightHandNode] = useState<THREE.Object3D | null>(null);
  const [modelScale, setModelScale] = useState<number>(1);
  const [modelYOffset, setModelYOffset] = useState<number>(0);

  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Partial<Record<VrmAnimKey, THREE.AnimationAction>>>({});
  const activeActionKeyRef = useRef<VrmAnimKey | null>(null);
  const blinkTimerRef = useRef<number>(2.5 + Math.random() * 2.5);
  const blinkProgressRef = useRef<number>(0);
  const hipsRestYRef = useRef<number>(0.95);

  const animRef = useRef(anim);
  const emoteRef = useRef(emote);
  const heldPropRef = useRef(heldProp);
  const isSpeakingRef = useRef(isSpeaking);

  animRef.current = anim;
  emoteRef.current = emote;
  heldPropRef.current = heldProp;
  isSpeakingRef.current = isSpeaking;

  useEffect(() => {
    let cancelled = false;
    let loadedVrm: VRM | null = null;

    setVrm(null);
    setRightHandNode(null);
    mixerRef.current = null;
    actionsRef.current = {};
    activeActionKeyRef.current = null;
    onLoadState?.('loading');

    loadVrmInstance(url).then(async (instance) => {
      if (cancelled) {
        if (instance) VRMUtils.deepDispose(instance.scene);
        return;
      }

      if (!instance) {
        onLoadState?.('missing');
        return;
      }

      loadedVrm = instance;

      // Auto-normalize height and foot placement so any VRoid / VRM fits ChikaMate chairs & tables
      const box = new THREE.Box3().setFromObject(instance.scene);
      const rawHeight = box.max.y - box.min.y;
      const targetHeight = gender === 'male' ? 1.72 : 1.62;
      const computedScale =
        rawHeight > 0.2 ? THREE.MathUtils.clamp(targetHeight / rawHeight, 0.55, 1.85) : 1;
      const computedYOffset = Number.isFinite(box.min.y) ? -box.min.y * computedScale : 0;

      const hips = instance.humanoid?.getNormalizedBoneNode('hips');
      hipsRestYRef.current = hips ? hips.position.y : 0.95;

      // Setup AnimationMixer and check for optional Mixamo .fbx clips in /animations/
      const mixer = new THREE.AnimationMixer(instance.scene);
      mixerRef.current = mixer;

      const keys: VrmAnimKey[] = ['idle', 'walk', 'sit', 'wave', 'laugh'];
      const clips = await Promise.all(
        keys.map((k) => loadMixamoAnimationForVrm(k, instance))
      );

      if (cancelled) {
        VRMUtils.deepDispose(instance.scene);
        return;
      }

      const map: Partial<Record<VrmAnimKey, THREE.AnimationAction>> = {};
      keys.forEach((k, idx) => {
        const clip = clips[idx];
        if (clip) {
          const action = mixer.clipAction(clip);
          action.setLoop(THREE.LoopRepeat, Infinity);
          map[k] = action;
        }
      });
      actionsRef.current = map;

      setModelScale(computedScale);
      setModelYOffset(computedYOffset);
      setRightHandNode(instance.humanoid?.getRawBoneNode('rightHand') || null);
      setVrm(instance);
      onLoadState?.('ready');
    });

    return () => {
      cancelled = true;
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      actionsRef.current = {};
      activeActionKeyRef.current = null;
      if (loadedVrm) {
        VRMUtils.deepDispose(loadedVrm.scene);
      }
    };
  }, [url, gender, onLoadState]);

  useFrame((state, rawDelta) => {
    if (!vrm) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();
    const curAnim = liveAnimRef ? liveAnimRef.current : animRef.current;
    const curEmote = liveEmoteRef ? liveEmoteRef.current : emoteRef.current;
    const curProp = heldPropRef.current;
    const speaking = isSpeakingRef.current;

    // 1. Determine desired animation key & check if a Mixamo clip exists for it
    let desiredKey: VrmAnimKey = curAnim;
    if (curEmote === 'wave') desiredKey = 'wave';
    else if (curEmote === 'laugh') desiredKey = 'laugh';

    const desiredAction = actionsRef.current[desiredKey];
    const hasMixamoClip = Boolean(desiredAction);

    if (hasMixamoClip && desiredAction && mixerRef.current) {
      if (activeActionKeyRef.current !== desiredKey) {
        const prevAction = activeActionKeyRef.current
          ? actionsRef.current[activeActionKeyRef.current]
          : undefined;
        desiredAction.reset().fadeIn(0.22).play();
        if (prevAction && prevAction !== desiredAction) {
          prevAction.fadeOut(0.22);
        }
        activeActionKeyRef.current = desiredKey;
      }
      mixerRef.current.update(delta);
    } else {
      // Fade out any previous Mixamo clip before applying procedural humanoid pose
      if (activeActionKeyRef.current) {
        actionsRef.current[activeActionKeyRef.current]?.stop();
        activeActionKeyRef.current = null;
      }

      // 2. Built-in Procedural VRM Humanoid Animator (works immediately with zero .fbx files!)
      const f = Math.min(1, delta * 12);
      const isWalking = curAnim === 'walk';
      const isSitting = curAnim === 'sit';
      const walkCycle = t * 8.5;

      // Hips height & bounce
      const hipsNode = vrm.humanoid?.getNormalizedBoneNode('hips');
      if (hipsNode) {
        let targetHipsY = hipsRestYRef.current;
        if (isSitting) {
          targetHipsY = hipsRestYRef.current - 0.36;
        } else if (isWalking) {
          targetHipsY = hipsRestYRef.current + Math.abs(Math.sin(walkCycle)) * 0.04;
        } else if (curEmote === 'laugh') {
          targetHipsY = hipsRestYRef.current + Math.abs(Math.sin(t * 14)) * 0.045;
        }
        hipsNode.position.y = THREE.MathUtils.lerp(hipsNode.position.y, targetHipsY, f);
        hipsNode.rotation.y = THREE.MathUtils.lerp(
          hipsNode.rotation.y,
          isWalking ? Math.sin(walkCycle) * 0.08 : 0,
          f
        );
      }

      // Spine & Chest breathing / emote lean
      const breathe = Math.sin(t * 2.2) * 0.025;
      const spineLeanX =
        curEmote === 'laugh'
          ? 0.14 + Math.sin(t * 14) * 0.08
          : curEmote === 'gasp'
          ? -0.1
          : isWalking
          ? 0.06
          : 0.02 + breathe;
      lerpBoneRot(vrm, 'spine', spineLeanX, 0, 0, f);
      lerpBoneRot(
        vrm,
        'chest',
        breathe,
        isWalking ? -Math.sin(walkCycle) * 0.09 : 0,
        0,
        f
      );

      // Head
      let headX = 0;
      let headY = Math.sin(t * 1.1) * 0.06;
      let headZ = Math.sin(t * 0.7) * 0.025;
      if (curEmote === 'laugh') {
        headX = -0.12 + Math.sin(t * 14) * 0.14;
      } else if (curEmote === 'sideeye') {
        headY = 0.42;
        headZ = -0.08;
      } else if (curEmote === 'gasp') {
        headX = -0.16;
      } else if (curEmote === 'heart') {
        headZ = 0.15;
      }
      lerpBoneRot(vrm, 'head', headX, headY, headZ, f);

      // Legs
      if (isSitting) {
        lerpBoneRot(vrm, 'leftUpperLeg', 1.42, 0, -0.05, f);
        lerpBoneRot(vrm, 'rightUpperLeg', 1.42, 0, 0.05, f);
        lerpBoneRot(vrm, 'leftLowerLeg', -1.42, 0, 0, f);
        lerpBoneRot(vrm, 'rightLowerLeg', -1.42, 0, 0, f);
        lerpBoneRot(vrm, 'leftFoot', 0.12, 0, 0, f);
        lerpBoneRot(vrm, 'rightFoot', 0.12, 0, 0, f);
      } else if (isWalking) {
        const swingL = Math.sin(walkCycle) * 0.55;
        const swingR = -Math.sin(walkCycle) * 0.55;
        const kneeL = -Math.max(0, Math.cos(walkCycle)) * 0.72;
        const kneeR = -Math.max(0, -Math.cos(walkCycle)) * 0.72;
        lerpBoneRot(vrm, 'leftUpperLeg', swingL, 0, 0, f);
        lerpBoneRot(vrm, 'rightUpperLeg', swingR, 0, 0, f);
        lerpBoneRot(vrm, 'leftLowerLeg', kneeL, 0, 0, f);
        lerpBoneRot(vrm, 'rightLowerLeg', kneeR, 0, 0, f);
        lerpBoneRot(vrm, 'leftFoot', -swingL * 0.25, 0, 0, f);
        lerpBoneRot(vrm, 'rightFoot', -swingR * 0.25, 0, 0, f);
      } else {
        lerpBoneRot(vrm, 'leftUpperLeg', 0, 0, -0.02, f);
        lerpBoneRot(vrm, 'rightUpperLeg', 0, 0, 0.02, f);
        lerpBoneRot(vrm, 'leftLowerLeg', -0.03, 0, 0, f);
        lerpBoneRot(vrm, 'rightLowerLeg', -0.03, 0, 0, f);
        lerpBoneRot(vrm, 'leftFoot', 0, 0, 0, f);
        lerpBoneRot(vrm, 'rightFoot', 0, 0, 0, f);
      }

      // Left Arm (relaxed A-pose by default, waving or gasping on emotes)
      if (curEmote === 'wave') {
        lerpBoneRot(vrm, 'leftUpperArm', 0.18, 0, -0.78, f);
        lerpBoneRot(vrm, 'leftLowerArm', 0, -0.35, -1.25 + Math.sin(t * 11) * 0.35, f);
      } else if (curEmote === 'gasp') {
        lerpBoneRot(vrm, 'leftUpperArm', 0.85, 0, 0.85, f);
        lerpBoneRot(vrm, 'leftLowerArm', 0, -1.45, 0, f);
      } else if (isSitting) {
        lerpBoneRot(vrm, 'leftUpperArm', 0.32, 0, 1.15, f);
        lerpBoneRot(vrm, 'leftLowerArm', 0, -0.72, 0, f);
      } else if (isWalking) {
        const armL = -Math.sin(walkCycle) * 0.42;
        lerpBoneRot(vrm, 'leftUpperArm', armL, 0, 1.22, f);
        lerpBoneRot(vrm, 'leftLowerArm', 0, -0.25 - Math.max(0, armL) * 0.4, 0, f);
      } else {
        lerpBoneRot(vrm, 'leftUpperArm', Math.sin(t * 1.8) * 0.03, 0, 1.24, f);
        lerpBoneRot(vrm, 'leftLowerArm', 0, -0.14, 0, f);
      }

      // Right Arm (holds Boba/Coffee/Isaw if equipped, or sips on 'tea' emote)
      if (curEmote === 'tea') {
        lerpBoneRot(vrm, 'rightUpperArm', 0.85 + Math.sin(t * 6) * 0.08, 0, -0.92, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 1.45, 0, f);
      } else if (curEmote === 'gasp') {
        lerpBoneRot(vrm, 'rightUpperArm', 0.85, 0, -0.85, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 1.45, 0, f);
      } else if (curProp !== 'none') {
        const walkBob = isWalking ? Math.sin(walkCycle) * 0.08 : 0;
        lerpBoneRot(vrm, 'rightUpperArm', 0.45 + walkBob, 0, -1.12, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 1.05, 0, f);
      } else if (isSitting) {
        lerpBoneRot(vrm, 'rightUpperArm', 0.32, 0, -1.15, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 0.72, 0, f);
      } else if (isWalking) {
        const armR = Math.sin(walkCycle) * 0.42;
        lerpBoneRot(vrm, 'rightUpperArm', armR, 0, -1.22, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 0.25 + Math.max(0, armR) * 0.4, 0, f);
      } else {
        lerpBoneRot(vrm, 'rightUpperArm', -Math.sin(t * 1.8) * 0.03, 0, -1.24, f);
        lerpBoneRot(vrm, 'rightLowerArm', 0, 0.14, 0, f);
      }
    }

    // 3. Facial Expressions: Natural Auto-Blink + Emote Mood + Spatial Voice Lip-Sync
    const expr = vrm.expressionManager;
    if (expr) {
      // Natural periodic eye blink
      blinkTimerRef.current -= delta;
      if (blinkTimerRef.current <= 0 && blinkProgressRef.current === 0) {
        blinkProgressRef.current = 0.001;
      }
      let blinkWeight = 0;
      if (blinkProgressRef.current > 0) {
        blinkProgressRef.current += delta * 7.5;
        if (blinkProgressRef.current >= 1) {
          blinkProgressRef.current = 0;
          blinkTimerRef.current = 2.6 + Math.random() * 3.0;
        } else {
          blinkWeight = Math.sin(blinkProgressRef.current * Math.PI);
        }
      }
      expr.setValue('blink', curEmote === 'laugh' ? 0 : blinkWeight);

      // Emote mood expressions
      const targetHappy =
        curEmote === 'laugh' || curEmote === 'heart' || curEmote === 'wave' ? 0.85 : 0;
      const targetSurprised = curEmote === 'gasp' ? 0.9 : 0;
      const targetRelaxed = curEmote === 'tea' ? 0.65 : 0;

      const curHappy = expr.getValue('happy') ?? 0;
      const curSurprised = expr.getValue('surprised') ?? 0;
      const curRelaxed = expr.getValue('relaxed') ?? 0;
      const ef = Math.min(1, delta * 10);

      expr.setValue('happy', THREE.MathUtils.lerp(curHappy, targetHappy, ef));
      expr.setValue('surprised', THREE.MathUtils.lerp(curSurprised, targetSurprised, ef));
      expr.setValue('relaxed', THREE.MathUtils.lerp(curRelaxed, targetRelaxed, ef));

      // Real-time spatial voice lip-sync (vowel blendshapes)
      if (speaking) {
        const waveA = 0.25 + Math.abs(Math.sin(t * 15)) * 0.6;
        const waveI = Math.max(0, Math.sin(t * 11 + 1.2)) * 0.35;
        const waveO = Math.max(0, Math.cos(t * 9)) * 0.35;
        expr.setValue('aa', waveA);
        expr.setValue('ih', waveI);
        expr.setValue('ou', waveO);
      } else {
        expr.setValue('aa', THREE.MathUtils.lerp(expr.getValue('aa') ?? 0, 0, ef));
        expr.setValue('ih', THREE.MathUtils.lerp(expr.getValue('ih') ?? 0, 0, ef));
        expr.setValue('ou', THREE.MathUtils.lerp(expr.getValue('ou') ?? 0, 0, ef));
      }
    }

    // 4. Advance VRM humanoid, expressions, and spring-bone hair/clothes physics
    vrm.update(delta);
  });

  if (!vrm) return null;

  return (
    <group position={[0, modelYOffset, 0]} rotation={[0, Math.PI, 0]} scale={modelScale}>
      <primitive object={vrm.scene} />
      {rightHandNode &&
        heldProp !== 'none' &&
        createPortal(
          <HandheldPropMesh
            heldProp={heldProp}
            position={[0.04, -0.02, 0.05]}
            rotation={[Math.PI / 2.2, 0, 0]}
            scale={0.72}
          />,
          rightHandNode
        )}
    </group>
  );
};
