import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { PLAZA_PORTALS } from '../../types';
import { ChikaDeckProp, RoundTable, StorefrontPortal } from './WorldProps';
import {
  getAsphaltTextures,
  getBrickTextures,
  getCobblestoneTextures,
  getGrassTextures,
  getRainWindowTexture,
  getSandTextures,
  getStoneTextures,
  getWaterNormalTexture,
  getWoodPlankTextures,
  getWovenRugTexture,
} from './env/proceduralTextures';
import {
  FlowerBed,
  PalmTree,
  PottedPlant,
  RealisticTree,
  RollingHillsBackdrop,
  StringLightStrand,
  WroughtIronLamp,
} from './env/RpgDetails';
import { PlazaDistrict } from './env/PlazaDistrict';

/** Soft drifting sunlit clouds for outdoor RPG skies. */
const DriftingClouds: React.FC<{ tint?: string; y?: number; opacity?: number }> = ({
  tint = '#ffffff',
  y = 22,
  opacity = 0.72,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.012;
    }
  });

  const clouds = [
    [-26, y, -32, 1.3],
    [22, y + 3, -38, 1.6],
    [34, y - 1, -8, 1.2],
    [-34, y + 2, 12, 1.4],
    [8, y + 4, 34, 1.5],
  ];

  return (
    <group ref={groupRef}>
      {clouds.map(([cx, cy, cz, sc], idx) => (
        <group key={idx} position={[cx, cy, cz]} scale={sc}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[3.2, 12, 10]} />
            <meshBasicMaterial color={tint} transparent opacity={opacity} depthWrite={false} />
          </mesh>
          <mesh position={[-2.6, -0.45, 0.5]}>
            <sphereGeometry args={[2.2, 10, 8]} />
            <meshBasicMaterial color={tint} transparent opacity={opacity} depthWrite={false} />
          </mesh>
          <mesh position={[2.8, -0.5, -0.3]}>
            <sphereGeometry args={[2.4, 10, 8]} />
            <meshBasicMaterial color={tint} transparent opacity={opacity} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const PlazaEnvironment: React.FC = () => {
  const waterRef = useRef<THREE.Mesh>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const jetRef = useRef<THREE.Mesh>(null);

  const grass = useMemo(() => getGrassTextures(16, 16), []);
  const cobble = useMemo(() => getCobblestoneTextures(8, 8), []);
  const stone = useMemo(() => getStoneTextures(3, 1.5), []);
  const waterBump = useMemo(() => getWaterNormalTexture(3, 3), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    waterBump.offset.x += delta * 0.08;
    waterBump.offset.y += delta * 0.05;

    if (waterRef.current) {
      waterRef.current.position.y = 0.54 + Math.sin(t * 2.2) * 0.015;
    }
    if (rippleRef.current) {
      const cycle = (t * 0.7) % 1;
      const sc = 0.4 + cycle * 1.45;
      rippleRef.current.scale.set(sc, sc, 1);
      (rippleRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.55;
    }
    if (jetRef.current) {
      jetRef.current.scale.y = 0.92 + Math.sin(t * 7.5) * 0.14;
    }
  });

  return (
    <group>
      {/* Distant Rolling RPG Hills & Mountains + Drifting Clouds */}
      <RollingHillsBackdrop radius={46} nearColor="#447338" farColor="#7a9eb5" />
      <DriftingClouds tint="#fffdf7" y={24} opacity={0.68} />

      {/* Warm floating sunlight pollen motes */}
      <Sparkles count={48} scale={[32, 6, 32]} position={[0, 3.2, 0]} size={2.2} speed={0.28} color="#fef3c7" opacity={0.65} />

      {/* Lush Textured Meadow Grass Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <circleGeometry args={[52, 64]} />
        <meshStandardMaterial
          map={grass.map}
          bumpMap={grass.bumpMap}
          bumpScale={0.04}
          roughnessMap={grass.roughnessMap}
          roughness={0.95}
        />
      </mesh>

      {/* Cobblestone Courtyard Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[16.8, 64]} />
        <meshStandardMaterial
          map={cobble.map}
          bumpMap={cobble.bumpMap}
          bumpScale={0.05}
          roughnessMap={cobble.roughnessMap}
          roughness={0.84}
        />
      </mesh>

      {/* Carved Stone Plaza Outer Border Curb */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
        <torusGeometry args={[16.85, 0.28, 10, 64]} />
        <meshStandardMaterial
          map={stone.map}
          bumpMap={stone.bumpMap}
          bumpScale={0.03}
          color="#a8a29e"
          roughness={0.84}
        />
      </mesh>

      {/* Golden & Slate Compass-Rose Mosaic Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <ringGeometry args={[5.75, 6.28, 64]} />
        <meshStandardMaterial color="#d97706" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <ringGeometry args={[5.55, 5.75, 64]} />
        <meshStandardMaterial color="#334155" roughness={0.75} />
      </mesh>
      {/* Stone Cobble Radial Walkways toward Portals */}
      {[0, 0.72, -0.72].map((ang, i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, ang]}
          position={[Math.sin(-ang) * 9.5, 0.014, -Math.cos(ang) * 9.5]}
          receiveShadow
        >
          <planeGeometry args={[2.2, 8.2]} />
          <meshStandardMaterial
            map={stone.map}
            color="#d6d3d1"
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* Tiered Carved Stone Central Fountain */}
      <group position={[0, 0, 0]}>
        {/* Outer stepped base */}
        <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.72, 2.86, 0.18, 36]} />
          <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.03} color="#b8b3a8" roughness={0.78} />
        </mesh>
        {/* Main basin wall */}
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.52, 2.65, 0.56, 36]} />
          <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.04} color="#c7c2b7" roughness={0.72} />
        </mesh>
        {/* Coping rim torus */}
        <mesh position={[0, 0.64, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <torusGeometry args={[2.45, 0.17, 12, 42]} />
          <meshStandardMaterial map={stone.map} color="#d6d3cb" roughness={0.65} />
        </mesh>
        {/* Animated Shimmering Water Surface */}
        <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.54, 0]}>
          <circleGeometry args={[2.32, 36]} />
          <meshPhysicalMaterial
            color="#1ea7e1"
            bumpMap={waterBump}
            bumpScale={0.04}
            roughness={0.08}
            metalness={0.1}
            transmission={0.25}
            transparent
            opacity={0.92}
            reflectivity={0.9}
          />
        </mesh>
        {/* Expanding ripple ring */}
        <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.565, 0]}>
          <ringGeometry args={[0.85, 0.94, 32]} />
          <meshBasicMaterial color="#e0f2fe" transparent opacity={0.45} />
        </mesh>
        {/* Central tiered stone pedestal */}
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.54, 1.25, 18]} />
          <meshStandardMaterial map={stone.map} color="#d6d3cb" roughness={0.68} />
        </mesh>
        {/* Upper basin bowl */}
        <mesh position={[0, 1.56, 0]} castShadow>
          <cylinderGeometry args={[0.92, 0.45, 0.3, 24]} />
          <meshStandardMaterial map={stone.map} color="#e7e5e4" roughness={0.65} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.72, 0]}>
          <circleGeometry args={[0.82, 24]} />
          <meshPhysicalMaterial color="#38bdf8" roughness={0.08} metalness={0.1} />
        </mesh>
        {/* Upper finial & animated water spray plume */}
        <mesh position={[0, 1.98, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 0.42, 14]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
        </mesh>
        <mesh ref={jetRef} position={[0, 2.38, 0]}>
          <coneGeometry args={[0.26, 0.72, 14]} />
          <meshStandardMaterial
            color="#bae6fd"
            emissive="#7dd3fc"
            emissiveIntensity={0.45}
            transparent
            opacity={0.78}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* Two Open-Air Garden Chikahan Tables */}
      <RoundTable position={[-8.5, 0, 4.5]} topColor="#b5743c" withDeck />
      <RoundTable position={[8.5, 0, 4.5]} topColor="#b5743c" withDeck />

      {/* Raised Stone Flowerbeds framing the Plaza */}
      <FlowerBed position={[-9.2, 0, -3.2]} rotationY={0.35} width={2.8} />
      <FlowerBed position={[9.2, 0, -3.2]} rotationY={-0.35} width={2.8} />
      <FlowerBed position={[-8.2, 0, 10.6]} rotationY={0.45} width={2.6} />
      <FlowerBed position={[7.4, 0, 10.8]} rotationY={-0.45} width={2.6} />

      {/* Side Avenue Stores, Sidewalk Café, Study Pavilion, Photobooth & Busking Corner */}
      <PlazaDistrict />

      {/* Three Timber-Framed RPG Storefront Portals */}
      {PLAZA_PORTALS.map((portal) => (
        <StorefrontPortal key={portal.id} portal={portal} />
      ))}

      {/* Ornate Wrought-Iron Park Streetlamps */}
      {[
        [-6.5, -3.5],
        [6.5, -3.5],
        [-6.5, 9.5],
        [6.5, 9.5],
      ].map(([lx, lz], idx) => (
        <WroughtIronLamp key={idx} position={[lx, 0, lz]} castWarmLight={idx < 2} />
      ))}

      {/* Perimeter Natural Broadleaf Trees framing the expanded Town Square */}
      {[
        [-22.5, -5, 1.3, '#2f6d2c', '#55943c'],
        [-23, 3.5, 1.12, '#295f27', '#4a8835'],
        [-20.5, 14.5, 1.32, '#31702c', '#5b9a3d'],
        [-8.5, 20.5, 1.15, '#2d682a', '#50903a'],
        [7.5, 20.5, 1.28, '#387631', '#67a843'],
        [20.5, 14.5, 1.2, '#2f6d2c', '#55943c'],
        [22.8, 3.5, 1.32, '#295f27', '#4a8835'],
        [22, -5.5, 1.12, '#3a7531', '#6ba844'],
        [-19, -15.5, 1.25, '#2d682a', '#50903a'],
        [19, -15.5, 1.25, '#2f6d2c', '#55943c'],
      ].map(([tx, tz, sc, b, l], idx) => (
        <RealisticTree
          key={idx}
          position={[tx as number, 0, tz as number]}
          scale={sc as number}
          foliageBase={b as string}
          foliageLight={l as string}
          seed={idx + 1}
        />
      ))}
    </group>
  );
};

export const KapihanEnvironment: React.FC = () => {
  const woodFloor = useMemo(() => getWoodPlankTextures(6, 6), []);
  const brick = useMemo(() => getBrickTextures(6, 2), []);
  const rug = useMemo(() => getWovenRugTexture(), []);
  const rainWin = useMemo(() => getRainWindowTexture(), []);

  return (
    <group>
      {/* Warm Cozy Café Dust Motes */}
      <Sparkles count={36} scale={[18, 4.5, 16]} position={[0, 2.5, -1]} size={1.8} speed={0.2} color="#fde68a" opacity={0.48} />

      {/* Warm Oak Hardwood Plank Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial
          map={woodFloor.map}
          bumpMap={woodFloor.bumpMap}
          bumpScale={0.03}
          roughnessMap={woodFloor.roughnessMap}
          roughness={0.56}
        />
      </mesh>

      {/* Woven Radial Center Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 1.5]} receiveShadow>
        <circleGeometry args={[3.55, 48]} />
        <meshStandardMaterial map={rug} roughness={0.92} />
      </mesh>

      {/* Back Brick Wall with Wood Wainscoting & Pilasters */}
      <mesh position={[0, 2.8, -10.5]} receiveShadow>
        <boxGeometry args={[26.5, 5.6, 0.5]} />
        <meshStandardMaterial
          map={brick.map}
          bumpMap={brick.bumpMap}
          bumpScale={0.05}
          roughnessMap={brick.roughnessMap}
          roughness={0.9}
        />
      </mesh>
      {/* Lower wood wainscoting */}
      <mesh position={[0, 0.65, -10.18]} receiveShadow>
        <boxGeometry args={[26, 1.3, 0.14]} />
        <meshStandardMaterial map={woodFloor.map} color="#5c3317" roughness={0.62} />
      </mesh>
      {/* Side Café Walls */}
      <mesh position={[-13, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.5, 5.6, 22]} />
        <meshStandardMaterial map={brick.map} bumpMap={brick.bumpMap} bumpScale={0.04} color="#c4a692" roughness={0.88} />
      </mesh>
      <mesh position={[13, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.5, 5.6, 22]} />
        <meshStandardMaterial map={brick.map} bumpMap={brick.bumpMap} bumpScale={0.04} color="#c4a692" roughness={0.88} />
      </mesh>

      {/* Timber Wall Pilasters & Exposed Ceiling Beams */}
      {[-10, -3.4, 3.4, 10].map((px, i) => (
        <group key={i}>
          <mesh position={[px, 2.8, -10.16]} castShadow>
            <boxGeometry args={[0.38, 5.6, 0.28]} />
            <meshStandardMaterial color="#3b2112" roughness={0.72} />
          </mesh>
          <mesh position={[px, 5.1, -1]} castShadow>
            <boxGeometry args={[0.36, 0.34, 18.6]} />
            <meshStandardMaterial color="#3b2112" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Rainy Night City Bokeh Windows with Timber Mullions & Sills */}
      {[-6.7, 6.7].map((wx, idx) => (
        <group key={idx} position={[wx, 2.85, -10.16]}>
          <mesh>
            <planeGeometry args={[4.4, 2.65]} />
            <meshStandardMaterial
              map={rainWin}
              emissiveMap={rainWin}
              emissive="#93c5fd"
              emissiveIntensity={0.65}
              roughness={0.12}
            />
          </mesh>
          {/* Window frame border */}
          <mesh position={[0, 1.36, 0.05]}>
            <boxGeometry args={[4.68, 0.14, 0.18]} />
            <meshStandardMaterial color="#3b2112" roughness={0.68} />
          </mesh>
          <mesh position={[0, -1.36, 0.12]}>
            <boxGeometry args={[4.8, 0.14, 0.36]} />
            <meshStandardMaterial color="#451a03" roughness={0.65} />
          </mesh>
          {/* Vertical & horizontal mullions */}
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.1, 2.7, 0.06]} />
            <meshStandardMaterial color="#3b2112" />
          </mesh>
          <mesh position={[0, 0.1, 0.04]}>
            <boxGeometry args={[4.45, 0.09, 0.06]} />
            <meshStandardMaterial color="#3b2112" />
          </mesh>
        </group>
      ))}

      {/* Cozy Corner Bookshelf */}
      <group position={[-11.8, 0, -5.8]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 3.0, 0.48]} />
          <meshStandardMaterial color="#451a03" roughness={0.72} />
        </mesh>
        {[0.65, 1.3, 1.95, 2.55].map((sy, r) => (
          <group key={r} position={[0, sy, 0.16]}>
            {[-0.95, -0.55, -0.15, 0.25, 0.65, 0.98].map((bx, c) => (
              <mesh key={c} position={[bx, 0, 0]}>
                <boxGeometry args={[0.24, 0.38 - (c % 2) * 0.06, 0.24]} />
                <meshStandardMaterial
                  color={['#991b1b', '#1e40af', '#065f46', '#b45309', '#581c87', '#e7e5e4'][(r + c) % 6]}
                  roughness={0.82}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Neon KAPIHAN Sign */}
      <Html position={[0, 3.95, -10.05]} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="px-5 py-1.5 rounded-xl bg-amber-950/92 border-2 border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.65)] text-amber-300 font-black tracking-[0.25em] text-sm">
          ☕ KAPIHAN LOUNGE
        </div>
      </Html>

      {/* Detailed Espresso Bar Counter */}
      <group position={[0, 0, -7.5]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.5, 1.3, 1.45]} />
          <meshStandardMaterial map={woodFloor.map} color="#451a03" roughness={0.58} />
        </mesh>
        {/* Polished Oak & Brass Countertop */}
        <mesh position={[0, 1.34, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 0.1, 1.65]} />
          <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.1} />
        </mesh>
        {/* Commercial Brushed-Steel Espresso Machine */}
        <mesh position={[-1.35, 1.7, -0.08]} castShadow>
          <boxGeometry args={[1.05, 0.64, 0.68]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[-1.35, 1.56, 0.28]}>
          <boxGeometry args={[0.78, 0.18, 0.14]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
        </mesh>
        {/* Glass Pastry Display Case w/ Warm Glow */}
        <group position={[1.35, 1.66, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.25, 0.56, 0.72]} />
            <meshPhysicalMaterial
              color="#fef3c7"
              roughness={0.08}
              metalness={0.05}
              transparent
              opacity={0.42}
            />
          </mesh>
          {/* Little pastries inside */}
          {[-0.35, 0, 0.35].map((px, i) => (
            <mesh key={i} position={[px, -0.14, 0]}>
              <dodecahedronGeometry args={[0.11, 0]} />
              <meshStandardMaterial color={i === 1 ? '#92400e' : '#d97706'} roughness={0.75} />
            </mesh>
          ))}
        </group>
        {/* Warm Wall Coffee Shelf behind bar */}
        <mesh position={[0, 2.25, -2.2]} castShadow>
          <boxGeometry args={[4.4, 0.08, 0.4]} />
          <meshStandardMaterial color="#5c3317" roughness={0.62} />
        </mesh>
        {[-1.5, -0.7, 0.1, 0.9, 1.5].map((jx, i) => (
          <mesh key={i} position={[jx, 2.48, -2.2]}>
            <cylinderGeometry args={[0.11, 0.11, 0.34, 10]} />
            <meshStandardMaterial color={['#e2e8f0', '#b45309', '#f59e0b', '#e2e8f0', '#78350f'][i]} roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Indoor Potted Plants */}
      <PottedPlant position={[-10.2, 0, -8.5]} scale={1.25} />
      <PottedPlant position={[10.2, 0, -8.5]} scale={1.25} />
      <PottedPlant position={[-9.8, 0, 4.2]} scale={1.1} />
      <PottedPlant position={[9.8, 0, 4.2]} scale={1.1} />

      {/* 3 Café Tables with Chika Decks (Table Audio Isolation Groups!) */}
      <RoundTable position={[-4.5, 0, -1.5]} topColor="#b45309" withDeck />
      <RoundTable position={[0, 0, 1.5]} topColor="#c26f2b" withDeck />
      <RoundTable position={[4.5, 0, -1.5]} topColor="#b45309" withDeck />

      {/* Warm Overhead Edison Pendant Lamps + Cozy Table Glow */}
      {[
        [-4.5, -1.5],
        [0, 1.5],
        [4.5, -1.5],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 3.65, pz]}>
          {/* Cord up to beam */}
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.6, 6]} />
            <meshStandardMaterial color="#1c1917" />
          </mesh>
          <mesh>
            <coneGeometry args={[0.48, 0.34, 18]} />
            <meshStandardMaterial color="#1c1917" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={1.9} />
          </mesh>
          <pointLight
            position={[0, -0.4, 0]}
            color="#ffcf8c"
            intensity={idx === 1 ? 6.5 : 4.2}
            distance={11}
            decay={2}
          />
        </group>
      ))}
    </group>
  );
};

export const TambayanEnvironment: React.FC = () => {
  const asphalt = useMemo(() => getAsphaltTextures(5, 5), []);
  const stone = useMemo(() => getStoneTextures(4, 1), []);
  const grass = useMemo(() => getGrassTextures(12, 12), []);

  return (
    <group>
      {/* Distant Golden-Hour Hills + Clouds */}
      <RollingHillsBackdrop radius={34} nearColor="#4d5c38" farColor="#6d597a" />
      <DriftingClouds tint="#ffd7b5" y={19} opacity={0.62} />

      {/* Warm sunset floating dust motes */}
      <Sparkles count={40} scale={[22, 5, 20]} position={[0, 2.5, -1]} size={2.0} speed={0.22} color="#fed7aa" opacity={0.55} />

      {/* Outer Grassy Neighborhood Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]} receiveShadow>
        <circleGeometry args={[42, 48]} />
        <meshStandardMaterial map={grass.map} color="#587042" roughness={0.95} />
      </mesh>

      {/* Damp Evening Asphalt Street Courtyard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[18.5, 56]} />
        <meshStandardMaterial
          map={asphalt.map}
          bumpMap={asphalt.bumpMap}
          bumpScale={0.045}
          roughnessMap={asphalt.roughnessMap}
          roughness={0.86}
        />
      </mesh>

      {/* Concrete Sidewalk Curb in front of Sari-Sari Store */}
      <mesh position={[0, 0.065, -7.2]} receiveShadow castShadow>
        <boxGeometry args={[16, 0.13, 4.6]} />
        <meshStandardMaterial
          map={stone.map}
          bumpMap={stone.bumpMap}
          bumpScale={0.03}
          color="#a8a29e"
          roughness={0.84}
        />
      </mesh>

      {/* Wooden Utility Poles holding Fiesta Banderitas & String Lights */}
      {[
        [-7.2, -3.5],
        [7.2, -3.5],
        [-7.2, 4.8],
        [7.2, 4.8],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.4, pz]} castShadow>
          <cylinderGeometry args={[0.1, 0.14, 4.8, 10]} />
          <meshStandardMaterial color="#4a3222" roughness={0.9} />
        </mesh>
      ))}
      <StringLightStrand from={[-7.2, 4.5, -3.5]} to={[7.2, 4.5, -3.5]} sag={0.75} count={11} withFlags />
      <StringLightStrand from={[-7.2, 4.5, 4.8]} to={[7.2, 4.5, 4.8]} sag={0.82} count={11} withFlags />
      <StringLightStrand from={[-7.2, 4.5, -3.5]} to={[-7.2, 4.5, 4.8]} sag={0.55} count={7} />
      <StringLightStrand from={[7.2, 4.5, -3.5]} to={[7.2, 4.5, 4.8]} sag={0.55} count={7} />

      {/* Warm Evening Light Pool from String Lights */}
      <pointLight position={[0, 4.1, 0.5]} color="#ffcf87" intensity={5.2} distance={18} decay={2} />

      {/* Iconic Filipino Aling Nena's Sari-Sari Store */}
      <group position={[0, 0, -8.2]}>
        {/* Lower Concrete Base & Upper Painted Wall */}
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.6, 1.2, 2.7]} />
          <meshStandardMaterial color="#c2410c" roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.6, 2.15, 2.7]} />
          <meshStandardMaterial color="#fb923c" roughness={0.75} />
        </mesh>
        {/* Warm Interior Window Opening w/ Counter Ledge & Metal Grille */}
        <mesh position={[0, 1.72, 1.36]}>
          <planeGeometry args={[4.4, 1.48]} />
          <meshStandardMaterial
            color="#451a03"
            emissive="#f59e0b"
            emissiveIntensity={0.62}
            roughness={0.8}
          />
        </mesh>
        {/* Security Grille Bars */}
        {[-1.6, -0.8, 0, 0.8, 1.6].map((gx, i) => (
          <mesh key={i} position={[gx, 1.72, 1.38]}>
            <boxGeometry args={[0.04, 1.48, 0.04]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {/* Wooden Serving Counter Ledge */}
        <mesh position={[0, 1.0, 1.55]} castShadow receiveShadow>
          <boxGeometry args={[4.8, 0.1, 0.52]} />
          <meshStandardMaterial color="#78350f" roughness={0.65} />
        </mesh>
        {/* Colorful Hanging Chichirya Snack Sachets */}
        {[-1.85, -1.0, 1.0, 1.85].map((sx, idx) => (
          <group key={idx} position={[sx, 2.15, 1.45]}>
            {[0, -0.27, -0.54].map((sy, j) => (
              <mesh key={j} position={[0, sy, 0]}>
                <boxGeometry args={[0.25, 0.22, 0.05]} />
                <meshStandardMaterial
                  color={['#ef4444', '#facc15', '#22c55e', '#38bdf8'][(idx + j) % 4]}
                  roughness={0.45}
                />
              </mesh>
            ))}
          </group>
        ))}
        {/* Corrugated Metal Awning w/ Support Poles */}
        <mesh position={[0, 2.8, 1.9]} rotation={[0.26, 0, 0]} castShadow>
          <boxGeometry args={[7.1, 0.1, 1.75]} />
          <meshStandardMaterial color="#0369a1" metalness={0.55} roughness={0.4} />
        </mesh>
        {[-3.1, 3.1].map((px, i) => (
          <mesh key={i} position={[px, 1.3, 2.55]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 2.6, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {/* Classic Soda Bottle Crate beside Store */}
        <mesh position={[-3.9, 0.28, 1.25]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.56, 0.52]} />
          <meshStandardMaterial color="#dc2626" roughness={0.62} />
        </mesh>
        {/* Terracotta Plants framing Store */}
        <PottedPlant position={[3.95, 0.12, 1.25]} scale={1.1} />

        {/* Store Signboard */}
        <Html position={[0, 3.7, 1.35]} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="px-4 py-1 rounded-xl bg-rose-600 border-2 border-yellow-300 shadow-xl text-yellow-200 font-black text-xs tracking-wider whitespace-nowrap">
            🏪 ALING NENA&apos;S SARI-SARI &amp; TAMBAYAN
          </div>
        </Html>
      </group>

      {/* Two Barkada Street Tables with Chika Decks */}
      <RoundTable position={[-3.8, 0, -0.5]} topColor="#0284c7" withDeck />
      <RoundTable position={[3.8, 0, 0.5]} topColor="#be123c" withDeck />

      {/* Lush Background Acacia / Mango Trees */}
      <RealisticTree position={[-10.5, 0, -6.5]} scale={1.32} foliageBase="#2d5f29" foliageLight="#4e8438" seed={3} />
      <RealisticTree position={[10.5, 0, -6.2]} scale={1.25} foliageBase="#285826" foliageLight="#487c33" seed={7} />
      <RealisticTree position={[-12, 0, 7.5]} scale={1.1} foliageBase="#2b5a28" foliageLight="#487b35" seed={11} />
    </group>
  );
};

export const BonfireEnvironment: React.FC = () => {
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const flame3Ref = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);

  const sand = useMemo(() => getSandTextures(7, 7), []);
  const waterBump = useMemo(() => getWaterNormalTexture(10, 10), []);
  const stone = useMemo(() => getStoneTextures(2, 2), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    waterBump.offset.x += delta * 0.04;
    waterBump.offset.y += delta * 0.03;

    if (flame1Ref.current) {
      flame1Ref.current.scale.set(
        1 + Math.sin(t * 7.5) * 0.08,
        1 + Math.sin(t * 9.5) * 0.2,
        1 + Math.cos(t * 8.2) * 0.08
      );
      flame1Ref.current.rotation.y = t * 1.4;
    }
    if (flame2Ref.current) {
      flame2Ref.current.scale.y = 0.95 + Math.cos(t * 11.5) * 0.24;
      flame2Ref.current.rotation.y = -t * 1.9;
    }
    if (flame3Ref.current) {
      flame3Ref.current.scale.y = 0.9 + Math.sin(t * 14) * 0.26;
      flame3Ref.current.rotation.z = Math.sin(t * 6) * 0.14;
    }
    if (foamRef.current) {
      const wave = 1 + Math.sin(t * 1.15) * 0.035;
      foamRef.current.scale.set(wave, wave, 1);
    }
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 10.5 + Math.sin(t * 13) * 1.8 + Math.cos(t * 7.3) * 0.9;
    }
  });

  return (
    <group>
      {/* Starry Deep Night Sky */}
      <Stars radius={90} depth={45} count={3200} factor={4.2} saturation={0.1} fade speed={0.5} />

      {/* Glowing Full Moon over the Ocean */}
      <group position={[-22, 19, -46]}>
        <mesh>
          <sphereGeometry args={[4.2, 24, 24]} />
          <meshBasicMaterial color="#fef9e7" />
        </mesh>
        <mesh>
          <sphereGeometry args={[6.4, 20, 20]} />
          <meshBasicMaterial color="#93c5fd" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      </group>

      {/* Moonlit Ocean Water w/ Scrolling Ripples */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.18, 0]}>
        <circleGeometry args={[85, 64]} />
        <meshStandardMaterial
          color="#0b3b5e"
          bumpMap={waterBump}
          bumpScale={0.08}
          roughness={0.22}
          metalness={0.45}
        />
      </mesh>

      {/* Gently Lapping Shoreline White Foam Ring */}
      <mesh ref={foamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <ringGeometry args={[15.1, 16.05, 64]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.34} />
      </mesh>

      {/* Wind-Rippled Sandy Beach Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[15.5, 64]} />
        <meshStandardMaterial
          map={sand.map}
          bumpMap={sand.bumpMap}
          bumpScale={0.04}
          roughnessMap={sand.roughnessMap}
          roughness={0.94}
        />
      </mesh>

      {/* Rising Animated Bonfire Embers & Coastal Fireflies */}
      <Sparkles count={45} scale={[2.2, 4.2, 2.2]} position={[0, 2.0, 0]} size={2.6} speed={0.85} color="#fb923c" opacity={0.9} />
      <Sparkles count={30} scale={[22, 4.5, 22]} position={[0, 1.8, 0]} size={2.1} speed={0.28} color="#fde047" opacity={0.62} />

      {/* Central Detailed Crackling Bonfire */}
      <group position={[0, 0, 0]}>
        {/* Glowing hot ember bed */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <circleGeometry args={[1.0, 24]} />
          <meshStandardMaterial
            color="#431407"
            emissive="#ea580c"
            emissiveIntensity={1.25}
            roughness={0.95}
          />
        </mesh>

        {/* Stone Fire Ring */}
        {Array.from({ length: 14 }).map((_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 1.18, 0.13, Math.sin(a) * 1.18]}
              rotation={[i * 0.4, i * 0.7, 0]}
              castShadow
              receiveShadow
            >
              <dodecahedronGeometry args={[0.23 + (i % 3) * 0.04, 0]} />
              <meshStandardMaterial map={stone.map} color="#57534e" roughness={0.9} />
            </mesh>
          );
        })}

        {/* Crossed Charred Firewood Logs */}
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[0, 0.24, 0]}
            rotation={[0.42, (i * Math.PI * 2) / 5, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.095, 0.13, 1.65, 10]} />
            <meshStandardMaterial color="#3b1d0c" roughness={0.96} />
          </mesh>
        ))}

        {/* Layered Flickering Flame Tongues */}
        <mesh ref={flame1Ref} position={[0, 0.78, 0]}>
          <coneGeometry args={[0.62, 1.48, 8]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#ea580c"
            emissiveIntensity={1.9}
            transparent
            opacity={0.86}
          />
        </mesh>
        <mesh ref={flame2Ref} position={[0.06, 0.68, -0.05]}>
          <coneGeometry args={[0.38, 1.15, 7]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#fbbf24"
            emissiveIntensity={2.3}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh ref={flame3Ref} position={[-0.08, 0.56, 0.06]}>
          <coneGeometry args={[0.22, 0.82, 6]} />
          <meshStandardMaterial
            color="#fef9c3"
            emissive="#fef08a"
            emissiveIntensity={2.6}
          />
        </mesh>

        {/* Warm Flickering Campfire Light illuminating faces & sand */}
        <pointLight
          ref={fireLightRef}
          position={[0, 1.5, 0]}
          color="#fb923c"
          intensity={10.5}
          distance={26}
          decay={2}
        />
      </group>

      {/* Chika Deck Stump + Camp Lantern next to the Bonfire Circle */}
      <group position={[1.95, 0, -1.95]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.34, 0.4, 0.56, 14]} />
          <meshStandardMaterial color="#6b3d1e" roughness={0.92} />
        </mesh>
        <ChikaDeckProp position={[0, 0.57, 0]} />
      </group>

      {/* Rustic Supply Crate w/ Brass Camp Lantern */}
      <group position={[-6.8, 0, -3.8]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.56, 0.72]} />
          <meshStandardMaterial color="#6d4423" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.11, 0.13, 0.28, 8]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.8} />
        </mesh>
        <mesh position={[0, 0.9, 0]}>
          <coneGeometry args={[0.16, 0.12, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.35} />
        </mesh>
        <pointLight position={[0, 0.85, 0]} color="#ffcf8c" intensity={3.2} distance={10} decay={2} />
      </group>

      {/* Scattered Smooth Shoreline Boulders */}
      {[
        [-11.2, 4.5, 1.3],
        [10.8, 6.2, 1.15],
        [-7.5, -10.4, 1.45],
        [11.4, -4.5, 0.95],
      ].map(([rx, rz, sc], i) => (
        <mesh key={i} position={[rx, 0.25 * sc, rz]} scale={[sc * 1.25, sc * 0.72, sc]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.68, 1]} />
          <meshStandardMaterial map={stone.map} color="#475569" roughness={0.88} />
        </mesh>
      ))}

      {/* Swaying Tropical Coconut Palm Trees around the Shore */}
      <PalmTree position={[-9.5, 0, -6.5]} scale={1.18} rotY={0.7} lean={0.24} seed={1} />
      <PalmTree position={[9.8, 0, -5.8]} scale={1.12} rotY={2.4} lean={0.22} seed={3} />
      <PalmTree position={[8.8, 0, 8.2]} scale={1.08} rotY={-2.2} lean={0.26} seed={5} />
      <PalmTree position={[-10.2, 0, 6.8]} scale={1.05} rotY={-0.6} lean={0.2} seed={7} />
    </group>
  );
};
