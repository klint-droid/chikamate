import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getBarkTextures, getStoneTextures } from './proceduralTextures';

/**
 * Multi-layered RPG broadleaf tree with textured bark trunk, root flare,
 * angled branches, and wind-swaying foliage clusters.
 */
export const RealisticTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  foliageBase?: string;
  foliageLight?: string;
  seed?: number;
}> = ({
  position,
  scale = 1,
  foliageBase = '#2f6d2c',
  foliageLight = '#55943c',
  seed = 1,
}) => {
  const canopyRef = useRef<THREE.Group>(null);
  const bark = useMemo(() => getBarkTextures(1.5, 2.5), []);

  useFrame((state) => {
    if (!canopyRef.current) return;
    const t = state.clock.getElapsedTime();
    canopyRef.current.rotation.z = Math.sin(t * 0.9 + seed * 1.7) * 0.028;
    canopyRef.current.rotation.x = Math.cos(t * 0.7 + seed * 2.3) * 0.018;
  });

  const clusters: { pos: [number, number, number]; r: number; light?: boolean }[] = [
    { pos: [0, 3.65, 0], r: 1.28, light: true },
    { pos: [-0.9, 3.15, 0.35], r: 0.96 },
    { pos: [0.88, 3.22, -0.28], r: 1.0, light: true },
    { pos: [0.22, 3.05, 0.88], r: 0.88 },
    { pos: [-0.35, 3.1, -0.82], r: 0.92 },
    { pos: [0.45, 4.25, 0.15], r: 0.84, light: true },
    { pos: [-0.55, 4.1, -0.18], r: 0.78, light: true },
  ];

  return (
    <group position={position} scale={scale} rotation={[0, seed * 1.1, 0]}>
      {/* Root flare */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.52, 0.45, 9]} />
        <meshStandardMaterial
          map={bark.map}
          bumpMap={bark.bumpMap}
          bumpScale={0.04}
          roughnessMap={bark.roughnessMap}
          roughness={0.95}
        />
      </mesh>
      {/* Main trunk */}
      <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.32, 2.35, 10]} />
        <meshStandardMaterial
          map={bark.map}
          bumpMap={bark.bumpMap}
          bumpScale={0.04}
          roughnessMap={bark.roughnessMap}
          roughness={0.95}
        />
      </mesh>
      {/* Two diverging limbs */}
      <mesh position={[-0.36, 2.55, 0.12]} rotation={[0.15, 0, 0.58]} castShadow>
        <cylinderGeometry args={[0.09, 0.15, 1.2, 8]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>
      <mesh position={[0.38, 2.6, -0.14]} rotation={[-0.18, 0, -0.52]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 1.15, 8]} />
        <meshStandardMaterial map={bark.map} roughness={0.95} />
      </mesh>

      {/* Wind-swaying layered leaf canopy */}
      <group ref={canopyRef}>
        {clusters.map((c, idx) => (
          <mesh key={idx} position={c.pos} castShadow receiveShadow>
            <dodecahedronGeometry args={[c.r, 1]} />
            <meshStandardMaterial
              color={c.light ? foliageLight : foliageBase}
              roughness={0.82}
              metalness={0.02}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * Curving tropical coconut palm tree with ringed trunk & swaying fronds.
 */
export const PalmTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  rotY?: number;
  lean?: number;
  seed?: number;
}> = ({ position, scale = 1, rotY = 0, lean = 0.22, seed = 1 }) => {
  const crownRef = useRef<THREE.Group>(null);
  const bark = useMemo(() => getBarkTextures(1, 2), []);

  useFrame((state) => {
    if (!crownRef.current) return;
    const t = state.clock.getElapsedTime();
    crownRef.current.rotation.z = Math.sin(t * 1.1 + seed) * 0.045;
    crownRef.current.rotation.x = Math.cos(t * 0.8 + seed) * 0.03;
  });

  const segments = 6;
  const segH = 0.78;
  let curX = 0;
  let curY = 0;
  const segData: { x: number; y: number; rotZ: number; rTop: number; rBot: number }[] = [];
  for (let i = 0; i < segments; i++) {
    const angle = lean * (i / (segments - 1)) * 1.65;
    const midX = curX + Math.sin(angle) * (segH * 0.5);
    const midY = curY + Math.cos(angle) * (segH * 0.5);
    segData.push({
      x: midX,
      y: midY,
      rotZ: -angle,
      rBot: 0.26 - i * 0.024,
      rTop: 0.23 - i * 0.024,
    });
    curX += Math.sin(angle) * segH;
    curY += Math.cos(angle) * segH;
  }

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {segData.map((s, idx) => (
        <mesh
          key={idx}
          position={[s.x, s.y, 0]}
          rotation={[0, 0, s.rotZ]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[s.rTop, s.rBot, segH + 0.08, 9]} />
          <meshStandardMaterial
            map={bark.map}
            bumpMap={bark.bumpMap}
            bumpScale={0.04}
            color="#8d6e4c"
            roughness={0.92}
          />
        </mesh>
      ))}

      {/* Crown of Coconuts & Fronds */}
      <group ref={crownRef} position={[curX, curY + 0.05, 0]}>
        {[0, 1, 2].map((ci) => {
          const a = (ci / 3) * Math.PI * 2;
          return (
            <mesh key={ci} position={[Math.cos(a) * 0.16, -0.12, Math.sin(a) * 0.16]}>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshStandardMaterial color="#5c3a1e" roughness={0.85} />
            </mesh>
          );
        })}
        {[0, 1, 2, 3, 4, 5, 6].map((fi) => {
          const yaw = (fi / 7) * Math.PI * 2;
          const droop = fi % 2 === 0 ? 0.58 : 0.34;
          return (
            <group key={fi} rotation={[0, yaw, 0]}>
              <mesh
                position={[0, 0.18, 1.05]}
                rotation={[droop, 0, 0]}
                scale={[0.42, 0.08, 1.15]}
                castShadow
              >
                <sphereGeometry args={[0.95, 10, 8]} />
                <meshStandardMaterial
                  color={fi % 2 === 0 ? '#1b6e44' : '#2a8552'}
                  roughness={0.78}
                />
              </mesh>
              <mesh
                position={[0, -0.32, 2.0]}
                rotation={[droop + 0.55, 0, 0]}
                scale={[0.28, 0.06, 0.88]}
                castShadow
              >
                <sphereGeometry args={[0.9, 8, 6]} />
                <meshStandardMaterial color="#145836" roughness={0.82} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * Ornate RPG Wrought-Iron Streetlamp with warm lantern glow.
 */
export const WroughtIronLamp: React.FC<{
  position: [number, number, number];
  castWarmLight?: boolean;
}> = ({ position, castWarmLight = false }) => (
  <group position={position}>
    {/* Stone plinth */}
    <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.22, 0.3, 0.44, 8]} />
      <meshStandardMaterial color="#64748b" roughness={0.8} />
    </mesh>
    {/* Tapered fluted iron pole */}
    <mesh position={[0, 1.85, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.11, 2.9, 10]} />
      <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
    </mesh>
    {/* Mid collar */}
    <mesh position={[0, 1.05, 0]}>
      <torusGeometry args={[0.1, 0.03, 8, 14]} />
      <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
    </mesh>
    {/* Lantern base */}
    <mesh position={[0, 3.3, 0]}>
      <cylinderGeometry args={[0.2, 0.11, 0.16, 6]} />
      <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
    </mesh>
    {/* Glowing amber glass */}
    <mesh position={[0, 3.55, 0]}>
      <cylinderGeometry args={[0.22, 0.17, 0.42, 6]} />
      <meshStandardMaterial
        color="#fef3c7"
        emissive="#fbbf24"
        emissiveIntensity={1.65}
        roughness={0.18}
      />
    </mesh>
    {/* Lantern pitched cap + finial */}
    <mesh position={[0, 3.88, 0]} castShadow>
      <coneGeometry args={[0.29, 0.28, 6]} />
      <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.32} />
    </mesh>
    <mesh position={[0, 4.06, 0]}>
      <sphereGeometry args={[0.055, 8, 8]} />
      <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
    </mesh>
    {castWarmLight && (
      <pointLight
        position={[0, 3.55, 0]}
        color="#ffd28a"
        intensity={4.5}
        distance={13}
        decay={2}
      />
    )}
  </group>
);

/**
 * Raised stone flowerbed with lush bushes and scattered RPG blooms.
 */
export const FlowerBed: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
}> = ({ position, rotationY = 0, width = 3.2, depth = 1.15 }) => {
  const stone = useMemo(() => getStoneTextures(2, 1), []);
  const flowers: [number, number, string][] = [
    [-1.05, 0.18, '#fb7185'],
    [-0.55, -0.2, '#fde047'],
    [-0.08, 0.22, '#f472b6'],
    [0.42, -0.18, '#ffffff'],
    [0.95, 0.14, '#fb923c'],
    [-0.82, -0.22, '#a78bfa'],
    [0.68, 0.22, '#fde047'],
    [0.12, -0.1, '#fb7185'],
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stone curb */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.4, depth]} />
        <meshStandardMaterial
          map={stone.map}
          bumpMap={stone.bumpMap}
          bumpScale={0.03}
          color="#a8a29e"
          roughness={0.85}
        />
      </mesh>
      {/* Rich garden soil */}
      <mesh position={[0, 0.36, 0]} receiveShadow>
        <boxGeometry args={[width - 0.22, 0.12, depth - 0.22]} />
        <meshStandardMaterial color="#3f2718" roughness={0.98} />
      </mesh>
      {/* Rounded shrubs */}
      {[-0.95, 0, 0.95].map((bx, i) => (
        <mesh key={i} position={[bx, 0.56, 0]} castShadow>
          <dodecahedronGeometry args={[0.38 + (i === 1 ? 0.08 : 0), 1]} />
          <meshStandardMaterial color={i === 1 ? '#367532' : '#285e2a'} roughness={0.85} />
        </mesh>
      ))}
      {/* Blossoms */}
      {flowers.map(([fx, fz, col], idx) => (
        <mesh key={idx} position={[fx, 0.62 + (idx % 2) * 0.08, fz]}>
          <dodecahedronGeometry args={[0.09, 0]} />
          <meshStandardMaterial color={col} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Terracotta potted plant for cafés and street corners.
 */
export const PottedPlant: React.FC<{
  position: [number, number, number];
  scale?: number;
}> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.25, 0.18, 0.48, 12]} />
      <meshStandardMaterial color="#b45309" roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.48, 0]}>
      <torusGeometry args={[0.24, 0.03, 8, 16]} />
      <meshStandardMaterial color="#c2410c" roughness={0.8} />
    </mesh>
    {[
      [0, 0.72, 0, 0.28],
      [-0.16, 0.64, 0.12, 0.22],
      [0.18, 0.66, -0.1, 0.22],
      [0.05, 0.88, 0.06, 0.2],
    ].map(([lx, ly, lz, r], i) => (
      <mesh key={i} position={[lx, ly, lz]} castShadow>
        <dodecahedronGeometry args={[r, 1]} />
        <meshStandardMaterial color={i % 2 === 0 ? '#1e6e3f' : '#2d8a4e'} roughness={0.78} />
      </mesh>
    ))}
  </group>
);

/**
 * Draped catenary string lights with optional colorful fiesta banderitas.
 */
export const StringLightStrand: React.FC<{
  from: [number, number, number];
  to: [number, number, number];
  sag?: number;
  count?: number;
  withFlags?: boolean;
}> = ({ from, to, sag = 0.65, count = 9, withFlags = false }) => {
  const { wireGeo, bulbs } = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= sag;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const geo = new THREE.TubeGeometry(curve, 20, 0.018, 6, false);

    const pts: { pos: THREE.Vector3; idx: number }[] = [];
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      pts.push({ pos: curve.getPoint(t), idx: i });
    }
    return { wireGeo: geo, bulbs: pts };
  }, [from, to, sag, count]);

  const flagColors = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f472b6'];

  return (
    <group>
      <mesh geometry={wireGeo}>
        <meshStandardMaterial color="#1f2937" roughness={0.85} />
      </mesh>
      {bulbs.map(({ pos, idx }) => (
        <group key={idx} position={[pos.x, pos.y - 0.08, pos.z]}>
          <mesh>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial
              color="#fef9c3"
              emissive="#fbbf24"
              emissiveIntensity={1.6}
            />
          </mesh>
          {withFlags && (
            <mesh position={[0, -0.14, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.14, 0.24, 3]} />
              <meshStandardMaterial
                color={flagColors[idx % flagColors.length]}
                roughness={0.65}
              />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};

/**
 * Distant rolling RPG meadow hills & mountains wrapping the horizon.
 */
export const RollingHillsBackdrop: React.FC<{
  radius?: number;
  nearColor?: string;
  farColor?: string;
}> = ({ radius = 44, nearColor = '#3f6e34', farColor = '#5c7c8a' }) => {
  const hills = useMemo(() => {
    const arr: {
      x: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      far: boolean;
    }[] = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const dist = radius + (i % 2) * 8;
      arr.push({
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        sx: 12 + (i % 3) * 5,
        sy: 4.5 + (i % 4) * 2.1,
        sz: 9 + (i % 2) * 4,
        far: false,
      });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.18;
      const dist = radius + 24;
      arr.push({
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        sx: 18 + (i % 3) * 6,
        sy: 10 + (i % 4) * 3.8,
        sz: 12 + (i % 2) * 5,
        far: true,
      });
    }
    return arr;
  }, [radius]);

  return (
    <group>
      {hills.map((h, i) => (
        <mesh
          key={i}
          position={[h.x, -1.2, h.z]}
          scale={[h.sx, h.sy, h.sz]}
          receiveShadow={!h.far}
        >
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial
            color={h.far ? farColor : nearColor}
            roughness={0.96}
            metalness={0}
          />
        </mesh>
      ))}
    </group>
  );
};
