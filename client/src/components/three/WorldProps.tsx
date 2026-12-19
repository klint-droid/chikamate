import React, { useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PortalDefinition, RoomTheme, SeatDefinition } from '../../types';
import { sendDrawTopic, sendSit } from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';
import {
  getBarkTextures,
  getStoneTextures,
  getWoodPlankTextures,
} from './env/proceduralTextures';
import { RealisticTree } from './env/RpgDetails';

export const InteractiveSeat: React.FC<{
  seat: SeatDefinition;
  theme: RoomTheme;
  isOccupied: boolean;
  isNearby: boolean;
}> = ({ seat, theme, isOccupied, isNearby }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const highlight = hasEnteredWorld && !isOccupied && (hovered || isNearby);
  const bark = useMemo(() => getBarkTextures(1, 1.5), []);
  const wood = useMemo(() => getWoodPlankTextures(1, 1), []);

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
          <ringGeometry args={[0.42, 0.54, 28]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} />
        </mesh>
      )}

      {/* Theme-specific Crafted RPG Chair / Log / Monobloc / Bench */}
      {theme === 'bonfire' ? (
        // Weathered Campfire Bark Log with Cut End-Grain Caps & Resting Support Wedges
        <group>
          <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.22, 0.88, 14]} />
            <meshStandardMaterial
              map={bark.map}
              bumpMap={bark.bumpMap}
              bumpScale={0.045}
              color={highlight ? '#d97706' : '#85583a'}
              roughness={0.94}
            />
          </mesh>
          {/* Cut end-grain rings */}
          {[-0.445, 0.445].map((ex, i) => (
            <mesh key={i} position={[ex, 0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <circleGeometry args={[0.19, 14]} />
              <meshStandardMaterial color="#c89d6b" roughness={0.88} />
            </mesh>
          ))}
        </group>
      ) : theme === 'tambayan' ? (
        // Classic Filipino Plastic Monobloc Chair w/ Armrests & Slatted Back
        <group>
          <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.05, 0.48]} />
            <meshStandardMaterial
              color={highlight ? '#fef08a' : '#f1f5f9'}
              roughness={0.38}
              metalness={0.05}
            />
          </mesh>
          {/* Backrest sides + curved horizontal slats */}
          <mesh position={[-0.22, 0.64, -0.22]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.56, 0.045]} />
            <meshStandardMaterial color={highlight ? '#fef08a' : '#e2e8f0'} roughness={0.38} />
          </mesh>
          <mesh position={[0.22, 0.64, -0.22]} rotation={[-0.12, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.56, 0.045]} />
            <meshStandardMaterial color={highlight ? '#fef08a' : '#e2e8f0'} roughness={0.38} />
          </mesh>
          {[0.52, 0.66, 0.8].map((by, i) => (
            <mesh key={i} position={[0, by, -0.22 - (i - 1) * 0.015]} rotation={[-0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.42, 0.09, 0.035]} />
              <meshStandardMaterial color={highlight ? '#fef08a' : '#f8fafc'} roughness={0.38} />
            </mesh>
          ))}
          {/* Armrests */}
          {[-0.25, 0.25].map((ax, i) => (
            <group key={i}>
              <mesh position={[ax, 0.53, 0.0]} castShadow>
                <boxGeometry args={[0.055, 0.035, 0.46]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.38} />
              </mesh>
              <mesh position={[ax, 0.44, 0.19]} castShadow>
                <boxGeometry args={[0.045, 0.17, 0.045]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
            </group>
          ))}
          {/* 4 Slightly Flared Legs */}
          {[
            [-0.21, -0.2, 0.05],
            [0.21, -0.2, -0.05],
            [-0.21, 0.2, 0.05],
            [0.21, 0.2, -0.05],
          ].map(([lx, lz, tilt], i) => (
            <mesh key={i} position={[lx, 0.18, lz]} rotation={[0, 0, tilt]} castShadow>
              <cylinderGeometry args={[0.03, 0.022, 0.37, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.42} />
            </mesh>
          ))}
        </group>
      ) : theme === 'kapihan' || seat.tableGroup.startsWith('study-') || seat.tableGroup === 'sidewalk-cafe' ? (
        // Cozy Upholstered Oak Café / Study Chair w/ Tapered Legs & Back Spindles
        <group>
          {/* Wooden seat apron */}
          <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.5, 0.05, 0.48]} />
            <meshStandardMaterial map={wood.map} color="#7c4a2a" roughness={0.55} />
          </mesh>
          {/* Plush stitched cushion */}
          <mesh position={[0, 0.39, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.25, 0.26, 0.07, 20]} />
            <meshStandardMaterial
              color={
                highlight
                  ? '#fb923c'
                  : seat.tableGroup.startsWith('study-')
                  ? '#047857'
                  : seat.tableGroup === 'sidewalk-cafe'
                  ? '#b45309'
                  : '#9a3412'
              }
              roughness={0.82}
            />
          </mesh>
          {/* Backrest frame & spindles */}
          <mesh position={[0, 0.78, -0.22]} rotation={[-0.08, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 0.09, 0.055]} />
            <meshStandardMaterial color="#5c3317" roughness={0.58} />
          </mesh>
          {[-0.2, -0.07, 0.07, 0.2].map((sx, i) => (
            <mesh key={i} position={[sx, 0.56, -0.21]} rotation={[-0.08, 0, 0]} castShadow>
              <cylinderGeometry args={[0.02, 0.022, 0.42, 8]} />
              <meshStandardMaterial color="#451a03" roughness={0.62} />
            </mesh>
          ))}
          {/* 4 Tapered Oak Legs w/ Brass Foot Caps */}
          {[
            [-0.2, -0.19],
            [0.2, -0.19],
            [-0.2, 0.19],
            [0.2, 0.19],
          ].map(([lx, lz], i) => (
            <group key={i} position={[lx, 0, lz]}>
              <mesh position={[0, 0.18, 0]} castShadow>
                <cylinderGeometry args={[0.026, 0.018, 0.35, 8]} />
                <meshStandardMaterial color="#451a03" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.025, 0]}>
                <cylinderGeometry args={[0.02, 0.019, 0.05, 8]} />
                <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>
      ) : (
        // Open Plaza Rustic Slatted Timber Bench Seat w/ Cast-Iron Frame
        <group>
          {[-0.16, 0, 0.16].map((sz, i) => (
            <mesh key={i} position={[0, 0.36, sz]} castShadow receiveShadow>
              <boxGeometry args={[0.62, 0.055, 0.12]} />
              <meshStandardMaterial
                map={wood.map}
                color={highlight ? '#f59e0b' : '#a46434'}
                roughness={0.72}
              />
            </mesh>
          ))}
          {/* Wrought-iron bench legs & side scrolls */}
          {[-0.25, 0.25].map((lx, i) => (
            <group key={i} position={[lx, 0, 0]}>
              <mesh position={[0, 0.18, 0.16]} castShadow>
                <boxGeometry args={[0.055, 0.36, 0.06]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.18, -0.16]} castShadow>
                <boxGeometry args={[0.055, 0.36, 0.06]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.31, 0]}>
                <boxGeometry args={[0.05, 0.045, 0.38]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
              </mesh>
            </group>
          ))}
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
        0.19 + Math.sin(state.clock.getElapsedTime() * 3) * 0.032;
      floatRef.current.rotation.y = state.clock.getElapsedTime() * 1.1;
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
      {/* Ornate gold-edged Chika card stack */}
      <mesh position={[0, 0.025, 0]} castShadow>
        <boxGeometry args={[0.3, 0.05, 0.42]} />
        <meshStandardMaterial
          color={hovered ? '#fbbf24' : '#d97706'}
          metalness={0.25}
          roughness={0.35}
          emissive="#b45309"
          emissiveIntensity={hovered ? 0.55 : 0.16}
        />
      </mesh>
      <mesh position={[0, 0.055, 0]}>
        <boxGeometry args={[0.26, 0.012, 0.38]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.45} />
      </mesh>
      {/* Floating RPG Quest-like gem indicator */}
      <mesh ref={floatRef} position={[0, 0.19, 0]}>
        <octahedronGeometry args={[0.068, 0]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={1.2}
          roughness={0.1}
          metalness={0.3}
        />
      </mesh>

      {hovered && (
        <Html position={[0, 0.44, 0]} center zIndexRange={[25, 0]} style={{ pointerEvents: 'none' }}>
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
}> = ({ position, topColor = '#9a5a2c', withDeck = true }) => {
  const wood = useMemo(() => getWoodPlankTextures(2, 2), []);

  return (
    <group position={position}>
      {/* Wood-grain Tabletop */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.88, 0.85, 0.075, 28]} />
        <meshStandardMaterial
          map={wood.map}
          bumpMap={wood.bumpMap}
          bumpScale={0.018}
          color={topColor}
          roughness={0.46}
        />
      </mesh>
      {/* Subtle Brass Edge Trim Ring */}
      <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.875, 0.022, 8, 36]} />
        <meshStandardMaterial color="#b45309" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Turned Cast-Iron Pedestal Column */}
      <mesh position={[0, 0.36, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 0.68, 16]} />
        <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <torusGeometry args={[0.125, 0.028, 8, 18]} />
        <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.32} />
      </mesh>
      {/* Heavy Pedestal Foot */}
      <mesh position={[0, 0.035, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.38, 0.48, 0.07, 20]} />
        <meshStandardMaterial color="#1e293b" metalness={0.72} roughness={0.4} />
      </mesh>
      {/* Cozy Tabletop Decor: Ceramic Mug & Small Warm Candle Lantern */}
      <group position={[-0.42, 0.76, 0.24]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.048, 0.11, 14]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.106, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.046, 12]} />
          <meshStandardMaterial color="#451a03" roughness={0.2} />
        </mesh>
      </group>
      <group position={[0.45, 0.76, -0.2]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 0.08, 12]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={2.0}
          />
        </mesh>
      </group>
      {withDeck && <ChikaDeckProp position={[0, 0.758, 0]} />}
    </group>
  );
};

// Re-export RealisticTree as StylizedTree for backward compatibility
export const StylizedTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  foliageColor?: string;
}> = ({ position, scale = 1, foliageColor = '#2f6d2c' }) => (
  <RealisticTree position={position} scale={scale} foliageBase={foliageColor} />
);

/**
 * Timber-framed RPG cottage/tavern storefront portal kiosk with stone base,
 * pitched shingle roof, glowing windows, hanging lantern, and portal archway.
 */
export const StorefrontPortal: React.FC<{ portal: PortalDefinition }> = ({ portal }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const ringRef = React.useRef<THREE.Mesh>(null);
  const innerRingRef = React.useRef<THREE.Mesh>(null);
  const openRoomModal = useGameStore((s) => s.openRoomModal);
  const stone = useMemo(() => getStoneTextures(2, 1), []);
  const wood = useMemo(() => getWoodPlankTextures(2, 2), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (ringRef.current) ringRef.current.rotation.z = t * 0.75;
    if (innerRingRef.current) innerRingRef.current.rotation.z = -t * 1.1;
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
      {/* Stone Foundation Plinth */}
      <mesh position={[0, 0.25, -1.15]} castShadow receiveShadow>
        <boxGeometry args={[4.25, 0.5, 2.35]} />
        <meshStandardMaterial
          map={stone.map}
          bumpMap={stone.bumpMap}
          bumpScale={0.035}
          color="#9e998f"
          roughness={0.86}
        />
      </mesh>

      {/* Main Timber-Framed Plaster Wall Body */}
      <mesh position={[0, 1.75, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[3.9, 2.6, 1.9]} />
        <meshStandardMaterial color="#e8dcc8" roughness={0.88} />
      </mesh>

      {/* Dark Oak Corner Timber Posts */}
      {[
        [-1.92, -0.26],
        [1.92, -0.26],
        [-1.92, -2.12],
        [1.92, -2.12],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.75, pz]} castShadow>
          <boxGeometry args={[0.2, 2.68, 0.2]} />
          <meshStandardMaterial map={wood.map} color="#5c3317" roughness={0.78} />
        </mesh>
      ))}
      {/* Horizontal Timber Beam */}
      <mesh position={[0, 2.98, -0.26]} castShadow>
        <boxGeometry args={[4.15, 0.18, 0.22]} />
        <meshStandardMaterial map={wood.map} color="#5c3317" roughness={0.78} />
      </mesh>

      {/* Glowing Warm Mullioned Side Windows */}
      {[-1.38, 1.38].map((wx, i) => (
        <group key={i} position={[wx, 1.78, -0.24]}>
          <mesh>
            <boxGeometry args={[0.68, 0.88, 0.06]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#f59e0b"
              emissiveIntensity={0.75}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <boxGeometry args={[0.74, 0.06, 0.04]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <boxGeometry args={[0.06, 0.92, 0.04]} />
            <meshStandardMaterial color="#451a03" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* Pitched Shingle Gable Roof */}
      <group position={[0, 3.38, -1.2]}>
        <mesh position={[0, 0, 0.65]} rotation={[0.52, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.55, 0.18, 1.72]} />
          <meshStandardMaterial color={portal.accent} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0, -0.65]} rotation={[-0.52, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.55, 0.18, 1.72]} />
          <meshStandardMaterial color={portal.accent} roughness={0.68} />
        </mesh>
        {/* Ridge Beam */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[4.62, 0.18, 0.24]} />
          <meshStandardMaterial color="#3b2112" roughness={0.75} />
        </mesh>
      </group>

      {/* Striped Fabric Awning Front Overhang */}
      <mesh position={[0, 2.7, 0.25]} rotation={[0.3, 0, 0]} castShadow>
        <boxGeometry args={[4.2, 0.12, 1.15]} />
        <meshStandardMaterial color={portal.accent} roughness={0.58} />
      </mesh>
      {/* Subtle hanging front awning lanterns */}
      {[-1.7, 1.7].map((lx, i) => (
        <mesh key={i} position={[lx, 2.38, 0.65]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fbbf24"
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}

      {/* Ornate Double-Ring Glowing Portal Archway */}
      <group position={[0, 1.48, -0.2]}>
        <mesh ref={ringRef}>
          <torusGeometry args={[1.05, 0.075, 12, 36]} />
          <meshStandardMaterial
            color={portal.accent}
            emissive={portal.accent}
            emissiveIntensity={hovered ? 1.75 : 0.95}
            metalness={0.55}
            roughness={0.2}
          />
        </mesh>
        <mesh ref={innerRingRef}>
          <torusGeometry args={[0.88, 0.032, 10, 28]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive={portal.accent}
            emissiveIntensity={hovered ? 1.9 : 1.1}
          />
        </mesh>
        <mesh position={[0, 0, -0.03]}>
          <circleGeometry args={[0.96, 32]} />
          <meshBasicMaterial
            color={portal.accent}
            transparent
            opacity={hovered ? 0.45 : 0.26}
          />
        </mesh>
      </group>

      {/* Storefront Floating Sign (only during active gameplay so Lobby background stays clean) */}
      {hasEnteredWorld && (
        <Html position={[0, 4.15, -0.2]} center distanceFactor={13} zIndexRange={[25, 0]}>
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
