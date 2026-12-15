import React, { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PortalDefinition, RoomTheme, SeatDefinition } from '../../types';
import { sendDrawTopic, sendSit } from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';

export const InteractiveSeat: React.FC<{
  seat: SeatDefinition;
  theme: RoomTheme;
  isOccupied: boolean;
  isNearby: boolean;
}> = ({ seat, theme, isOccupied, isNearby }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const highlight = hasEnteredWorld && !isOccupied && (hovered || isNearby);

  const handleClick = (e: { stopPropagation: () => void }) => {
    if (!hasEnteredWorld) return;
    e.stopPropagation();
    if (!isOccupied) {
      sendSit(seat);
    }
  };

  return (
    <group
      position={[seat.x, 0, seat.z]}
      rotation={[0, seat.rotY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        if (!isOccupied) {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        if (!hasEnteredWorld) return;
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Highlight glow ring when nearby or hovered */}
      {highlight && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <ringGeometry args={[0.38, 0.5, 24]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Theme-specific 3D Chair / Log / Monobloc */}
      {theme === 'bonfire' ? (
        // Rustic Campfire Log Seat
        <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.21, 0.78, 12]} />
          <meshStandardMaterial color={highlight ? '#b45309' : '#78350f'} roughness={0.9} />
        </mesh>
      ) : theme === 'tambayan' ? (
        // Classic Plastic Monobloc Chair
        <group>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.06, 0.5]} />
            <meshStandardMaterial color={highlight ? '#fef08a' : '#f8fafc'} roughness={0.4} />
          </mesh>
          {/* Backrest */}
          <mesh position={[0, 0.66, -0.22]} rotation={[-0.1, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 0.56, 0.05]} />
            <meshStandardMaterial color={highlight ? '#fef08a' : '#f8fafc'} roughness={0.4} />
          </mesh>
          {/* 4 Plastic Legs */}
          {[
            [-0.21, -0.2],
            [0.21, -0.2],
            [-0.21, 0.2],
            [0.21, 0.2],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.18, lz]} castShadow>
              <cylinderGeometry args={[0.028, 0.024, 0.36, 8]} />
              <meshStandardMaterial color="#e2e8f0" />
            </mesh>
          ))}
        </group>
      ) : theme === 'kapihan' ? (
        // Cozy Cushioned Café Chair
        <group>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.09, 18]} />
            <meshStandardMaterial color={highlight ? '#fb923c' : '#c2410c'} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.68, -0.22]} castShadow>
            <boxGeometry args={[0.48, 0.42, 0.07]} />
            <meshStandardMaterial color="#78350f" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.19, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.18, 0.38, 12]} />
            <meshStandardMaterial color="#292524" metalness={0.4} roughness={0.5} />
          </mesh>
        </group>
      ) : (
        // Open Plaza Park Stool / Bench Seat
        <group>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.08, 0.48]} />
            <meshStandardMaterial color={highlight ? '#f59e0b' : '#92400e'} roughness={0.75} />
          </mesh>
          <mesh position={[-0.22, 0.18, 0]} castShadow>
            <boxGeometry args={[0.07, 0.36, 0.42]} />
            <meshStandardMaterial color="#334155" metalness={0.5} />
          </mesh>
          <mesh position={[0.22, 0.18, 0]} castShadow>
            <boxGeometry args={[0.07, 0.36, 0.42]} />
            <meshStandardMaterial color="#334155" metalness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const ChikaDeckProp: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const floatRef = React.useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (floatRef.current) {
      floatRef.current.position.y =
        0.16 + Math.sin(state.clock.getElapsedTime() * 3) * 0.03;
      floatRef.current.rotation.y = state.clock.getElapsedTime() * 0.8;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        sendDrawTopic();
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (!hasEnteredWorld) return;
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Card stack */}
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.3, 0.06, 0.42]} />
        <meshStandardMaterial
          color={hovered ? '#fbbf24' : '#f59e0b'}
          emissive="#d97706"
          emissiveIntensity={hovered ? 0.55 : 0.2}
        />
      </mesh>
      {/* Floating gem indicator */}
      <mesh ref={floatRef} position={[0, 0.16, 0]}>
        <octahedronGeometry args={[0.065, 0]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.8} />
      </mesh>

      {hovered && (
        <Html position={[0, 0.42, 0]} center zIndexRange={[25, 0]} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] shadow-lg whitespace-nowrap">
            🃏 Click to Flip Chika Card!
          </div>
        </Html>
      )}
    </group>
  );
};

export const RoundTable: React.FC<{
  position: [number, number, number];
  topColor?: string;
  withDeck?: boolean;
}> = ({ position, topColor = '#78350f', withDeck = true }) => (
  <group position={position}>
    <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.88, 0.85, 0.08, 24]} />
      <meshStandardMaterial color={topColor} roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.36, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.14, 0.72, 14]} />
      <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.03, 0]} receiveShadow>
      <cylinderGeometry args={[0.42, 0.45, 0.05, 16]} />
      <meshStandardMaterial color="#1e293b" metalness={0.5} />
    </mesh>
    {withDeck && <ChikaDeckProp position={[0, 0.76, 0]} />}
  </group>
);

export const StylizedTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  foliageColor?: string;
}> = ({ position, scale = 1, foliageColor = '#15803d' }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.8, 0]} castShadow>
      <cylinderGeometry args={[0.18, 0.26, 1.6, 10]} />
      <meshStandardMaterial color="#78350f" roughness={0.9} />
    </mesh>
    <mesh position={[0, 1.9, 0]} castShadow>
      <coneGeometry args={[1.15, 1.7, 10]} />
      <meshStandardMaterial color={foliageColor} roughness={0.75} />
    </mesh>
    <mesh position={[0, 2.75, 0]} castShadow>
      <coneGeometry args={[0.85, 1.4, 10]} />
      <meshStandardMaterial color={foliageColor} roughness={0.75} />
    </mesh>
  </group>
);

export const StorefrontPortal: React.FC<{ portal: PortalDefinition }> = ({ portal }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const ringRef = React.useRef<THREE.Mesh>(null);
  const openRoomModal = useGameStore((s) => s.openRoomModal);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.getElapsedTime() * 0.9;
    }
  });

  return (
    <group
      position={[portal.x, 0, portal.z]}
      rotation={[0, Math.atan2(-portal.x, -portal.z + 4), 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        openRoomModal('browse', portal.theme);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (!hasEnteredWorld) return;
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Storefront Kiosk Structure */}
      <mesh position={[0, 1.55, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 3.1, 1.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>

      {/* Striped / Colored Awning */}
      <mesh position={[0, 2.75, -0.05]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[4.1, 0.16, 1.3]} />
        <meshStandardMaterial color={portal.accent} roughness={0.5} />
      </mesh>

      {/* Glowing Portal Archway */}
      <mesh ref={ringRef} position={[0, 1.4, -0.25]}>
        <torusGeometry args={[1.05, 0.08, 12, 32]} />
        <meshStandardMaterial
          color={portal.accent}
          emissive={portal.accent}
          emissiveIntensity={hovered ? 1.4 : 0.75}
        />
      </mesh>
      <mesh position={[0, 1.4, -0.28]}>
        <circleGeometry args={[1.0, 28]} />
        <meshBasicMaterial
          color={portal.accent}
          transparent
          opacity={hovered ? 0.42 : 0.24}
        />
      </mesh>

      {/* Storefront Floating Sign (only during active gameplay so Lobby background stays clean) */}
      {hasEnteredWorld && (
        <Html position={[0, 3.55, -0.2]} center distanceFactor={13} zIndexRange={[25, 0]}>
          <div
            onClick={() => openRoomModal('browse', portal.theme)}
            className="cursor-pointer px-3.5 py-2 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-white/20 shadow-2xl text-center transition-transform hover:scale-105 whitespace-nowrap"
          >
            <div className="text-xs font-extrabold text-white tracking-wide">
              {portal.title}
            </div>
            <div className="text-[10px] text-slate-300">{portal.subtitle}</div>
            <div
              className="mt-1 inline-block px-2 py-0.5 rounded-full text-[9px] font-bold text-slate-950"
              style={{ backgroundColor: portal.accent }}
            >
              Click or Press [E]
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};
