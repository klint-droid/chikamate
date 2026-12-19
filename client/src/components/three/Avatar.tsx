import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { AVATAR_MODELS, CHIKA_EMOTES, PlayerData } from '../../types';
import { livePositions, networkTargets, useGameStore } from '../../store/useGameStore';
import { NameplateBillboard } from './NameplateBillboard';
import { VrmAvatarRenderer, VrmLoadState } from './vrm/VrmAvatarRenderer';
import { HandheldPropMesh } from './vrm/HandheldPropMesh';

interface AvatarProps {
  player: PlayerData;
  isLocal: boolean;
  isHost: boolean;
  isPreview?: boolean;
  previewAnim?: 'idle' | 'walk' | 'sit';
  previewEmote?: string;
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const Avatar: React.FC<AvatarProps> = ({
  player,
  isLocal,
  isHost,
  isPreview = false,
  previewAnim = 'idle',
  previewEmote = '',
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const liveAnimRef = useRef<'idle' | 'walk' | 'sit'>(player.anim || 'idle');
  const liveEmoteRef = useRef<string>(previewEmote || '');

  const customVrmUrl = useGameStore((s) => (isLocal || isPreview ? s.customVrmUrl : null));

  const vrmUrl = useMemo(() => {
    if ((isLocal || isPreview) && customVrmUrl) return customVrmUrl;
    const preset = AVATAR_MODELS.find((m) => m.id === player.avatarModel);
    return preset?.kind === 'vrm' && preset.url ? preset.url : null;
  }, [isLocal, isPreview, customVrmUrl, player.avatarModel]);

  const [vrmState, setVrmState] = useState<VrmLoadState>(vrmUrl ? 'loading' : 'missing');

  useEffect(() => {
    setVrmState(vrmUrl ? 'loading' : 'missing');
  }, [vrmUrl]);

  const handleVrmLoadState = useCallback((state: VrmLoadState) => {
    setVrmState(state);
  }, []);

  const showVrm = Boolean(vrmUrl) && vrmState === 'ready';
  const gender = player.gender === 'male' ? 'male' : 'female';
  const isFemale = gender === 'female';

  const [showBubble, setShowBubble] = useState(false);
  const [activeEmoteBubble, setActiveEmoteBubble] = useState<string | null>(null);

  useEffect(() => {
    if (!player.chatText || !player.chatTs) {
      setShowBubble(false);
      return;
    }
    const elapsed = Date.now() - player.chatTs;
    if (elapsed > 7500) {
      setShowBubble(false);
      return;
    }
    setShowBubble(true);
    const timer = window.setTimeout(() => setShowBubble(false), 7500 - elapsed);
    return () => clearTimeout(timer);
  }, [player.chatText, player.chatTs]);

  useEffect(() => {
    if (!player.emote || !player.emoteTs) {
      setActiveEmoteBubble(null);
      return;
    }
    const elapsed = Date.now() - player.emoteTs;
    if (elapsed > 3300) {
      setActiveEmoteBubble(null);
      return;
    }
    const found = CHIKA_EMOTES.find((e) => e.id === player.emote);
    setActiveEmoteBubble(found ? found.bubble : null);
    const timer = window.setTimeout(() => setActiveEmoteBubble(null), 3300 - elapsed);
    return () => clearTimeout(timer);
  }, [player.emote, player.emoteTs]);

  const outfitColor = useMemo(
    () => new THREE.Color(player.avatarColor || '#f97316'),
    [player.avatarColor]
  );
  const bottomCol = useMemo(
    () => new THREE.Color(player.bottomColor || '#1e293b'),
    [player.bottomColor]
  );
  const skinCol = useMemo(
    () => new THREE.Color(player.skinTone || '#fcd3b1'),
    [player.skinTone]
  );
  const hairCol = useMemo(
    () => new THREE.Color(player.hairColor || '#1c1917'),
    [player.hairColor]
  );

  const topStyle = player.topStyle || 'hoodie';
  const bottomStyle = player.bottomStyle || 'jeans';
  const hairStyle = player.hairStyle || 'short';

  useFrame((state, delta) => {
    if (!rootRef.current) return;
    const t = state.clock.getElapsedTime();

    let activeAnim: 'idle' | 'walk' | 'sit' = player.anim || 'idle';

    if (isPreview) {
      activeAnim = previewAnim;
    } else if (isLocal) {
      const lp = livePositions[player.sessionId];
      if (lp) {
        rootRef.current.position.set(lp.x, lp.y, lp.z);
        rootRef.current.rotation.y = lp.rotY;
        if (lp.anim) activeAnim = lp.anim;
      }
    } else {
      const target = networkTargets[player.sessionId] || player;
      activeAnim = target.anim || player.anim;
      const lerpFactor = Math.min(1, delta * 13);
      rootRef.current.position.x = THREE.MathUtils.lerp(
        rootRef.current.position.x,
        target.x,
        lerpFactor
      );
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        target.y,
        lerpFactor
      );
      rootRef.current.position.z = THREE.MathUtils.lerp(
        rootRef.current.position.z,
        target.z,
        lerpFactor
      );
      rootRef.current.rotation.y +=
        shortestAngleDiff(rootRef.current.rotation.y, target.rotY) * lerpFactor;

      livePositions[player.sessionId] = {
        x: rootRef.current.position.x,
        y: rootRef.current.position.y,
        z: rootRef.current.position.z,
        rotY: rootRef.current.rotation.y,
        anim: activeAnim,
      };
    }

    const emoteActive = isPreview
      ? previewEmote
      : Date.now() - player.emoteTs < 3000
      ? player.emote
      : '';

    // Feed 60fps animation/emote state into VrmAvatarRenderer without React re-renders
    liveAnimRef.current = activeAnim;
    liveEmoteRef.current = emoteActive;

    if (ringRef.current) {
      const pulse = player.isSpeaking ? 1.08 + Math.sin(t * 14) * 0.12 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }

    // Skip procedural chibi limb animation when VRM anime model is rendered
    if (!bodyRef.current) return;

    const isWalking = activeAnim === 'walk';
    const isSitting = activeAnim === 'sit';

    // Body bounce / sitting offset
    if (isSitting) {
      bodyRef.current.position.y = -0.18;
    } else if (isWalking) {
      bodyRef.current.position.y = Math.abs(Math.sin(t * 11)) * 0.075;
    } else {
      bodyRef.current.position.y = Math.sin(t * 2.5) * 0.025;
    }

    // Emote animations on body/head
    if (emoteActive === 'laugh') {
      bodyRef.current.position.y += Math.abs(Math.sin(t * 18)) * 0.11;
      if (headRef.current) headRef.current.rotation.x = Math.sin(t * 18) * 0.22;
    } else if (emoteActive === 'sideeye') {
      if (headRef.current) headRef.current.rotation.y = 0.45;
    } else if (emoteActive === 'gasp') {
      bodyRef.current.position.y += 0.06;
      if (headRef.current) headRef.current.rotation.x = -0.18;
    } else if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0, delta * 8);
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        Math.sin(t * 1.4) * 0.05,
        delta * 8
      );
    }

    // Legs
    if (leftLegRef.current && rightLegRef.current) {
      if (isSitting) {
        leftLegRef.current.rotation.x = -Math.PI / 2.2;
        rightLegRef.current.rotation.x = -Math.PI / 2.2;
      } else if (isWalking) {
        leftLegRef.current.rotation.x = Math.sin(t * 11) * 0.65;
        rightLegRef.current.rotation.x = -Math.sin(t * 11) * 0.65;
      } else {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
          leftLegRef.current.rotation.x,
          0,
          delta * 10
        );
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
          rightLegRef.current.rotation.x,
          0,
          delta * 10
        );
      }
    }

    // Arms
    if (leftArmRef.current && rightArmRef.current) {
      if (emoteActive === 'wave') {
        leftArmRef.current.rotation.z = 2.4 + Math.sin(t * 14) * 0.35;
        leftArmRef.current.rotation.x = 0;
      } else if (emoteActive === 'gasp') {
        leftArmRef.current.rotation.x = -1.9;
        leftArmRef.current.rotation.z = 0.3;
      } else {
        leftArmRef.current.rotation.z = 0.16;
        leftArmRef.current.rotation.x = isWalking ? -Math.sin(t * 11) * 0.55 : Math.sin(t * 2) * 0.05;
      }

      if (emoteActive === 'tea') {
        rightArmRef.current.rotation.x = -1.35 + Math.sin(t * 8) * 0.15;
        rightArmRef.current.rotation.z = -0.2;
      } else if (player.heldProp !== 'none') {
        rightArmRef.current.rotation.x = -0.75 + (isWalking ? Math.sin(t * 11) * 0.12 : 0);
        rightArmRef.current.rotation.z = -0.15;
      } else {
        rightArmRef.current.rotation.z = -0.16;
        rightArmRef.current.rotation.x = isWalking ? Math.sin(t * 11) * 0.55 : -Math.sin(t * 2) * 0.05;
      }
    }
  });

  // Sleeve color differs by topStyle ('varsity' gets cream sleeves, 'tee' gets short sleeves)
  const sleeveColor = topStyle === 'varsity' ? '#f8fafc' : outfitColor;
  const shoulderX = isFemale ? 0.33 : 0.38;
  const torsoRadius = isFemale ? 0.255 : 0.295;
  const torsoScaleY = isFemale ? 0.98 : 1.05;

  return (
    <group
      ref={rootRef}
      position={isPreview ? [0, 0, 0] : [player.x, player.y, player.z]}
      rotation={isPreview ? [0, 0, 0] : [0, player.rotY, 0]}
    >
      {/* Ground Presence / Voice Ring */}
      {!isPreview && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.42, 0.54, 32]} />
          <meshBasicMaterial
            color={player.isSpeaking ? '#22c55e' : isLocal ? '#f59e0b' : '#94a3b8'}
            transparent
            opacity={player.isSpeaking ? 0.95 : isLocal ? 0.65 : 0.28}
          />
        </mesh>
      )}

      {/* GPU-Locked WebGL Billboard Nameplate & Speech Bubble (Attached outside bouncing bodyRef!) */}
      {!isPreview && (
        <NameplateBillboard
          name={player.name}
          avatarColor={player.avatarColor}
          isLocal={isLocal}
          isHost={isHost}
          micEnabled={player.micEnabled}
          isSpeaking={player.isSpeaking}
          chatText={showBubble && player.chatText ? player.chatText : null}
          emoteText={activeEmoteBubble}
        />
      )}

      {/* Anime VRM Avatar (renders when a .vrm file exists in /models/ or loaded locally) */}
      {vrmUrl && (
        <VrmAvatarRenderer
          url={vrmUrl}
          gender={gender}
          anim={isPreview ? previewAnim : player.anim || 'idle'}
          emote={isPreview ? previewEmote : player.emote || ''}
          heldProp={player.heldProp}
          isSpeaking={player.isSpeaking}
          liveAnimRef={liveAnimRef}
          liveEmoteRef={liveEmoteRef}
          onLoadState={handleVrmLoadState}
        />
      )}

      {/* Fallback / Classic Procedural Body (gender-styled Chibi when no VRM is loaded) */}
      {!showVrm && (
      <group ref={bodyRef}>
        {/* Pleated Skirt Option */}
        {bottomStyle === 'skirt' && (
          <mesh position={[0, 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.38, 0.26, 18]} />
            <meshStandardMaterial color={bottomCol} roughness={0.6} />
          </mesh>
        )}

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.15, 0.43, 0]}>
          {bottomStyle === 'jeans' ? (
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.095, 0.2, 8, 12]} />
              <meshStandardMaterial color={bottomCol} roughness={0.7} />
            </mesh>
          ) : bottomStyle === 'shorts' ? (
            <>
              <mesh position={[0, -0.09, 0]} castShadow>
                <cylinderGeometry args={[0.105, 0.1, 0.17, 12]} />
                <meshStandardMaterial color={bottomCol} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.23, 0]} castShadow>
                <cylinderGeometry args={[0.082, 0.075, 0.16, 12]} />
                <meshStandardMaterial color={skinCol} roughness={0.5} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.19, 0]} castShadow>
              <capsuleGeometry args={[0.082, 0.19, 8, 12]} />
              <meshStandardMaterial color={skinCol} roughness={0.5} />
            </mesh>
          )}
          {/* Left Sneaker */}
          <mesh position={[0, -0.35, 0.03]} castShadow>
            <boxGeometry args={[0.16, 0.1, 0.23]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.15, 0.43, 0]}>
          {bottomStyle === 'jeans' ? (
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.095, 0.2, 8, 12]} />
              <meshStandardMaterial color={bottomCol} roughness={0.7} />
            </mesh>
          ) : bottomStyle === 'shorts' ? (
            <>
              <mesh position={[0, -0.09, 0]} castShadow>
                <cylinderGeometry args={[0.105, 0.1, 0.17, 12]} />
                <meshStandardMaterial color={bottomCol} roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.23, 0]} castShadow>
                <cylinderGeometry args={[0.082, 0.075, 0.16, 12]} />
                <meshStandardMaterial color={skinCol} roughness={0.5} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.19, 0]} castShadow>
              <capsuleGeometry args={[0.082, 0.19, 8, 12]} />
              <meshStandardMaterial color={skinCol} roughness={0.5} />
            </mesh>
          )}
          {/* Right Sneaker */}
          <mesh position={[0, -0.35, 0.03]} castShadow>
            <boxGeometry args={[0.16, 0.1, 0.23]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>

        {/* Torso Base (subtle silhouette difference between Female & Male) */}
        <mesh position={[0, 0.78, 0]} scale={[1, torsoScaleY, isFemale ? 0.92 : 1]} castShadow>
          <capsuleGeometry args={[torsoRadius, 0.34, 12, 18]} />
          <meshStandardMaterial color={outfitColor} roughness={0.48} />
        </mesh>

        {/* Top Clothing Details by Style */}
        {topStyle === 'hoodie' && (
          <>
            {/* Hood ring */}
            <mesh position={[0, 1.05, -0.02]}>
              <torusGeometry args={[0.19, 0.055, 8, 20]} />
              <meshStandardMaterial color={outfitColor} roughness={0.5} />
            </mesh>
            {/* Kangaroo front pocket */}
            <mesh position={[0, 0.65, 0.26]}>
              <boxGeometry args={[0.28, 0.15, 0.06]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.22} />
            </mesh>
          </>
        )}

        {topStyle === 'varsity' && (
          <>
            {/* White varsity snap placket */}
            <mesh position={[0, 0.79, 0.275]}>
              <boxGeometry args={[0.06, 0.44, 0.04]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            {/* Ribbed varsity waist & collar */}
            <mesh position={[0, 1.04, 0.02]}>
              <torusGeometry args={[0.17, 0.045, 8, 20]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
            <mesh position={[-0.12, 0.88, 0.265]}>
              <sphereGeometry args={[0.04, 10, 10]} />
              <meshStandardMaterial color="#facc15" />
            </mesh>
          </>
        )}

        {topStyle === 'barong' && (
          <>
            {/* Crisp embroidered front panel */}
            <mesh position={[0, 0.82, 0.27]}>
              <boxGeometry args={[0.22, 0.38, 0.04]} />
              <meshStandardMaterial color="#fef3c7" roughness={0.4} />
            </mesh>
            {/* Structured collar */}
            <mesh position={[0, 1.05, 0.03]}>
              <torusGeometry args={[0.17, 0.042, 8, 20]} />
              <meshStandardMaterial color="#fffbeb" />
            </mesh>
          </>
        )}

        {topStyle === 'tee' && (
          <>
            {/* Graphic chest stripe */}
            <mesh position={[0, 0.84, 0.27]}>
              <boxGeometry args={[0.32, 0.11, 0.035]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </>
        )}

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-shoulderX, 0.96, 0]}>
          {topStyle === 'tee' ? (
            <>
              {/* Short Tee Sleeve */}
              <mesh position={[0, -0.09, 0]} castShadow>
                <cylinderGeometry args={[0.092, 0.088, 0.16, 12]} />
                <meshStandardMaterial color={outfitColor} roughness={0.48} />
              </mesh>
              {/* Bare Forearm */}
              <mesh position={[0, -0.24, 0]} castShadow>
                <cylinderGeometry args={[0.072, 0.068, 0.18, 12]} />
                <meshStandardMaterial color={skinCol} roughness={0.5} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.08, 0.22, 8, 12]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.45} />
            </mesh>
          )}
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.082, 12, 12]} />
            <meshStandardMaterial color={skinCol} roughness={0.5} />
          </mesh>
        </group>

        {/* Right Arm + Handheld Chika Prop */}
        <group ref={rightArmRef} position={[shoulderX, 0.96, 0]}>
          {topStyle === 'tee' ? (
            <>
              <mesh position={[0, -0.09, 0]} castShadow>
                <cylinderGeometry args={[0.092, 0.088, 0.16, 12]} />
                <meshStandardMaterial color={outfitColor} roughness={0.48} />
              </mesh>
              <mesh position={[0, -0.24, 0]} castShadow>
                <cylinderGeometry args={[0.072, 0.068, 0.18, 12]} />
                <meshStandardMaterial color={skinCol} roughness={0.5} />
              </mesh>
            </>
          ) : (
            <mesh position={[0, -0.18, 0]} castShadow>
              <capsuleGeometry args={[0.08, 0.22, 8, 12]} />
              <meshStandardMaterial color={sleeveColor} roughness={0.45} />
            </mesh>
          )}
          <mesh position={[0, -0.35, 0]}>
            <sphereGeometry args={[0.082, 12, 12]} />
            <meshStandardMaterial color={skinCol} roughness={0.5} />
          </mesh>

          {/* Handheld Chika Prop (shared with VRM renderer) */}
          <HandheldPropMesh
            heldProp={player.heldProp}
            position={[0, -0.38, player.heldProp === 'isaw' ? 0.16 : 0.14]}
            rotation={[player.heldProp === 'isaw' ? Math.PI / 2.6 : Math.PI / 3, 0, 0]}
          />
        </group>

        {/* Chibi Head */}
        <group ref={headRef} position={[0, 1.42, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.34, 24, 24]} />
            <meshStandardMaterial color={skinCol} roughness={0.45} />
          </mesh>

          {/* Base Hair Cap */}
          <mesh position={[0, 0.06, -0.03]} castShadow>
            <sphereGeometry args={[0.355, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color={hairCol} roughness={0.75} />
          </mesh>

          {/* Hairstyle Variations */}
          {hairStyle === 'bob' && (
            <>
              <mesh position={[-0.29, -0.06, -0.02]} castShadow>
                <capsuleGeometry args={[0.09, 0.24, 8, 12]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
              <mesh position={[0.29, -0.06, -0.02]} castShadow>
                <capsuleGeometry args={[0.09, 0.24, 8, 12]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
              <mesh position={[0, -0.08, -0.26]} castShadow>
                <boxGeometry args={[0.52, 0.32, 0.14]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
            </>
          )}

          {hairStyle === 'spiky' && (
            <group position={[0, 0.36, 0]}>
              <mesh position={[0, 0.05, 0.04]} rotation={[0.3, 0, 0]}>
                <coneGeometry args={[0.11, 0.24, 7]} />
                <meshStandardMaterial color={hairCol} roughness={0.7} />
              </mesh>
              <mesh position={[-0.14, 0.02, 0]} rotation={[0, 0, 0.45]}>
                <coneGeometry args={[0.1, 0.22, 7]} />
                <meshStandardMaterial color={hairCol} roughness={0.7} />
              </mesh>
              <mesh position={[0.14, 0.02, 0]} rotation={[0, 0, -0.45]}>
                <coneGeometry args={[0.1, 0.22, 7]} />
                <meshStandardMaterial color={hairCol} roughness={0.7} />
              </mesh>
            </group>
          )}

          {hairStyle === 'long' && (
            <>
              <mesh position={[-0.29, -0.2, -0.04]} castShadow>
                <capsuleGeometry args={[0.095, 0.5, 8, 12]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
              <mesh position={[0.29, -0.2, -0.04]} castShadow>
                <capsuleGeometry args={[0.095, 0.5, 8, 12]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
              <mesh position={[0, -0.24, -0.26]} castShadow>
                <boxGeometry args={[0.56, 0.62, 0.14]} />
                <meshStandardMaterial color={hairCol} roughness={0.75} />
              </mesh>
            </>
          )}

          {hairStyle === 'ponytail' && (
            <group position={[0, 0.14, -0.34]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.08, 0.025, 8, 16]} />
                <meshStandardMaterial color={outfitColor} />
              </mesh>
              <mesh position={[0, -0.22, -0.08]} rotation={[0.22, 0, 0]} castShadow>
                <capsuleGeometry args={[0.1, 0.38, 8, 12]} />
                <meshStandardMaterial color={hairCol} roughness={0.72} />
              </mesh>
            </group>
          )}

          {hairStyle === 'bun' && (
            <group position={[0, 0.42, -0.08]}>
              <mesh castShadow>
                <sphereGeometry args={[0.15, 14, 14]} />
                <meshStandardMaterial color={hairCol} roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.11, 0.025, 8, 16]} />
                <meshStandardMaterial color={outfitColor} />
              </mesh>
            </group>
          )}

          {/* Eyes (Gender-styled Anime Lashes vs Defined Brows) */}
          <mesh position={[-0.11, 0.02, 0.31]} scale={isFemale ? [1.08, 1.18, 1] : [1, 0.96, 1]}>
            <sphereGeometry args={[0.038, 12, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} />
          </mesh>
          <mesh position={[0.11, 0.02, 0.31]} scale={isFemale ? [1.08, 1.18, 1] : [1, 0.96, 1]}>
            <sphereGeometry args={[0.038, 12, 12]} />
            <meshStandardMaterial color="#0f172a" roughness={0.2} />
          </mesh>
          <mesh position={[-0.098, 0.035, 0.342]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.122, 0.035, 0.342]}>
            <sphereGeometry args={[0.012, 8, 8]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {isFemale ? (
            <>
              {/* Subtle Anime Eyelashes */}
              <mesh position={[-0.145, 0.048, 0.32]} rotation={[0, 0, -0.35]}>
                <boxGeometry args={[0.035, 0.01, 0.01]} />
                <meshBasicMaterial color="#0f172a" />
              </mesh>
              <mesh position={[0.145, 0.048, 0.32]} rotation={[0, 0, 0.35]}>
                <boxGeometry args={[0.035, 0.01, 0.01]} />
                <meshBasicMaterial color="#0f172a" />
              </mesh>
            </>
          ) : (
            <>
              {/* Defined Male Anime Eyebrows */}
              <mesh position={[-0.11, 0.088, 0.322]} rotation={[0, 0, -0.08]}>
                <boxGeometry args={[0.095, 0.018, 0.015]} />
                <meshBasicMaterial color={hairCol} />
              </mesh>
              <mesh position={[0.11, 0.088, 0.322]} rotation={[0, 0, 0.08]}>
                <boxGeometry args={[0.095, 0.018, 0.015]} />
                <meshBasicMaterial color={hairCol} />
              </mesh>
            </>
          )}

          {/* Rosy Blush */}
          <mesh position={[-0.18, -0.05, 0.28]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={isFemale ? 0.58 : 0.22} />
          </mesh>
          <mesh position={[0.18, -0.05, 0.28]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshBasicMaterial color="#fb7185" transparent opacity={isFemale ? 0.58 : 0.22} />
          </mesh>

          {/* Mouth */}
          <mesh
            position={[0, -0.09, 0.322]}
            scale={player.isSpeaking ? [1.2, 1.4, 1] : [1, 0.45, 1]}
          >
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshBasicMaterial color="#be123c" />
          </mesh>

          {/* Accessory: Street Cap */}
          {player.accessory === 'cap' && (
            <group position={[0, 0.16, 0.02]} rotation={[-0.12, 0, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.368, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
                <meshStandardMaterial color={outfitColor} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.02, 0.28]} rotation={[0.15, 0, 0]}>
                <boxGeometry args={[0.42, 0.03, 0.26]} />
                <meshStandardMaterial color={outfitColor} roughness={0.5} />
              </mesh>
            </group>
          )}

          {/* Accessory: Cool Shades */}
          {player.accessory === 'glasses' && (
            <group position={[0, 0.03, 0.33]}>
              <mesh position={[-0.11, 0, 0]}>
                <boxGeometry args={[0.15, 0.09, 0.03]} />
                <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
              </mesh>
              <mesh position={[0.11, 0, 0]}>
                <boxGeometry args={[0.15, 0.09, 0.03]} />
                <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.01, 0]}>
                <boxGeometry args={[0.09, 0.025, 0.025]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.8} />
              </mesh>
            </group>
          )}

          {/* Accessory: Cat / Gamer Headset */}
          {player.accessory === 'headset' && (
            <group>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.37, 0.03, 10, 24, Math.PI]} />
                <meshStandardMaterial color="#38bdf8" metalness={0.4} roughness={0.3} />
              </mesh>
              {/* Cute Cat Ears on Headset */}
              <mesh position={[-0.22, 0.35, 0]} rotation={[0, 0, 0.35]}>
                <coneGeometry args={[0.075, 0.14, 4]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35} />
              </mesh>
              <mesh position={[0.22, 0.35, 0]} rotation={[0, 0, -0.35]}>
                <coneGeometry args={[0.075, 0.14, 4]} />
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35} />
              </mesh>
              <mesh position={[-0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.1, 0.1, 0.08, 14]} />
                <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.4} />
              </mesh>
              <mesh position={[0.36, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.1, 0.1, 0.08, 14]} />
                <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.4} />
              </mesh>
            </group>
          )}

          {/* Accessory: Tropical Island Flower */}
          {player.accessory === 'flower' && (
            <group position={[-0.29, 0.14, 0.18]} rotation={[0, -0.5, 0.3]}>
              {[0, 1, 2, 3, 4].map((idx) => {
                const a = (idx / 5) * Math.PI * 2;
                return (
                  <mesh key={idx} position={[Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0]}>
                    <sphereGeometry args={[0.048, 10, 10]} />
                    <meshStandardMaterial color="#fff1f2" />
                  </mesh>
                );
              })}
              <mesh position={[0, 0, 0.02]}>
                <sphereGeometry args={[0.036, 10, 10]} />
                <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.3} />
              </mesh>
            </group>
          )}

          {/* Accessory: Chika Royal Crown */}
          {player.accessory === 'crown' && (
            <group position={[0, 0.37, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.2, 0.17, 0.12, 16]} />
                <meshStandardMaterial color="#facc15" metalness={0.7} roughness={0.25} />
              </mesh>
              {[0, 1, 2, 3, 4].map((idx) => {
                const a = (idx / 5) * Math.PI * 2;
                return (
                  <mesh
                    key={idx}
                    position={[Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17]}
                  >
                    <coneGeometry args={[0.045, 0.1, 6]} />
                    <meshStandardMaterial color="#eab308" metalness={0.7} roughness={0.2} />
                  </mesh>
                );
              })}
              <mesh position={[0, 0, 0.18]}>
                <octahedronGeometry args={[0.035, 0]} />
                <meshStandardMaterial color="#f43f5e" emissive="#e11d48" emissiveIntensity={0.6} />
              </mesh>
            </group>
          )}
        </group>
      </group>
      )}
    </group>
  );
};
