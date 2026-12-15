import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { PLAZA_PORTALS } from '../../types';
import { ChikaDeckProp, RoundTable, StorefrontPortal, StylizedTree } from './WorldProps';

export const PlazaEnvironment: React.FC = () => {
  const waterRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (waterRef.current) {
      waterRef.current.position.y =
        0.52 + Math.sin(state.clock.getElapsedTime() * 2.4) * 0.03;
    }
  });

  return (
    <group>
      {/* Lush Park Grass Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[34, 64]} />
        <meshStandardMaterial color="#166534" roughness={0.95} />
      </mesh>

      {/* Central Stone Plaza Courtyard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[16.5, 56]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>

      {/* Decorative Inner Mosaic Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <ringGeometry args={[5.8, 6.25, 48]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.7} />
      </mesh>

      {/* Central Plaza Fountain */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.5, 2.7, 0.6, 32]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.6} />
        </mesh>
        <mesh ref={waterRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.52, 0]}>
          <circleGeometry args={[2.25, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.25}
            roughness={0.15}
          />
        </mesh>
        <mesh position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.35, 0.5, 1.4, 16]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.85, 0]}>
          <sphereGeometry args={[0.36, 16, 16]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Two Open-Air Garden Chikahan Tables */}
      <RoundTable position={[-8.5, 0, 4.5]} topColor="#b45309" withDeck />
      <RoundTable position={[8.5, 0, 4.5]} topColor="#b45309" withDeck />

      {/* Three Physical Storefront Portals for Room Themes */}
      {PLAZA_PORTALS.map((portal) => (
        <StorefrontPortal key={portal.id} portal={portal} />
      ))}

      {/* Park Streetlamps */}
      {[
        [-6.5, -3.5],
        [6.5, -3.5],
        [-6.5, 9.5],
        [6.5, 9.5],
      ].map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0, lz]}>
          <mesh position={[0, 1.7, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 3.4, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} />
          </mesh>
          <mesh position={[0, 3.45, 0]}>
            <sphereGeometry args={[0.24, 14, 14]} />
            <meshStandardMaterial color="#fef3c7" emissive="#f59e0b" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}

      {/* Perimeter Park Trees */}
      {[
        [-17, -4, 1.2],
        [-18, 5, 1.0],
        [-14, 13, 1.3],
        [-5, 18, 1.1],
        [6, 18, 1.25],
        [15, 12, 1.1],
        [18, 4, 1.3],
        [17, -5, 1.05],
        [-16, -13, 1.15],
        [16, -13, 1.15],
      ].map(([tx, tz, sc], idx) => (
        <StylizedTree key={idx} position={[tx, 0, tz]} scale={sc} />
      ))}
    </group>
  );
};

export const KapihanEnvironment: React.FC = () => {
  return (
    <group>
      {/* Warm Oak Wood Café Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.75} />
      </mesh>

      {/* Cozy Center Rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1.5]} receiveShadow>
        <circleGeometry args={[3.4, 36]} />
        <meshStandardMaterial color="#9a3412" roughness={0.95} />
      </mesh>

      {/* Back Brick Wall & Side Café Walls */}
      <mesh position={[0, 2.6, -10.5]} receiveShadow>
        <boxGeometry args={[26, 5.2, 0.5]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      <mesh position={[-13, 2.6, 0]} receiveShadow>
        <boxGeometry args={[0.5, 5.2, 22]} />
        <meshStandardMaterial color="#57534e" roughness={0.85} />
      </mesh>
      <mesh position={[13, 2.6, 0]} receiveShadow>
        <boxGeometry args={[0.5, 5.2, 22]} />
        <meshStandardMaterial color="#57534e" roughness={0.85} />
      </mesh>

      {/* Glowing Rainy Night Café Windows */}
      {[-6.5, 6.5].map((wx, idx) => (
        <mesh key={idx} position={[wx, 2.7, -10.2]}>
          <planeGeometry args={[4.4, 2.6]} />
          <meshStandardMaterial
            color="#1e3a8a"
            emissive="#1d4ed8"
            emissiveIntensity={0.45}
          />
        </mesh>
      ))}

      {/* Neon KAPIHAN Sign */}
      <Html position={[0, 3.8, -10.1]} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className="px-5 py-1.5 rounded-xl bg-amber-950/90 border-2 border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.6)] text-amber-300 font-black tracking-[0.25em] text-sm">
          ☕ KAPIHAN LOUNGE
        </div>
      </Html>

      {/* Espresso Bar Counter */}
      <group position={[0, 0, -7.5]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 1.3, 1.4]} />
          <meshStandardMaterial color="#292524" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.34, 0]} castShadow>
          <boxGeometry args={[5.6, 0.1, 1.55]} />
          <meshStandardMaterial color="#d97706" roughness={0.4} />
        </mesh>
        {/* Espresso Machine */}
        <mesh position={[-1.2, 1.68, -0.1]} castShadow>
          <boxGeometry args={[0.95, 0.6, 0.65]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        {/* Pastry Display Case */}
        <mesh position={[1.3, 1.62, 0]} castShadow>
          <boxGeometry args={[1.1, 0.5, 0.65]} />
          <meshStandardMaterial color="#fde68a" transparent opacity={0.55} />
        </mesh>
      </group>

      {/* 3 Café Tables with Chika Decks (Table Audio Isolation Groups!) */}
      <RoundTable position={[-4.5, 0, -1.5]} topColor="#b45309" withDeck />
      <RoundTable position={[0, 0, 1.5]} topColor="#d97706" withDeck />
      <RoundTable position={[4.5, 0, -1.5]} topColor="#b45309" withDeck />

      {/* Warm Overhead Pendant Lamps */}
      {[
        [-4.5, -1.5],
        [0, 1.5],
        [4.5, -1.5],
      ].map(([px, pz], idx) => (
        <group key={idx} position={[px, 3.6, pz]}>
          <mesh>
            <coneGeometry args={[0.45, 0.35, 16]} />
            <meshStandardMaterial color="#1c1917" />
          </mesh>
          <mesh position={[0, -0.15, 0]}>
            <sphereGeometry args={[0.14, 12, 12]} />
            <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const TambayanEnvironment: React.FC = () => {
  return (
    <group>
      {/* Sunset Street Courtyard Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[20, 48]} />
        <meshStandardMaterial color="#475569" roughness={0.92} />
      </mesh>

      {/* Sidewalk Curb in front of Sari-Sari Store */}
      <mesh position={[0, 0.06, -7.2]} receiveShadow>
        <boxGeometry args={[14, 0.12, 4.4]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </mesh>

      {/* Iconic Colorful Filipino Sari-Sari Store */}
      <group position={[0, 0, -8.2]}>
        {/* Store Body */}
        <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 3.3, 2.6]} />
          <meshStandardMaterial color="#f97316" roughness={0.75} />
        </mesh>
        {/* Counter Window Opening */}
        <mesh position={[0, 1.7, 1.32]}>
          <planeGeometry args={[4.4, 1.5]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Hanging Snack Sachets / Chichirya Strips */}
        {[-1.7, -0.9, 0.9, 1.7].map((sx, idx) => (
          <group key={idx} position={[sx, 2.0, 1.38]}>
            {[0, -0.28, -0.56].map((sy, j) => (
              <mesh key={j} position={[0, sy, 0]}>
                <boxGeometry args={[0.24, 0.22, 0.05]} />
                <meshStandardMaterial
                  color={['#ef4444', '#eab308', '#22c55e', '#3b82f6'][(idx + j) % 4]}
                />
              </mesh>
            ))}
          </group>
        ))}
        {/* Corrugated Tin Awning */}
        <mesh position={[0, 2.75, 1.85]} rotation={[0.26, 0, 0]} castShadow>
          <boxGeometry args={[6.8, 0.12, 1.6]} />
          <meshStandardMaterial color="#0284c7" metalness={0.35} roughness={0.5} />
        </mesh>

        {/* Store Signboard */}
        <Html position={[0, 3.65, 1.3]} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="px-4 py-1 rounded-xl bg-rose-600 border-2 border-yellow-300 shadow-xl text-yellow-200 font-black text-xs tracking-wider whitespace-nowrap">
            🏪 ALING NENA&apos;S SARI-SARI &amp; TAMBAYAN
          </div>
        </Html>
      </group>

      {/* Overhead Fiesta Banderitas / String Lights */}
      {[-5, -2.5, 0, 2.5, 5].map((bx, idx) => (
        <mesh key={idx} position={[bx, 3.85, -2]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive={['#f59e0b', '#fb7185', '#38bdf8'][idx % 3]}
            emissiveIntensity={1.2}
          />
        </mesh>
      ))}

      {/* Two Barkada Street Tables with Chika Decks */}
      <RoundTable position={[-3.8, 0, -0.5]} topColor="#0284c7" withDeck />
      <RoundTable position={[3.8, 0, 0.5]} topColor="#e11d48" withDeck />

      {/* Background Acacia / Mango Trees */}
      <StylizedTree position={[-9.5, 0, -6]} scale={1.25} foliageColor="#15803d" />
      <StylizedTree position={[9.5, 0, -6]} scale={1.2} foliageColor="#166534" />
    </group>
  );
};

export const BonfireEnvironment: React.FC = () => {
  const flame1Ref = useRef<THREE.Mesh>(null);
  const flame2Ref = useRef<THREE.Mesh>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (flame1Ref.current) {
      flame1Ref.current.scale.y = 1 + Math.sin(t * 9) * 0.18;
      flame1Ref.current.rotation.y = t * 1.5;
    }
    if (flame2Ref.current) {
      flame2Ref.current.scale.y = 0.95 + Math.cos(t * 11) * 0.22;
      flame2Ref.current.rotation.y = -t * 1.8;
    }
    if (fireLightRef.current) {
      fireLightRef.current.intensity = 3.2 + Math.sin(t * 13) * 0.45;
    }
  });

  return (
    <group>
      {/* Starry Night Sky */}
      <Stars radius={80} depth={40} count={2500} factor={4} saturation={0} fade speed={0.8} />

      {/* Moonlit Ocean Water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]}>
        <circleGeometry args={[60, 48]} />
        <meshStandardMaterial color="#0c4a6e" roughness={0.25} metalness={0.3} />
      </mesh>

      {/* Sandy Beach Island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[15.5, 56]} />
        <meshStandardMaterial color="#d6b37c" roughness={0.95} />
      </mesh>

      {/* Central Crackling Bonfire */}
      <group position={[0, 0, 0]}>
        {/* Stone Fire Ring */}
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.15, 0.12, Math.sin(a) * 1.15]} castShadow>
              <dodecahedronGeometry args={[0.22, 0]} />
              <meshStandardMaterial color="#475569" roughness={0.9} />
            </mesh>
          );
        })}

        {/* Crossed Firewood Logs */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[0, 0.22, 0]}
            rotation={[0.35, (i * Math.PI) / 2, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.11, 0.13, 1.6, 10]} />
            <meshStandardMaterial color="#451a03" roughness={0.95} />
          </mesh>
        ))}

        {/* Animated Flame Cones */}
        <mesh ref={flame1Ref} position={[0, 0.72, 0]}>
          <coneGeometry args={[0.58, 1.35, 7]} />
          <meshStandardMaterial
            color="#f97316"
            emissive="#ea580c"
            emissiveIntensity={1.6}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh ref={flame2Ref} position={[0.05, 0.65, -0.05]}>
          <coneGeometry args={[0.36, 1.05, 6]} />
          <meshStandardMaterial
            color="#fde047"
            emissive="#facc15"
            emissiveIntensity={2.0}
          />
        </mesh>

        {/* Warm Flickering Firelight */}
        <pointLight
          ref={fireLightRef}
          position={[0, 1.4, 0]}
          color="#fb923c"
          intensity={3.2}
          distance={20}
          castShadow
        />
      </group>

      {/* Chika Deck Stump next to the Bonfire Circle */}
      <group position={[1.95, 0, -1.95]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.32, 0.38, 0.56, 12]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
        <ChikaDeckProp position={[0, 0.57, 0]} />
      </group>

      {/* Beach Trees around the Shore */}
      <StylizedTree position={[-9.5, 0, -6.5]} scale={1.3} foliageColor="#065f46" />
      <StylizedTree position={[9.8, 0, -5.8]} scale={1.2} foliageColor="#065f46" />
      <StylizedTree position={[8.5, 0, 8.5]} scale={1.15} foliageColor="#064e3b" />
    </group>
  );
};
