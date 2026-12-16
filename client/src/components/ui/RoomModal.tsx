import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Plus, RefreshCw, Users, X } from 'lucide-react';
import { RoomDirectoryItem, THEME_META } from '../../types';
import {
  createTambayanRoom,
  fetchRoomDirectory,
  joinPlaza,
  joinTambayanByCode,
  joinTambayanById,
} from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';

export const RoomModal: React.FC = () => {
  const open = useGameStore((s) => s.roomModalOpen);
  const initialTab = useGameStore((s) => s.roomModalInitialTab);
  const presetTheme = useGameStore((s) => s.roomModalPresetTheme);
  const currentRoomId = useGameStore((s) => s.roomId);
  const currentTheme = useGameStore((s) => s.theme);
  const nickname = useGameStore((s) => s.nickname);
  const isConnecting = useGameStore((s) => s.isConnecting);
  const connectionError = useGameStore((s) => s.connectionError);
  const closeRoomModal = useGameStore((s) => s.closeRoomModal);

  const [tab, setTab] = useState<'browse' | 'create' | 'code'>('browse');
  const [filterTheme, setFilterTheme] = useState<'all' | 'kapihan' | 'tambayan' | 'bonfire'>('all');

  // Directory state
  const [loadingList, setLoadingList] = useState(false);
  const [plazaPlayers, setPlazaPlayers] = useState(0);
  const [rooms, setRooms] = useState<RoomDirectoryItem[]>([]);
  const [pinPromptRoomId, setPinPromptRoomId] = useState<string | null>(null);
  const [promptPinValue, setPromptPinValue] = useState('');

  // Create room form state
  const [newRoomName, setNewRoomName] = useState('');
  const [newTheme, setNewTheme] = useState<'kapihan' | 'tambayan' | 'bonfire'>('kapihan');
  const [newMaxClients, setNewMaxClients] = useState(12);
  const [newIsPrivate, setNewIsPrivate] = useState(false);
  const [newPin, setNewPin] = useState('');

  // Join by code state
  const [codeInput, setCodeInput] = useState('');
  const [codePin, setCodePin] = useState('');
  const [codeNeedsPin, setCodeNeedsPin] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoadingList(true);
    const data = await fetchRoomDirectory();
    setPlazaPlayers(data.plazaPlayers);
    setRooms(data.rooms);
    setLoadingList(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setLocalError(null);
    setPinPromptRoomId(null);
    setPromptPinValue('');
    if (presetTheme) {
      setFilterTheme(presetTheme);
      setNewTheme(presetTheme);
    } else {
      setFilterTheme('all');
    }
    setNewRoomName(`${nickname || 'Barkada'}'s Chikahan`);
    loadDirectory();
  }, [open, initialTab, presetTheme, nickname, loadDirectory]);

  if (!open) return null;

  const filteredRooms = rooms.filter((r) =>
    filterTheme === 'all' ? true : r.theme === filterTheme
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (newIsPrivate && !newPin.trim()) {
      setLocalError('Please set a PIN for your private room.');
      return;
    }
    await createTambayanRoom({
      roomName: newRoomName.trim() || `${nickname || 'Mate'}'s Tambayan`,
      theme: newTheme,
      isPrivate: newIsPrivate,
      pin: newPin.trim(),
      maxClients: newMaxClients,
    });
  };

  const handleJoinListedRoom = async (room: RoomDirectoryItem) => {
    setLocalError(null);
    if (room.roomId === currentRoomId) {
      closeRoomModal();
      return;
    }
    if (room.isPrivate && pinPromptRoomId !== room.roomId) {
      setPinPromptRoomId(room.roomId);
      setPromptPinValue('');
      return;
    }
    const ok = await joinTambayanById(room.roomId, promptPinValue, {
      roomName: room.roomName,
      hostName: room.hostName,
      theme: room.theme,
    });
    if (!ok) {
      setLocalError(useGameStore.getState().connectionError || 'Unable to join room.');
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const res = await joinTambayanByCode(codeInput, codePin);
    if (!res.ok) {
      if (res.needsPin) setCodeNeedsPin(true);
      setLocalError(res.error || 'Failed to join by code.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-3xl bg-slate-900/95 border border-white/15 shadow-2xl text-white overflow-hidden flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-lg font-black tracking-tight">
              🚪 Tambayan Rooms &amp; Open Plaza
            </h2>
            <p className="text-xs text-slate-400">
              Hop into an open chikahan room, enter a friend&apos;s code, or host your own 3D space.
            </p>
          </div>
          <button
            type="button"
            onClick={closeRoomModal}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 px-6 pt-3">
          {[
            { id: 'browse', label: '🌐 Browse Rooms' },
            { id: 'create', label: '✨ Create Room' },
            { id: 'code', label: '🔑 Enter Code' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as 'browse' | 'create' | 'code');
                setLocalError(null);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(localError || connectionError) && (
          <div className="mx-6 mt-3 px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs">
            {localError || connectionError}
          </div>
        )}

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {tab === 'browse' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Themes' },
                      { id: 'kapihan', label: '☕ Kapihan' },
                      { id: 'tambayan', label: '🌅 Tambayan' },
                      { id: 'bonfire', label: '🔥 Bonfire' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterTheme(f.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                        filterTheme === f.id
                          ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                          : 'bg-slate-950/50 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('create')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:brightness-110"
                  >
                    <Plus className="w-3.5 h-3.5" /> Host Room
                  </button>
                  <button
                    type="button"
                    onClick={loadDirectory}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                    title="Refresh room list"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Open Plaza Hub Card */}
              {filterTheme === 'all' && (
                <div className="flex items-center justify-between p-4 rounded-2xl bg-gradient-to-r from-sky-950/80 to-indigo-950/80 border border-sky-400/30">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🏙️</span>
                      <span className="font-extrabold text-sm">ChikaMate Open Plaza</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                        MAIN HUB
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Public town square with fountain benches &amp; storefront portals.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs text-sky-200 font-semibold">
                      <Users className="w-3.5 h-3.5" /> {plazaPlayers}
                    </span>
                    {currentTheme === 'plaza' ? (
                      <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-300">
                        Here Now
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isConnecting}
                        onClick={() => joinPlaza()}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-400 text-slate-950 font-extrabold text-xs hover:brightness-110"
                      >
                        Go to Plaza
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Active Tambayan Rooms List */}
              {filteredRooms.length === 0 ? (
                <div className="text-center py-10 rounded-2xl bg-slate-950/50 border border-dashed border-white/10">
                  <div className="text-2xl mb-1">🍵</div>
                  <div className="text-sm font-bold text-slate-200">
                    No active rooms for this theme yet!
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 mb-3">
                    Start the first chikahan session and invite your barkada.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (filterTheme !== 'all') setNewTheme(filterTheme);
                      setTab('create');
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-110"
                  >
                    + Create {filterTheme !== 'all' ? THEME_META[filterTheme].title : 'Tambayan'} Room
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredRooms.map((room) => {
                    const meta = THEME_META[room.theme] || THEME_META.kapihan;
                    const isHere = room.roomId === currentRoomId;
                    const askingPin = pinPromptRoomId === room.roomId;

                    return (
                      <div
                        key={room.roomId}
                        className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 hover:border-white/25 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{meta.emoji}</span>
                            <span className="font-extrabold text-sm text-white">
                              {room.roomName}
                            </span>
                            {room.isPrivate && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                                <Lock className="w-2.5 h-2.5" /> PIN
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md bg-white/5 text-slate-300 font-mono text-[10px]">
                              #{room.roomCode}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {meta.title} • Hosted by <strong className="text-slate-200">{room.hostName}</strong>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <span className="inline-flex items-center gap-1 text-xs text-slate-300 mr-1">
                            <Users className="w-3.5 h-3.5 text-amber-400" />
                            {room.clients}/{room.maxClients}
                          </span>

                          {askingPin && (
                            <input
                              type="password"
                              maxLength={12}
                              value={promptPinValue}
                              onChange={(e) => setPromptPinValue(e.target.value)}
                              placeholder="Enter PIN"
                              className="w-24 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-amber-400 text-xs text-white focus:outline-none"
                            />
                          )}

                          {isHere ? (
                            <span className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-400">
                              Joined
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isConnecting || room.clients >= room.maxClients}
                              onClick={() => handleJoinListedRoom(room)}
                              className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-110 disabled:opacity-40"
                            >
                              {askingPin ? 'Unlock & Join' : 'Join'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Room Name
                </label>
                <input
                  type="text"
                  maxLength={36}
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="e.g. Late Night Chika & Coffee"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Pick a 3D Tambayan World
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['kapihan', 'tambayan', 'bonfire'] as const).map((th) => {
                    const m = THEME_META[th];
                    const active = newTheme === th;
                    return (
                      <button
                        key={th}
                        type="button"
                        onClick={() => setNewTheme(th)}
                        className={`p-3.5 rounded-2xl border text-left transition ${
                          active
                            ? 'bg-amber-400/15 border-amber-400 shadow-lg'
                            : 'bg-slate-950/60 border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xl mb-1">{m.emoji}</div>
                        <div className="font-extrabold text-xs text-white">{m.title}</div>
                        <div className="text-[10px] text-amber-300 font-semibold">{m.badge}</div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Max Participants
                  </label>
                  <div className="flex gap-2">
                    {[6, 12, 20, 30].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNewMaxClients(n)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                          newMaxClients === n
                            ? 'bg-amber-400 text-slate-950 border-amber-400'
                            : 'bg-slate-950/70 border-white/10 text-slate-300'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Room Privacy
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNewIsPrivate(false)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                        !newIsPrivate
                          ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                          : 'bg-slate-950/70 border-white/10 text-slate-300'
                      }`}
                    >
                      🌐 Public
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewIsPrivate(true)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                        newIsPrivate
                          ? 'bg-rose-400 text-slate-950 border-rose-400'
                          : 'bg-slate-950/70 border-white/10 text-slate-300'
                      }`}
                    >
                      🔒 Private PIN
                    </button>
                  </div>
                </div>
              </div>

              {newIsPrivate && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-rose-300 mb-1.5">
                    Set Secret Barkada PIN
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="e.g. 1434"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-rose-400/50 text-sm text-white focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isConnecting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-slate-950 font-black text-sm shadow-lg hover:brightness-110 transition disabled:opacity-50"
              >
                {isConnecting ? 'Creating 3D World...' : `🚀 Launch ${THEME_META[newTheme].title} Room`}
              </button>
            </form>
          )}

          {tab === 'code' && (
            <form onSubmit={handleJoinByCode} className="max-w-md mx-auto py-4 space-y-4">
              <div className="text-center">
                <div className="text-3xl mb-1">🔑</div>
                <h3 className="text-base font-extrabold">Have a 6-Character Room Code?</h3>
                <p className="text-xs text-slate-400">
                  Enter the code shared by your friend to teleport right into their room.
                </p>
              </div>

              <input
                type="text"
                maxLength={8}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="CHIKA7"
                className="w-full text-center px-4 py-3 rounded-2xl bg-slate-950 border border-white/20 font-mono text-xl tracking-[0.35em] uppercase text-amber-300 focus:outline-none focus:border-amber-400"
              />

              {codeNeedsPin && (
                <input
                  type="password"
                  maxLength={12}
                  value={codePin}
                  onChange={(e) => setCodePin(e.target.value)}
                  placeholder="Enter Room PIN"
                  className="w-full text-center px-4 py-2.5 rounded-xl bg-slate-950 border border-rose-400/60 text-sm text-white focus:outline-none"
                />
              )}

              <button
                type="submit"
                disabled={isConnecting}
                className="w-full py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-sm hover:brightness-110 transition disabled:opacity-50"
              >
                {isConnecting ? 'Teleporting...' : 'Join Room'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
