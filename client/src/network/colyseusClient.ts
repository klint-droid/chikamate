import { Client, Room } from 'colyseus.js';
import {
  AccessoryType,
  BottomStyle,
  EmoteType,
  HairStyle,
  PlayerData,
  PropType,
  RoomDirectoryItem,
  RoomTheme,
  SeatDefinition,
  TopStyle,
} from '../types';
import { spatialVoice } from '../audio/spatialVoice';
import { useGameStore } from '../store/useGameStore';

const WS_URL =
  import.meta.env.VITE_COLYSEUS_URL ||
  `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.hostname}:2567`;

const API_BASE =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:2567`;

const client = new Client(WS_URL);
let activeRoom: Room | null = null;

function extractPlayerData(raw: Record<string, unknown>, sessionId: string): PlayerData {
  return {
    sessionId,
    name: String(raw.name || 'ChikaMate'),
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

  spatialVoice.attachRoom(room);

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

export async function joinPlaza(): Promise<boolean> {
  const store = useGameStore.getState();
  store.setConnecting(true, null);
  try {
    const room = await client.joinOrCreate('plaza', getProfilePayload());
    await bindRoomListeners(room);
    store.setProfile({ hasEnteredWorld: true });
    store.setConnecting(false, null);
    store.closeRoomModal();
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to connect to ChikaMate server';
    store.setConnecting(false, msg);
    return false;
  }
}

export async function createTambayanRoom(opts: {
  roomName: string;
  theme: 'kapihan' | 'tambayan' | 'bonfire';
  isPrivate: boolean;
  pin?: string;
  maxClients?: number;
}): Promise<boolean> {
  const store = useGameStore.getState();
  store.setConnecting(true, null);
  try {
    const room = await client.create('tambayan', {
      ...getProfilePayload(),
      ...opts,
    });
    await bindRoomListeners(room);
    store.setProfile({ hasEnteredWorld: true });
    store.setConnecting(false, null);
    store.closeRoomModal();
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to create Tambayan room';
    store.setConnecting(false, msg);
    return false;
  }
}

export async function joinTambayanById(roomId: string, pin = ''): Promise<boolean> {
  const store = useGameStore.getState();
  store.setConnecting(true, null);
  try {
    const room = await client.joinById(roomId, {
      ...getProfilePayload(),
      pin,
    });
    await bindRoomListeners(room);
    store.setProfile({ hasEnteredWorld: true });
    store.setConnecting(false, null);
    store.closeRoomModal();
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to join room';
    store.setConnecting(false, msg);
    return false;
  }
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

    const ok = await joinTambayanById(data.roomId, pin);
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
