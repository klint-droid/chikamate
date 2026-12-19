import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';
import { RoomTheme, SEATS_BY_THEME } from '../../types';
import { useGameStore } from '../../store/useGameStore';
import { Avatar } from './Avatar';
import { LobbyPlazaShowcase } from './LobbyPlazaShowcase';
import { LocalPlayerController } from './LocalPlayerController';
import { InteractiveSeat } from './WorldProps';
import {
  BonfireEnvironment,
  KapihanEnvironment,
  PlazaEnvironment,
  TambayanEnvironment,
} from './Worlds';

interface SceneAtmosphere {
  bg: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  exposure: number;
  ambient: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  shadowExtent: number;
  rimPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  sky?: {
    sunPosition: [number, number, number];
    turbidity: number;
    rayleigh: number;
    mieCoefficient: number;
    mieDirectionalG: number;
  };
}

const SCENE_ATMOS: Record<RoomTheme, SceneAtmosphere> = {
  plaza: {
    bg: '#b6dcf7',
    fogColor: '#cfe6f7',
    fogNear: 32,
    fogFar: 92,
    exposure: 1.05,
    ambient: 0.28,
    hemiSky: '#c7e6ff',
    hemiGround: '#4a6b36',
    hemiIntensity: 0.85,
    sunPos: [18, 26, 14],
    sunColor: '#fff4d6',
    sunIntensity: 2.35,
    shadowExtent: 26,
    rimPos: [-16, 12, -16],
    rimColor: '#93c5fd',
    rimIntensity: 0.55,
    envIntensity: 0.65,
    sky: {
      sunPosition: [60, 28, 35],
      turbidity: 6,
      rayleigh: 1.6,
      mieCoefficient: 0.004,
      mieDirectionalG: 0.8,
    },
  },
  kapihan: {
    bg: '#16110e',
    fogColor: '#1f1713',
    fogNear: 18,
    fogFar: 44,
    exposure: 1.08,
    ambient: 0.26,
    hemiSky: '#ffd9a8',
    hemiGround: '#3d2314',
    hemiIntensity: 0.65,
    sunPos: [8, 14, 10],
    sunColor: '#ffcf96',
    sunIntensity: 1.15,
    shadowExtent: 18,
    rimPos: [-10, 8, -10],
    rimColor: '#60a5fa',
    rimIntensity: 0.45,
    envIntensity: 0.55,
  },
  tambayan: {
    bg: '#f29e74',
    fogColor: '#e89578',
    fogNear: 24,
    fogFar: 74,
    exposure: 1.04,
    ambient: 0.28,
    hemiSky: '#ffb088',
    hemiGround: '#4a3d42',
    hemiIntensity: 0.78,
    sunPos: [-22, 11, -18],
    sunColor: '#ffb36b',
    sunIntensity: 2.1,
    shadowExtent: 22,
    rimPos: [14, 10, 14],
    rimColor: '#a78bfa',
    rimIntensity: 0.45,
    envIntensity: 0.6,
    sky: {
      sunPosition: [-50, 7, -48],
      turbidity: 10,
      rayleigh: 3.2,
      mieCoefficient: 0.012,
      mieDirectionalG: 0.86,
    },
  },
  bonfire: {
    bg: '#050b18',
    fogColor: '#071124',
    fogNear: 18,
    fogFar: 62,
    exposure: 1.12,
    ambient: 0.2,
    hemiSky: '#3b64a8',
    hemiGround: '#2e1d12',
    hemiIntensity: 0.48,
    sunPos: [-16, 22, -24],
    sunColor: '#b7d5ff',
    sunIntensity: 0.85,
    shadowExtent: 18,
    rimPos: [12, 8, 12],
    rimColor: '#38bdf8',
    rimIntensity: 0.35,
    envIntensity: 0.42,
  },
};

export const WorldCanvas: React.FC = () => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const loadingPhase = useGameStore((s) => s.loading.phase);
  const storeTheme = useGameStore((s) => s.theme);
  const players = useGameStore((s) => s.players);
  const sessionId = useGameStore((s) => s.sessionId);
  const hostSessionId = useGameStore((s) => s.hostSessionId);
  const nearbySeat = useGameStore((s) => s.nearbySeat);

  // Always show Open Plaza as the live 3D game background when on the Main Lobby / Title screen
  const activeTheme: RoomTheme = hasEnteredWorld ? storeTheme : 'plaza';
  const atmos = SCENE_ATMOS[activeTheme] || SCENE_ATMOS.plaza;
  const seats = SEATS_BY_THEME[activeTheme] || [];

  const playerList = useMemo(() => Object.values(players), [players]);
  const occupiedSeatIds = useMemo(
    () => new Set(playerList.map((p) => p.seatId).filter(Boolean)),
    [playerList]
  );

  // Pause WebGL rendering while the opaque loading screen covers the viewport
  const pauseCanvas = loadingPhase === 'loading';

  return (
    <div className="fixed inset-0 w-full h-full">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={pauseCanvas ? 'demand' : 'always'}
        gl={{
          powerPreference: 'high-performance',
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: atmos.exposure,
        }}
        camera={{ position: [0.18, 1.56, 9.45], fov: 46, near: 0.1, far: 180 }}
      >
        <color attach="background" args={[atmos.bg]} />
        <fog attach="fog" args={[atmos.fogColor, atmos.fogNear, atmos.fogFar]} />

        {/* Atmospheric Scattering Sky Dome (Plaza & Golden-Hour Tambayan) */}
        {atmos.sky && (
          <Sky
            distance={450}
            sunPosition={atmos.sky.sunPosition}
            turbidity={atmos.sky.turbidity}
            rayleigh={atmos.sky.rayleigh}
            mieCoefficient={atmos.sky.mieCoefficient}
            mieDirectionalG={atmos.sky.mieDirectionalG}
          />
        )}

        {/* Procedural PBR Image-Based Lighting (zero external HDR downloads) */}
        <Environment resolution={256} frames={1} environmentIntensity={atmos.envIntensity}>
          <Lightformer
            form="ring"
            intensity={1.6}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={22}
            color={atmos.hemiSky}
          />
          <Lightformer
            form="circle"
            intensity={2.4}
            position={atmos.sunPos}
            scale={10}
            color={atmos.sunColor}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[30, 30, 1]}
            color={atmos.hemiGround}
          />
        </Environment>

        {/* Three-point RPG lighting rig: Ambient + Sky/Ground Bounce + Crisp Key Sun + Cool Rim */}
        <ambientLight intensity={atmos.ambient} />
        <hemisphereLight
          args={[atmos.hemiSky, atmos.hemiGround, atmos.hemiIntensity]}
        />
        <directionalLight
          position={atmos.sunPos}
          intensity={atmos.sunIntensity}
          color={atmos.sunColor}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-atmos.shadowExtent}
          shadow-camera-right={atmos.shadowExtent}
          shadow-camera-top={atmos.shadowExtent}
          shadow-camera-bottom={-atmos.shadowExtent}
          shadow-camera-near={1}
          shadow-camera-far={75}
          shadow-bias={-0.0004}
          shadow-normalBias={0.035}
        />
        <directionalLight
          position={atmos.rimPos}
          intensity={atmos.rimIntensity}
          color={atmos.rimColor}
        />

        {/* Active 3D World Theme */}
        {activeTheme === 'plaza' && <PlazaEnvironment />}
        {activeTheme === 'kapihan' && <KapihanEnvironment />}
        {activeTheme === 'tambayan' && <TambayanEnvironment />}
        {activeTheme === 'bonfire' && <BonfireEnvironment />}

        {/* Interactive Chairs / Benches / Logs */}
        {seats.map((seat) => (
          <InteractiveSeat
            key={seat.id}
            seat={seat}
            theme={activeTheme}
            isOccupied={occupiedSeatIds.has(seat.id)}
            isNearby={hasEnteredWorld && nearbySeat?.id === seat.id}
          />
        ))}

        {!hasEnteredWorld ? (
          /* Cinematic Lobby Camera + Hero Character standing live in the 3D Plaza */
          <LobbyPlazaShowcase />
        ) : (
          <>
            {/* Run Local Player & Camera Controller FIRST each frame */}
            <LocalPlayerController />

            {/* Multiplayer 3D Avatars */}
            {playerList.map((p) => (
              <Avatar
                key={p.sessionId}
                player={p}
                isLocal={p.sessionId === sessionId}
                isHost={Boolean(hostSessionId && p.sessionId === hostSessionId)}
              />
            ))}
          </>
        )}
      </Canvas>
    </div>
  );
};
