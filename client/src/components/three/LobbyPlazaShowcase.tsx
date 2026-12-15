import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayerData } from '../../types';
import { useGameStore } from '../../store/useGameStore';
import { Avatar } from './Avatar';

export const LobbyPlazaShowcase: React.FC = () => {
  const { camera, gl } = useThree();

  const nickname = useGameStore((s) => s.nickname);
  const avatarColor = useGameStore((s) => s.avatarColor);
  const topStyle = useGameStore((s) => s.topStyle);
  const bottomStyle = useGameStore((s) => s.bottomStyle);
  const bottomColor = useGameStore((s) => s.bottomColor);
  const skinTone = useGameStore((s) => s.skinTone);
  const hairStyle = useGameStore((s) => s.hairStyle);
  const hairColor = useGameStore((s) => s.hairColor);
  const accessory = useGameStore((s) => s.accessory);
  const heldProp = useGameStore((s) => s.heldProp);
  const isOnboarded = useGameStore((s) => s.isOnboarded);
  const lobbyClosetOpen = useGameStore((s) => s.lobbyClosetOpen);
  const lobbyPreviewPose = useGameStore((s) => s.lobbyPreviewPose);

  const heroGroupRef = useRef<THREE.Group>(null);
  const yawOffsetRef = useRef<number>(-0.22);
  const draggingRef = useRef<boolean>(false);
  const lastXRef = useRef<number>(0);
  const lookTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0.25, 1.2, 3.5));

  const isCustomizing = !isOnboarded || lobbyClosetOpen;

  // Reset facing angle smoothly when toggling between Lobby view and Closet view
  useEffect(() => {
    yawOffsetRef.current = isCustomizing ? 0.15 : -0.22;
  }, [isCustomizing]);

  // Allow dragging anywhere on the 3D Plaza canvas to rotate your character 360°
  useEffect(() => {
    const dom = gl.domElement;

    const onDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastXRef.current = e.clientX;
    };

    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastXRef.current;
      lastXRef.current = e.clientX;
      yawOffsetRef.current += dx * 0.013;
    };

    const onUp = () => {
      draggingRef.current = false;
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [gl]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    if (heroGroupRef.current) {
      heroGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        heroGroupRef.current.rotation.y,
        yawOffsetRef.current,
        Math.min(1, delta * 12)
      );
    }

    const isDesktop = window.innerWidth >= 1024;
    let desiredCam: THREE.Vector3;
    let desiredLook: THREE.Vector3;

    if (isCustomizing) {
      if (isDesktop) {
        // Shift camera right so character (at x=0.9) sits cleanly on the open LEFT half of the screen
        desiredCam = new THREE.Vector3(1.68, 1.34, 8.55);
        desiredLook = new THREE.Vector3(1.62, 1.02, 5.9);
      } else {
        // On mobile/tablet, wardrobe drawer sits at bottom — frame character in upper half
        desiredCam = new THREE.Vector3(0.9, 1.18, 9.1);
        desiredLook = new THREE.Vector3(0.9, 0.62, 5.9);
      }
    } else {
      // Main Game Home Lobby: subtle cinematic sway framing hero character + Plaza fountain & portals
      const swayX = Math.sin(t * 0.35) * 0.32;
      const swayY = Math.cos(t * 0.28) * 0.06;
      desiredCam = new THREE.Vector3(0.18 + swayX, 1.56 + swayY, 9.45);
      desiredLook = new THREE.Vector3(0.25, 1.18, 3.6);
    }

    camera.position.lerp(desiredCam, Math.min(1, delta * 5.5));
    lookTargetRef.current.lerp(desiredLook, Math.min(1, delta * 5.5));
    camera.lookAt(lookTargetRef.current);
    camera.updateMatrixWorld();
  });

  const heroPlayer: PlayerData = {
    sessionId: 'lobby-hero',
    name: nickname || 'ChikaMate',
    avatarColor,
    topStyle,
    bottomStyle,
    bottomColor,
    skinTone,
    hairStyle,
    hairColor,
    accessory,
    heldProp,
    x: 0,
    y: 0,
    z: 0,
    rotY: 0,
    anim: lobbyPreviewPose.anim,
    seatId: '',
    tableGroup: '',
    emote: lobbyPreviewPose.emote,
    emoteTs: lobbyPreviewPose.emote ? Date.now() : 0,
    chatText: '',
    chatTs: 0,
    micEnabled: false,
    isSpeaking: false,
  };

  return (
    <group position={[0.9, 0, 5.9]}>
      {/* Subtle golden spotlight ring under character on the Plaza mosaic */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <ringGeometry args={[0.52, 0.64, 36]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.75} />
      </mesh>

      <group ref={heroGroupRef}>
        <Avatar
          player={heroPlayer}
          isLocal
          isHost={false}
          isPreview
          previewAnim={lobbyPreviewPose.anim}
          previewEmote={lobbyPreviewPose.emote}
        />
      </group>
    </group>
  );
};
