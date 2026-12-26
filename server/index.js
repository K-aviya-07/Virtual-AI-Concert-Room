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

const normLyrics = (v = '') => v.toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const cleanLyrics = (v = '') => v.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim();

app.get('/api/lyrics', async (req, res) => {
  const title = String(req.query.title || '').trim();
  const artist = String(req.query.artist || '').trim();
  if (!title) return res.json({ title: '', artist, lyrics: 'Choose a song to look up its lyrics.' });

  const cleanTitle = title
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/\b(official|video|audio|lyrics|hd|4k|full song|music video|visualizer)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const parts = cleanTitle.split(/\s+[–—-]\s+/);
  const lookupArtist = artist || (parts.length > 1 ? parts[0] : '');
  const lookupTrack = artist && parts.length > 1 ? parts.slice(1).join(' - ') : (parts.length > 1 && !artist ? parts.slice(1).join(' - ') : cleanTitle);
  const queries = [...new Set([cleanTitle, lookupTrack, [lookupArtist, lookupTrack].filter(Boolean).join(' ')].filter(Boolean))];

  for (const query of queries) {
    try {
      const response = await axios.get('https://lrclib.net/api/search', {
        params: { q: query }, timeout: 7000,
        headers: { 'User-Agent': 'VirtualAIConcertRoom/1.0 (lyrics lookup)' }
      });
      const results = Array.isArray(response.data) ? response.data : [];
      const wanted = normLyrics(lookupTrack || cleanTitle);
      const ranked = results.map((item) => {
        const candidate = normLyrics(item.trackName || '');
        return { item, score: candidate === wanted ? 3 : (candidate && wanted && (candidate.includes(wanted) || wanted.includes(candidate)) ? 1 : 0) };
      }).sort((x, y) => y.score - x.score);
      const found = ranked.find(({ item, score }) => score > 0 && (item.plainLyrics || item.syncedLyrics));
      if (found) {
        const item = found.item;
        return res.json({
          title: item.trackName || lookupTrack || cleanTitle,
          artist: item.artistName || lookupArtist,
          lyrics: item.plainLyrics || cleanLyrics(item.syncedLyrics),
          source: 'LRCLIB'
        });
      }
    } catch (error) {
      console.warn('LRCLIB lookup failed:', error.message);
    }
  }

  if (lookupArtist && lookupTrack) {
    try {
      const response = await axios.get(
        'https://api.lyrics.ovh/v1/' + encodeURIComponent(lookupArtist) + '/' + encodeURIComponent(lookupTrack),
        { timeout: 7000 }
      );
      if (response.data?.lyrics) return res.json({
        title: lookupTrack, artist: lookupArtist, lyrics: response.data.lyrics, source: 'lyrics.ovh'
      });
    } catch (error) {
      console.warn('lyrics.ovh lookup failed:', error.message);
    }
  }

  return res.json({
    title: lookupTrack || cleanTitle,
    artist: lookupArtist,
    lyrics: 'Lyrics for "' + (lookupTrack || cleanTitle) + '" were not found in the available free catalogs. Try the exact song title and artist, or another version of the track.',
    unavailable: true
  });
});


app.post('/api/ai/tanglish', async (req, res) => {
  const title = String(req.body?.title || '').trim().slice(0, 200);
  const artist = String(req.body?.artist || '').trim().slice(0, 160);
  if (!title) return res.status(400).json({ error: 'A song title is required.' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'AI Tanglish is not activated yet. Add a GEMINI_API_KEY to the concert-room API service in Render to enable it.' });
  }

  const prompt = [
    'You are a Tamil film-song lyricist who writes natural Tanglish.',
    'Create a full-length original Tanglish song lyric inspired by the selected track title, its likely theme, and the artist context.',
    'This is NOT the real song and must NOT reproduce, translate, paraphrase, continue, or imitate any existing lyrics, melody-specific phrasing, or signature lines.',
    'Make the new lyric clearly about the idea or emotion suggested by the title, rather than generic love or random motivational words. Build a complete song structure: opening pallavi, 2 charanams/verses, repeatable hook, and a short closing section.',
    'Write approximately 40 to 48 lyric lines so the result feels like a complete song, not a short sample. Repeat the original pallavi/hook at natural points.',
    'Every lyric line must be Tamil language written in English letters (Tanglish). Do not write Tamil script, English sentences, explanations, headings, labels, numbering, or stage directions. Put each sung line on its own line.',
    'Use conversational Chennai-friendly spoken Tamil, natural word order, vivid imagery, and simple end rhymes. Avoid awkward invented words and filler.',
    'Return only the lyrics, one line per line.',
    'Selected song title: ' + title,
    'Artist / performer context: ' + (artist || 'Not provided')
  ].join('\\n');

  try {
    const response = await axios.post(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 500 } },
      { params: { key: apiKey }, timeout: 25000 }
    );
    const generated = response.data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('').trim();
    if (!generated) return res.status(502).json({ error: 'The AI did not return Tanglish lines. Please try again.' });
    return res.json({ title, artist, lyrics: generated, source: 'AI-generated original Tanglish' });
  } catch (error) {
    console.error('AI Tanglish generation failed:', error.response?.data || error.message);
    return res.status(502).json({ error: 'AI Tanglish generation failed. Please try again in a moment.' });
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
