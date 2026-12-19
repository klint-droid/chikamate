import { Client, Room } from 'colyseus.js';
import {
  AccessoryType,
  AvatarGender,
  AvatarModelId,
  BottomStyle,
  EmoteType,
  HairStyle,
  PlayerData,
  PropType,
  RoomDirectoryItem,
  RoomTheme,
  SeatDefinition,
  THEME_META,
  TopStyle,
} from '../types';
import { spatialVoice } from '../audio/spatialVoice';
import { useGameStore } from '../store/useGameStore';

function normalizeUrl(raw: string | undefined): string {
  return (raw || '').trim().replace(/\/+$/, '');
}

function toWsUrl(url: string): string {
  if (url.startsWith('https://')) return 'wss://' + url.slice('https://'.length);
  if (url.startsWith('http://')) return 'ws://' + url.slice('http://'.length);
  return url;
}

function toHttpUrl(url: string): string {
  if (url.startsWith('wss://')) return 'https://' + url.slice('wss://'.length);
  if (url.startsWith('ws://')) return 'http://' + url.slice('ws://'.length);
  return url;
}

const rawWs = normalizeUrl(import.meta.env.VITE_COLYSEUS_URL);
const rawApi = normalizeUrl(import.meta.env.VITE_API_URL);
const isLocalHost =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const missingProdEnv = !isLocalHost && !rawWs && !rawApi;

const defaultWsProto = window.location.protocol === 'https:' ? 'wss' : 'ws';
const defaultHost = `${window.location.hostname}:2567`;

export const WS_URL = rawWs
  ? toWsUrl(rawWs)
  : rawApi
  ? toWsUrl(rawApi)
  : `${defaultWsProto}://${defaultHost}`;

export const API_BASE = rawApi
  ? toHttpUrl(rawApi)
  : rawWs
  ? toHttpUrl(rawWs)
  : `${window.location.protocol}//${defaultHost}`;

const client = new Client(WS_URL);
let activeRoom: Room | null = null;
let wakePromise: Promise<boolean> | null = null;

/** Pre-warms sleeping servers (e.g. Render free tier) as soon as the app loads */
export function wakeServer(): Promise<boolean> {
  if (missingProdEnv) return Promise.resolve(false);
  if (wakePromise) return wakePromise;
  wakePromise = fetch(`${API_BASE}/api/health`)
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      // Allow re-pinging later if needed
      window.setTimeout(() => {
        wakePromise = null;
      }, 15000);
    });
  return wakePromise;
}

function extractPlayerData(raw: Record<string, unknown>, sessionId: string): PlayerData {
  const gender: AvatarGender = raw.gender === 'male' ? 'male' : 'female';
  const defaultModel: AvatarModelId = gender === 'male' ? 'vrm-male-1' : 'vrm-female-1';
  return {
    sessionId,
    name: String(raw.name || 'ChikaMate'),
    gender,
    avatarModel: (raw.avatarModel as AvatarModelId) || defaultModel,
    avatarColor: String(raw.avatarColor || '#f97316'),
    topStyle: (raw.topStyle as TopStyle) || 'hoodie',
    bottomStyle: (raw.bottomStyle as BottomStyle) || 'jeans',
    bottomColor: String(raw.bottomColor || '#1e293b'),
    skinTone: String(raw.skinTone || '#fcd3b1'),
    hairStyle: (raw.hairStyle as HairStyle) || 'short',
    hairColor: String(raw.hairColor || '#1c1917'),
    accessory: (raw.accessory as AccessoryType) || 'none',
    heldProp: (raw.heldProp as PropType) || 'none',
    x: Number(raw.x ?? 0),
    y: Number(raw.y ?? 0),
    z: Number(raw.z ?? 4),
    rotY: Number(raw.rotY ?? 0),
    anim: (raw.anim as 'idle' | 'walk' | 'sit') || 'idle',
    seatId: String(raw.seatId || ''),
    tableGroup: String(raw.tableGroup || ''),
    emote: String(raw.emote || ''),
    emoteTs: Number(raw.emoteTs ?? 0),
    chatText: String(raw.chatText || ''),
    chatTs: Number(raw.chatTs ?? 0),
    micEnabled: Boolean(raw.micEnabled),
    isSpeaking: Boolean(raw.isSpeaking),
  };
}

function getProfilePayload() {
  const s = useGameStore.getState();
  return {
    name: s.nickname.trim() || 'ChikaMate',
    gender: s.gender,
    avatarModel: s.avatarModel,
    avatarColor: s.avatarColor,
    topStyle: s.topStyle,
    bottomStyle: s.bottomStyle,
    bottomColor: s.bottomColor,
    skinTone: s.skinTone,
    hairStyle: s.hairStyle,
    hairColor: s.hairColor,
    accessory: s.accessory,
    heldProp: s.heldProp,
  };
}

async function bindRoomListeners(room: Room) {
  const store = useGameStore.getState();

  if (activeRoom) {
    try {
      await activeRoom.leave();
    } catch {
      // Ignore leave error on old room
    }
  }

  activeRoom = room;
  store.resetRoomPlayers();
  store.clearMessages();

  store.setRoomMeta({
    sessionId: room.sessionId,
    roomId: room.roomId,
  });

  spatialVoice.attachRoom(room, API_BASE);

  type SchemaPlayer = Record<string, unknown> & {
    onChange?: (cb: () => void) => void;
  };
  type SchemaPlayerMap = {
    onAdd?: (cb: (player: SchemaPlayer, key: string) => void, triggerAll?: boolean) => void;
    onRemove?: (cb: (player: SchemaPlayer, key: string) => void) => void;
  };

  let playersBound = false;

  // Sync top-level room state changes & bind players MapSchema as soon as hydrated
  room.onStateChange((state: Record<string, unknown>) => {
    useGameStore.getState().setRoomMeta({
      roomName: String(state.roomName || 'Open Plaza'),
      roomCode: String(state.roomCode || 'PLAZA'),
      theme: (state.theme as RoomTheme) || 'plaza',
      isPrivate: Boolean(state.isPrivate),
      hostSessionId: String(state.hostSessionId || ''),
      hostName: String(state.hostName || ''),
      currentTopicCard: String(state.currentTopicCard || ''),
      topicCardFlipper: String(state.topicCardFlipper || ''),
      topicCardTs: Number(state.topicCardTs || 0),
    });

    const playersMap = state.players as SchemaPlayerMap | undefined;
    if (!playersBound && playersMap?.onAdd) {
      playersBound = true;

      playersMap.onAdd((player: SchemaPlayer, key: string) => {
        const syncOne = () => {
          useGameStore.getState().upsertPlayer(extractPlayerData(player, key));
        };
        syncOne();
        player.onChange?.(() => syncOne());

        if (key !== room.sessionId) {
          spatialVoice.onPeerPresent(key);
        }
      }, true);

      playersMap.onRemove?.((_player: SchemaPlayer, key: string) => {
        useGameStore.getState().removePlayer(key);
        spatialVoice.onPeerLeft(key);
      });
    }

    // Update browser URL query parameter for 1-click room code sharing
    const code = String(state.roomCode || 'PLAZA');
    const url = new URL(window.location.href);
    if (code && code !== 'PLAZA') {
      url.searchParams.set('code', code);
    } else {
      url.searchParams.delete('code');
    }
    window.history.replaceState({}, '', url.toString());
  });

  // Re-announce local mic state if user kept mic turned on across rooms
  if (useGameStore.getState().micEnabled) {
    room.send('mic-state', {
      micEnabled: true,
      isSpeaking: useGameStore.getState().isSpeaking,
    });
  }

  // Room messages
  room.onMessage(
    'chat-message',
    (msg: {
      id: string;
      sessionId: string;
      senderName: string;
      avatarColor: string;
      tableGroup: string;
      text: string;
      ts: number;
    }) => {
      useGameStore.getState().addMessage({
        id: msg.id,
        sessionId: msg.sessionId,
        senderName: msg.senderName,
        avatarColor: msg.avatarColor,
        tableGroup: msg.tableGroup,
        text: msg.text,
        ts: msg.ts,
      });
    }
  );

  room.onMessage('system-notice', (notice: { id: string; text: string; ts: number }) => {
    useGameStore.getState().addMessage({
      id: notice.id,
      senderName: 'System',
      text: notice.text,
      ts: notice.ts,
      isSystem: true,
    });
  });

  room.onMessage(
    'topic-drawn',
    (payload: { card: string; flippedBy: string; ts: number }) => {
      useGameStore.getState().addMessage({
        id: `topic-${payload.ts}`,
        senderName: 'Chika Deck',
        text: `${payload.flippedBy} flipped a card: "${payload.card}"`,
        ts: payload.ts,
        isSystem: true,
      });
    }
  );

  room.onLeave(() => {
    spatialVoice.detachRoom(false);
  });
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function waitFor(check: () => boolean, timeoutMs: number): Promise<void> {
  const start = performance.now();
  while (!check() && performance.now() - start < timeoutMs) {
    await sleep(50);
  }
}

function isNonRetryableError(err: unknown): boolean {
  const anyErr = err as { code?: number; message?: string } | undefined;
  const code = Number(anyErr?.code || 0);
  const msg = String(anyErr?.message || '').toLowerCase();
  // Don't retry explicit auth/PIN/not-found rejections
  if (code === 401 || code === 403 || code === 404 || code === 4212) return true;
  if (msg.includes('pin') || msg.includes('locked') || msg.includes('not found') || msg.includes('full')) {
    return true;
  }
  return false;
}

/**
 * Wraps any room connection in the Roblox-style loading screen:
 * connect (4→45%, with Render cold-start auto-retry) → room joined (55→82%) → character synced (88→97%) → 100% & fade out.
 */
async function connectWithLoading(
  meta: { title: string; subtitle: string; theme: RoomTheme },
  connect: () => Promise<Room>,
  fallbackError: string
): Promise<boolean> {
  const store = useGameStore.getState();
  const startedAt = performance.now();
  store.beginLoading(meta);
  store.setConnecting(true, null);

  if (missingProdEnv) {
    const msg =
      'Server URL is not set on this deployment. Add VITE_COLYSEUS_URL and VITE_API_URL in Vercel Environment Variables, then redeploy.';
    store.setConnecting(false, msg);
    store.failLoading(msg);
    return false;
  }

  try {
    let room: Room | null = null;
    const maxAttempts = isLocalHost ? 2 : 4;
    let lastErr: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        if (attempt > 1) {
          store.setLoadingStage(
            Math.min(40, 12 * attempt),
            48,
            isLocalHost
              ? `Retrying local server (${attempt}/${maxAttempts})...`
              : `☕ Waking up Render server (${attempt}/${maxAttempts})...`
          );
        }
        room = await connect();
        break;
      } catch (err) {
        lastErr = err;
        if (isNonRetryableError(err) || attempt === maxAttempts) {
          throw err;
        }
        // Ping health endpoint & wait before retrying (gives Render time to finish booting)
        fetch(`${API_BASE}/api/health`).catch(() => {});
        await sleep(isLocalHost ? 900 : 3500 * attempt);
      }
    }

    if (!room) throw lastErr || new Error(fallbackError);

    store.setLoadingStage(58, 84, `Loading ${THEME_META[meta.theme]?.title || 'world'}...`);
    await bindRoomListeners(room);

    store.setProfile({ hasEnteredWorld: true });
    store.setConnecting(false, null);
    store.closeRoomModal();
    store.setProfileModalOpen(false);

    // Wait until the server has synced our own character into the room state
    await waitFor(() => Boolean(useGameStore.getState().players[room!.sessionId]), 3000);

    const s = useGameStore.getState();
    s.setLoadingStage(90, 98, 'Spawning your character...', {
      title: s.roomName || meta.title,
      theme: s.theme || meta.theme,
      subtitle: s.hostName ? `Hosted by ${s.hostName}` : meta.subtitle,
    });

    // Keep the loader smooth & snappy (~0.9s minimum instead of sluggish 2s+ wait)
    await sleep(Math.max(250, 900 - (performance.now() - startedAt)));
    useGameStore.getState().finishLoading();
    return true;
  } catch (err) {
    const rawMsg = err instanceof Error && err.message ? err.message : fallbackError;
    const msg =
      isLocalHost && rawMsg.toLowerCase().includes('fetch')
        ? `Unable to reach local server at ${API_BASE}. Make sure "npm run dev" is running.`
        : `${rawMsg} (${WS_URL})`;
    store.setConnecting(false, msg);
    store.failLoading(msg);
    return false;
  }
}

export async function joinPlaza(): Promise<boolean> {
  return connectWithLoading(
    { title: 'ChikaMate Open Plaza', subtitle: 'Public Town Hub', theme: 'plaza' },
    () => client.joinOrCreate('plaza', getProfilePayload()),
    'Unable to connect to ChikaMate server'
  );
}

export async function createTambayanRoom(opts: {
  roomName: string;
  theme: 'kapihan' | 'tambayan' | 'bonfire';
  isPrivate: boolean;
  pin?: string;
  maxClients?: number;
}): Promise<boolean> {
  return connectWithLoading(
    {
      title: opts.roomName,
      subtitle: `Hosted by ${useGameStore.getState().nickname.trim() || 'you'}`,
      theme: opts.theme,
    },
    () => client.create('tambayan', { ...getProfilePayload(), ...opts }),
    'Failed to create Tambayan room'
  );
}

export async function joinTambayanById(
  roomId: string,
  pin = '',
  meta?: { roomName?: string; hostName?: string; theme?: RoomTheme }
): Promise<boolean> {
  return connectWithLoading(
    {
      title: meta?.roomName || 'Tambayan Room',
      subtitle: meta?.hostName ? `Hosted by ${meta.hostName}` : 'Joining your barkada...',
      theme: meta?.theme || 'tambayan',
    },
    () => client.joinById(roomId, { ...getProfilePayload(), pin }),
    'Unable to join room'
  );
}

export async function joinTambayanByCode(
  codeInput: string,
  pin = ''
): Promise<{ ok: boolean; needsPin?: boolean; roomId?: string; roomName?: string; error?: string }> {
  const code = codeInput.trim().toUpperCase();
  if (!code) return { ok: false, error: 'Please enter a room code.' };
  if (code === 'PLAZA') {
    const ok = await joinPlaza();
    return { ok };
  }

  try {
    const res = await fetch(`${API_BASE}/api/rooms/by-code/${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error || 'Room code not found.' };
    }
    if (data.isPrivate && !pin.trim()) {
      return {
        ok: false,
        needsPin: true,
        roomId: data.roomId,
        roomName: data.roomName,
        error: 'This room is private. Enter the PIN to join.',
      };
    }

    const ok = await joinTambayanById(data.roomId, pin, {
      roomName: data.roomName,
      hostName: data.hostName,
      theme: data.theme,
    });
    if (!ok) {
      return {
        ok: false,
        needsPin: Boolean(data.isPrivate),
        roomId: data.roomId,
        roomName: data.roomName,
        error: useGameStore.getState().connectionError || 'Failed to join room.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not reach the ChikaMate server.' };
  }
}

export async function fetchRoomDirectory(): Promise<{
  plazaPlayers: number;
  rooms: RoomDirectoryItem[];
}> {
  try {
    const res = await fetch(`${API_BASE}/api/rooms`);
    if (!res.ok) return { plazaPlayers: 0, rooms: [] };
    return await res.json();
  } catch {
    return { plazaPlayers: 0, rooms: [] };
  }
}

export function sendMove(x: number, y: number, z: number, rotY: number, anim: string) {
  activeRoom?.send('move', { x, y, z, rotY, anim });
}

export function sendSit(seat: SeatDefinition) {
  activeRoom?.send('sit', {
    seatId: seat.id,
    tableGroup: seat.tableGroup,
    x: seat.x,
    y: seat.y,
    z: seat.z,
    rotY: seat.rotY,
  });
}

export function sendUnsit() {
  activeRoom?.send('unsit');
}

export function sendChat(text: string) {
  const clean = text.trim();
  if (!clean) return;
  activeRoom?.send('chat', { text: clean });
}

export function sendEmote(emote: EmoteType) {
  activeRoom?.send('emote', { emote });
}

export function sendProfileUpdate(partial: {
  nickname?: string;
  gender?: AvatarGender;
  avatarModel?: AvatarModelId;
  heldProp?: PropType;
  accessory?: AccessoryType;
  avatarColor?: string;
  topStyle?: TopStyle;
  bottomStyle?: BottomStyle;
  bottomColor?: string;
  skinTone?: string;
  hairStyle?: HairStyle;
  hairColor?: string;
}) {
  useGameStore.getState().setProfile(partial);
  const netPayload: Record<string, unknown> = { ...partial };
  if (partial.nickname !== undefined) {
    netPayload.name = partial.nickname.trim() || 'ChikaMate';
    delete netPayload.nickname;
  }
  activeRoom?.send('update-profile', netPayload);
}

export async function leaveToLobby(): Promise<void> {
  const store = useGameStore.getState();
  if (activeRoom) {
    try {
      await activeRoom.leave();
    } catch {
      // Ignore leave error
    }
    activeRoom = null;
  }
  spatialVoice.detachRoom(true);
  store.resetRoomPlayers();
  store.clearMessages();
  store.setRoomMeta({
    sessionId: '',
    roomId: '',
    roomName: 'Open Plaza',
    roomCode: 'PLAZA',
    theme: 'plaza',
    isPrivate: false,
    hostSessionId: '',
    hostName: '',
  });
  store.setProfile({ hasEnteredWorld: false });
  store.closeRoomModal();
  store.setProfileModalOpen(false);

  const url = new URL(window.location.href);
  url.searchParams.delete('code');
  window.history.replaceState({}, '', url.toString());
}

export function sendDrawTopic() {
  activeRoom?.send('draw-topic');
}
