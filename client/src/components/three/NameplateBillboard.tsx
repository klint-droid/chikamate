import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface NameplateBillboardProps {
  name: string;
  avatarColor: string;
  isLocal: boolean;
  isHost: boolean;
  micEnabled: boolean;
  isSpeaking: boolean;
  chatText: string | null;
  emoteText: string | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length ? lines : [text.slice(0, 28)];
}

export const NameplateBillboard: React.FC<NameplateBillboardProps> = ({
  name,
  avatarColor,
  isLocal,
  isHost,
  micEnabled,
  isSpeaking,
  chatText,
  emoteText,
}) => {
  const anchor = useMemo(() => new THREE.Vector2(0.5, 0), []);
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 384;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return { canvas: c, texture: tex };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useEffect(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2;
    let cursorY = H - 14; // Build upward from bottom anchor

    // 1. Draw Game Nameplate Pill at bottom
    const displayName = `${isHost ? '👑 ' : ''}${name}${isLocal ? ' (You)' : ''}${
      micEnabled ? ' 🎙️' : ''
    }`;
    ctx.font = '800 28px Inter, "Segoe UI", system-ui, sans-serif';
    const textMetrics = ctx.measureText(displayName);
    const dotSpace = 28;
    const pillPadX = 28;
    const pillH = 52;
    const pillW = Math.min(W - 40, Math.max(150, textMetrics.width + dotSpace + pillPadX * 2));
    const pillX = cx - pillW / 2;
    const pillY = cursorY - pillH;

    // Soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 26);
    ctx.fillStyle = 'rgba(10, 15, 30, 0.86)';
    ctx.fill();
    ctx.restore();

    // Pill border
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 26);
    ctx.lineWidth = isSpeaking ? 3.5 : 2;
    ctx.strokeStyle = isSpeaking
      ? '#22c55e'
      : isLocal
      ? 'rgba(251, 191, 36, 0.75)'
      : 'rgba(255, 255, 255, 0.22)';
    ctx.stroke();

    // Avatar color dot
    ctx.beginPath();
    ctx.arc(pillX + 24, pillY + pillH / 2, 8, 0, Math.PI * 2);
    ctx.fillStyle = avatarColor || '#f97316';
    ctx.fill();

    // Name text
    ctx.fillStyle = isSpeaking ? '#86efac' : '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayName, pillX + 42, pillY + pillH / 2 + 1);

    cursorY = pillY - 14;

    // 2. Draw Comic Speech Bubble above Nameplate (if active)
    if (chatText) {
      ctx.font = '700 26px Inter, "Segoe UI", system-ui, sans-serif';
      const maxBubbleTextW = 540;
      const lines = wrapLines(ctx, chatText, maxBubbleTextW, 3);
      const lineHeight = 34;
      let widestLine = 100;
      for (const l of lines) {
        widestLine = Math.max(widestLine, ctx.measureText(l).width);
      }

      const bW = Math.min(W - 36, widestLine + 48);
      const bH = lines.length * lineHeight + 28;
      const bX = cx - bW / 2;
      const bY = cursorY - bH - 10;

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;

      // Speech bubble body
      drawRoundedRect(ctx, bX, bY, bW, bH, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Pointer triangle
      ctx.beginPath();
      ctx.moveTo(cx - 11, bY + bH - 1);
      ctx.lineTo(cx, bY + bH + 12);
      ctx.lineTo(cx + 11, bY + bH - 1);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      // Subtle border
      drawRoundedRect(ctx, bX, bY, bW, bH, 22);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.stroke();

      // Bubble text lines
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, idx) => {
        const ly = bY + 18 + lineHeight / 2 + idx * lineHeight;
        ctx.fillText(line, cx, ly);
      });

      cursorY = bY - 12;
    }

    // 3. Draw Chika Emote Reaction Pill on very top (if active)
    if (emoteText && cursorY > 44) {
      ctx.font = '900 26px Inter, "Segoe UI", system-ui, sans-serif';
      const eW = Math.min(W - 40, ctx.measureText(emoteText).width + 48);
      const eH = 48;
      const eX = cx - eW / 2;
      const eY = Math.max(6, cursorY - eH);

      const grad = ctx.createLinearGradient(eX, eY, eX + eW, eY);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.5, '#f97316');
      grad.addColorStop(1, '#fb7185');

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 12;
      drawRoundedRect(ctx, eX, eY, eW, eH, 24);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, eX, eY, eW, eH, 24);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoteText, cx, eY + eH / 2 + 1);
    }

    texture.needsUpdate = true;
  }, [name, avatarColor, isLocal, isHost, micEnabled, isSpeaking, chatText, emoteText, canvas, texture]);

  return (
    <sprite position={[0, 1.92, 0]} scale={[3.3, 1.65, 1]} center={anchor} renderOrder={15}>
      <spriteMaterial
        map={texture}
        transparent
        depthWrite={false}
        depthTest={true}
      />
    </sprite>
  );
};
