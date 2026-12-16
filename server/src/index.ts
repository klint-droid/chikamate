import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server, matchMaker } from 'colyseus';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ChikaRoom } from './rooms/ChikaRoom';

const PORT = Number(process.env.PORT) || 2567;

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'chikamate-colyseus-server' });
});

// Live directory of Open Plaza + all active Tambayan rooms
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

const httpServer = http.createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({
    server: httpServer,
  }),
});

gameServer.define('plaza', ChikaRoom);
gameServer.define('tambayan', ChikaRoom);

gameServer.listen(PORT, '0.0.0.0').then(() => {
  console.log(`✨ ChikaMate Colyseus Server listening on 0.0.0.0:${PORT}`);
});
