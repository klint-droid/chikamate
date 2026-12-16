import http from 'http';
import express from 'express';
import cors from 'cors';
import Redis from 'ioredis';
import { Server, matchMaker } from 'colyseus';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { RedisPresence } from '@colyseus/redis-presence';
import { RedisDriver } from '@colyseus/redis-driver';
import { AccessToken } from 'livekit-server-sdk';
import { ChikaRoom, PLAZA_MAX_CLIENTS } from './rooms/ChikaRoom';

const PORT = Number(process.env.PORT) || 2567;
const RAW_REDIS_URL = (process.env.REDIS_URL || '').trim();
const LIVEKIT_URL = (process.env.LIVEKIT_URL || '').trim().replace(/\/+$/, '');
const LIVEKIT_API_KEY = (process.env.LIVEKIT_API_KEY || '').trim();
const LIVEKIT_API_SECRET = (process.env.LIVEKIT_API_SECRET || '').trim();
const LIVEKIT_ENABLED = Boolean(
  LIVEKIT_URL &&
    LIVEKIT_API_KEY &&
    LIVEKIT_API_SECRET &&
    !LIVEKIT_URL.includes('<') &&
    !LIVEKIT_API_KEY.includes('<')
);

let redisActive = false;
let redisStatusNote = 'disabled';

/**
 * Verifies REDIS_URL is reachable within 5s before handing it to Colyseus.
 * Prevents ioredis infinite retry from hanging Render's port check during deploy.
 */
async function probeRedis(url: string): Promise<boolean> {
  if (!url) return false;
  if (url.includes('<') || url.includes('>')) {
    redisStatusNote = 'ignored placeholder REDIS_URL';
    console.warn('⚠️ REDIS_URL looks like a placeholder (<...>). Using LocalPresence instead.');
    return false;
  }

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean, note: string) => {
      if (settled) return;
      settled = true;
      redisStatusNote = note;
      try {
        probe.disconnect();
      } catch {
        // Ignore cleanup error
      }
      resolve(ok);
    };

    const probe = new Redis(url, {
      connectTimeout: 4500,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null,
      lazyConnect: true,
    });

    const timer = setTimeout(() => {
      console.warn('⚠️ Timed out connecting to REDIS_URL (5s). Falling back to LocalPresence.');
      finish(false, 'timeout fallback to local');
    }, 5000);

    probe.on('error', (err) => {
      clearTimeout(timer);
      console.warn(`⚠️ REDIS_URL connection failed (${err.message}). Falling back to LocalPresence.`);
      finish(false, `fallback: ${err.message}`);
    });

    probe
      .connect()
      .then(() => probe.ping())
      .then(() => {
        clearTimeout(timer);
        finish(true, 'connected');
      })
      .catch((err) => {
        clearTimeout(timer);
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`⚠️ REDIS_URL ping failed (${msg}). Falling back to LocalPresence.`);
        finish(false, `fallback: ${msg}`);
      });
  });
}

const app = express();
app.use(cors());
app.use(express.json());

// Root friendly response (useful for Render default health probes)
app.get('/', (_req, res) => {
  res.json({ ok: true, service: 'chikamate-colyseus-server' });
});

// Health & scaling capability check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'chikamate-colyseus-server',
    scaling: {
      redis: redisActive,
      redisStatus: redisStatusNote,
      livekit: LIVEKIT_ENABLED,
      plazaShardCap: PLAZA_MAX_CLIENTS,
    },
  });
});

// Mint short-lived LiveKit SFU voice token (gracefully tells client to use P2P if keys not set)
app.post('/api/livekit-token', async (req, res) => {
  if (!LIVEKIT_ENABLED) {
    res.json({ mode: 'p2p' });
    return;
  }

  try {
    const rawRoomId = String(req.body?.roomId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    const rawSessionId = String(req.body?.sessionId || '')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 64);
    const displayName = String(req.body?.name || 'ChikaMate').trim().slice(0, 24) || 'ChikaMate';

    if (!rawRoomId || !rawSessionId) {
      res.status(400).json({ error: 'roomId and sessionId are required' });
      return;
    }

    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: rawSessionId,
      name: displayName,
      ttl: '6h',
    });

    at.addGrant({
      roomJoin: true,
      room: `chikamate-${rawRoomId}`,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
    });

    const token = await at.toJwt();
    res.json({
      mode: 'livekit',
      url: LIVEKIT_URL,
      token,
    });
  } catch (err) {
    console.error('Error generating LiveKit token:', err);
    res.status(500).json({ mode: 'p2p', error: 'Failed to generate LiveKit token' });
  }
});

// Live directory of Open Plaza shards + all active Tambayan rooms
app.get('/api/rooms', async (_req, res) => {
  try {
    const [plazaRooms, tambayanRooms] = await Promise.all([
      matchMaker.query({ name: 'plaza' }),
      matchMaker.query({ name: 'tambayan' }),
    ]);

    const plazaPlayers = plazaRooms.reduce((sum, r) => sum + (r.clients || 0), 0);

    const rooms = tambayanRooms.map((r) => ({
      roomId: r.roomId,
      roomName: r.metadata?.roomName || 'Tambayan Room',
      roomCode: r.metadata?.roomCode || '',
      theme: r.metadata?.theme || 'kapihan',
      isPrivate: Boolean(r.metadata?.isPrivate),
      hostName: r.metadata?.hostName || 'Host',
      clients: r.clients,
      maxClients: r.maxClients,
    }));

    res.json({
      plazaPlayers,
      plazaShards: plazaRooms.length,
      plazaShardCap: PLAZA_MAX_CLIENTS,
      rooms,
    });
  } catch (err) {
    console.error('Error listing rooms:', err);
    res.status(500).json({ error: 'Failed to query active rooms' });
  }
});

// Resolve a 6-character Room Code (e.g. "CHIKA7") to its Colyseus roomId
app.get('/api/rooms/by-code/:code', async (req, res) => {
  try {
    const code = (req.params.code || '').trim().toUpperCase();
    if (!code) {
      res.status(400).json({ error: 'Room code is required' });
      return;
    }

    if (code === 'PLAZA') {
      res.json({ isPlaza: true, roomName: 'ChikaMate Open Plaza', isPrivate: false });
      return;
    }

    const tambayanRooms = await matchMaker.query({ name: 'tambayan' });
    const match = tambayanRooms.find(
      (r) => String(r.metadata?.roomCode || '').toUpperCase() === code
    );

    if (!match) {
      res.status(404).json({ error: `No active room found with code "${code}"` });
      return;
    }

    res.json({
      roomId: match.roomId,
      roomName: match.metadata?.roomName || 'Tambayan Room',
      roomCode: match.metadata?.roomCode || code,
      theme: match.metadata?.theme || 'kapihan',
      isPrivate: Boolean(match.metadata?.isPrivate),
      hostName: match.metadata?.hostName || 'Host',
      clients: match.clients,
      maxClients: match.maxClients,
    });
  } catch (err) {
    console.error('Error resolving room code:', err);
    res.status(500).json({ error: 'Failed to resolve room code' });
  }
});

async function bootstrap() {
  console.log(`🚀 Booting ChikaMate Colyseus Server (PORT=${PORT})...`);

  const httpServer = http.createServer(app);
  const serverOptions: ConstructorParameters<typeof Server>[0] = {
    transport: new WebSocketTransport({
      server: httpServer,
    }),
  };

  if (RAW_REDIS_URL) {
    console.log('🔍 Checking REDIS_URL connectivity...');
    redisActive = await probeRedis(RAW_REDIS_URL);
    if (redisActive) {
      serverOptions.presence = new RedisPresence(RAW_REDIS_URL);
      serverOptions.driver = new RedisDriver(RAW_REDIS_URL);
    }
  }

  const gameServer = new Server(serverOptions);
  gameServer.define('plaza', ChikaRoom);
  gameServer.define('tambayan', ChikaRoom);

  await gameServer.listen(PORT);

  console.log(`✨ ChikaMate Colyseus Server listening on port ${PORT}`);
  console.log(
    `   • Presence/Driver: ${redisActive ? 'Redis (multi-instance ready)' : `Local (${redisStatusNote})`}`
  );
  console.log(
    `   • Voice SFU: ${LIVEKIT_ENABLED ? `LiveKit (${LIVEKIT_URL})` : 'Built-in P2P fallback (set LIVEKIT_* for SFU)'}`
  );
  console.log(`   • Open Plaza Shard Cap: ${PLAZA_MAX_CLIENTS} players/shard`);
}

bootstrap().catch((err) => {
  console.error('❌ Fatal error starting ChikaMate server:', err);
  process.exit(1);
});
