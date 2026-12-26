const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const axios = require('axios');
const yts = require('yt-search');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});
const upload = multer({ storage });
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*', methods: ['GET', 'POST'] } });
const rooms = new Map();

app.get('/health', (_req, res) => res.json({ ok: true, service: 'virtual-ai-concert-server' }));

app.get('/api/youtube/suggest', async (req, res) => {
  const query = req.query.q;
  if (!query) return res.json([]);
  try {
    const response = await axios.get(`https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(query)}`);
    res.json(response.data[1] || []);
  } catch { res.status(500).json({ error: 'Failed to fetch suggestions' }); }
});

app.get('/api/youtube/search', async (req, res) => {
  const query = req.query.q;
  if (!query) return res.json([]);
  try {
    const result = await yts(query);
    res.json(result.videos.slice(0, 12).map((v) => ({ id: v.videoId, title: v.title, thumbnail: v.thumbnail, duration: v.timestamp, author: v.author.name, url: v.url })));
  } catch { res.status(500).json({ error: 'YouTube search failed' }); }
});

app.post('/api/upload', upload.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}`, title: req.file.originalname.replace(/\.[^/.]+$/, ''), mimetype: req.file.mimetype });
});

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomId, userName, avatarUrl }) => {
    if (!roomId) return;
    socket.join(roomId);
    if (!rooms.has(roomId)) rooms.set(roomId, { hostId: socket.id, users: [], media: { source: null, videoId: null, fileUrl: null, title: 'No song selected', isPlaying: false, currentTime: 0, mode: 'video' }, features: { chat: [], reactions: [], requests: [], environment: 'festival', lightSticks: [], event: null } });
    const roomFeatures = rooms.get(roomId);
    if (!roomFeatures.features) roomFeatures.features = { chat: [], reactions: [], requests: [], environment: 'festival', lightSticks: [], event: null };
    const room = rooms.get(roomId);
    const userObj = { id: socket.id, name: userName || 'Guest Dancer', avatarUrl: avatarUrl || '' };
    const existingIdx = room.users.findIndex((u) => u.id === socket.id);
    if (existingIdx >= 0) room.users[existingIdx] = userObj;
    else room.users.push(userObj);
    io.to(roomId).emit('room-state', room);
  });
  socket.on('update-avatar', ({ roomId, avatarUrl }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const user = room.users.find((u) => u.id === socket.id);
    if (user) { user.avatarUrl = avatarUrl; io.to(roomId).emit('room-state', room); }
  });
  socket.on('select-media', ({ roomId, media }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    room.media = { ...room.media, ...media, isPlaying: true, currentTime: 0 };
    io.to(roomId).emit('media-updated', room.media);
  });
  socket.on('playback-control', ({ roomId, isPlaying, currentTime, mode }) => {
    const room = rooms.get(roomId);
    if (!room) return;
    if (typeof isPlaying === 'boolean') room.media.isPlaying = isPlaying;
    if (typeof currentTime === 'number') room.media.currentTime = currentTime;
    if (mode) room.media.mode = mode;
    socket.to(roomId).emit('playback-synced', { isPlaying: room.media.isPlaying, currentTime: room.media.currentTime, mode: room.media.mode });
  });
  socket.on('room-action', (payload = {}) => {
    const { roomId, action } = payload;
    const room = rooms.get(roomId);
    if (!room || !socket.rooms.has(roomId) || !room.features) return;
    const user = room.users.find((item) => item.id === socket.id);
    const name = (user?.name || 'Guest').slice(0, 32);
    const features = room.features;
    if (action === 'chat') {
      const text = typeof payload.text === 'string' ? payload.text.trim().slice(0, 240) : '';
      if (!text) return;
      features.chat.push({ id: socket.id + '-' + Date.now(), name, text, createdAt: Date.now() });
      features.chat = features.chat.slice(-50);
    } else if (action === 'reaction') {
      const allowed = ['❤️', '🔥', '👏', '🎉', '😍', '🤘'];
      if (!allowed.includes(payload.emoji)) return;
      features.reactions.push({ id: socket.id + '-' + Date.now(), name, emoji: payload.emoji });
      features.reactions = features.reactions.slice(-12);
    } else if (action === 'request') {
      const title = typeof payload.title === 'string' ? payload.title.trim().slice(0, 100) : '';
      if (!title || features.requests.length >= 30) return;
      features.requests.push({ id: socket.id + '-' + Date.now(), title, name, votes: [] });
    } else if (action === 'vote') {
      const request = features.requests.find((item) => item.id === payload.requestId);
      if (!request) return;
      request.votes = Array.isArray(request.votes) ? request.votes : [];
      request.votes = request.votes.includes(socket.id) ? request.votes.filter((id) => id !== socket.id) : [...request.votes, socket.id];
    } else if (action === 'environment') {
      const allowed = ['festival', 'stadium', 'beach', 'rooftop', 'club'];
      if (!allowed.includes(payload.environment)) return;
      features.environment = payload.environment;
    } else if (action === 'lightstick') {
      const color = typeof payload.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(payload.color) ? payload.color : '#22d3ee';
      features.lightSticks.push({ id: socket.id + '-' + Date.now(), name, color });
      features.lightSticks = features.lightSticks.slice(-20);
    } else if (action === 'schedule') {
      const title = typeof payload.title === 'string' ? payload.title.trim().slice(0, 80) : '';
      const date = typeof payload.date === 'string' ? Date.parse(payload.date) : NaN;
      if (!title || !Number.isFinite(date) || date <= Date.now()) return;
      features.event = { title, date: new Date(date).toISOString(), createdBy: name };
    } else return;
    io.to(roomId).emit('room-state', room);
  });
  socket.on('disconnect', () => {
    rooms.forEach((room, roomId) => {
      const prevLen = room.users.length;
      room.users = room.users.filter((u) => u.id !== socket.id);
      if (!room.users.length) rooms.delete(roomId);
      else if (room.users.length !== prevLen) {
        if (room.hostId === socket.id) room.hostId = room.users[0].id;
        io.to(roomId).emit('room-state', room);
      }
    });
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Virtual AI Concert Server running on port ${PORT}`));
