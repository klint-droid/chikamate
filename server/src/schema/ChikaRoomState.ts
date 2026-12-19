import { Schema, MapSchema, type } from '@colyseus/schema';

export class PlayerState extends Schema {
  @type('string') sessionId: string = '';
  @type('string') name: string = 'ChikaMate';
  @type('string') gender: string = 'female'; // 'female' | 'male'
  @type('string') avatarModel: string = 'vrm-female-1'; // 'chibi' | 'vrm-female-1' | 'vrm-female-2' | 'vrm-male-1' | 'vrm-male-2'
  @type('string') avatarColor: string = '#f97316'; // Top primary color
  @type('string') topStyle: string = 'hoodie'; // 'hoodie' | 'varsity' | 'barong' | 'tee'
  @type('string') bottomStyle: string = 'jeans'; // 'jeans' | 'shorts' | 'skirt'
  @type('string') bottomColor: string = '#1e293b';
  @type('string') skinTone: string = '#fcd3b1';
  @type('string') hairStyle: string = 'short'; // 'short' | 'bob' | 'spiky' | 'bun'
  @type('string') hairColor: string = '#1c1917';
  @type('string') accessory: string = 'none'; // 'none' | 'cap' | 'glasses' | 'headset' | 'flower' | 'crown'
  @type('string') heldProp: string = 'none'; // 'none' | 'milktea' | 'coffee' | 'isaw'

  @type('number') x: number = 0;
  @type('number') y: number = 0;
  @type('number') z: number = 4;
  @type('number') rotY: number = 0;

  @type('string') anim: string = 'idle'; // 'idle' | 'walk' | 'sit'
  @type('string') seatId: string = '';
  @type('string') tableGroup: string = '';

  @type('string') emote: string = '';
  @type('number') emoteTs: number = 0;

  @type('string') chatText: string = '';
  @type('number') chatTs: number = 0;

  @type('boolean') micEnabled: boolean = false;
  @type('boolean') isSpeaking: boolean = false;
}

export class ChikaRoomState extends Schema {
  @type('string') roomName: string = 'Open Plaza';
  @type('string') roomCode: string = 'PLAZA';
  @type('string') theme: string = 'plaza'; // 'plaza' | 'kapihan' | 'tambayan' | 'bonfire'
  @type('boolean') isPrivate: boolean = false;
  @type('string') hostSessionId: string = '';
  @type('string') hostName: string = '';

  @type('string') currentTopicCard: string =
    '🍵 Welcome to ChikaMate! Sit at a table or flip the Chika Deck to start a topic.';
  @type('string') topicCardFlipper: string = 'System';
  @type('number') topicCardTs: number = 0;

  @type({ map: PlayerState }) players = new MapSchema<PlayerState>();
}
