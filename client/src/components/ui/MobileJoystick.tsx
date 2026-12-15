import React, { useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

export const MobileJoystick: React.FC = () => {
  const setJoystick = useGameStore((s) => s.setJoystick);
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const activePointerId = useRef<number | null>(null);

  const maxRadius = 34;

  const updateFromClientXY = (clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    setJoystick(dx / maxRadius, dy / maxRadius);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        updateFromClientXY(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        updateFromClientXY(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        activePointerId.current = null;
        setKnob({ x: 0, y: 0 });
        setJoystick(0, 0);
      }}
      onPointerCancel={() => {
        activePointerId.current = null;
        setKnob({ x: 0, y: 0 });
        setJoystick(0, 0);
      }}
      className="sm:hidden fixed bottom-24 left-5 z-30 w-24 h-24 rounded-full bg-slate-950/55 backdrop-blur-md border border-white/20 flex items-center justify-center touch-none"
    >
      <div
        className="w-10 h-10 rounded-full bg-amber-400/90 shadow-lg pointer-events-none transition-transform duration-75"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
};
