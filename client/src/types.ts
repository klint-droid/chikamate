export type RoomTheme = 'plaza' | 'kapihan' | 'tambayan' | 'bonfire';
export type TopStyle = 'hoodie' | 'varsity' | 'barong' | 'tee';
export type BottomStyle = 'jeans' | 'shorts' | 'skirt';
export type HairStyle = 'short' | 'bob' | 'spiky' | 'bun';
export type AccessoryType = 'none' | 'cap' | 'glasses' | 'headset' | 'flower' | 'crown';
export type PropType = 'none' | 'milktea' | 'coffee' | 'isaw';
export type EmoteType = 'tea' | 'gasp' | 'laugh' | 'sideeye' | 'wave' | 'heart';

export interface PlayerData {
  sessionId: string;
  name: string;
  avatarColor: string;
  topStyle: TopStyle;
  bottomStyle: BottomStyle;
  bottomColor: string;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  accessory: AccessoryType;
  heldProp: PropType;
  x: number;
  y: number;
  z: number;
  rotY: number;
  anim: 'idle' | 'walk' | 'sit';
  seatId: string;
  tableGroup: string;
  emote: string;
  emoteTs: number;
  chatText: string;
  chatTs: number;
  micEnabled: boolean;
  isSpeaking: boolean;
}

export interface SeatDefinition {
  id: string;
  tableGroup: string;
  tableLabel: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
}

export interface PortalDefinition {
  id: string;
  theme: 'kapihan' | 'tambayan' | 'bonfire';
  title: string;
  subtitle: string;
  accent: string;
  x: number;
  z: number;
}

export interface CircleObstacle {
  x: number;
  z: number;
  radius: number;
}

export interface RoomDirectoryItem {
  roomId: string;
  roomName: string;
  roomCode: string;
  theme: RoomTheme;
  isPrivate: boolean;
  hostName: string;
  clients: number;
  maxClients: number;
}

export interface ChatMessage {
  id: string;
  sessionId?: string;
  senderName: string;
  avatarColor?: string;
  tableGroup?: string;
  text: string;
  ts: number;
  isSystem?: boolean;
}

export const AVATAR_COLORS = [
  { name: 'Mango Sunset', hex: '#f97316' },
  { name: 'Ube Halaya', hex: '#a855f7' },
  { name: 'Pandan Mint', hex: '#10b981' },
  { name: 'Buko Sky', hex: '#0ea5e9' },
  { name: 'Sampaguita Pink', hex: '#ec4899' },
  { name: 'Calamansi Gold', hex: '#eab308' },
  { name: 'Barako Crimson', hex: '#ef4444' },
  { name: 'Midnight Indigo', hex: '#6366f1' },
];

export const TOP_STYLES: { id: TopStyle; label: string; emoji: string; desc: string }[] = [
  { id: 'hoodie', label: 'Street Hoodie', emoji: '🧥', desc: 'Cozy pullover w/ pocket' },
  { id: 'varsity', label: 'Varsity Jacket', emoji: '⚾', desc: 'Cream sleeves & stripes' },
  { id: 'barong', label: 'Modern Polo', emoji: '👔', desc: 'Crisp collar & placket' },
  { id: 'tee', label: 'Graphic Tee', emoji: '👕', desc: 'Breezy short-sleeve tee' },
];

export const BOTTOM_STYLES: { id: BottomStyle; label: string; emoji: string }[] = [
  { id: 'jeans', label: 'Cargo / Jeans', emoji: '👖' },
  { id: 'shorts', label: 'Tambay Shorts', emoji: '🩳' },
  { id: 'skirt', label: 'Pleated Skirt', emoji: '👗' },
];

export const BOTTOM_COLORS = [
  { name: 'Slate Denim', hex: '#1e293b' },
  { name: 'Classic Blue', hex: '#2563eb' },
  { name: 'Khaki Tan', hex: '#c29b61' },
  { name: 'Cloud White', hex: '#e2e8f0' },
  { name: 'Rose Berry', hex: '#be185d' },
  { name: 'Olive Cargo', hex: '#3f6212' },
];

export const SKIN_TONES = [
  { name: 'Porcelain', hex: '#ffe4d6' },
  { name: 'Warm Peach', hex: '#fcd3b1' },
  { name: 'Golden Tan', hex: '#eab68c' },
  { name: 'Morena Honey', hex: '#c98a5b' },
  { name: 'Kayumanggi', hex: '#8d5524' },
];

export const HAIR_STYLES: { id: HairStyle; label: string; emoji: string }[] = [
  { id: 'short', label: 'Classic Cut', emoji: '💇' },
  { id: 'bob', label: 'Long Bob', emoji: '💁‍♀️' },
  { id: 'spiky', label: 'Spiky Flair', emoji: '⚡' },
  { id: 'bun', label: 'Top Bun', emoji: '🍡' },
];

export const HAIR_COLORS = [
  { name: 'Jet Black', hex: '#1c1917' },
  { name: 'Espresso Brown', hex: '#5c3a21' },
  { name: 'Honey Blonde', hex: '#d97706' },
  { name: 'Cherry Red', hex: '#be123c' },
  { name: 'Cyber Ube', hex: '#7e22ce' },
];

export const ACCESSORIES: { id: AccessoryType; label: string; emoji: string }[] = [
  { id: 'none', label: 'None', emoji: '✨' },
  { id: 'cap', label: 'Street Cap', emoji: '🧢' },
  { id: 'glasses', label: 'Cool Shades', emoji: '🕶️' },
  { id: 'headset', label: 'Cat Headset', emoji: '🎧' },
  { id: 'flower', label: 'Island Flower', emoji: '🌺' },
  { id: 'crown', label: 'Chika Crown', emoji: '👑' },
];

export const HELD_PROPS: { id: PropType; label: string; emoji: string }[] = [
  { id: 'none', label: 'Empty Hand', emoji: '✋' },
  { id: 'milktea', label: 'Boba Milk Tea', emoji: '🧋' },
  { id: 'coffee', label: 'Iced Barako', emoji: '☕' },
  { id: 'isaw', label: 'Street Isaw', emoji: '🍢' },
];

export const CHIKA_EMOTES: {
  id: EmoteType;
  key: string;
  emoji: string;
  label: string;
  bubble: string;
}[] = [
  { id: 'tea', key: '1', emoji: '🍵', label: 'Spill Tea', bubble: '🍵 Spilling the tea!' },
  { id: 'gasp', key: '2', emoji: '😱', label: 'Hala?!', bubble: '😱 HALA TOTOO BA?!' },
  { id: 'laugh', key: '3', emoji: '🤣', label: 'Tawang-tawa', bubble: '🤣 HAHAHAHA!' },
  { id: 'sideeye', key: '4', label: 'Side-Eye', emoji: '👀', bubble: '👀 Bombastic side-eye...' },
  { id: 'wave', key: '5', emoji: '👋', label: 'Uy Hello!', bubble: '👋 Uy! Tara chika!' },
  { id: 'heart', key: '6', emoji: '💖', label: 'Bet!', bubble: '💖 Super bet!!' },
];

export const THEME_META: Record<
  RoomTheme,
  { title: string; badge: string; emoji: string; description: string; bound: number }
> = {
  plaza: {
    title: 'Open Plaza',
    badge: 'Public Town Hub',
    emoji: '🏙️',
    description: 'Walk around the central plaza, sit on park benches, or walk up to a storefront portal.',
    bound: 24,
  },
  kapihan: {
    title: 'Kapihan Café',
    badge: 'Cozy Lo-Fi Café',
    emoji: '☕',
    description: 'Warm café tables with isolated table audio bubbles and Chika Deck topic cards.',
    bound: 12,
  },
  tambayan: {
    title: 'Street Tambayan',
    badge: 'Golden Hour Barkada',
    emoji: '🌅',
    description: 'Sari-sari store backdrop, banderitas, string lights, and classic monobloc chair circles.',
    bound: 12,
  },
  bonfire: {
    title: 'Beach Bonfire',
    badge: 'Late-Night Deep Talks',
    emoji: '🔥',
    description: 'Starry island shore with crackling campfire logs for late-night kwentuhan.',
    bound: 13,
  },
};

export const PLAZA_PORTALS: PortalDefinition[] = [
  {
    id: 'portal-kapihan',
    theme: 'kapihan',
    title: 'Kapihan Café',
    subtitle: 'Cozy coffee & table chika',
    accent: '#f59e0b',
    x: -11,
    z: -9,
  },
  {
    id: 'portal-tambayan',
    theme: 'tambayan',
    title: 'Street Tambayan',
    subtitle: 'Sari-sari sunset hangout',
    accent: '#fb7185',
    x: 0,
    z: -13,
  },
  {
    id: 'portal-bonfire',
    theme: 'bonfire',
    title: 'Beach Bonfire',
    subtitle: 'Starry night deep talks',
    accent: '#38bdf8',
    x: 11,
    z: -9,
  },
];

function buildCircleSeats(
  prefix: string,
  tableGroup: string,
  tableLabel: string,
  cx: number,
  cz: number,
  radius: number,
  count: number,
  seatY = 0.16,
  angleOffset = 0
): SeatDefinition[] {
  const seats: SeatDefinition[] = [];
  for (let i = 0; i < count; i++) {
    const angle = angleOffset + (i / count) * Math.PI * 2;
    const x = Number((cx + Math.cos(angle) * radius).toFixed(2));
    const z = Number((cz + Math.sin(angle) * radius).toFixed(2));
    const rotY = Number(Math.atan2(cx - x, cz - z).toFixed(2));
    seats.push({
      id: `${prefix}-seat-${i + 1}`,
      tableGroup,
      tableLabel,
      x,
      y: seatY,
      z,
      rotY,
    });
  }
  return seats;
}

export const SEATS_BY_THEME: Record<RoomTheme, SeatDefinition[]> = {
  plaza: [
    { id: 'plaza-bench-w1', tableGroup: 'plaza-west-bench', tableLabel: 'West Fountain Bench', x: -5.2, y: 0.16, z: -0.7, rotY: Math.PI / 2 },
    { id: 'plaza-bench-w2', tableGroup: 'plaza-west-bench', tableLabel: 'West Fountain Bench', x: -5.2, y: 0.16, z: 0.7, rotY: Math.PI / 2 },
    { id: 'plaza-bench-e1', tableGroup: 'plaza-east-bench', tableLabel: 'East Fountain Bench', x: 5.2, y: 0.16, z: -0.7, rotY: -Math.PI / 2 },
    { id: 'plaza-bench-e2', tableGroup: 'plaza-east-bench', tableLabel: 'East Fountain Bench', x: 5.2, y: 0.16, z: 0.7, rotY: -Math.PI / 2 },
    ...buildCircleSeats('plaza-t1', 'plaza-garden-left', 'Garden Table A', -8.5, 4.5, 1.75, 4, 0.16, Math.PI / 4),
    ...buildCircleSeats('plaza-t2', 'plaza-garden-right', 'Garden Table B', 8.5, 4.5, 1.75, 4, 0.16, Math.PI / 4),
  ],
  kapihan: [
    ...buildCircleSeats('kapi-t1', 'kapi-window', 'Window Table', -4.5, -1.5, 1.7, 4, 0.18, Math.PI / 4),
    ...buildCircleSeats('kapi-t2', 'kapi-center', 'Center Barako Table', 0, 1.5, 1.85, 4, 0.18, 0),
    ...buildCircleSeats('kapi-t3', 'kapi-lounge', 'Corner Cozy Table', 4.5, -1.5, 1.7, 4, 0.18, Math.PI / 4),
  ],
  tambayan: [
    ...buildCircleSeats('tambay-t1', 'sari-front', 'Sari-Sari Table', -3.8, -0.5, 1.85, 5, 0.15, 0.2),
    ...buildCircleSeats('tambay-t2', 'street-circle', 'Barkada Monobloc Circle', 3.8, 0.5, 2.05, 6, 0.15, 0),
  ],
  bonfire: [
    ...buildCircleSeats('fire-main', 'bonfire-ring', 'Main Bonfire Circle', 0, 0, 3.35, 8, 0.14, Math.PI / 8),
    { id: 'beach-log-1', tableGroup: 'shore-bench', tableLabel: 'Ocean View Log', x: -5.5, y: 0.14, z: -5.2, rotY: 0.4 },
    { id: 'beach-log-2', tableGroup: 'shore-bench', tableLabel: 'Ocean View Log', x: -4.1, y: 0.14, z: -5.6, rotY: 0.1 },
  ],
};

export const OBSTACLES_BY_THEME: Record<RoomTheme, CircleObstacle[]> = {
  plaza: [
    { x: 0, z: 0, radius: 2.6 },
    { x: -8.5, z: 4.5, radius: 0.95 },
    { x: 8.5, z: 4.5, radius: 0.95 },
    { x: -11, z: -10.5, radius: 2.1 },
    { x: 0, z: -14.5, radius: 2.3 },
    { x: 11, z: -10.5, radius: 2.1 },
  ],
  kapihan: [
    { x: -4.5, z: -1.5, radius: 0.9 },
    { x: 0, z: 1.5, radius: 0.95 },
    { x: 4.5, z: -1.5, radius: 0.9 },
    { x: 0, z: -7.5, radius: 2.2 },
  ],
  tambayan: [
    { x: -3.8, z: -0.5, radius: 0.9 },
    { x: 3.8, z: 0.5, radius: 0.85 },
    { x: 0, z: -7.8, radius: 2.8 },
  ],
  bonfire: [
    { x: 0, z: 0, radius: 1.65 },
  ],
};
