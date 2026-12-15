import React, { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { THEME_META } from '../../types';
import { sendProfileUpdate } from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';
import { AvatarStagePreview } from '../three/AvatarStagePreview';
import { WardrobeControls } from './WardrobeControls';

export const ProfileWardrobeModal: React.FC = () => {
  const open = useGameStore((s) => s.profileModalOpen);
  const setOpen = useGameStore((s) => s.setProfileModalOpen);
  const nickname = useGameStore((s) => s.nickname);
  const roomName = useGameStore((s) => s.roomName);
  const theme = useGameStore((s) => s.theme);
  const sessionId = useGameStore((s) => s.sessionId);
  const hostSessionId = useGameStore((s) => s.hostSessionId);

  const [draftName, setDraftName] = useState(nickname);
  const [savedToast, setSavedToast] = useState(false);

  React.useEffect(() => {
    if (open) {
      setDraftName(useGameStore.getState().nickname);
    }
  }, [open]);

  if (!open) return null;

  const isHost = Boolean(sessionId && sessionId === hostSessionId);
  const meta = THEME_META[theme] || THEME_META.plaza;

  const handleNameSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim() || 'ChikaMate';
    sendProfileUpdate({ nickname: cleaned });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-3xl bg-slate-900/95 border border-white/15 shadow-2xl text-white overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 flex items-center justify-center font-black shadow">
              👕
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                Player Profile &amp; 3D Wardrobe
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold">
                  LIVE SYNC
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Changes to your clothes, accessories, and prop update instantly for everyone in {roomName}.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 3D Live Stage & Profile Card */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <AvatarStagePreview compact />

            <form onSubmit={handleNameSave} className="p-3.5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Display Nickname
                </label>
                <span className="text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {isHost ? '👑 Room Host' : 'Lv. 1 Chika Star'} • {meta.emoji} {meta.title}
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs hover:brightness-110 transition inline-flex items-center gap-1"
                >
                  {savedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Saved
                    </>
                  ) : (
                    'Update'
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Live Wardrobe Controls */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <WardrobeControls liveSync />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs shadow-lg hover:brightness-110 transition"
              >
                ✓ Back to World
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
