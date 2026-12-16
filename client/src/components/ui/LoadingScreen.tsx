import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RoomTheme, THEME_META } from '../../types';
import { useGameStore } from '../../store/useGameStore';

interface Scene {
  theme: RoomTheme;
  gradient: string;
  hero: string;
  label: string;
  deco: { emoji: string; top: string; left: string; size: string; delay: string }[];
}

const SCENES: Record<RoomTheme, Scene> = {
  plaza: {
    theme: 'plaza',
    gradient: 'from-sky-300 via-cyan-500 to-emerald-700',
    hero: '⛲',
    label: 'Open Plaza',
    deco: [
      { emoji: '🌳', top: '58%', left: '8%', size: 'text-7xl', delay: '0s' },
      { emoji: '🌤️', top: '10%', left: '72%', size: 'text-8xl', delay: '0.8s' },
      { emoji: '🏙️', top: '62%', left: '78%', size: 'text-7xl', delay: '1.4s' },
      { emoji: '🕊️', top: '22%', left: '20%', size: 'text-5xl', delay: '0.4s' },
    ],
  },
  kapihan: {
    theme: 'kapihan',
    gradient: 'from-amber-700 via-orange-900 to-stone-950',
    hero: '☕',
    label: 'Kapihan Café',
    deco: [
      { emoji: '🥐', top: '64%', left: '12%', size: 'text-6xl', delay: '0.2s' },
      { emoji: '🌧️', top: '12%', left: '70%', size: 'text-7xl', delay: '1s' },
      { emoji: '🪑', top: '60%', left: '80%', size: 'text-6xl', delay: '0.6s' },
      { emoji: '🎶', top: '20%', left: '18%', size: 'text-5xl', delay: '1.6s' },
    ],
  },
  tambayan: {
    theme: 'tambayan',
    gradient: 'from-rose-400 via-orange-500 to-amber-700',
    hero: '🏪',
    label: 'Street Tambayan',
    deco: [
      { emoji: '🌅', top: '10%', left: '68%', size: 'text-8xl', delay: '0.3s' },
      { emoji: '🧃', top: '62%', left: '10%', size: 'text-6xl', delay: '1.1s' },
      { emoji: '🍢', top: '64%', left: '80%', size: 'text-6xl', delay: '0.7s' },
      { emoji: '🎏', top: '18%', left: '16%', size: 'text-6xl', delay: '1.5s' },
    ],
  },
  bonfire: {
    theme: 'bonfire',
    gradient: 'from-indigo-950 via-blue-950 to-slate-950',
    hero: '🔥',
    label: 'Beach Bonfire',
    deco: [
      { emoji: '🌙', top: '8%', left: '72%', size: 'text-8xl', delay: '0.5s' },
      { emoji: '⭐', top: '18%', left: '18%', size: 'text-5xl', delay: '1.2s' },
      { emoji: '🌊', top: '64%', left: '8%', size: 'text-7xl', delay: '0.1s' },
      { emoji: '🌴', top: '58%', left: '80%', size: 'text-7xl', delay: '0.9s' },
    ],
  },
};

const ALL_THEMES: RoomTheme[] = ['plaza', 'kapihan', 'tambayan', 'bonfire'];

const TIPS = [
  '🪑 Sit at a table to switch on Focused Table Audio — only tablemates come through clearly.',
  '🃏 Stuck for a topic? Click the glowing Chika Deck on any table to flip a new card.',
  '😱 Press 1–6 for quick chika emotes like Spill Tea, Hala?!, and Side-Eye.',
  '👕 Press C anytime in-game to change clothes and accessories — everyone sees it live.',
  '🔑 Share your 6-character room code so your barkada can teleport straight in.',
  '🎧 Wear earphones when using voice chat to avoid echo.',
  '🧋 Cycle your handheld drink from the action bar — milk tea, barako, or isaw!',
  '🖱️ Drag to orbit the camera, scroll to zoom in for close-up kwentuhan.',
];

// Lightweight floating sparkles (GPU-composited)
const PARTICLES = Array.from({ length: 10 }, (_, i) => ({
  left: `${(i * 47 + 7) % 100}%`,
  size: 3 + ((i * 7) % 5),
  duration: `${10 + ((i * 13) % 8)}s`,
  delay: `-${(i * 1.9) % 12}s`,
}));

export const LoadingScreen: React.FC = () => {
  const loading = useGameStore((s) => s.loading);
  const hideLoading = useGameStore((s) => s.hideLoading);

  const [display, setDisplay] = useState(0);
  const [shown, setShown] = useState(false);
  const [fading, setFading] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const [tipIdx, setTipIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const displayRef = useRef(0);
  const creepRef = useRef(0);

  const active = loading.phase !== 'hidden';

  // Destination scene first, then the other worlds cycle behind it
  const slides = useMemo(() => {
    const first = SCENES[loading.theme] || SCENES.plaza;
    return [first, ...ALL_THEMES.filter((t) => t !== first.theme).map((t) => SCENES[t])];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading.id]);

  // Reset for every new loading session
  useEffect(() => {
    if (!active) return;
    displayRef.current = 0;
    creepRef.current = 0;
    setDisplay(0);
    setFading(false);
    setSlideIdx(0);
    setTipIdx(Math.floor(Math.random() * TIPS.length));
    setShown(false);
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading.id]);

  // Smooth progress: eases toward confirmed target, slowly creeps toward the stage cap while waiting
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const L = useGameStore.getState().loading;

      if (L.phase === 'loading') {
        creepRef.current = Math.max(creepRef.current, L.target);
        creepRef.current += (L.cap - creepRef.current) * dt * 0.22;
      }

      const goal =
        L.phase === 'done'
          ? 100
          : L.phase === 'error'
          ? displayRef.current
          : Math.max(L.target, creepRef.current);

      let d = displayRef.current + (goal - displayRef.current) * Math.min(1, dt * 5);
      if (Math.abs(goal - d) < 0.15) d = goal;
      displayRef.current = d;
      setDisplay(d);
      setElapsed(now - L.startedAt);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, loading.id]);

  // Cross-fade background scenes
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % slides.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [active, slides.length]);

  // Rotate tips
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setTipIdx((i) => (i + 1) % TIPS.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [active]);

  // When finished: hold at 100% briefly, then fade the whole screen out snappily
  useEffect(() => {
    if (loading.phase !== 'done' || display < 99.9 || fading) return;
    const t1 = window.setTimeout(() => setFading(true), 220);
    const t2 = window.setTimeout(() => hideLoading(), 220 + 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [loading.phase, display, fading, hideLoading]);

  if (!active) return null;

  const pct = Math.floor(display);
  const isError = loading.phase === 'error';
  const destination = SCENES[loading.theme] || SCENES.plaza;
  const themeMeta = THEME_META[loading.theme] || THEME_META.plaza;

  const status =
    loading.phase === 'loading' && loading.target < 50 && elapsed > 7000
      ? '☕ Waking up the server... first join can take up to 30s'
      : loading.status;

  return (
    <div
      className={`fixed inset-0 z-[100] overflow-hidden bg-slate-950 text-white select-none transition-opacity duration-500 will-change-opacity ${
        shown && !fading ? 'opacity-100' : 'opacity-0'
      } ${fading ? 'pointer-events-none' : ''}`}
    >
      {/* Cross-fading animated scene backgrounds (GPU Ken Burns zoom) */}
      {slides.map((scene, i) => (
        <div
          key={scene.theme}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out will-change-opacity ${
            i === slideIdx ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className={`absolute inset-0 bg-gradient-to-br ${scene.gradient} animate-kenburns will-change-transform`}
            style={{ animationDelay: `-${i * 3}s` }}
          >
            {/* Giant hero silhouette (no expensive CSS blur during animation) */}
            <div className="absolute right-[6%] top-1/2 -translate-y-1/2 text-[14rem] sm:text-[22rem] leading-none opacity-25">
              {scene.hero}
            </div>
            {/* Floating scene props */}
            {scene.deco.map((d, j) => (
              <div
                key={j}
                className={`absolute ${d.size} opacity-55 animate-bob will-change-transform`}
                style={{ top: d.top, left: d.left, animationDelay: d.delay }}
              >
                {d.emoji}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Rising sparkles */}
      <div className="absolute inset-0 pointer-events-none">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className="absolute bottom-[-12px] rounded-full bg-amber-100/70 animate-drift will-change-transform"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Cinematic darkening */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/55" />
      <div className="absolute inset-0 shadow-[inset_0_0_180px_rgba(0,0,0,0.75)]" />

      {/* Top-left brand */}
      <div className="absolute top-5 left-5 sm:top-7 sm:left-8 flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center text-lg shadow-lg border border-white/30">
          🍵
        </div>
        <div className="text-lg font-black tracking-tight">
          CHIKA<span className="text-amber-400">MATE</span>
        </div>
      </div>

      {/* Main content */}
      <div className="absolute inset-x-0 bottom-0 px-5 sm:px-10 pb-8 sm:pb-12">
        <div className="max-w-3xl">
          {/* Place card */}
          <div className="flex items-center gap-4 mb-6">
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br ${destination.gradient} flex items-center justify-center text-5xl sm:text-6xl shadow-2xl border-2 border-white/40`}
            >
              {destination.hero}
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-extrabold uppercase tracking-wider mb-1.5">
                {themeMeta.emoji} {themeMeta.title}
              </div>
              <h1 className="text-2xl sm:text-4xl font-black leading-tight truncate drop-shadow-lg">
                {loading.title || destination.label}
              </h1>
              <div className="text-xs sm:text-sm text-white/75 font-semibold truncate">
                {loading.subtitle}
              </div>
            </div>
          </div>

          {isError ? (
            /* Error state */
            <div className="max-w-xl rounded-2xl bg-rose-950/80 backdrop-blur-md border border-rose-400/50 p-4 space-y-3">
              <div className="font-black text-rose-200">⚠️ Couldn&apos;t join this world</div>
              <div className="text-sm text-rose-100/90">{loading.error}</div>
              <button
                type="button"
                onClick={() => hideLoading()}
                className="px-5 py-2 rounded-xl bg-white text-slate-950 font-black text-sm hover:brightness-95 transition"
              >
                OK
              </button>
            </div>
          ) : (
            <>
              {/* Status + percent */}
              <div className="flex items-end justify-between gap-4 mb-2">
                <div className="text-sm sm:text-base font-bold text-white/90 truncate">{status}</div>
                <div className="text-3xl sm:text-5xl font-black tabular-nums leading-none drop-shadow-lg">
                  {pct}
                  <span className="text-lg sm:text-2xl text-amber-300">%</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="relative h-3 sm:h-3.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/15 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 shadow-[0_0_18px_rgba(251,191,36,0.7)]"
                  style={{ width: `${Math.max(2, display)}%` }}
                >
                  <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent animate-shimmer" />
                </div>
              </div>

              {/* Rotating tips */}
              <div className="mt-4 min-h-[2.5rem]">
                <div key={tipIdx} className="animate-tip-in text-xs sm:text-sm text-white/80 font-medium">
                  <span className="font-black text-amber-300 mr-1.5">TIP</span>
                  {TIPS[tipIdx]}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom-right spinner */}
      {!isError && (
        <div className="absolute bottom-8 right-6 sm:bottom-12 sm:right-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full border-4 border-white/20 border-t-amber-400 animate-spin" />
      )}
    </div>
  );
};
