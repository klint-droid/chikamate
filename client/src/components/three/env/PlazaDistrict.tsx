import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { PLAZA_SPOTS, PlazaSpotDefinition } from '../../../types';
import { useGameStore } from '../../../store/useGameStore';
import { triggerPlazaSpot } from '../../../utils/plazaActions';
import {
  getBrickTextures,
  getStoneTextures,
  getWoodPlankTextures,
} from './proceduralTextures';
import { PottedPlant, StringLightStrand } from './RpgDetails';

const SpotSign: React.FC<{
  spot: PlazaSpotDefinition;
  position: [number, number, number];
  hovered: boolean;
}> = ({ spot, position, hovered }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  if (!hasEnteredWorld) return null;

  return (
    <Html position={position} center distanceFactor={13} zIndexRange={[22, 0]}>
      <div
        onClick={() => triggerPlazaSpot(spot)}
        className={`cursor-pointer px-3 py-1.5 rounded-2xl bg-slate-950/90 backdrop-blur-md border shadow-2xl text-center transition-transform whitespace-nowrap ${
          hovered ? 'scale-105 border-amber-300' : 'border-white/20'
        }`}
      >
        <div className="text-[11px] font-extrabold text-white tracking-wide">
          {spot.emoji} {spot.title}
        </div>
        <div
          className="mt-0.5 inline-block px-2 py-0.5 rounded-full text-[9px] font-black text-slate-950"
          style={{ backgroundColor: spot.accent }}
        >
          {spot.actionLabel}
        </div>
      </div>
    </Html>
  );
};

/**
 * Interactive West-Side Boba & Brew Sidewalk Café (facing East +X into the Plaza)
 */
const SidewalkCafeShop: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const wood = useMemo(() => getWoodPlankTextures(2, 2), []);
  const brick = useMemo(() => getBrickTextures(2, 2), []);

  return (
    <group
      position={[-16.8, 0, -1.4]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Stone patio base */}
      <mesh position={[0, 0.14, 0.6]} receiveShadow castShadow>
        <boxGeometry args={[5.4, 0.28, 3.9]} />
        <meshStandardMaterial color="#b8b2a6" roughness={0.82} />
      </mesh>
      {/* Cozy brick & cream plaster building */}
      <mesh position={[0, 1.85, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[4.9, 3.2, 2.3]} />
        <meshStandardMaterial map={brick.map} color="#e7d3be" roughness={0.86} />
      </mesh>
      {/* Lower wood paneling */}
      <mesh position={[0, 0.72, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[4.96, 1.0, 2.36]} />
        <meshStandardMaterial map={wood.map} color="#6b3e22" roughness={0.68} />
      </mesh>
      {/* Serving counter window opening */}
      <mesh position={[0, 1.72, 0.78]}>
        <planeGeometry args={[3.4, 1.25]} />
        <meshStandardMaterial
          color="#451a03"
          emissive="#f59e0b"
          emissiveIntensity={hovered ? 0.85 : 0.52}
          roughness={0.35}
        />
      </mesh>
      {/* Outdoor order ledge */}
      <mesh position={[0, 1.12, 1.02]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 0.12, 0.58]} />
        <meshStandardMaterial color="#854d27" roughness={0.55} />
      </mesh>
      {/* Mini coffee cup & boba display on ledge */}
      <mesh position={[-1.1, 1.32, 1.02]} castShadow>
        <cylinderGeometry args={[0.09, 0.07, 0.26, 12]} />
        <meshStandardMaterial color="#f3d5b5" roughness={0.3} />
      </mesh>
      <mesh position={[1.05, 1.3, 1.02]} castShadow>
        <boxGeometry args={[0.68, 0.34, 0.36]} />
        <meshPhysicalMaterial color="#fef3c7" transparent opacity={0.5} roughness={0.08} />
      </mesh>
      {/* Striped Café Awning (amber + cream panels) */}
      {[-1.8, -0.9, 0, 0.9, 1.8].map((ax, i) => (
        <mesh key={i} position={[ax, 2.55, 1.4]} rotation={[0.34, 0, 0]} castShadow>
          <boxGeometry args={[0.9, 0.1, 1.55]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#d97706' : '#fef3c7'}
            roughness={0.62}
          />
        </mesh>
      ))}
      {/* Flat parapet roof & warm cornice */}
      <mesh position={[0, 3.55, -0.35]} castShadow>
        <boxGeometry args={[5.25, 0.24, 2.6]} />
        <meshStandardMaterial color="#3b2112" roughness={0.72} />
      </mesh>
      {/* Small glowing hanging bulb */}
      {[-1.6, 1.6].map((lx, i) => (
        <mesh key={i} position={[lx, 2.28, 1.9]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#fef9c3" emissive="#fbbf24" emissiveIntensity={1.65} />
        </mesh>
      ))}
      {/* Sidewalk Bistro Table outside front-right */}
      <group position={[1.05, 0, 2.1]}>
        <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.06, 18]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 0.68, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>
      <PottedPlant position={[-2.2, 0.28, 1.9]} scale={0.9} />
      <PottedPlant position={[2.2, 0.28, 1.9]} scale={0.9} />

      <SpotSign spot={spot} position={[0, 4.15, 0.7]} hovered={hovered} />
    </group>
  );
};

/**
 * Interactive West-Side Chika Boutique (Fashion & Wardrobe Store — opens 3D Closet!)
 */
const BoutiqueShop: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const stone = useMemo(() => getStoneTextures(2, 1), []);

  return (
    <group
      position={[-16.8, 0, 6.2]}
      rotation={[0, Math.PI / 2, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Stone foundation */}
      <mesh position={[0, 0.14, 0.5]} receiveShadow castShadow>
        <boxGeometry args={[5.1, 0.28, 3.6]} />
        <meshStandardMaterial map={stone.map} color="#cbd5e1" roughness={0.78} />
      </mesh>
      {/* Chic Pastel Rose & White Boutique Facade */}
      <mesh position={[0, 1.85, -0.45]} castShadow receiveShadow>
        <boxGeometry args={[4.7, 3.2, 2.2]} />
        <meshStandardMaterial color="#fce7f3" roughness={0.72} />
      </mesh>
      {/* Display Showcase Window */}
      <mesh position={[-1.0, 1.55, 0.68]}>
        <boxGeometry args={[2.0, 1.9, 0.08]} />
        <meshPhysicalMaterial
          color="#fdf2f8"
          emissive="#f472b6"
          emissiveIntensity={hovered ? 0.45 : 0.22}
          roughness={0.12}
          transparent
          opacity={0.78}
        />
      </mesh>
      {/* Mannequin Silhouette inside window */}
      <group position={[-1.0, 0.95, 0.52]}>
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.16, 0.28, 0.72, 12]} />
          <meshStandardMaterial color="#ec4899" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
      </group>
      {/* Glass Boutique Door */}
      <mesh position={[1.15, 1.45, 0.68]}>
        <boxGeometry args={[1.25, 2.35, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.25} />
      </mesh>
      <mesh position={[0.78, 1.38, 0.74]}>
        <cylinderGeometry args={[0.025, 0.025, 0.28, 8]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Boutique Striped Pink Canopy */}
      {[-1.75, -0.88, 0, 0.88, 1.75].map((ax, i) => (
        <mesh key={i} position={[ax, 2.75, 1.2]} rotation={[0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.88, 0.1, 1.25]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#db2777' : '#ffffff'}
            roughness={0.58}
          />
        </mesh>
      ))}
      {/* Outdoor Clothing Rack */}
      <group position={[1.85, 0.28, 1.45]}>
        <mesh position={[-0.45, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.3, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.45, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 1.3, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.28, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, 0.96, 8]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.22} />
        </mesh>
        {['#38bdf8', '#fb7185', '#facc15', '#a855f7'].map((col, idx) => (
          <mesh key={idx} position={[-0.28 + idx * 0.19, 0.9, 0]}>
            <boxGeometry args={[0.14, 0.56, 0.12]} />
            <meshStandardMaterial color={col} roughness={0.7} />
          </mesh>
        ))}
      </group>
      {/* Roof Cornice */}
      <mesh position={[0, 3.55, -0.42]} castShadow>
        <boxGeometry args={[5.05, 0.26, 2.5]} />
        <meshStandardMaterial color="#831843" roughness={0.62} />
      </mesh>
      <PottedPlant position={[-2.1, 0.28, 1.65]} scale={0.95} />

      <SpotSign spot={spot} position={[0, 4.15, 0.6]} hovered={hovered} />
    </group>
  );
};

/**
 * Interactive East-Side Open-Air Study Pavilion / Library Nook (4 Focus Desk Seats!)
 */
const StudyPavilion: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const wood = useMemo(() => getWoodPlankTextures(3, 3), []);

  return (
    <group position={[15.8, 0, -1.2]}>
      {/* Raised Warm Wood Deck Floor */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[4.9, 0.16, 6.4]} />
        <meshStandardMaterial map={wood.map} color="#9a6b43" roughness={0.72} />
      </mesh>

      {/* Four Timber Pergola Columns */}
      {[
        [-2.25, -2.9],
        [2.25, -2.9],
        [-2.25, 2.9],
        [2.25, 2.9],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.9, pz]} castShadow>
          <boxGeometry args={[0.24, 3.65, 0.24]} />
          <meshStandardMaterial color="#452715" roughness={0.78} />
        </mesh>
      ))}

      {/* Back Open-Air Bookshelf Wall */}
      <group position={[1.95, 0.16, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 3.1, 0.45]} />
          <meshStandardMaterial color="#3e2414" roughness={0.78} />
        </mesh>
        {[0.7, 1.35, 2.0, 2.6].map((sy, r) => (
          <group key={r} position={[0, sy, 0.16]}>
            {[-2.1, -1.6, -1.1, -0.6, -0.1, 0.4, 0.9, 1.4, 1.95].map((bx, c) => (
              <mesh key={c} position={[bx, 0, 0]}>
                <boxGeometry args={[0.3, 0.42 - (c % 2) * 0.06, 0.24]} />
                <meshStandardMaterial
                  color={['#065f46', '#1e40af', '#b45309', '#991b1b', '#581c87', '#e7e5e4'][(r + c) % 6]}
                  roughness={0.82}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Two Long Timber Study Desks w/ Glowing Green Banker Lamps & Open Books */}
      {[-0.85, 1.25].map((dz, idx) => (
        <group
          key={idx}
          position={[-0.15, 0.16, dz]}
          onClick={(e) => {
            if (!hasEnteredWorld) return;
            e.stopPropagation();
            triggerPlazaSpot(spot);
          }}
          onPointerOver={() => {
            if (hasEnteredWorld) {
              setHovered(true);
              document.body.style.cursor = 'pointer';
            }
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Desk tabletop */}
          <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.05, 0.08, 1.85]} />
            <meshStandardMaterial map={wood.map} color="#7c4a26" roughness={0.5} />
          </mesh>
          {/* Desk steel/wood legs */}
          {[
            [-0.44, -0.82],
            [0.44, -0.82],
            [-0.44, 0.82],
            [0.44, 0.82],
          ].map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.36, lz]} castShadow>
              <boxGeometry args={[0.07, 0.72, 0.07]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
          {/* Green Glass Banker Desk Lamp */}
          <group position={[0.2, 0.76, -0.58]}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.09, 0.11, 0.06, 12]} />
              <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.22, 0]}>
              <cylinderGeometry args={[0.02, 0.025, 0.34, 8]} />
              <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.39, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.11, 0.24, 10]} />
              <meshStandardMaterial
                color="#10b981"
                emissive="#10b981"
                emissiveIntensity={1.1}
                roughness={0.2}
              />
            </mesh>
          </group>
          {/* Open Notebook & Coffee Mug */}
          <mesh position={[-0.1, 0.77, 0.2]}>
            <boxGeometry args={[0.42, 0.03, 0.56]} />
            <meshStandardMaterial color="#fefce8" roughness={0.8} />
          </mesh>
          <mesh position={[0.22, 0.81, 0.65]}>
            <cylinderGeometry args={[0.055, 0.048, 0.11, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Slatted Pergola Roof Beams */}
      {[-2.6, -1.75, -0.9, 0, 0.9, 1.75, 2.6].map((rz, i) => (
        <mesh key={i} position={[0, 3.68, rz]} castShadow>
          <boxGeometry args={[5.1, 0.14, 0.2]} />
          <meshStandardMaterial color="#3b2112" roughness={0.78} />
        </mesh>
      ))}
      <StringLightStrand from={[-2.2, 3.55, -2.7]} to={[-2.2, 3.55, 2.7]} sag={0.45} count={7} />
      <pointLight position={[0, 2.8, 0]} color="#ffe1a8" intensity={5.5} distance={11} decay={2} />

      <PottedPlant position={[-2.0, 0.16, 2.5]} scale={0.95} />
      <PottedPlant position={[-2.0, 0.16, -2.5]} scale={0.95} />

      <SpotSign spot={spot} position={[-0.8, 4.2, 0]} hovered={hovered} />
    </group>
  );
};

/**
 * Interactive East-Side Retro-Cute ChikaSnap 3D Photobooth!
 */
const PhotoboothKiosk: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const ringLightRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ringLightRef.current) {
      const pulse = 1.4 + Math.sin(state.clock.getElapsedTime() * 3.5) * 0.45;
      (ringLightRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity =
        hovered ? 2.6 : pulse;
    }
  });

  return (
    <group
      position={[16.3, 0, 6.6]}
      rotation={[0, -Math.PI / 2, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Platform base */}
      <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.1, 0.16, 2.4]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.6} />
      </mesh>
      {/* Retro pastel-violet photobooth cabin */}
      <mesh position={[0, 1.48, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.65, 2.7, 1.8]} />
        <meshStandardMaterial color="#6d28d9" roughness={0.45} metalness={0.18} />
      </mesh>
      {/* Side Photo-Strip Display Board */}
      <mesh position={[-1.35, 1.55, -0.15]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[1.1, 1.65, 0.06]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {/* Velvet Curtain Doorway */}
      <mesh position={[0, 1.25, 0.77]}>
        <planeGeometry args={[1.28, 2.15]} />
        <meshStandardMaterial color="#be185d" roughness={0.92} />
      </mesh>
      {/* Glowing Ring Light Camera Frame */}
      <mesh ref={ringLightRef} position={[0, 2.48, 0.8]}>
        <torusGeometry args={[0.22, 0.045, 10, 24]} />
        <meshStandardMaterial
          color="#fdf4ff"
          emissive="#e879f9"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Glowing Marquee Top Box */}
      <mesh position={[0, 3.05, 0.05]} castShadow>
        <boxGeometry args={[2.85, 0.56, 2.05]} />
        <meshStandardMaterial
          color="#f0abfc"
          emissive="#a855f7"
          emissiveIntensity={hovered ? 1.2 : 0.65}
          roughness={0.25}
        />
      </mesh>
      <pointLight position={[0, 2.4, 1.4]} color="#f0abfc" intensity={4.0} distance={9} decay={2} />

      <SpotSign spot={spot} position={[0, 3.85, 0.35]} hovered={hovered} />
    </group>
  );
};

/**
 * Interactive South-West Filipino Street Food Cart (Isaw / Kwek-Kwek!)
 */
const StreetSnackCart: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={[-12.2, 0, 12.2]}
      rotation={[0, 0.72, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Cart Body */}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 0.95, 1.05]} />
        <meshStandardMaterial color="#e11d48" roughness={0.55} />
      </mesh>
      {/* Stainless Grill Counter */}
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[2.08, 0.08, 1.15]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* Glowing Charcoal Grill Pit */}
      <mesh position={[-0.35, 1.18, 0]}>
        <boxGeometry args={[0.85, 0.08, 0.56]} />
        <meshStandardMaterial color="#431407" emissive="#f97316" emissiveIntensity={1.4} />
      </mesh>
      {/* Cart Wheels */}
      {[-0.78, 0.78].map((wx, i) => (
        <mesh key={i} position={[wx, 0.24, 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.09, 14]} />
          <meshStandardMaterial color="#0f172a" roughness={0.85} />
        </mesh>
      ))}
      {/* Umbrella Pole & Festive Canopy */}
      <mesh position={[0, 1.95, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 1.75, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.6} />
      </mesh>
      <mesh position={[0, 2.75, 0]} castShadow>
        <coneGeometry args={[1.55, 0.62, 8]} />
        <meshStandardMaterial color="#facc15" roughness={0.58} />
      </mesh>
      <SpotSign spot={spot} position={[0, 3.45, 0]} hovered={hovered} />
    </group>
  );
};

/**
 * Cozy South-East Open-Mic Acoustic Busking Corner
 */
const BuskingCorner: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);
  const wood = useMemo(() => getWoodPlankTextures(2, 2), []);

  return (
    <group
      position={[11.8, 0, 12.4]}
      rotation={[0, -0.75, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Low Timber Busking Stage */}
      <mesh position={[0, 0.09, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.15, 2.25, 0.18, 28]} />
        <meshStandardMaterial map={wood.map} color="#6b3e22" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.12, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={hovered ? 0.9 : 0.45} />
      </mesh>
      {/* Vintage Mic Stand */}
      <group position={[0, 0.18, -0.25]}>
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.18, 0.22, 0.06, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 1.38, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.44, 0]}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      {/* Resting Acoustic Guitar Prop */}
      <group position={[1.05, 0.56, -0.5]} rotation={[-0.18, -0.35, 0.15]}>
        <mesh castShadow>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshStandardMaterial color="#d97706" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[0.07, 0.65, 0.04]} />
          <meshStandardMaterial color="#451a03" roughness={0.65} />
        </mesh>
      </group>
      {/* Mini Speaker Amp */}
      <mesh position={[-1.15, 0.46, -0.65]} castShadow>
        <boxGeometry args={[0.56, 0.56, 0.36]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} />
      </mesh>
      <SpotSign spot={spot} position={[0, 2.55, 0]} hovered={hovered} />
    </group>
  );
};

/**
 * RPG Wooden Town Notice Board (Click to flip the Chika Deck icebreaker!)
 */
const CommunityNoticeBoard: React.FC<{ spot: PlazaSpotDefinition }> = ({ spot }) => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={[-4.2, 0, 13.6]}
      rotation={[0, Math.PI, 0]}
      onClick={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        triggerPlazaSpot(spot);
      }}
      onPointerOver={(e) => {
        if (!hasEnteredWorld) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Two timber posts */}
      {[-0.85, 0.85].map((px, i) => (
        <mesh key={i} position={[px, 1.05, 0]} castShadow>
          <boxGeometry args={[0.14, 2.1, 0.14]} />
          <meshStandardMaterial color="#5c3317" roughness={0.82} />
        </mesh>
      ))}
      {/* Corkboard frame */}
      <mesh position={[0, 1.45, 0]} castShadow>
        <boxGeometry args={[1.95, 1.25, 0.12]} />
        <meshStandardMaterial color="#92400e" roughness={0.85} />
      </mesh>
      {/* Pinned Flyers */}
      {[
        [-0.5, 0.18, '#fef9c3'],
        [0.05, 0.1, '#fce7f3'],
        [0.52, -0.1, '#e0f2fe'],
        [-0.35, -0.22, '#dcfce7'],
      ].map(([fx, fy, col], i) => (
        <mesh key={i} position={[fx as number, 1.45 + (fy as number), -0.075]}>
          <boxGeometry args={[0.38, 0.44, 0.02]} />
          <meshStandardMaterial color={col as string} roughness={0.9} />
        </mesh>
      ))}
      {/* Little pitched shingle cap */}
      <mesh position={[0, 2.18, 0]} rotation={[0, 0, 0]} castShadow>
        <boxGeometry args={[2.22, 0.14, 0.56]} />
        <meshStandardMaterial color="#3b2112" roughness={0.78} />
      </mesh>
      <SpotSign spot={spot} position={[0, 2.85, 0]} hovered={hovered} />
    </group>
  );
};

export const PlazaDistrict: React.FC = () => {
  const byKind = (kind: PlazaSpotDefinition['kind']) =>
    PLAZA_SPOTS.find((s) => s.kind === kind)!;

  return (
    <group>
      {/* West Avenue: Boba & Brew Sidewalk Café + Chika Boutique Store */}
      <SidewalkCafeShop spot={byKind('cafe')} />
      <BoutiqueShop spot={byKind('boutique')} />

      {/* East Avenue: Study Pavilion + ChikaSnap Photobooth */}
      <StudyPavilion spot={byKind('study')} />
      <PhotoboothKiosk spot={byKind('photobooth')} />

      {/* South Avenue: Street Food Cart, Open-Mic Busking Corner & Notice Board */}
      <StreetSnackCart spot={byKind('snacks')} />
      <BuskingCorner spot={byKind('music')} />
      <CommunityNoticeBoard spot={byKind('board')} />
    </group>
  );
};
