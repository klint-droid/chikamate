import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  DoorOpen,
  HelpCircle,
  Home,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Send,
  Shirt,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import {
  ACCESSORIES,
  CHIKA_EMOTES,
  HELD_PROPS,
  SEATS_BY_THEME,
  THEME_META,
} from '../../types';
import { spatialVoice } from '../../audio/spatialVoice';
import {
  joinPlaza,
  leaveToLobby,
  sendChat,
  sendDrawTopic,
  sendEmote,
  sendProfileUpdate,
  sendSit,
  sendUnsit,
} from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';
import { triggerPlazaSpot } from '../../utils/plazaActions';
import { MiniRadar } from './MiniRadar';

export const HUD: React.FC = () => {
  const sessionId = useGameStore((s) => s.sessionId);
  const nickname = useGameStore((s) => s.nickname);
  const avatarColor = useGameStore((s) => s.avatarColor);
  const accessory = useGameStore((s) => s.accessory);
  const roomName = useGameStore((s) => s.roomName);
  const roomCode = useGameStore((s) => s.roomCode);
  const theme = useGameStore((s) => s.theme);
  const isPrivate = useGameStore((s) => s.isPrivate);
  const hostSessionId = useGameStore((s) => s.hostSessionId);
  const players = useGameStore((s) => s.players);
  const messages = useGameStore((s) => s.messages);
  const currentTopicCard = useGameStore((s) => s.currentTopicCard);
  const topicCardFlipper = useGameStore((s) => s.topicCardFlipper);
  const nearbySeat = useGameStore((s) => s.nearbySeat);
  const nearbyPortal = useGameStore((s) => s.nearbyPortal);
  const nearbySpot = useGameStore((s) => s.nearbySpot);
  const heldProp = useGameStore((s) => s.heldProp);
  const voiceMode = useGameStore((s) => s.voiceMode);
  const micEnabled = useGameStore((s) => s.micEnabled);
  const isSpeaking = useGameStore((s) => s.isSpeaking);
  const micLevel = useGameStore((s) => s.micLevel);
  const micError = useGameStore((s) => s.micError);
  const connectedVoicePeers = useGameStore((s) => s.connectedVoicePeers);
  const openRoomModal = useGameStore((s) => s.openRoomModal);
  const setProfileModalOpen = useGameStore((s) => s.setProfileModalOpen);

  const [chatInput, setChatInput] = useState('');
  const [chatDrawerOpen, setChatDrawerOpen] = useState(true);
  const [topicCollapsed, setTopicCollapsed] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const me = sessionId ? players[sessionId] : undefined;
  const isHost = Boolean(sessionId && sessionId === hostSessionId);
  const playerCount = Object.keys(players).length;
  const meta = THEME_META[theme] || THEME_META.plaza;

  const activeSeatDef = me?.seatId
    ? (SEATS_BY_THEME[theme] || []).find((s) => s.id === me.seatId)
    : undefined;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, chatDrawerOpen]);

  const handleCopyInvite = () => {
    const url = new URL(window.location.href);
    if (roomCode && roomCode !== 'PLAZA') {
      url.searchParams.set('code', roomCode);
    } else {
      url.searchParams.delete('code');
    }
    navigator.clipboard.writeText(url.toString()).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChat(chatInput);
    setChatInput('');
  };

  const cycleProp = () => {
    const idx = HELD_PROPS.findIndex((p) => p.id === heldProp);
    const next = HELD_PROPS[(idx + 1) % HELD_PROPS.length];
    sendProfileUpdate({ heldProp: next.id });
  };

  const currentPropObj = HELD_PROPS.find((p) => p.id === heldProp) || HELD_PROPS[0];
  const currentAccObj = ACCESSORIES.find((a) => a.id === accessory) || ACCESSORIES[0];

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* TOP GAME HUD ROW */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        {/* TOP-LEFT: Player Profile HUD Card + Mini-Radar */}
        <div className="flex items-start gap-2.5">
          <div className="hidden sm:block">
            <MiniRadar />
          </div>

          <div className="flex flex-col gap-1.5">
            {/* Clickable Game Player Profile Card -> Opens Live 3D Wardrobe & Accessory Editor */}
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              title="Click to edit accessories, clothes, or profile [Key C]"
              className="pointer-events-auto group flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-2xl bg-slate-950/85 hover:bg-slate-900/95 backdrop-blur-md border border-white/15 hover:border-amber-400/60 shadow-xl text-left transition"
            >
              <div className="relative">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-inner border border-white/30 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: me?.avatarColor || avatarColor }}
                >
                  {currentAccObj.emoji}
                </div>
                <span
                  className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-slate-950 ${
                    micEnabled
                      ? isSpeaking
                        ? 'bg-emerald-400 animate-ping'
                        : 'bg-emerald-400'
                      : 'bg-slate-500'
                  }`}
                />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xs sm:text-sm text-white leading-none">
                    {me?.name || nickname || 'ChikaMate'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[9px] font-black">
                    {isHost ? '👑 HOST' : 'LV.1'}
                  </span>
                </div>
                <div className="text-[10px] text-amber-300/90 font-bold mt-1 group-hover:underline">
                  ✏️ Profile &amp; Accessories [C]
                </div>
              </div>
            </button>

            {/* Compact World Location Pill under Profile */}
            <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/10 text-[11px] shadow-md">
              <span>{meta.emoji}</span>
              <span className="font-extrabold text-white truncate max-w-[140px]">
                {roomName}
              </span>
              {isPrivate && (
                <span className="px-1 py-0.2 rounded bg-rose-500/25 text-rose-300 text-[9px] font-bold">
                  PIN
                </span>
              )}
              <span className="text-slate-500">•</span>
              <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                <Users className="w-3 h-3" /> {playerCount}
              </span>
              {roomCode && roomCode !== 'PLAZA' && (
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 font-mono font-bold text-[10px] transition"
                  title="Copy room invite link"
                >
                  #{roomCode}
                  {copiedCode ? (
                    <Check className="w-2.5 h-2.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-2.5 h-2.5" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* TOP-CENTER: Chika Deck Quest Banner + Table Audio Bubble */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-md mx-auto order-3 lg:order-2 w-full lg:w-auto">
          {currentTopicCard && (
            <div className="w-full px-3.5 py-2 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-amber-400/30 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTopicCollapsed(!topicCollapsed)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Chika Deck {topicCardFlipper ? `• ${topicCardFlipper}` : ''}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => sendDrawTopic()}
                    className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-extrabold text-[10px] hover:brightness-110 transition"
                  >
                    🃏 Flip Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setTopicCollapsed(!topicCollapsed)}
                    className="text-[10px] text-slate-400 hover:text-white px-1"
                  >
                    {topicCollapsed ? 'Show' : 'Hide'}
                  </button>
                </div>
              </div>
              {!topicCollapsed && (
                <p className="text-xs text-white font-medium mt-1 leading-snug">
                  {currentTopicCard}
                </p>
              )}
            </div>
          )}

          {me?.seatId && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-400/40 text-emerald-200 text-xs font-bold shadow-lg">
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>🪑 {activeSeatDef?.tableLabel || 'Table'} • Focused Table Audio</span>
              <button
                type="button"
                onClick={() => sendUnsit()}
                className="ml-1 px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-extrabold hover:brightness-110"
              >
                Stand Up
              </button>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Game System Menu Tiles (Closet, Rooms, Host, Plaza, Guide) */}
        <div className="pointer-events-auto relative flex items-center gap-1.5 order-2 lg:order-3">
          {theme !== 'plaza' && (
            <button
              type="button"
              onClick={() => joinPlaza()}
              className="flex flex-col items-center justify-center w-13 px-2.5 py-1.5 rounded-2xl bg-sky-950/85 hover:bg-sky-900 border border-sky-400/35 text-sky-200 shadow-xl transition"
              title="Return to Open Plaza"
            >
              <MapPin className="w-4 h-4 text-sky-300" />
              <span className="text-[9px] font-extrabold mt-0.5">Plaza</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white shadow-xl transition"
            title="Edit Clothes & Accessories [C]"
          >
            <Shirt className="w-4 h-4 text-pink-400" />
            <span className="text-[9px] font-extrabold mt-0.5">Closet</span>
          </button>

          <button
            type="button"
            onClick={() => openRoomModal('browse')}
            className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-white shadow-xl transition"
            title="Browse or Join Rooms"
          >
            <DoorOpen className="w-4 h-4 text-amber-400" />
            <span className="text-[9px] font-extrabold mt-0.5">Rooms</span>
          </button>

          <button
            type="button"
            onClick={() => openRoomModal('create')}
            className="flex flex-col items-center justify-center px-3 py-1.5 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow-xl hover:brightness-110 transition"
            title="Host a Tambayan Room"
          >
            <Plus className="w-4 h-4 stroke-[2.6]" />
            <span className="text-[9px] font-black mt-0.5">Host</span>
          </button>

          <button
            type="button"
            onClick={() => leaveToLobby()}
            className="flex flex-col items-center justify-center px-2.5 py-1.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 shadow-xl transition"
            title="Return to Main Start Lobby"
          >
            <Home className="w-4 h-4 text-slate-300" />
            <span className="text-[9px] font-extrabold mt-0.5">Lobby</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className={`flex flex-col items-center justify-center px-2.5 py-1.5 rounded-2xl border shadow-xl transition ${
              showGuide
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-950/85 hover:bg-slate-900 border-white/15 text-slate-300'
            }`}
            title="Controls Guide"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="text-[9px] font-extrabold mt-0.5">Guide</span>
          </button>

          {/* Controls Popover */}
          {showGuide && (
            <div className="absolute right-0 top-14 w-64 p-3.5 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/15 shadow-2xl text-xs text-slate-200 space-y-1.5 z-50">
              <div className="font-black text-amber-300 uppercase tracking-wider text-[10px]">
                🎮 Game Controls
              </div>
              <div className="flex justify-between"><span>Move Character</span><strong className="text-white">W A S D / Arrows</strong></div>
              <div className="flex justify-between"><span>Rotate Camera</span><strong className="text-white">Click + Drag</strong></div>
              <div className="flex justify-between"><span>Zoom Camera</span><strong className="text-white">Mouse Scroll</strong></div>
              <div className="flex justify-between"><span>Sit / Portal</span><strong className="text-white">E or Click</strong></div>
              <div className="flex justify-between"><span>Jump / Stand</span><strong className="text-white">Spacebar</strong></div>
              <div className="flex justify-between"><span>Open Closet</span><strong className="text-white">C</strong></div>
              <div className="flex justify-between"><span>Quick Emotes</span><strong className="text-white">Keys 1 – 6</strong></div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM GAME SOCIAL & ACTION DOCK */}
      <div className="flex flex-col gap-2">
        {/* Contextual Proximity Game Prompt */}
        {(nearbySeat || nearbyPortal || nearbySpot) && (
          <div className="self-center pointer-events-auto">
            {nearbySeat ? (
              <button
                type="button"
                onClick={() => sendSit(nearbySeat)}
                className="animate-pop-in px-5 py-2 rounded-full bg-amber-400 text-slate-950 font-black text-xs shadow-2xl border-2 border-white/70 hover:scale-105 transition"
              >
                🪑 SIT AT {nearbySeat.tableLabel.toUpperCase()} [E]
              </button>
            ) : nearbyPortal ? (
              <button
                type="button"
                onClick={() => openRoomModal('browse', nearbyPortal.theme)}
                className="animate-pop-in px-5 py-2 rounded-full bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 font-black text-xs shadow-2xl border-2 border-white/70 hover:scale-105 transition"
              >
                🚪 ENTER {nearbyPortal.title.toUpperCase()} [E]
              </button>
            ) : nearbySpot ? (
              <button
                type="button"
                onClick={() => triggerPlazaSpot(nearbySpot)}
                className="animate-pop-in px-5 py-2 rounded-full text-slate-950 font-black text-xs shadow-2xl border-2 border-white/80 hover:scale-105 transition"
                style={{ backgroundColor: nearbySpot.accent }}
              >
                {nearbySpot.emoji} {nearbySpot.title.toUpperCase()} • {nearbySpot.actionLabel.toUpperCase()}
              </button>
            ) : null}
          </div>
        )}

        {micError && (
          <div className="self-center pointer-events-auto px-3.5 py-1.5 rounded-full bg-rose-950/90 border border-rose-400/40 text-rose-200 text-xs">
            🎙️ {micError}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5">
          {/* Bottom-Left: Game Chat Box */}
          <div className="pointer-events-auto w-full sm:w-80">
            {chatDrawerOpen && (
              <div className="mb-1.5 h-32 sm:h-40 rounded-2xl bg-slate-950/70 backdrop-blur-md border border-white/10 p-3 overflow-y-auto flex flex-col gap-1.5 shadow-xl">
                {messages.length === 0 ? (
                  <div className="text-[11px] text-slate-400 my-auto text-center">
                    Chat here to pop a 3D speech bubble above your character!
                  </div>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className="text-xs leading-snug break-words">
                      {m.isSystem ? (
                        <span className="text-amber-300/90 italic text-[11px]">{m.text}</span>
                      ) : (
                        <>
                          <span
                            className="font-extrabold mr-1.5"
                            style={{ color: m.avatarColor || '#fbbf24' }}
                          >
                            {m.senderName}:
                          </span>
                          <span className="text-slate-100">{m.text}</span>
                        </>
                      )}
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Bottom-Center/Right: Game Action Bar (Voice Orb, Prop, Emotes, Speech Bubble Input) */}
          <div className="pointer-events-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-950/85 backdrop-blur-xl border border-white/15 rounded-2xl p-2 shadow-2xl flex-1 max-w-3xl">
            <div className="flex items-center gap-1.5 justify-between sm:justify-start">
              {/* Toggle Chat Log */}
              <button
                type="button"
                onClick={() => setChatDrawerOpen(!chatDrawerOpen)}
                className={`p-2.5 rounded-xl border transition ${
                  chatDrawerOpen
                    ? 'bg-white/10 border-white/20 text-white'
                    : 'bg-slate-900 border-white/5 text-slate-400'
                }`}
                title="Toggle chat box"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {/* Spatial Voice Chat Orb with Live Mic Meter */}
              <button
                type="button"
                onClick={() => spatialVoice.toggleMic()}
                className={`relative overflow-hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl font-extrabold text-xs border transition ${
                  micEnabled
                    ? isSpeaking
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.65)]'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : 'bg-rose-500/15 text-rose-300 border-rose-400/30 hover:bg-rose-500/25'
                }`}
                title={`Proximity Voice (${voiceMode === 'livekit' ? 'LiveKit SFU' : 'P2P'} • ${connectedVoicePeers.length} peers)`}
              >
                {micEnabled && (
                  <span
                    className="absolute bottom-0 left-0 h-1 bg-emerald-300 transition-all duration-75"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                )}
                {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                <span className="hidden md:inline">
                  {micEnabled ? (connectedVoicePeers.length > 0 ? `Voice (${connectedVoicePeers.length})` : 'Voice') : 'Muted'}
                </span>
              </button>

              {/* Quick Prop Switcher */}
              <button
                type="button"
                onClick={cycleProp}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-bold text-slate-200 transition"
                title="Cycle handheld drink/snack"
              >
                <span>{currentPropObj.emoji}</span>
                <span className="hidden xl:inline text-[11px]">{currentPropObj.label}</span>
              </button>

              {/* Chika Emotes Bar */}
              <div className="flex items-center gap-1 px-0.5">
                {CHIKA_EMOTES.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => sendEmote(em.id)}
                    title={`${em.label} [Key ${em.key}]`}
                    className="w-8 h-8 rounded-xl bg-slate-900/90 hover:bg-amber-400/25 hover:scale-110 border border-white/10 flex items-center justify-center text-sm transition"
                  >
                    {em.emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Speech Bubble Input */}
            <form onSubmit={handleSendChat} className="flex items-center gap-1.5 flex-1">
              <input
                type="text"
                maxLength={160}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type to chat in 3D bubble..."
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-amber-400 text-slate-950 hover:brightness-110 transition shrink-0"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
