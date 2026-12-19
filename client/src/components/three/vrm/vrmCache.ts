import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { AVATAR_MODELS, AvatarModelId } from '../../../types';

const GLB_MAGIC = 0x46546c67; // "glTF" little-endian

// Cache raw binary buffers (or null if missing) so multiple players sharing a model only fetch once
const bufferCache = new Map<string, Promise<ArrayBuffer | null>>();

function isGlbBinary(buf: ArrayBuffer): boolean {
  if (buf.byteLength < 12) return false;
  const view = new DataView(buf);
  return view.getUint32(0, true) === GLB_MAGIC;
}

/**
 * Fetches a .vrm binary file cleanly. Returns null (instead of throwing) if the file
 * hasn't been dropped into client/public/models/ yet (or if Vite returns SPA index.html).
 */
export function fetchVrmBuffer(url: string): Promise<ArrayBuffer | null> {
  if (!url) return Promise.resolve(null);

  // Blob URLs (local file picker preview) should not be permanently cached across reloads
  if (url.startsWith('blob:')) {
    return fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && isGlbBinary(buf) ? buf : null))
      .catch(() => null);
  }

  const existing = bufferCache.get(url);
  if (existing) return existing;

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) return null;
      const buf = await res.arrayBuffer();
      return isGlbBinary(buf) ? buf : null;
    })
    .catch(() => null);

  bufferCache.set(url, promise);
  return promise;
}

/**
 * Parses a fresh VRM instance from a URL (using the shared binary cache).
 * Each player gets their own VRM skeleton & SpringBone state so animations stay independent.
 */
export async function loadVrmInstance(url: string): Promise<VRM | null> {
  const buffer = await fetchVrmBuffer(url);
  if (!buffer) return null;

  // Slice buffer so GLTFLoader never mutates or detaches the cached ArrayBuffer
  const copy = buffer.slice(0);
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));

  try {
    const gltf = await loader.parseAsync(copy, '');
    const vrm = gltf.userData.vrm as VRM | undefined;
    if (!vrm) return null;

    // Optimize geometry/skeleton and standardize VRM 0.x & 1.0 facing direction
    VRMUtils.removeUnnecessaryVertices(gltf.scene);
    VRMUtils.combineSkeletons(gltf.scene);
    VRMUtils.rotateVRM0(vrm);

    vrm.scene.traverse((obj) => {
      obj.frustumCulled = false;
      if ('isMesh' in obj && obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return vrm;
  } catch (err) {
    console.warn(`[ChikaMate VRM] Failed to parse VRM at ${url}:`, err);
    return null;
  }
}

/**
 * Probes which preset VRM files currently exist in client/public/models/.
 * Used by WardrobeControls to display "Loaded" vs "Drop <file>.vrm" badges.
 */
export async function probeAvailableVrmModels(): Promise<Record<AvatarModelId, boolean>> {
  const result = {} as Record<AvatarModelId, boolean>;
  await Promise.all(
    AVATAR_MODELS.map(async (preset) => {
      if (preset.kind === 'chibi' || !preset.url) {
        result[preset.id] = true;
        return;
      }
      const buf = await fetchVrmBuffer(preset.url);
      result[preset.id] = Boolean(buf);
    })
  );
  return result;
}
