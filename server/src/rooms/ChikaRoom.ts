import { Room, Client, ServerError } from 'colyseus';
import { ChikaRoomState, PlayerState } from '../schema/ChikaRoomState';

export interface JoinOrCreateOptions {
  // Room creation options (for 'tambayan')
  roomName?: string;
  theme?: 'plaza' | 'kapihan' | 'tambayan' | 'bonfire';
  isPrivate?: boolean;
  pin?: string;
  maxClients?: number;

  // Player profile options
  name?: string;
  gender?: string;
  avatarModel?: string;
  avatarColor?: string;
  topStyle?: string;
  bottomStyle?: string;
  bottomColor?: string;
  skinTone?: string;
  hairStyle?: string;
  hairColor?: string;
  accessory?: string;
  heldProp?: string;
}

const CHIKA_DECK_PROMPTS: string[] = [
  "🍵 Spill the tea: What's a harmless unpopular opinion you'll defend forever?",
  '😂 Most unforgettable commute, travel, or school plot twist — go!',
  '🎤 Videoke hot seat: What is your undefeated go-to karaoke song?',
  '🧋 Pick only ONE forever: Milk Tea w/ pearls, Iced Kapeng Barako, or Mango Shake?',
  '🌙 Late-night chika: What is the best piece of advice someone gave you recently?',
  '🎭 Two Truths & A Lie — person who flipped this card goes first!',
  '🚩 What is an underrated GREEN flag when meeting new friends?',
  '✈️ Spontaneous barkada trip tomorrow with unlimited budget: where are we flying?',
  '🍲 Comfort food check: What meal instantly fixes a stressful week?',
  '👀 What was a trend everybody loved that you secretly never understood?',
  '🎬 If your week was a movie genre, what genre was it and why?',
  '🕰️ Nostalgia round: What childhood game or after-school snack do you miss most?',
  '💡 What is a random hobby or rabbit hole you got obsessed with at 2 AM?',
  '🏆 Brag zone: Share one small win from this month so we can hype you up!',
  '👻 Spooky tambayan hour: Have you ever experienced something unexplainable?',
  '📱 Without checking, what app do you think ate most of your screen time today?',
];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const VALID_GENDERS = new Set(['female', 'male']);
const VALID_AVATAR_MODELS = new Set([
  'chibi',
  'vrm-female-1',
  'vrm-female-2',
  'vrm-male-1',
  'vrm-male-2',
]);

function sanitizeGender(input: unknown, fallback = 'female'): string {
  return typeof input === 'string' && VALID_GENDERS.has(input) ? input : fallback;
}

function sanitizeAvatarModel(input: unknown, fallback = 'vrm-female-1'): string {
  return typeof input === 'string' && VALID_AVATAR_MODELS.has(input) ? input : fallback;
}

function sanitizeText(input: unknown, maxLen: number, fallback = ''): string {
  if (typeof input !== 'string') return fallback;
  const trimmed = input.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

export const PLAZA_MAX_CLIENTS = Math.min(
  Math.max(Number(process.env.PLAZA_MAX_CLIENTS) || 28, 10),
  50
);

export class ChikaRoom extends Room<ChikaRoomState> {
  private roomPin: string = '';
  private isPlaza: boolean = false;

  onCreate(options: JoinOrCreateOptions) {
    this.setState(new ChikaRoomState());

    this.isPlaza = this.roomName === 'plaza';

    if (this.isPlaza) {
      this.maxClients = PLAZA_MAX_CLIENTS;
      this.state.roomName = 'ChikaMate Open Plaza';
      this.state.roomCode = 'PLAZA';
      this.state.theme = 'plaza';
      this.state.isPrivate = false;
      this.state.currentTopicCard =
        '🏙️ Open Plaza: Roam around, chat at park benches, or enter a storefront to create/join a Tambayan!';
    } else {
      const requestedMax = Number(options?.maxClients) || 12;
      this.maxClients = Math.min(Math.max(requestedMax, 2), 30);

      const validThemes = ['kapihan', 'tambayan', 'bonfire'];
      const theme = validThemes.includes(options?.theme || '') ? (options!.theme as string) : 'kapihan';

      const creatorName = sanitizeText(options?.name, 20, 'Host');
      const roomTitle = sanitizeText(options?.roomName, 36, `${creatorName}'s Tambayan`);
      const isPrivate = Boolean(options?.isPrivate && sanitizeText(options?.pin, 12));

      this.roomPin = isPrivate ? sanitizeText(options?.pin, 12) : '';

      this.state.roomName = roomTitle;
      this.state.roomCode = generateRoomCode();
      this.state.theme = theme;
      this.state.isPrivate = isPrivate;
      this.state.hostName = creatorName;
      this.state.currentTopicCard =
        CHIKA_DECK_PROMPTS[Math.floor(Math.random() * CHIKA_DECK_PROMPTS.length)];
      this.state.topicCardFlipper = creatorName;
      this.state.topicCardTs = Date.now();
    }

    this.syncRoomMetadata();
    this.registerMessageHandlers();
  }

  onAuth(_client: Client, options: JoinOrCreateOptions) {
    if (!this.isPlaza && this.state.isPrivate && this.roomPin) {
      const providedPin = sanitizeText(options?.pin, 12);
      if (providedPin !== this.roomPin) {
        throw new ServerError(401, 'Incorrect room PIN.');
      }
    }
    return true;
  }

  onJoin(client: Client, options: JoinOrCreateOptions) {
    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = sanitizeText(options?.name, 20, `Mate-${client.sessionId.slice(0, 4)}`);
    player.gender = sanitizeGender(options?.gender, 'female');
    player.avatarModel = sanitizeAvatarModel(
      options?.avatarModel,
      player.gender === 'male' ? 'vrm-male-1' : 'vrm-female-1'
    );
    player.avatarColor = sanitizeText(options?.avatarColor, 16, '#f97316');
    player.topStyle = sanitizeText(options?.topStyle, 16, 'hoodie');
    player.bottomStyle = sanitizeText(options?.bottomStyle, 16, 'jeans');
    player.bottomColor = sanitizeText(options?.bottomColor, 16, '#1e293b');
    player.skinTone = sanitizeText(options?.skinTone, 16, '#fcd3b1');
    player.hairStyle = sanitizeText(options?.hairStyle, 16, 'short');
    player.hairColor = sanitizeText(options?.hairColor, 16, '#1c1917');
    player.accessory = sanitizeText(options?.accessory, 16, 'none');
    player.heldProp = sanitizeText(options?.heldProp, 16, 'none');

    // Spawn players in a pleasant ring near the entrance/center without stacking
    const angle = Math.random() * Math.PI * 2;
    const radius = this.isPlaza ? 3.5 + Math.random() * 2.5 : 2.8 + Math.random() * 1.6;
    const centerZ = this.isPlaza ? 6 : 4.2;

    player.x = Number((Math.cos(angle) * radius).toFixed(2));
    player.y = 0;
    player.z = Number((centerZ + Math.sin(angle) * 1.8).toFixed(2));
    player.rotY = Number(Math.atan2(-player.x, -player.z).toFixed(2));

    if (!this.isPlaza && !this.state.hostSessionId) {
      this.state.hostSessionId = client.sessionId;
      this.state.hostName = player.name;
    }

    this.state.players.set(client.sessionId, player);
    this.syncRoomMetadata();

    this.broadcast('system-notice', {
      id: `${Date.now()}-${client.sessionId}`,
      text: `${player.name} joined ${this.state.roomName}!`,
      ts: Date.now(),
    });
  }

  onLeave(client: Client) {
    const leaving = this.state.players.get(client.sessionId);
    const leavingName = leaving?.name || 'Someone';
    this.state.players.delete(client.sessionId);

    // Reassign host if the host left a custom tambayan room
    if (!this.isPlaza && this.state.hostSessionId === client.sessionId) {
      const nextEntry = Array.from(this.state.players.values())[0];
      if (nextEntry) {
        this.state.hostSessionId = nextEntry.sessionId;
        this.state.hostName = nextEntry.name;
      } else {
        this.state.hostSessionId = '';
      }
    }

    this.syncRoomMetadata();

    this.broadcast('system-notice', {
      id: `${Date.now()}-${client.sessionId}`,
      text: `${leavingName} left the session.`,
      ts: Date.now(),
    });
  }

  private syncRoomMetadata() {
    this.setMetadata({
      roomName: this.state.roomName,
      roomCode: this.state.roomCode,
      theme: this.state.theme,
      isPrivate: this.state.isPrivate,
      hostName: this.state.hostName,
    });
  }

  private registerMessageHandlers() {
    // 1. Real-time character movement
    this.onMessage(
      'move',
      (
        client,
        data: { x: number; y: number; z: number; rotY: number; anim?: string }
      ) => {
        const player = this.state.players.get(client.sessionId);
        if (!player || !data) return;

        // If sitting and player starts walking, clear seat
        if (player.seatId && data.anim && data.anim !== 'sit') {
          player.seatId = '';
          player.tableGroup = '';
        }

        const bound = this.isPlaza ? 26 : 14;
        if (Number.isFinite(data.x)) player.x = Math.max(-bound, Math.min(bound, data.x));
        if (Number.isFinite(data.y)) player.y = Math.max(0, Math.min(6, data.y));
        if (Number.isFinite(data.z)) player.z = Math.max(-bound, Math.min(bound, data.z));
        if (Number.isFinite(data.rotY)) player.rotY = data.rotY;
        if (typeof data.anim === 'string') {
          player.anim = ['idle', 'walk', 'sit'].includes(data.anim) ? data.anim : 'idle';
        }
      }
    );

    // 2. Sit down on a chair / bench / log
    this.onMessage(
      'sit',
      (
        client,
        data: {
          seatId: string;
          tableGroup: string;
          x: number;
          y: number;
          z: number;
          rotY: number;
        }
      ) => {
        const player = this.state.players.get(client.sessionId);
        if (!player || !data?.seatId) return;

        // Ensure no other player already occupies this exact seat
        let occupied = false;
        this.state.players.forEach((p) => {
          if (p.sessionId !== client.sessionId && p.seatId === data.seatId) {
            occupied = true;
          }
        });
        if (occupied) return;

        player.seatId = sanitizeText(data.seatId, 32);
        player.tableGroup = sanitizeText(data.tableGroup, 32);
        player.x = Number.isFinite(data.x) ? data.x : player.x;
        player.y = Number.isFinite(data.y) ? data.y : 0.15;
        player.z = Number.isFinite(data.z) ? data.z : player.z;
        player.rotY = Number.isFinite(data.rotY) ? data.rotY : player.rotY;
        player.anim = 'sit';
      }
    );

    this.onMessage('unsit', (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      player.seatId = '';
      player.tableGroup = '';
      player.y = 0;
      player.anim = 'idle';
    });

    // 3. 3D Speech Bubble + Room Chat message
    this.onMessage('chat', (client, data: { text: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      const text = sanitizeText(data?.text, 160);
      if (!text) return;

      const now = Date.now();
      player.chatText = text;
      player.chatTs = now;

      this.broadcast('chat-message', {
        id: `${now}-${client.sessionId}`,
        sessionId: client.sessionId,
        senderName: player.name,
        avatarColor: player.avatarColor,
        tableGroup: player.tableGroup,
        text,
        ts: now,
      });
    });

    // 4. Chika Emotes
    this.onMessage('emote', (client, data: { emote: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;
      const valid = ['tea', 'gasp', 'laugh', 'sideeye', 'wave', 'heart'];
      const emote = sanitizeText(data?.emote, 16);
      if (!valid.includes(emote)) return;

      player.emote = emote;
      player.emoteTs = Date.now();
    });

    // 5. Equip handheld prop / update clothes, accessories, & profile look live
    this.onMessage(
      'update-profile',
      (
        client,
        data: {
          name?: string;
          gender?: string;
          avatarModel?: string;
          heldProp?: string;
          accessory?: string;
          avatarColor?: string;
          topStyle?: string;
          bottomStyle?: string;
          bottomColor?: string;
          skinTone?: string;
          hairStyle?: string;
          hairColor?: string;
        }
      ) => {
        const player = this.state.players.get(client.sessionId);
        if (!player || !data) return;
        if (typeof data.name === 'string') {
          const cleanName = sanitizeText(data.name, 20, player.name);
          player.name = cleanName;
          if (this.state.hostSessionId === client.sessionId) {
            this.state.hostName = cleanName;
            this.syncRoomMetadata();
          }
        }
        if (typeof data.gender === 'string') {
          player.gender = sanitizeGender(data.gender, player.gender);
        }
        if (typeof data.avatarModel === 'string') {
          player.avatarModel = sanitizeAvatarModel(data.avatarModel, player.avatarModel);
        }
        if (typeof data.heldProp === 'string') {
          player.heldProp = sanitizeText(data.heldProp, 16, 'none');
        }
        if (typeof data.accessory === 'string') {
          player.accessory = sanitizeText(data.accessory, 16, 'none');
        }
        if (typeof data.avatarColor === 'string') {
          player.avatarColor = sanitizeText(data.avatarColor, 16, player.avatarColor);
        }
        if (typeof data.topStyle === 'string') {
          player.topStyle = sanitizeText(data.topStyle, 16, player.topStyle);
        }
        if (typeof data.bottomStyle === 'string') {
          player.bottomStyle = sanitizeText(data.bottomStyle, 16, player.bottomStyle);
        }
        if (typeof data.bottomColor === 'string') {
          player.bottomColor = sanitizeText(data.bottomColor, 16, player.bottomColor);
        }
        if (typeof data.skinTone === 'string') {
          player.skinTone = sanitizeText(data.skinTone, 16, player.skinTone);
        }
        if (typeof data.hairStyle === 'string') {
          player.hairStyle = sanitizeText(data.hairStyle, 16, player.hairStyle);
        }
        if (typeof data.hairColor === 'string') {
          player.hairColor = sanitizeText(data.hairColor, 16, player.hairColor);
        }
      }
    );

    // 6. Flip a new Chika Deck topic card
    this.onMessage('draw-topic', (client) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      const pool = CHIKA_DECK_PROMPTS.filter((c) => c !== this.state.currentTopicCard);
      const nextCard = pool[Math.floor(Math.random() * pool.length)] || CHIKA_DECK_PROMPTS[0];

      this.state.currentTopicCard = nextCard;
      this.state.topicCardFlipper = player.name;
      this.state.topicCardTs = Date.now();

      this.broadcast('topic-drawn', {
        card: nextCard,
        flippedBy: player.name,
        ts: this.state.topicCardTs,
      });
    });

    // 7. Mic & Speaking state sync
    this.onMessage(
      'mic-state',
      (client, data: { micEnabled?: boolean; isSpeaking?: boolean }) => {
        const player = this.state.players.get(client.sessionId);
        if (!player || !data) return;
        if (typeof data.micEnabled === 'boolean') player.micEnabled = data.micEnabled;
        if (typeof data.isSpeaking === 'boolean') player.isSpeaking = data.isSpeaking;
      }
    );

    // 8. WebRTC Peer-to-Peer Spatial Audio Signaling Relay
    this.onMessage(
      'rtc-signal',
      (
        client,
        data: {
          targetSessionId: string;
          type: 'offer' | 'answer' | 'ice';
          sdp?: unknown;
          candidate?: unknown;
        }
      ) => {
        if (!data?.targetSessionId || data.targetSessionId === client.sessionId) return;
        const targetClient = this.clients.find((c) => c.sessionId === data.targetSessionId);
        if (!targetClient) return;

        targetClient.send('rtc-signal', {
          fromSessionId: client.sessionId,
          type: data.type,
          sdp: data.sdp,
          candidate: data.candidate,
        });
      }
    );
  }
}
