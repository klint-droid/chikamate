import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const cache = new Map<string, PbrTextureSet | THREE.CanvasTexture>();

// Deterministic pseudo-random helper so textures look natural and consistent
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function getOrCreateSet(
  key: string,
  builder: () => PbrTextureSet
): PbrTextureSet {
  const existing = cache.get(key);
  if (existing && 'map' in existing) return existing;
  const created = builder();
  cache.set(key, created);
  return created;
}

/**
 * Staggered medieval / town-square cobblestone pavers with mortar & subtle weathering.
 */
export function getCobblestoneTextures(repeatX = 6, repeatY = 6): PbrTextureSet {
  return getOrCreateSet(`cobble-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(101);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    // Mortar base
    col.fillStyle = '#5c5852';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#202020';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#f2f2f2';
    rgh.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset + 4;
        const y = r * rh + 4;
        const w = cw - 8;
        const h = rh - 8;

        const shade = 148 + Math.floor((rand() - 0.5) * 42);
        const warm = Math.floor((rand() - 0.3) * 18);
        const cr = Math.min(255, Math.max(0, shade + warm));
        const cg = Math.min(255, Math.max(0, shade + Math.floor(warm * 0.45)));
        const cb = Math.min(255, Math.max(0, shade - 6 + Math.floor((rand() - 0.5) * 12)));

        const rad = 10;
        const drawStone = (ctx: CanvasRenderingContext2D, fill: string) => {
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, rad);
          ctx.fillStyle = fill;
          ctx.fill();
        };

        drawStone(col, `rgb(${cr},${cg},${cb})`);
        // Subtle inner highlight bevel
        col.strokeStyle = `rgba(255,250,238,${0.14 + rand() * 0.1})`;
        col.lineWidth = 3;
        col.strokeRect(x + 3, y + 3, w - 6, h - 6);

        const bVal = 175 + Math.floor((rand() - 0.5) * 55);
        drawStone(bmp, `rgb(${bVal},${bVal},${bVal})`);

        const rVal = 155 + Math.floor((rand() - 0.5) * 60);
        drawStone(rgh, `rgb(${rVal},${rVal},${rVal})`);
      }
    }

    // Fine mineral grit & subtle mossy mortar specks
    for (let i = 0; i < 3200; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const s = 1 + rand() * 2.5;
      col.fillStyle = rand() > 0.5 ? 'rgba(255,248,230,0.06)' : 'rgba(30,28,25,0.08)';
      col.fillRect(px, py, s, s);
      bmp.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      bmp.fillRect(px, py, s, s);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Lush stylized-realistic RPG meadow grass with clover patches & layered blades.
 */
export function getGrassTextures(repeatX = 12, repeatY = 12): PbrTextureSet {
  return getOrCreateSet(`grass-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(202);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#366b2e';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#707070';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#e0e0e0';
    rgh.fillRect(0, 0, size, size);

    // Soft soil / moss tone variation patches
    for (let i = 0; i < 90; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const rad = 18 + rand() * 55;
      const grad = col.createRadialGradient(px, py, 2, px, py, rad);
      const bright = rand() > 0.45;
      grad.addColorStop(0, bright ? 'rgba(101,158,64,0.22)' : 'rgba(38,76,34,0.28)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      col.fillStyle = grad;
      col.beginPath();
      col.arc(px, py, rad, 0, Math.PI * 2);
      col.fill();
    }

    // Individual grass blade strokes
    for (let i = 0; i < 6500; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const len = 5 + rand() * 11;
      const ang = (rand() - 0.5) * 0.9;
      const pick = rand();
      col.strokeStyle =
        pick > 0.72
          ? 'rgba(132,188,78,0.52)'
          : pick > 0.35
          ? 'rgba(72,126,50,0.55)'
          : 'rgba(34,74,30,0.55)';
      col.lineWidth = 1.2 + rand() * 1.1;
      col.beginPath();
      col.moveTo(px, py);
      col.lineTo(px + Math.sin(ang) * len, py - Math.cos(ang) * len);
      col.stroke();

      const b = pick > 0.5 ? 195 : 85;
      bmp.strokeStyle = `rgba(${b},${b},${b},0.35)`;
      bmp.lineWidth = 1.5;
      bmp.beginPath();
      bmp.moveTo(px, py);
      bmp.lineTo(px + Math.sin(ang) * len, py - Math.cos(ang) * len);
      bmp.stroke();
    }

    // Occasional tiny meadow wildflowers
    for (let i = 0; i < 38; i++) {
      const px = rand() * size;
      const py = rand() * size;
      col.fillStyle = rand() > 0.35 ? '#fef9c3' : '#fbcfe8';
      col.beginPath();
      col.arc(px, py, 1.5 + rand() * 1.5, 0, Math.PI * 2);
      col.fill();
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Warm oak hardwood planks with grain lines & subtle bevel seams for Kapihan Café.
 */
export function getWoodPlankTextures(repeatX = 5, repeatY = 5): PbrTextureSet {
  return getOrCreateSet(`wood-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(303);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#3b2112';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#252525';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#d4d4d4';
    rgh.fillRect(0, 0, size, size);

    const rows = 8;
    const rh = size / rows;

    for (let r = 0; r < rows; r++) {
      const splitOffset = Math.floor(rand() * 160);
      const splits = [-splitOffset, 256 - splitOffset, 512 - splitOffset];
      for (let s = 0; s < splits.length; s++) {
        const x0 = splits[s];
        const x1 = s + 1 < splits.length ? splits[s + 1] : size + 256;
        const w = x1 - x0 - 3;
        const y = r * rh + 2;
        const h = rh - 4;

        const baseR = 122 + Math.floor((rand() - 0.5) * 34);
        const baseG = 72 + Math.floor((rand() - 0.5) * 22);
        const baseB = 38 + Math.floor((rand() - 0.5) * 16);

        col.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        col.fillRect(x0 + 1, y, w, h);

        const rVal = 112 + Math.floor((rand() - 0.5) * 36);
        rgh.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rgh.fillRect(x0 + 1, y, w, h);

        bmp.fillStyle = '#b8b8b8';
        bmp.fillRect(x0 + 1, y, w, h);

        // Longitudinal wood grain
        for (let g = 0; g < 18; g++) {
          const gy = y + rand() * h;
          col.strokeStyle =
            rand() > 0.5 ? 'rgba(65,34,15,0.22)' : 'rgba(186,126,72,0.16)';
          col.lineWidth = 1 + rand() * 1.4;
          col.beginPath();
          col.moveTo(x0, gy);
          col.bezierCurveTo(
            x0 + w * 0.33,
            gy + (rand() - 0.5) * 6,
            x0 + w * 0.66,
            gy + (rand() - 0.5) * 6,
            x0 + w,
            gy + (rand() - 0.5) * 4
          );
          col.stroke();

          bmp.strokeStyle = 'rgba(100,100,100,0.2)';
          bmp.lineWidth = 1;
          bmp.beginPath();
          bmp.moveTo(x0, gy);
          bmp.lineTo(x0 + w, gy);
          bmp.stroke();
        }
      }
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Weathered warm terracotta brick wall for Kapihan Café.
 */
export function getBrickTextures(repeatX = 5, repeatY = 2): PbrTextureSet {
  return getOrCreateSet(`brick-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(404);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#473c35';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#2a2a2a';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#ececec';
    rgh.fillRect(0, 0, size, size);

    const rows = 12;
    const cols = 6;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw / 2;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off + 3;
        const y = r * rh + 3;
        const w = cw - 6;
        const h = rh - 6;

        const cr = 132 + Math.floor((rand() - 0.5) * 44);
        const cg = 66 + Math.floor((rand() - 0.5) * 24);
        const cb = 46 + Math.floor((rand() - 0.5) * 18);

        col.fillStyle = `rgb(${cr},${cg},${cb})`;
        col.fillRect(x, y, w, h);

        const bv = 165 + Math.floor((rand() - 0.5) * 50);
        bmp.fillStyle = `rgb(${bv},${bv},${bv})`;
        bmp.fillRect(x, y, w, h);

        const rv = 190 + Math.floor((rand() - 0.5) * 40);
        rgh.fillStyle = `rgb(${rv},${rv},${rv})`;
        rgh.fillRect(x, y, w, h);
      }
    }

    for (let i = 0; i < 2500; i++) {
      col.fillStyle = rand() > 0.5 ? 'rgba(255,220,190,0.05)' : 'rgba(20,10,5,0.09)';
      col.fillRect(rand() * size, rand() * size, 2.5, 2.5);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Textured evening street asphalt with subtle damp patches & aggregate grain.
 */
export function getAsphaltTextures(repeatX = 5, repeatY = 5): PbrTextureSet {
  return getOrCreateSet(`asphalt-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(505);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#3f444d';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#808080';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#dcdcdc';
    rgh.fillRect(0, 0, size, size);

    // Subtle darker worn tire / damp patches (lower roughness gives golden-hour sheen!)
    for (let i = 0; i < 28; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const rad = 25 + rand() * 75;
      const g = col.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, 'rgba(30,34,42,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      col.fillStyle = g;
      col.beginPath();
      col.arc(px, py, rad, 0, Math.PI * 2);
      col.fill();

      const rg = rgh.createRadialGradient(px, py, 2, px, py, rad);
      rg.addColorStop(0, 'rgba(85,85,85,0.6)');
      rg.addColorStop(1, 'rgba(220,220,220,0)');
      rgh.fillStyle = rg;
      rgh.beginPath();
      rgh.arc(px, py, rad, 0, Math.PI * 2);
      rgh.fill();
    }

    // Aggregate stone speckle
    for (let i = 0; i < 9000; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const v = 50 + Math.floor(rand() * 90);
      col.fillStyle = `rgba(${v},${v},${v + 5},0.35)`;
      col.fillRect(px, py, 1.8, 1.8);
      const bv = rand() > 0.5 ? 190 : 75;
      bmp.fillStyle = `rgba(${bv},${bv},${bv},0.32)`;
      bmp.fillRect(px, py, 1.8, 1.8);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Wind-rippled tropical beach sand with fine grain & tiny shell specks.
 */
export function getSandTextures(repeatX = 6, repeatY = 6): PbrTextureSet {
  return getOrCreateSet(`sand-${repeatX}-${repeatY}`, () => {
    const size = 512;
    const rand = seededRandom(606);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#c8a773';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#808080';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#e8e8e8';
    rgh.fillRect(0, 0, size, size);

    // Wind ripples
    for (let y = 0; y < size; y += 3) {
      const wave = Math.sin((y / size) * Math.PI * 16);
      const v = Math.floor(128 + wave * 34);
      bmp.fillStyle = `rgb(${v},${v},${v})`;
      bmp.fillRect(0, y, size, 3);
      col.fillStyle = wave > 0 ? 'rgba(248,225,180,0.08)' : 'rgba(130,98,58,0.08)';
      col.fillRect(0, y, size, 3);
    }

    // Fine sand grains
    for (let i = 0; i < 8500; i++) {
      const px = rand() * size;
      const py = rand() * size;
      col.fillStyle =
        rand() > 0.5 ? 'rgba(255,244,215,0.22)' : 'rgba(128,92,50,0.18)';
      col.fillRect(px, py, 1.8, 1.8);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Furrowed RPG tree bark texture.
 */
export function getBarkTextures(repeatX = 2, repeatY = 2): PbrTextureSet {
  return getOrCreateSet(`bark-${repeatX}-${repeatY}`, () => {
    const size = 256;
    const rand = seededRandom(707);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#5a3d28';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#707070';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#ededed';
    rgh.fillRect(0, 0, size, size);

    for (let i = 0; i < 180; i++) {
      const x = rand() * size;
      const w = 2 + rand() * 8;
      col.fillStyle = rand() > 0.45 ? 'rgba(42,26,15,0.45)' : 'rgba(116,84,56,0.35)';
      col.fillRect(x, 0, w, size);
      const b = rand() > 0.5 ? 200 : 50;
      bmp.fillStyle = `rgba(${b},${b},${b},0.4)`;
      bmp.fillRect(x, 0, w, size);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Carved stone / masonry texture for fountains, walls & curbs.
 */
export function getStoneTextures(repeatX = 2, repeatY = 2): PbrTextureSet {
  return getOrCreateSet(`stone-${repeatX}-${repeatY}`, () => {
    const size = 256;
    const rand = seededRandom(808);
    const [colC, col] = makeCanvas(size);
    const [bmpC, bmp] = makeCanvas(size);
    const [rghC, rgh] = makeCanvas(size);

    col.fillStyle = '#b4b0a6';
    col.fillRect(0, 0, size, size);
    bmp.fillStyle = '#808080';
    bmp.fillRect(0, 0, size, size);
    rgh.fillStyle = '#d8d8d8';
    rgh.fillRect(0, 0, size, size);

    for (let i = 0; i < 65; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const rad = 10 + rand() * 34;
      const g = col.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(235,230,218,0.18)' : 'rgba(88,84,78,0.2)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      col.fillStyle = g;
      col.beginPath();
      col.arc(px, py, rad, 0, Math.PI * 2);
      col.fill();
    }

    for (let i = 0; i < 3000; i++) {
      const px = rand() * size;
      const py = rand() * size;
      col.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,38,34,0.1)';
      col.fillRect(px, py, 1.6, 1.6);
      const b = rand() > 0.5 ? 180 : 85;
      bmp.fillStyle = `rgba(${b},${b},${b},0.28)`;
      bmp.fillRect(px, py, 1.6, 1.6);
    }

    return {
      map: finalizeTexture(colC, repeatX, repeatY, true),
      bumpMap: finalizeTexture(bmpC, repeatX, repeatY, false),
      roughnessMap: finalizeTexture(rghC, repeatX, repeatY, false),
    };
  });
}

/**
 * Woven cozy café rug texture (warm terracotta/cream/gold radial pattern).
 */
export function getWovenRugTexture(): THREE.CanvasTexture {
  const key = 'woven-rug';
  const existing = cache.get(key);
  if (existing && !(existing as PbrTextureSet).map) return existing as THREE.CanvasTexture;

  const size = 512;
  const [c, ctx] = makeCanvas(size);
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(0, 0, size, size);

  const rings: [number, string][] = [
    [248, '#451a03'],
    [232, '#f59e0b'],
    [216, '#9a3412'],
    [180, '#fde68a'],
    [164, '#b45309'],
    [118, '#7c2d12'],
    [98, '#fbbf24'],
    [78, '#9a3412'],
    [40, '#fde68a'],
  ];
  for (const [r, color] of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Radial woven geometric diamond spokes
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? '#fef3c7' : '#d97706';
    ctx.beginPath();
    ctx.moveTo(126, 0);
    ctx.lineTo(148, -11);
    ctx.lineTo(160, 0);
    ctx.lineTo(148, 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle fabric weave lines
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = finalizeTexture(c, 1, 1, true);
  cache.set(key, tex);
  return tex;
}

/**
 * Rainy night city bokeh window canvas texture for Kapihan Café.
 */
export function getRainWindowTexture(): THREE.CanvasTexture {
  const key = 'rain-window';
  const existing = cache.get(key);
  if (existing && !(existing as PbrTextureSet).map) return existing as THREE.CanvasTexture;

  const size = 512;
  const rand = seededRandom(909);
  const [c, ctx] = makeCanvas(size);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, size);
  skyGrad.addColorStop(0, '#0f172a');
  skyGrad.addColorStop(0.55, '#1e3a5f');
  skyGrad.addColorStop(1, '#334155');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Soft warm streetlamp / city bokeh lights
  const bokehColors = [
    'rgba(251,191,36,0.48)',
    'rgba(249,115,22,0.42)',
    'rgba(56,189,248,0.34)',
    'rgba(254,240,138,0.52)',
    'rgba(244,63,94,0.28)',
  ];
  for (let i = 0; i < 34; i++) {
    const px = rand() * size;
    const py = size * 0.35 + rand() * size * 0.58;
    const rad = 12 + rand() * 34;
    const col = bokehColors[Math.floor(rand() * bokehColors.length)];
    const g = ctx.createRadialGradient(px, py, 1, px, py, rad);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Diagonal rain streaks on glass
  for (let i = 0; i < 140; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const len = 16 + rand() * 44;
    ctx.strokeStyle = `rgba(219,234,254,${0.12 + rand() * 0.25})`;
    ctx.lineWidth = 1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 3, py + len);
    ctx.stroke();
  }

  const tex = finalizeTexture(c, 1, 1, true);
  cache.set(key, tex);
  return tex;
}

/**
 * Water ripple bump texture that scrolls smoothly in useFrame.
 */
export function getWaterNormalTexture(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
  const key = `water-bump-${repeatX}-${repeatY}`;
  const existing = cache.get(key);
  if (existing && !(existing as PbrTextureSet).map) return existing as THREE.CanvasTexture;

  const size = 256;
  const rand = seededRandom(1111);
  const [c, ctx] = makeCanvas(size);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rad = 12 + rand() * 28;
    const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,20,0.22)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(c, repeatX, repeatY, false);
  cache.set(key, tex);
  return tex;
}
