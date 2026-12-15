import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  ACCESSORIES,
  AVATAR_COLORS,
  BOTTOM_COLORS,
  BOTTOM_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  HELD_PROPS,
  SKIN_TONES,
  TOP_STYLES,
} from '../../types';
import { sendProfileUpdate } from '../../network/colyseusClient';
import { ProfileCustomization, useGameStore } from '../../store/useGameStore';

type ClosetTab = 'tops' | 'bottoms' | 'hair' | 'accessories' | 'props';

export const WardrobeControls: React.FC<{ liveSync?: boolean }> = ({ liveSync = false }) => {
  const [tab, setTab] = useState<ClosetTab>('tops');

  const avatarColor = useGameStore((s) => s.avatarColor);
  const topStyle = useGameStore((s) => s.topStyle);
  const bottomStyle = useGameStore((s) => s.bottomStyle);
  const bottomColor = useGameStore((s) => s.bottomColor);
  const skinTone = useGameStore((s) => s.skinTone);
  const hairStyle = useGameStore((s) => s.hairStyle);
  const hairColor = useGameStore((s) => s.hairColor);
  const accessory = useGameStore((s) => s.accessory);
  const heldProp = useGameStore((s) => s.heldProp);
  const setProfile = useGameStore((s) => s.setProfile);

  const applyChange = (partial: Partial<ProfileCustomization>) => {
    if (liveSync) {
      sendProfileUpdate(partial);
    } else {
      setProfile(partial);
    }
  };

  const randomizeOutfit = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    applyChange({
      topStyle: pick(TOP_STYLES).id,
      avatarColor: pick(AVATAR_COLORS).hex,
      bottomStyle: pick(BOTTOM_STYLES).id,
      bottomColor: pick(BOTTOM_COLORS).hex,
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS).hex,
      skinTone: pick(SKIN_TONES).hex,
      accessory: pick(ACCESSORIES).id,
      heldProp: pick(HELD_PROPS).id,
    });
  };

  const tabs: { id: ClosetTab; icon: string; label: string }[] = [
    { id: 'tops', icon: '👕', label: 'Tops' },
    { id: 'bottoms', icon: '👖', label: 'Bottoms' },
    { id: 'hair', icon: '💇', label: 'Hair & Skin' },
    { id: 'accessories', icon: '🧢', label: 'Accessories' },
    { id: 'props', icon: '🧋', label: 'Props' },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* Category Strip + Randomize */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border transition ${
                tab === t.id
                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                  : 'bg-slate-950/70 text-slate-300 border-white/10 hover:bg-slate-800'
              }`}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={randomizeOutfit}
          title="Randomize full outfit"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/30 text-indigo-200 text-xs font-bold shrink-0 transition"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Random</span>
        </button>
      </div>

      {/* Active Category Panel */}
      <div className="rounded-2xl bg-slate-950/65 border border-white/10 p-3.5 min-h-[168px]">
        {tab === 'tops' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Shirt / Jacket Style
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TOP_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => applyChange({ topStyle: st.id })}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      topStyle === st.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-lg leading-none mb-1">{st.emoji}</div>
                    <div className="text-xs font-extrabold truncate">{st.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">{st.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Top Color
              </div>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => applyChange({ avatarColor: c.hex })}
                    className={`w-7 h-7 rounded-full transition-transform ${
                      avatarColor === c.hex
                        ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-950'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'bottoms' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Pants / Shorts / Skirt
              </div>
              <div className="grid grid-cols-3 gap-2">
                {BOTTOM_STYLES.map((bs) => (
                  <button
                    key={bs.id}
                    type="button"
                    onClick={() => applyChange({ bottomStyle: bs.id })}
                    className={`p-2.5 rounded-xl border text-center transition ${
                      bottomStyle === bs.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-lg mb-0.5">{bs.emoji}</div>
                    <div className="text-xs font-extrabold">{bs.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Bottom Color
              </div>
              <div className="flex flex-wrap gap-2">
                {BOTTOM_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => applyChange({ bottomColor: c.hex })}
                    className={`w-7 h-7 rounded-full border border-white/20 transition-transform ${
                      bottomColor === c.hex
                        ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'hair' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Hairstyle
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HAIR_STYLES.map((hs) => (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => applyChange({ hairStyle: hs.id })}
                    className={`p-2 rounded-xl border text-center transition ${
                      hairStyle === hs.id
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="text-base">{hs.emoji}</div>
                    <div className="text-xs font-bold">{hs.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Hair Color
                </div>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      onClick={() => applyChange({ hairColor: c.hex })}
                      className={`w-7 h-7 rounded-full border border-white/20 transition-transform ${
                        hairColor === c.hex
                          ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Skin Tone
                </div>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.name}
                      onClick={() => applyChange({ skinTone: c.hex })}
                      className={`w-7 h-7 rounded-full border border-white/20 transition-transform ${
                        skinTone === c.hex
                          ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-slate-950'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'accessories' && (
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Headwear &amp; Eyewear
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ACCESSORIES.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => applyChange({ accessory: acc.id })}
                  className={`p-2.5 rounded-xl border text-center transition ${
                    accessory === acc.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-xl mb-1">{acc.emoji}</div>
                  <div className="text-[11px] font-bold truncate">{acc.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'props' && (
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Handheld Chika Drink / Snack
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {HELD_PROPS.map((prop) => (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => applyChange({ heldProp: prop.id })}
                  className={`p-3 rounded-xl border text-center transition ${
                    heldProp === prop.id
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 shadow'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="text-2xl mb-1">{prop.emoji}</div>
                  <div className="text-xs font-extrabold">{prop.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
