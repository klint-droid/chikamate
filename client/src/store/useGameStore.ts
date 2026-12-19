import { create } from 'zustand';
import {
  AccessoryType,
  AVATAR_COLORS,
  AvatarGender,
  AvatarModelId,
  BOTTOM_COLORS,
  BottomStyle,
  ChatMessage,
  HAIR_COLORS,
  HairStyle,
  PlayerData,
  PlazaSpotDefinition,
  PortalDefinition,
  PropType,
  RoomTheme,
  SeatDefinition,
  SKIN_TONES,
  TopStyle,
} from '../types';

// High-frequency 60fps interpolated world positions (avoids React re-renders during movement)
export const livePositions: Record<
  string,
  { x: number; y: number; z: number; rotY: number; anim?: 'idle' | 'walk' | 'sit' }
> = {};

// Latest server target coordinates & anim for smooth 60fps lerping without React state churn
export const networkTargets: Record<
  string,
  { x: number; y: number; z: number; rotY: number; anim: 'idle' | 'walk' | 'sit' }
> = {};

export type LoadingPhase = 'hidden' | 'loading' | 'done' | 'error';

export interface LoadingState {
  id: number;
  phase: LoadingPhase;
  target: number; // confirmed progress %
  cap: number; // progress may creep toward this while waiting on the network
  status: string;
  title: string;
  subtitle: string;
  theme: RoomTheme;
  error: string | null;
  startedAt: number;
}

export interface ProfileCustomization {
  nickname: string;
  gender: AvatarGender;
  avatarModel: AvatarModelId;
  avatarColor: string;
  topStyle: TopStyle;
  bottomStyle: BottomStyle;
  bottomColor: string;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  accessory: AccessoryType;
  heldProp: PropType;
}

function hasVisualProfileChanged(prev: PlayerData | undefined, next: PlayerData): boolean {
  if (!prev) return true;
  return (
    prev.name !== next.name ||
    prev.gender !== next.gender ||
    prev.avatarModel !== next.avatarModel ||
    prev.avatarColor !== next.avatarColor ||
    prev.topStyle !== next.topStyle ||
    prev.bottomStyle !== next.bottomStyle ||
    prev.bottomColor !== next.bottomColor ||
    prev.skinTone !== next.skinTone ||
    prev.hairStyle !== next.hairStyle ||
    prev.hairColor !== next.hairColor ||
    prev.accessory !== next.accessory ||
    prev.heldProp !== next.heldProp ||
    prev.seatId !== next.seatId ||
    prev.tableGroup !== next.tableGroup ||
    prev.emote !== next.emote ||
    prev.emoteTs !== next.emoteTs ||
    prev.chatText !== next.chatText ||
    prev.chatTs !== next.chatTs ||
    prev.micEnabled !== next.micEnabled ||
    prev.isSpeaking !== next.isSpeaking ||
    // Only trigger React state update when transitioning into/out of 'sit'
    (prev.anim === 'sit') !== (next.anim === 'sit')
  );
}

interface GameStoreState extends ProfileCustomization {
  isOnboarded: boolean;
  hasEnteredWorld: boolean;
  lobbyClosetOpen: boolean;
  lobbyPreviewPose: { anim: 'idle' | 'walk'; emote: string };
  // Local-only preview override when testing a user-selected .vrm file from disk
  customVrmUrl: string | null;
  customVrmName: string | null;

  // Connection & active Colyseus room
  isConnecting: boolean;
  connectionError: string | null;
  sessionId: string;
  roomId: string;
  roomName: string;
  roomCode: string;
  theme: RoomTheme;
  isPrivate: boolean;
  hostSessionId: string;
  hostName: string;
  currentTopicCard: string;
  topicCardFlipper: string;
  topicCardTs: number;

  // Synced players (only triggers React re-renders on visual/UI changes, not walking coords!)
  players: Record<string, PlayerData>;

  // Chat log
  messages: ChatMessage[];

  // Interactive proximity prompts & modals
  nearbySeat: SeatDefinition | null;
  nearbyPortal: PortalDefinition | null;
  nearbySpot: PlazaSpotDefinition | null;
  roomModalOpen: boolean;
  roomModalInitialTab: 'browse' | 'create' | 'code';
  roomModalPresetTheme: 'kapihan' | 'tambayan' | 'bonfire' | null;
  profileModalOpen: boolean;
  photoboothOpen: boolean;

  // Touch / Virtual Joystick input (-1..1)
  joystick: { x: number; y: number };

  // Loading screen
  loading: LoadingState;

  // Voice Chat state
  voiceMode: 'livekit' | 'p2p';
  micEnabled: boolean;
  isSpeaking: boolean;
  micLevel: number;
  micError: string | null;
  connectedVoicePeers: string[];

  // Actions
  setProfile: (partial: Partial<ProfileCustomization> & { hasEnteredWorld?: boolean }) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  setLobbyClosetOpen: (open: boolean) => void;
  setLobbyPreviewPose: (anim: 'idle' | 'walk', emote?: string) => void;
  setCustomVrm: (url: string | null, name?: string | null) => void;
  setConnecting: (connecting: boolean, error?: string | null) => void;
  setRoomMeta: (meta: {
    sessionId?: string;
    roomId?: string;
    roomName?: string;
    roomCode?: string;
    theme?: RoomTheme;
    isPrivate?: boolean;
    hostSessionId?: string;
    hostName?: string;
    currentTopicCard?: string;
    topicCardFlipper?: string;
    topicCardTs?: number;
  }) => void;
  upsertPlayer: (player: PlayerData) => void;
  removePlayer: (sessionId: string) => void;
  resetRoomPlayers: () => void;
  addMessage: (msg: ChatMessage) => void;
  clearMessages: () => void;
  setNearbySeat: (seat: SeatDefinition | null) => void;
  setNearbyPortal: (portal: PortalDefinition | null) => void;
  setNearbySpot: (spot: PlazaSpotDefinition | null) => void;
  openRoomModal: (
    tab?: 'browse' | 'create' | 'code',
    presetTheme?: 'kapihan' | 'tambayan' | 'bonfire' | null
  ) => void;
  closeRoomModal: () => void;
  setProfileModalOpen: (open: boolean) => void;
  setPhotoboothOpen: (open: boolean) => void;
  setJoystick: (x: number, y: number) => void;
  beginLoading: (meta: { title: string; subtitle: string; theme: RoomTheme }) => void;
  setLoadingStage: (
    target: number,
    cap: number,
    status: string,
    meta?: { title?: string; subtitle?: string; theme?: RoomTheme }
  ) => void;
  finishLoading: () => void;
  failLoading: (message: string) => void;
  hideLoading: () => void;
  setVoiceState: (partial: {
    voiceMode?: 'livekit' | 'p2p';
    micEnabled?: boolean;
    isSpeaking?: boolean;
    micLevel?: number;
    micError?: string | null;
    connectedVoicePeers?: string[];
  }) => void;
}

function loadSavedProfile(): ProfileCustomization {
  if (typeof window === 'undefined') {
    return {
      nickname: '',
      gender: 'female',
      avatarModel: 'vrm-female-1',
      avatarColor: AVATAR_COLORS[0].hex,
      topStyle: 'hoodie',
      bottomStyle: 'jeans',
      bottomColor: BOTTOM_COLORS[0].hex,
      skinTone: SKIN_TONES[1].hex,
      hairStyle: 'bob',
      hairColor: HAIR_COLORS[0].hex,
      accessory: 'none',
      heldProp: 'milktea',
    };
  }
  try {
    const raw = localStorage.getItem('chikamate_profile_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      const gender: AvatarGender = parsed.gender === 'male' ? 'male' : 'female';
      const defaultModel: AvatarModelId = gender === 'male' ? 'vrm-male-1' : 'vrm-female-1';
      return {
        nickname: parsed.nickname || localStorage.getItem('chikamate_name') || '',
        gender,
        avatarModel: parsed.avatarModel || defaultModel,
        avatarColor: parsed.avatarColor || AVATAR_COLORS[0].hex,
        topStyle: parsed.topStyle || 'hoodie',
        bottomStyle: parsed.bottomStyle || 'jeans',
        bottomColor: parsed.bottomColor || BOTTOM_COLORS[0].hex,
        skinTone: parsed.skinTone || SKIN_TONES[1].hex,
        hairStyle: parsed.hairStyle || (gender === 'male' ? 'short' : 'bob'),
        hairColor: parsed.hairColor || HAIR_COLORS[0].hex,
        accessory: parsed.accessory || 'none',
        heldProp: parsed.heldProp || 'milktea',
      };
    }
  } catch {
    // Fallback to defaults
  }
  return {
    nickname: localStorage.getItem('chikamate_name') || '',
    gender: 'female',
    avatarModel: 'vrm-female-1',
    avatarColor: localStorage.getItem('chikamate_color') || AVATAR_COLORS[0].hex,
    topStyle: 'hoodie',
    bottomStyle: 'jeans',
    bottomColor: BOTTOM_COLORS[0].hex,
    skinTone: SKIN_TONES[1].hex,
    hairStyle: 'bob',
    hairColor: HAIR_COLORS[0].hex,
    accessory: 'none',
    heldProp: 'milktea',
  };
}

const initialProfile = loadSavedProfile();
const initialOnboarded =
  typeof window !== 'undefined' &&
  localStorage.getItem('chikamate_onboarded_v1') === 'true';

export const useGameStore = create<GameStoreState>((set) => ({
  ...initialProfile,
  isOnboarded: initialOnboarded,
  hasEnteredWorld: false,
  lobbyClosetOpen: false,
  lobbyPreviewPose: { anim: 'idle', emote: '' },
  customVrmUrl: null,
  customVrmName: null,

  isConnecting: false,
  connectionError: null,
  sessionId: '',
  roomId: '',
  roomName: 'Open Plaza',
  roomCode: 'PLAZA',
  theme: 'plaza',
  isPrivate: false,
  hostSessionId: '',
  hostName: '',
  currentTopicCard: '',
  topicCardFlipper: '',
  topicCardTs: 0,

  players: {},
  messages: [],

  nearbySeat: null,
  nearbyPortal: null,
  nearbySpot: null,
  roomModalOpen: false,
  roomModalInitialTab: 'browse',
  roomModalPresetTheme: null,
  profileModalOpen: false,
  photoboothOpen: false,

  joystick: { x: 0, y: 0 },

  loading: {
    id: 0,
    phase: 'hidden',
    target: 0,
    cap: 0,
    status: '',
    title: '',
    subtitle: '',
    theme: 'plaza',
    error: null,
    startedAt: 0,
  },

  voiceMode: 'p2p',
  micEnabled: false,
  isSpeaking: false,
  micLevel: 0,
  micError: null,
  connectedVoicePeers: [],

  setProfile: (partial) =>
    set((state) => {
      const updated = { ...state, ...partial };
      if (typeof window !== 'undefined') {
        const toSave: ProfileCustomization = {
          nickname: updated.nickname,
          gender: updated.gender,
          avatarModel: updated.avatarModel,
          avatarColor: updated.avatarColor,
          topStyle: updated.topStyle,
          bottomStyle: updated.bottomStyle,
          bottomColor: updated.bottomColor,
          skinTone: updated.skinTone,
          hairStyle: updated.hairStyle,
          hairColor: updated.hairColor,
          accessory: updated.accessory,
          heldProp: updated.heldProp,
        };
        localStorage.setItem('chikamate_profile_v2', JSON.stringify(toSave));
      }
      return updated;
    }),

  completeOnboarding: () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('chikamate_onboarded_v1', 'true');
    }
    set({ isOnboarded: true, lobbyClosetOpen: false });
  },

  resetOnboarding: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('chikamate_onboarded_v1');
    }
    set({ isOnboarded: false, hasEnteredWorld: false, lobbyClosetOpen: false });
  },

  setLobbyClosetOpen: (lobbyClosetOpen) => set({ lobbyClosetOpen }),

  setLobbyPreviewPose: (anim, emote = '') =>
    set({ lobbyPreviewPose: { anim, emote } }),

  setCustomVrm: (url, name = null) =>
    set((state) => {
      if (state.customVrmUrl && state.customVrmUrl.startsWith('blob:') && state.customVrmUrl !== url) {
        URL.revokeObjectURL(state.customVrmUrl);
      }
      return { customVrmUrl: url, customVrmName: url ? name || 'Custom VRM' : null };
    }),

  setConnecting: (isConnecting, error = null) =>
    set({ isConnecting, connectionError: error }),

  setRoomMeta: (meta) => set((state) => ({ ...state, ...meta })),

  upsertPlayer: (player) =>
    set((state) => {
      networkTargets[player.sessionId] = {
        x: player.x,
        y: player.y,
        z: player.z,
        rotY: player.rotY,
        anim: player.anim,
      };

      if (!livePositions[player.sessionId]) {
        livePositions[player.sessionId] = {
          x: player.x,
          y: player.y,
          z: player.z,
          rotY: player.rotY,
          anim: player.anim,
        };
      } else if (player.anim === 'sit' && player.sessionId !== state.sessionId) {
        livePositions[player.sessionId] = {
          x: player.x,
          y: player.y,
          z: player.z,
          rotY: player.rotY,
          anim: 'sit',
        };
      }

      const prev = state.players[player.sessionId];
      if (!hasVisualProfileChanged(prev, player)) {
        return state;
      }

      return {
        players: {
          ...state.players,
          [player.sessionId]: player,
        },
      };
    }),

  removePlayer: (sessionId) =>
    set((state) => {
      delete livePositions[sessionId];
      delete networkTargets[sessionId];
      const next = { ...state.players };
      delete next[sessionId];
      return { players: next };
    }),

  resetRoomPlayers: () => {
    Object.keys(livePositions).forEach((k) => delete livePositions[k]);
    Object.keys(networkTargets).forEach((k) => delete networkTargets[k]);
    set({ players: {}, nearbySeat: null, nearbyPortal: null, nearbySpot: null });
  },

  addMessage: (msg) =>
    set((state) => ({
      messages: [...state.messages.slice(-79), msg],
    })),

  clearMessages: () => set({ messages: [] }),

  setNearbySeat: (nearbySeat) => set({ nearbySeat }),
  setNearbyPortal: (nearbyPortal) => set({ nearbyPortal }),
  setNearbySpot: (nearbySpot) => set({ nearbySpot }),

  openRoomModal: (tab = 'browse', presetTheme = null) =>
    set({
      roomModalOpen: true,
      profileModalOpen: false,
      photoboothOpen: false,
      roomModalInitialTab: tab,
      roomModalPresetTheme: presetTheme,
    }),

  closeRoomModal: () => set({ roomModalOpen: false, roomModalPresetTheme: null }),

  setProfileModalOpen: (profileModalOpen) =>
    set((state) => ({
      profileModalOpen,
      roomModalOpen: profileModalOpen ? false : state.roomModalOpen,
      photoboothOpen: profileModalOpen ? false : state.photoboothOpen,
    })),

  setPhotoboothOpen: (photoboothOpen) =>
    set((state) => ({
      photoboothOpen,
      roomModalOpen: photoboothOpen ? false : state.roomModalOpen,
      profileModalOpen: photoboothOpen ? false : state.profileModalOpen,
    })),

  setJoystick: (x, y) => set({ joystick: { x, y } }),

  beginLoading: (meta) =>
    set((state) => ({
      loading: {
        id: state.loading.id + 1,
        phase: 'loading',
        target: 4,
        cap: 45,
        status: 'Connecting to ChikaMate server...',
        title: meta.title,
        subtitle: meta.subtitle,
        theme: meta.theme,
        error: null,
        startedAt: performance.now(),
      },
    })),

  setLoadingStage: (target, cap, status, meta) =>
    set((state) => ({
      loading: {
        ...state.loading,
        target,
        cap,
        status,
        ...(meta || {}),
      },
    })),

  finishLoading: () =>
    set((state) => ({
      loading: { ...state.loading, phase: 'done', target: 100, cap: 100, status: 'Ready!' },
    })),

  failLoading: (message) =>
    set((state) => ({
      loading: { ...state.loading, phase: 'error', error: message },
    })),

  hideLoading: () =>
    set((state) => ({ loading: { ...state.loading, phase: 'hidden' } })),

  setVoiceState: (partial) => set((state) => ({ ...state, ...partial })),
}));
