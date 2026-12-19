import React, { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlayerData } from '../../types';
import { useGameStore } from '../../store/useGameStore';
import { Avatar } from './Avatar';

const TurntableStage: React.FC<{
  player: PlayerData;
  yawOffset: number;
  autoSpin: boolean;
  previewAnim: 'idle' | 'walk';
  previewEmote: string;
}> = ({ player, yawOffset, autoSpin, previewAnim, previewEmote }) => {
  const spinRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!spinRef.current) return;
    if (autoSpin) {
      spinRef.current.rotation.y += delta * 0.45;
    } else {
      spinRef.current.rotation.y = THREE.MathUtils.lerp(
        spinRef.current.rotation.y,
        yawOffset,
        Math.min(1, delta * 14)
      );
    }
  });

  return (
    <group position={[0, -0.92, 0]}>
      {/* Glowing Game Pedestal */}
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <cylinderGeometry args={[1.05, 1.18, 0.16, 36]} />
        <meshStandardMaterial color="#1e293b" metalness={0.45} roughness={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[0.92, 1.03, 40]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <circleGeometry args={[0.92, 40]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} />
      </mesh>

      <group ref={spinRef}>
        <Avatar
          player={player}
          isLocal
          isHost={false}
          isPreview
          previewAnim={previewAnim}
          previewEmote={previewEmote}
        />
      </group>
    </group>
  );
};

export const AvatarStagePreview: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const nickname = useGameStore((s) => s.nickname);
  const gender = useGameStore((s) => s.gender);
  const avatarModel = useGameStore((s) => s.avatarModel);
  const avatarColor = useGameStore((s) => s.avatarColor);
  const topStyle = useGameStore((s) => s.topStyle);
  const bottomStyle = useGameStore((s) => s.bottomStyle);
  const bottomColor = useGameStore((s) => s.bottomColor);
  const skinTone = useGameStore((s) => s.skinTone);
  const hairStyle = useGameStore((s) => s.hairStyle);
  const hairColor = useGameStore((s) => s.hairColor);
  const accessory = useGameStore((s) => s.accessory);
  const heldProp = useGameStore((s) => s.heldProp);

  const [yaw, setYaw] = useState(0.25);
  const [dragging, setDragging] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [previewAnim, setPreviewAnim] = useState<'idle' | 'walk'>('idle');
  const [previewEmote, setPreviewEmote] = useState<string>('');
  const lastX = useRef(0);

  const previewPlayer: PlayerData = {
    sessionId: 'preview',
    name: nickname || 'ChikaMate',
    gender,
    avatarModel,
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
    anim: previewAnim,
    seatId: '',
    tableGroup: '',
    emote: previewEmote,
    emoteTs: previewEmote ? Date.now() : 0,
    chatText: '',
    chatTs: 0,
    micEnabled: false,
    isSpeaking: false,
  };

  const triggerPose = (anim: 'idle' | 'walk', emote = '') => {
    setPreviewAnim(anim);
    setPreviewEmote(emote);
  };

  return (
    <div
      className={`relative w-full ${
        compact ? 'h-64 sm:h-72' : 'h-72 sm:h-[380px]'
      } rounded-3xl overflow-hidden bg-gradient-to-b from-indigo-950/90 via-slate-900/90 to-amber-950/50 border border-white/15 shadow-inner select-none`}
      onPointerDown={(e) => {
        setDragging(true);
        setAutoSpin(false);
        lastX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        setYaw((prev) => prev + dx * 0.014);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
    >
      {/* Top Drag Hint Badge */}
      <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/10 text-[10px] font-bold text-slate-300 pointer-events-none">
        🔄 Drag to rotate 360°
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setAutoSpin((s) => !s);
        }}
        className={`absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
          autoSpin
            ? 'bg-amber-400 text-slate-950 border-amber-300'
            : 'bg-slate-950/70 text-slate-300 border-white/15 hover:text-white'
        }`}
      >
        {autoSpin ? '⟳ Spinning' : '⟳ Turntable'}
      </button>

      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 0.35, 3.35], fov: 42 }}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 5]} intensity={1.35} color="#fffbeb" castShadow />
        <pointLight position={[-3, 2, 2]} intensity={0.75} color="#38bdf8" />
        <pointLight position={[3, 1, -2]} intensity={0.75} color="#fb7185" />

        <TurntableStage
          player={previewPlayer}
          yawOffset={yaw}
          autoSpin={autoSpin}
          previewAnim={previewAnim}
          previewEmote={previewEmote}
        />
      </Canvas>

      {/* Pose & Emote Tester Bar */}
      <div className="absolute bottom-3 inset-x-3 z-10 flex items-center justify-center gap-1.5">
        {[
          { label: '✨ Stand', anim: 'idle' as const, emote: '' },
          { label: '🚶 Walk', anim: 'walk' as const, emote: '' },
          { label: '👋 Wave', anim: 'idle' as const, emote: 'wave' },
          { label: '🍵 Sip', anim: 'idle' as const, emote: 'tea' },
          { label: '🤣 Laugh', anim: 'idle' as const, emote: 'laugh' },
        ].map((btn) => {
          const active = previewAnim === btn.anim && previewEmote === btn.emote;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerPose(btn.anim, btn.emote);
              }}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold border backdrop-blur-md transition ${
                active
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                  : 'bg-slate-950/75 text-slate-200 border-white/15 hover:bg-slate-800/90'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
