import React, { useEffect, useState } from 'react';
import {
  DoorOpen,
  KeyRound,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Settings,
  Shirt,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ACCESSORIES } from '../../types';
import {
  fetchRoomDirectory,
  joinPlaza,
  joinTambayanByCode,
  wakeServer,
} from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';
import { WardrobeControls } from './WardrobeControls';

export const WelcomeScreen: React.FC = () => {
  const nickname = useGameStore((s) => s.nickname);
  const avatarColor = useGameStore((s) => s.avatarColor);
  const accessory = useGameStore((s) => s.accessory);
  const isOnboarded = useGameStore((s) => s.isOnboarded);
  const lobbyClosetOpen = useGameStore((s) => s.lobbyClosetOpen);
  const lobbyPreviewPose = useGameStore((s) => s.lobbyPreviewPose);
  const isConnecting = useGameStore((s) => s.isConnecting);
  const connectionError = useGameStore((s) => s.connectionError);

  const setProfile = useGameStore((s) => s.setProfile);
  const completeOnboarding = useGameStore((s) => s.completeOnboarding);
  const resetOnboarding = useGameStore((s) => s.resetOnboarding);
  const setLobbyClosetOpen = useGameStore((s) => s.setLobbyClosetOpen);
  const setLobbyPreviewPose = useGameStore((s) => s.setLobbyPreviewPose);
  const openRoomModal = useGameStore((s) => s.openRoomModal);

  const [inviteCode, setInviteCode] = useState<string>('');
  const [invitePin, setInvitePin] = useState<string>('');
  const [inviteNeedsPin, setInviteNeedsPin] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [editingNameInline, setEditingNameInline] = useState<boolean>(false);
  const [onlineStats, setOnlineStats] = useState<{ plaza: number; rooms: number }>({
    plaza: 0,
    rooms: 0,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('code');
    if (urlCode) {
      setInviteCode(urlCode.toUpperCase());
    }

    // Pre-warm Render server immediately while user is on the lobby screen
    wakeServer();

    const loadStats = () => {
      fetchRoomDirectory().then((dir) => {
        setOnlineStats({ plaza: dir.plazaPlayers, rooms: dir.rooms.length });
      });
    };
    loadStats();
    const timer = window.setInterval(loadStats, 12000);
    return () => clearInterval(timer);
  }, []);

  const ensureValidName = (): string => {
    const trimmed = nickname.trim();
    if (trimmed) return trimmed;
    const generated = `Mate${Math.floor(100 + Math.random() * 900)}`;
    setProfile({ nickname: generated });
    return generated;
  };

  const launchIntoWorld = async () => {
    setLocalError(null);
    ensureValidName();

    if (inviteCode && inviteCode !== 'PLAZA') {
      const res = await joinTambayanByCode(inviteCode, invitePin);
      if (!res.ok) {
        if (res.needsPin) setInviteNeedsPin(true);
        setLocalError(res.error || 'Could not join invite room.');
      }
      return;
    }

    await joinPlaza();
  };

  // FIRST-TIME NEW USER FINISH HANDLER -> Saves profile & drops straight into Open Plaza!
  const handleFinishNewUserSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) {
      setLocalError('Please enter a character nickname first!');
      return;
    }
    completeOnboarding();
    await launchIntoWorld();
  };

  const poseButtons = [
    { label: '✨ Stand', anim: 'idle' as const, emote: '' },
    { label: '🚶 Walk', anim: 'walk' as const, emote: '' },
    { label: '👋 Wave', anim: 'idle' as const, emote: 'wave' },
    { label: '🍵 Sip', anim: 'idle' as const, emote: 'tea' },
    { label: '🤣 Laugh', anim: 'idle' as const, emote: 'laugh' },
  ];

  // ============================================================================
  // VIEW 1: FIRST-TIME NEW USER CHARACTER SETUP (Over Live 3D Plaza Background)
  // ============================================================================
  if (!isOnboarded) {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
        {/* Soft edge vignette so 3D Plaza shines through clearly */}
        <div className="fixed inset-0 bg-gradient-to-r from-transparent via-slate-950/15 to-slate-950/65 pointer-events-none" />

        {/* Top Badge */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-xl">
            <span className="text-lg">🍵</span>
            <div>
              <div className="text-xs font-black tracking-wider text-amber-300">
                CHIKAMATE
              </div>
              <div className="text-[10px] text-slate-300 font-semibold">
                New Player Character Setup
              </div>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/70 backdrop-blur-md border border-white/15 text-[11px] font-bold text-slate-200">
            🔄 Drag anywhere on the Plaza to spin character 360°
          </div>
        </div>

        {/* Main Split: Open Left 3D Plaza Character View + Right Creation Drawer */}
        <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end lg:items-center my-2">
          {/* Left 5 cols: Keep completely open for the live 3D Character on the Plaza cobblestones, with floating pose bar at bottom */}
          <div className="lg:col-span-5 flex flex-col items-center justify-end h-full pb-1">
            <div className="pointer-events-auto inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-xl">
              {poseButtons.map((btn) => {
                const active =
                  lobbyPreviewPose.anim === btn.anim &&
                  lobbyPreviewPose.emote === btn.emote;
                return (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => setLobbyPreviewPose(btn.anim, btn.emote)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition ${
                      active
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 7 cols: First-Time Profile & Clothes Setup Card */}
          <form
            onSubmit={handleFinishNewUserSetup}
            className="pointer-events-auto lg:col-span-7 w-full max-w-xl ml-auto rounded-3xl bg-slate-950/82 backdrop-blur-xl border border-white/20 shadow-2xl p-4 sm:p-6 space-y-4 max-h-[72vh] lg:max-h-[82vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/30 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" /> Welcome, New Mate!
                </span>
                <h1 className="text-lg sm:text-xl font-black text-white mt-1">
                  Create Your 3D Character
                </h1>
                <p className="text-xs text-slate-300">
                  Set up your look once — you can always tweak accessories &amp; clothes later through your in-game Profile.
                </p>
              </div>
            </div>

            {/* Nickname */}
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-amber-300 mb-1.5">
                Choose Your Nickname
              </label>
              <input
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => {
                  setProfile({ nickname: e.target.value });
                  if (localError) setLocalError(null);
                }}
                placeholder="e.g. Bea, Jomar, Tita Baby..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/90 border border-white/20 text-sm font-bold text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
              />
            </div>

            {/* Clothes & Accessories Closet */}
            <WardrobeControls />

            {(localError || connectionError) && (
              <div className="px-3.5 py-2 rounded-xl bg-rose-500/25 border border-rose-400/40 text-rose-200 text-xs font-semibold">
                {localError || connectionError}
              </div>
            )}

            {inviteCode && inviteCode !== 'PLAZA' && (
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-200 text-xs">
                <span>🔑 Joining Invite Room <strong>#{inviteCode}</strong></span>
                {inviteNeedsPin && (
                  <input
                    type="password"
                    maxLength={12}
                    value={invitePin}
                    onChange={(e) => setInvitePin(e.target.value)}
                    placeholder="Enter PIN"
                    className="ml-auto w-28 px-2.5 py-1 rounded-lg bg-slate-950 border border-amber-400 text-white text-xs focus:outline-none"
                  />
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isConnecting}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 font-black text-sm tracking-wide shadow-[0_0_28px_rgba(251,191,36,0.4)] hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
            >
              {isConnecting
                ? 'ENTERING OPEN PLAZA...'
                : '✨ FINISH SETUP & ENTER PLAZA'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: RETURNING PLAYER MAIN GAME LOBBY (Live 3D Plaza Background!)
  // ============================================================================
  const currentAccEmoji =
    ACCESSORIES.find((a) => a.id === accessory)?.emoji || '✨';

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Subtle Top & Bottom Cinematic Game Gradient (keeps middle 100% crystal clear!) */}
      <div className="fixed inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/65 to-transparent pointer-events-none" />
      <div className="fixed inset-x-0 bottom-0 h-36 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent pointer-events-none" />

      {/* TOP BAR: Left Player Crest + Right Online Status, Closet & Settings */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Top-Left Returning Player Profile Badge */}
        <div className="pointer-events-auto flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/20 shadow-xl">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg border border-white/30 shadow-inner"
            style={{ backgroundColor: avatarColor }}
          >
            {currentAccEmoji}
          </div>
          <div>
            {editingNameInline ? (
              <input
                type="text"
                autoFocus
                maxLength={20}
                value={nickname}
                onChange={(e) => setProfile({ nickname: e.target.value })}
                onBlur={() => setEditingNameInline(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditingNameInline(false);
                }}
                className="w-32 px-2 py-0.5 rounded bg-slate-900 border border-amber-400 text-xs font-black text-white focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingNameInline(true)}
                title="Click to rename"
                className="flex items-center gap-1.5 text-left group"
              >
                <span className="font-black text-sm text-white group-hover:text-amber-300 transition">
                  {nickname.trim() || 'ChikaMate'}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[9px] font-black">
                  LV.1
                </span>
              </button>
            )}
            <div className="text-[10px] text-emerald-300 font-bold">
              ● Ready to Chika
            </div>
          </div>
        </div>

        {/* Top-Right: Live World Pill + Optional Closet Toggle + Settings */}
        <div className="pointer-events-auto relative flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 text-xs shadow-xl">
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold">
              <Radio className="w-3.5 h-3.5 animate-pulse" /> Online
            </span>
            <span className="text-slate-500">•</span>
            <span className="inline-flex items-center gap-1 text-white font-bold">
              <Users className="w-3.5 h-3.5 text-sky-400" /> {onlineStats.plaza} Plaza
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-amber-300 font-bold">
              {onlineStats.rooms} Room{onlineStats.rooms === 1 ? '' : 's'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLobbyClosetOpen(!lobbyClosetOpen)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border text-xs font-extrabold shadow-xl backdrop-blur-md transition ${
              lobbyClosetOpen
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-950/75 hover:bg-slate-900/90 text-white border-white/20'
            }`}
          >
            <Shirt className="w-4 h-4 text-pink-400" />
            <span>Closet</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((s) => !s)}
            className="p-2.5 rounded-2xl bg-slate-950/75 hover:bg-slate-900/90 backdrop-blur-md border border-white/20 text-slate-200 shadow-xl transition"
            title="Lobby Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {settingsOpen && (
            <div className="absolute right-0 top-13 w-64 p-3 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/20 shadow-2xl text-xs space-y-2 z-50">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                Profile &amp; Testing
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setEditingNameInline(true);
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 text-white font-bold transition"
              >
                ✏️ Edit Character Nickname
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  resetOnboarding();
                }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-500/20 text-rose-300 font-bold inline-flex items-center gap-2 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay New-User Setup Flow
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MIDDLE AREA: Left Game Title Logo OR Slide-Over Optional Closet Drawer */}
      <div className="relative z-10 flex-1 flex items-center justify-between my-2">
        {!lobbyClosetOpen ? (
          /* Floating Game Emblem on the Left — 3D Plaza Fountain & Your Character shine openly! */
          <div className="max-w-md drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)]">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/65 backdrop-blur-md border border-amber-400/40 text-amber-300 text-[11px] font-black uppercase tracking-widest mb-2">
              ✨ Open-World 3D Tambayan
            </div>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-none">
              CHIKA<span className="text-amber-400">MATE</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-100 font-semibold mt-2 max-w-sm">
              Roam the sunny Plaza, pull up a chair at a Kapihan or Sari-Sari Tambayan, and spill the tea in 3D spatial voice.
            </p>
          </div>
        ) : (
          /* Optional Closet Drawer when Returning User clicks [👕 Closet] */
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-end lg:items-center">
            <div className="lg:col-span-5 flex justify-center">
              <div className="pointer-events-auto inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-xl">
                {poseButtons.map((btn) => {
                  const active =
                    lobbyPreviewPose.anim === btn.anim &&
                    lobbyPreviewPose.emote === btn.emote;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => setLobbyPreviewPose(btn.anim, btn.emote)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition ${
                        active
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pointer-events-auto lg:col-span-7 w-full max-w-xl ml-auto rounded-3xl bg-slate-950/85 backdrop-blur-xl border border-white/20 shadow-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-black text-sm text-white">
                  👕 Character Closet
                </div>
                <button
                  type="button"
                  onClick={() => setLobbyClosetOpen(false)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-xs"
                >
                  <X className="w-3.5 h-3.5" /> Done
                </button>
              </div>
              <WardrobeControls />
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM GAME LAUNCH BAR */}
      <div className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3">
        {/* Bottom-Left: Room Browser / Code / Host Quick Pills */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openRoomModal('browse')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-950/80 hover:bg-slate-900/95 backdrop-blur-md border border-white/20 text-xs font-extrabold text-white shadow-xl transition"
          >
            <DoorOpen className="w-4 h-4 text-amber-400" />
            <span>Browse Rooms</span>
          </button>

          <button
            type="button"
            onClick={() => openRoomModal('code')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-950/80 hover:bg-slate-900/95 backdrop-blur-md border border-white/20 text-xs font-extrabold text-white shadow-xl transition"
          >
            <KeyRound className="w-4 h-4 text-sky-400" />
            <span>Room Code</span>
          </button>

          <button
            type="button"
            onClick={() => openRoomModal('create')}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-950/80 hover:bg-slate-900/95 backdrop-blur-md border border-white/20 text-xs font-extrabold text-white shadow-xl transition"
          >
            <Plus className="w-4 h-4 text-rose-400" />
            <span>Host Room</span>
          </button>
        </div>

        {/* Bottom-Right: Mode Badge + Giant Glowing START PLAY Button */}
        <div className="pointer-events-auto flex flex-col items-stretch sm:items-end gap-2">
          {(localError || connectionError) && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-950/90 border border-rose-400/50 text-rose-200 text-xs font-bold shadow-lg">
              {localError || connectionError}
            </div>
          )}

          {inviteCode && inviteCode !== 'PLAZA' && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-amber-400/50 text-xs text-amber-200">
              <span>🔑 Invite Room: <strong>#{inviteCode}</strong></span>
              {inviteNeedsPin && (
                <input
                  type="password"
                  maxLength={12}
                  value={invitePin}
                  onChange={(e) => setInvitePin(e.target.value)}
                  placeholder="PIN"
                  className="w-20 px-2 py-0.5 rounded bg-slate-900 border border-amber-400 text-white text-xs focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={() => {
                  setInviteCode('');
                  setInviteNeedsPin(false);
                }}
                className="text-slate-400 hover:text-white"
                title="Switch back to Open Plaza"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex flex-col items-stretch sm:items-end">
            <span className="text-[11px] font-extrabold text-amber-200 drop-shadow mb-1 px-1">
              {inviteCode && inviteCode !== 'PLAZA'
                ? `🚪 Destination: Tambayan #${inviteCode}`
                : '🏙️ Destination: ChikaMate Open Plaza'}
            </span>
            <button
              type="button"
              disabled={isConnecting}
              onClick={launchIntoWorld}
              className="group inline-flex items-center justify-center gap-3 px-9 py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 font-black text-base sm:text-lg tracking-wider shadow-[0_0_35px_rgba(251,191,36,0.5)] border-2 border-white/50 hover:scale-[1.02] hover:brightness-110 active:scale-[0.99] transition disabled:opacity-50"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{isConnecting ? 'CONNECTING...' : 'START PLAY'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
