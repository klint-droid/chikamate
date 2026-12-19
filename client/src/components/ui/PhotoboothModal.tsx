import React, { useEffect, useState } from 'react';
import { Camera, Download, RotateCcw, X } from 'lucide-react';
import { CHIKA_EMOTES } from '../../types';
import { sendEmote } from '../../network/colyseusClient';
import { useGameStore } from '../../store/useGameStore';

type FilterId = 'normal' | 'warm' | 'pastel' | 'sepia' | 'noir';

const FILTERS: { id: FilterId; label: string; css: string }[] = [
  { id: 'normal', label: 'Original', css: 'none' },
  { id: 'warm', label: 'Warm Film', css: 'contrast(1.06) saturate(1.18) sepia(0.18) brightness(1.04)' },
  { id: 'pastel', label: 'Anime Pastel', css: 'brightness(1.1) saturate(1.22) contrast(0.95) hue-rotate(-6deg)' },
  { id: 'sepia', label: 'Vintage', css: 'sepia(0.68) contrast(1.05) brightness(0.96)' },
  { id: 'noir', label: 'Noir B&W', css: 'grayscale(1) contrast(1.22)' },
];

export const PhotoboothModal: React.FC = () => {
  const open = useGameStore((s) => s.photoboothOpen);
  const setOpen = useGameStore((s) => s.setPhotoboothOpen);
  const roomName = useGameStore((s) => s.roomName);
  const nickname = useGameStore((s) => s.nickname);

  const [filter, setFilter] = useState<FilterId>('warm');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCapturedUrl(null);
      setCountdown(null);
      setFlash(false);
      setError(null);
    }
  }, [open]);

  const captureSnapshot = () => {
    const glCanvas = document.querySelector('canvas');
    if (!glCanvas) {
      setError('Could not access 3D canvas.');
      return;
    }

    try {
      const srcW = glCanvas.width;
      const srcH = glCanvas.height;
      if (!srcW || !srcH) {
        setError('Scene is still loading — try again!');
        return;
      }

      // Render a crisp 4:3 cropped Polaroid card onto an offscreen 2D canvas
      const photoW = 960;
      const photoH = 720;
      const pad = 42;
      const footerH = 112;

      const out = document.createElement('canvas');
      out.width = photoW + pad * 2;
      out.height = photoH + pad + footerH;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      // Polaroid frame paper
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(0, 0, out.width, out.height);

      // Subtle inner photo border
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pad - 2, pad - 2, photoW + 4, photoH + 4);

      // Crop center of WebGL canvas to 4:3 aspect ratio with active filter
      const srcAspect = srcW / srcH;
      const dstAspect = photoW / photoH;
      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;
      if (srcAspect > dstAspect) {
        sw = srcH * dstAspect;
        sx = (srcW - sw) / 2;
      } else {
        sh = srcW / dstAspect;
        sy = (srcH - sh) / 2;
      }

      const activeFilter = FILTERS.find((f) => f.id === filter);
      ctx.filter = activeFilter ? activeFilter.css : 'none';
      ctx.drawImage(glCanvas, sx, sy, sw, sh, pad, pad, photoW, photoH);
      ctx.filter = 'none';

      // Footer branding stamp
      const dateStr = new Date().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      ctx.fillStyle = '#1e293b';
      ctx.font = '900 32px Inter, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`📸 CHIKAMATE • ${roomName}`, pad, pad + photoH + 56);

      ctx.fillStyle = '#64748b';
      ctx.font = '700 22px Inter, system-ui, sans-serif';
      ctx.fillText(
        `${nickname || 'ChikaMate'}  •  ${dateStr}`,
        pad,
        pad + photoH + 90
      );

      ctx.fillStyle = '#d97706';
      ctx.font = '800 20px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('#ChikaSnap', pad + photoW, pad + photoH + 74);

      setCapturedUrl(out.toDataURL('image/png'));
      setError(null);
    } catch {
      setError('Snapshot capture was blocked by the browser.');
    }
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      setCountdown(null);
      setFlash(true);
      captureSnapshot();
      const t = window.setTimeout(() => setFlash(false), 320);
      return () => clearTimeout(t);
    }
    const timer = window.setTimeout(() => setCountdown((c) => (c !== null ? c - 1 : null)), 850);
    return () => clearTimeout(timer);
  }, [countdown]);

  if (!open) return null;

  const activeCss = FILTERS.find((f) => f.id === filter)?.css || 'none';

  const handleDownload = () => {
    if (!capturedUrl) return;
    const a = document.createElement('a');
    a.href = capturedUrl;
    a.download = `chikamate-snap-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col justify-between p-4">
      {/* Camera flash burst */}
      {flash && <div className="fixed inset-0 bg-white z-[60] transition-opacity" />}

      {/* Subtle viewfinder filter preview while framing */}
      {!capturedUrl && activeCss !== 'none' && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ backdropFilter: activeCss }}
        />
      )}

      {/* Corner viewfinder brackets */}
      {!capturedUrl && (
        <div className="fixed inset-8 sm:inset-14 pointer-events-none border-2 border-white/25 rounded-3xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]" />
      )}

      {/* Top Bar */}
      <div className="relative z-10 flex items-center justify-between pointer-events-auto">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-fuchsia-400/40 text-white shadow-xl">
          <Camera className="w-4 h-4 text-fuchsia-400" />
          <span className="text-xs sm:text-sm font-black tracking-wide">
            ChikaSnap Photobooth
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            • Drag scene to frame &amp; hit Snap!
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-2.5 rounded-2xl bg-slate-950/85 hover:bg-slate-900 border border-white/20 text-white shadow-xl transition"
          title="Close Photobooth"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Big Center Countdown Number */}
      {countdown !== null && countdown > 0 && (
        <div className="fixed inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-28 h-28 rounded-full bg-fuchsia-500/90 border-4 border-white shadow-[0_0_50px_rgba(232,121,249,0.8)] flex items-center justify-center text-6xl font-black text-white">
            {countdown}
          </div>
        </div>
      )}

      {/* Captured Polaroid Preview Modal */}
      {capturedUrl && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 pointer-events-auto">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-white/15 p-4 sm:p-5 shadow-2xl space-y-4">
            <img
              src={capturedUrl}
              alt="ChikaSnap Polaroid"
              className="w-full rounded-xl shadow-2xl border border-white/10"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setCapturedUrl(null)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-extrabold transition"
              >
                <RotateCcw className="w-4 h-4" /> Retake
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-400 via-pink-500 to-amber-400 text-slate-950 text-xs font-black shadow-lg hover:brightness-110 transition"
              >
                <Download className="w-4 h-4" /> Save Polaroid PNG
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls: Filter Picker, Pose Emotes & Shutter */}
      {!capturedUrl && (
        <div className="relative z-10 mx-auto w-full max-w-2xl rounded-3xl bg-slate-950/88 backdrop-blur-xl border border-white/20 p-3 shadow-2xl pointer-events-auto flex flex-col gap-2.5">
          {error && (
            <div className="text-center text-xs text-rose-300 font-bold">{error}</div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1 rounded-xl text-[11px] font-extrabold border transition ${
                  filter === f.id
                    ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-300'
                    : 'bg-slate-900 text-slate-300 border-white/10 hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {CHIKA_EMOTES.map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => sendEmote(em.id)}
                  title={`Strike pose: ${em.label}`}
                  className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-fuchsia-500/25 border border-white/10 flex items-center justify-center text-base transition"
                >
                  {em.emoji}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={countdown !== null}
              onClick={() => setCountdown(3)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-400 via-pink-500 to-amber-400 text-slate-950 font-black text-sm shadow-lg hover:brightness-110 active:scale-95 transition disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {countdown !== null ? `${countdown}...` : 'SNAP! (3s)'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
