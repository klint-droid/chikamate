import React, { useEffect, useRef } from 'react';
import { PLAZA_PORTALS, PLAZA_SPOTS, THEME_META } from '../../types';
import { livePositions, useGameStore } from '../../store/useGameStore';

export const MiniRadar: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionId = useGameStore((s) => s.sessionId);
  const theme = useGameStore((s) => s.theme);

  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = canvas.width;
      const half = size / 2;
      ctx.clearRect(0, 0, size, size);

      // Radar background
      ctx.beginPath();
      ctx.arc(half, half, half - 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 13, 26, 0.78)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.stroke();

      // Inner sonar ring
      ctx.beginPath();
      ctx.arc(half, half, half * 0.52, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.stroke();

      const me = livePositions[sessionId];
      if (!me) return;

      const range = THEME_META[theme]?.bound || 20;
      const scale = (half - 10) / range;

      // Draw portals & side avenue landmarks in Open Plaza
      if (theme === 'plaza') {
        for (const p of PLAZA_PORTALS) {
          const px = half + (p.x - me.x) * scale * 0.75;
          const py = half + (p.z - me.z) * scale * 0.75;
          if (Math.hypot(px - half, py - half) < half - 7) {
            ctx.beginPath();
            ctx.rect(px - 3.5, py - 3.5, 7, 7);
            ctx.fillStyle = p.accent;
            ctx.fill();
          }
        }
        for (const sp of PLAZA_SPOTS) {
          const sx = half + (sp.x - me.x) * scale * 0.75;
          const sy = half + (sp.z - me.z) * scale * 0.75;
          if (Math.hypot(sx - half, sy - half) < half - 7) {
            ctx.beginPath();
            ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = sp.accent;
            ctx.fill();
          }
        }
      }

      // Draw remote players
      const players = useGameStore.getState().players;
      Object.keys(livePositions).forEach((id) => {
        if (id === sessionId) return;
        const pos = livePositions[id];
        if (!pos) return;
        const dx = (pos.x - me.x) * scale * 0.75;
        const dy = (pos.z - me.z) * scale * 0.75;
        const dist = Math.hypot(dx, dy);
        const clampedFactor = dist > half - 8 ? (half - 8) / dist : 1;
        const rx = half + dx * clampedFactor;
        const ry = half + dy * clampedFactor;

        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fillStyle = players[id]?.avatarColor || '#38bdf8';
        ctx.fill();
      });

      // Local player facing cone + center dot
      const angle = Math.atan2(Math.sin(me.rotY), Math.cos(me.rotY));
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(-angle + Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 16, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(half, half, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    };

    const timer = window.setInterval(draw, 90);
    draw();
    return () => clearInterval(timer);
  }, [sessionId, theme]);

  return (
    <div className="relative w-[88px] h-[88px] rounded-full shadow-xl select-none pointer-events-none">
      <canvas ref={canvasRef} width={116} height={116} className="w-full h-full rounded-full" />
      <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.2 rounded bg-slate-950/90 border border-white/15 text-[8px] font-black text-slate-300">
        N
      </span>
    </div>
  );
};
