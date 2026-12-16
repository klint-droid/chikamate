import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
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

const SCENE_ATMOS: Record<
  RoomTheme,
  { bg: string; fogNear: number; fogFar: number; ambient: number; sunColor: string; sunIntensity: number }
> = {
  plaza: {
    bg: '#7dd3fc',
    fogNear: 24,
    fogFar: 58,
    ambient: 0.78,
    sunColor: '#fffbeb',
    sunIntensity: 1.35,
  },
  kapihan: {
    bg: '#1c1917',
    fogNear: 16,
    fogFar: 38,
    ambient: 0.65,
    sunColor: '#fed7aa',
    sunIntensity: 0.95,
  },
  tambayan: {
    bg: '#fb7185',
    fogNear: 18,
    fogFar: 44,
    ambient: 0.72,
    sunColor: '#fdba74',
    sunIntensity: 1.25,
  },
  bonfire: {
    bg: '#020617',
    fogNear: 15,
    fogFar: 42,
    ambient: 0.34,
    sunColor: '#93c5fd',
    sunIntensity: 0.45,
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
        shadows
        dpr={[1, 1.5]}
        frameloop={pauseCanvas ? 'demand' : 'always'}
        gl={{ powerPreference: 'high-performance', antialias: true }}
        camera={{ position: [0.18, 1.56, 9.45], fov: 48, near: 0.1, far: 140 }}
      >
        <color attach="background" args={[atmos.bg]} />
        <fog attach="fog" args={[atmos.bg, atmos.fogNear, atmos.fogFar]} />

        <ambientLight intensity={atmos.ambient} />
        <directionalLight
          position={[12, 20, 10]}
          intensity={atmos.sunIntensity}
          color={atmos.sunColor}
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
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
