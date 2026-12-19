import React from 'react';
import { WorldCanvas } from './components/three/WorldCanvas';
import { HUD } from './components/ui/HUD';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { MobileJoystick } from './components/ui/MobileJoystick';
import { PhotoboothModal } from './components/ui/PhotoboothModal';
import { ProfileWardrobeModal } from './components/ui/ProfileWardrobeModal';
import { RoomModal } from './components/ui/RoomModal';
import { WelcomeScreen } from './components/ui/WelcomeScreen';
import { useGameStore } from './store/useGameStore';

export const App: React.FC = () => {
  const hasEnteredWorld = useGameStore((s) => s.hasEnteredWorld);
  const photoboothOpen = useGameStore((s) => s.photoboothOpen);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden">
      {/* Live 3D World is ALWAYS rendered (acts as live Open Plaza background in Lobby, then seamlessly glides into gameplay!) */}
      <WorldCanvas />

      {!hasEnteredWorld ? (
        <WelcomeScreen />
      ) : (
        <>
          {!photoboothOpen && <HUD />}
          {!photoboothOpen && <MobileJoystick />}
          <ProfileWardrobeModal />
          <PhotoboothModal />
        </>
      )}

      {/* Room Directory / Creator / Code Modal works from both the Start Lobby and In-Game! */}
      <RoomModal />

      {/* Roblox-style loading screen sits above everything while joining a world */}
      <LoadingScreen />
    </div>
  );
};

export default App;
