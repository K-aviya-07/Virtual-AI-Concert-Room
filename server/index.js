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

app.get('/api/lyrics', async (req, res) => {
  const title = req.query.title || '';
  if (!title) return res.json({ lyrics: 'No song title provided.' });
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]|official|video|audio|lyrics|hd|4k|full song|music video/gi, '').replace(/\s+/g, ' ').trim();
  try {
    const lrclibRes = await axios.get(`https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle)}`, { timeout: 6000 });
    if (lrclibRes.data?.length) {
      const bestMatch = lrclibRes.data.find((item) => item.plainLyrics) || lrclibRes.data[0];
      if (bestMatch?.plainLyrics) return res.json({ title: bestMatch.trackName || cleanTitle, artist: bestMatch.artistName || '', lyrics: bestMatch.plainLyrics });
    }
    res.json({ title: cleanTitle, artist: '', lyrics: `Lyrics not found automatically for "${cleanTitle}".\n\nEnjoy the beat and dance along in the concert room!` });
  } catch {
    res.json({ title: cleanTitle, artist: '', lyrics: `Could not fetch lyrics right now for "${cleanTitle}".` });
  }
});

app.post('/api/upload', upload.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/${req.file.filename}`, title: req.file.originalname.replace(/\.[^/.]+$/, ''), mimetype: req.file.mimetype });
});

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomId, userName, avatarUrl }) => {
    if (!roomId) return;
    socket.join(roomId);
    if (!rooms.has(roomId)) rooms.set(roomId, { hostId: socket.id, users: [], media: { source: null, videoId: null, fileUrl: null, title: 'No song selected', isPlaying: false, currentTime: 0, mode: 'video' } });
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
