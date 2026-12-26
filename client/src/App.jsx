import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import YouTube from 'react-youtube';
import {
  Music, Youtube, Upload, Users, Search, Play, Pause, UserPlus,
  Sparkles, FileText, Video, Headphones, Copy, Check
} from 'lucide-react';
import ConcertStage3D from './components/ConcertStage3D';
import AvatarCreatorModal from './components/AvatarCreatorModal';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
const socket = io(SERVER_URL);

export default function App() {
  const [step, setStep] = useState('lobby');
  const [userName, setUserName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [roomState, setRoomState] = useState({ users: [], media: {} });
  const [copied, setCopied] = useState(false);
  const [selectedSource, setSelectedSource] = useState('youtube');
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [lyricsData, setLyricsData] = useState({ title: 'Select a song', artist: '', lyrics: 'Choose a YouTube track or upload your own song to automatically load lyrics here.' });
  const [loadingLyrics, setLoadingLyrics] = useState(false);
  const [tanglishData, setTanglishData] = useState({ title: '', lyrics: '', status: 'idle' });
  const [loadingTanglish, setLoadingTanglish] = useState(false);
  const [playbackClock, setPlaybackClock] = useState(0);
  const tanglishRequestRef = useRef(0);
  const activeLyricsLineRef = useRef(null);
  const lastScrolledLyricsLineRef = useRef(-1);
  const ytPlayerRef = useRef(null);
  const localMediaRef = useRef(null);
  const isRemoteSync = useRef(false);

  useEffect(() => {
    socket.on('room-state', setRoomState);
    socket.on('media-updated', (media) => {
      setRoomState((prev) => ({ ...prev, media }));
      if (media?.title) {
        fetchLyrics(media.title, media.artist || '');
        generateTanglish(media.title, media.artist || '');
      }
    });
    socket.on('playback-synced', ({ isPlaying, currentTime, mode }) => {
      isRemoteSync.current = true;
      setRoomState((prev) => ({ ...prev, media: { ...prev.media, isPlaying, currentTime, mode } }));
      if (ytPlayerRef.current) {
        const player = ytPlayerRef.current;
        try {
          if (Number.isFinite(currentTime) && Math.abs(player.getCurrentTime() - currentTime) > 1.5) player.seekTo(currentTime, true);
          if (isPlaying) player.playVideo(); else player.pauseVideo();
      } catch (error) { console.warn('YouTube playback sync failed:', error); }
      }
      if (localMediaRef.current) {
        const el = localMediaRef.current;
        try {
          if (Number.isFinite(currentTime) && Math.abs(el.currentTime - currentTime) > 1.5) el.currentTime = currentTime;
          if (isPlaying) el.play().catch((error) => console.warn('Media playback was blocked:', error));
          else el.pause();
        } catch (error) { console.warn('Uploaded media sync failed:', error); }
      }
      // Ignore the player events caused by applying this remote command.
      setTimeout(() => { isRemoteSync.current = false; }, 1500);
    });
    return () => {
      socket.off('room-state');
      socket.off('media-updated');
      socket.off('playback-synced');
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.trim().length > 1) {
        try {
          const res = await axios.get(`${SERVER_URL}/api/youtube/suggest`, { params: { q: searchQuery } });
          setSuggestions(res.data || []);
        } catch { setSuggestions([]); }
      } else setSuggestions([]);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const timer = setInterval(() => {
      try {
        if (ytPlayerRef.current?.getCurrentTime) setPlaybackClock(ytPlayerRef.current.getCurrentTime() || 0);
        else if (localMediaRef.current) setPlaybackClock(localMediaRef.current.currentTime || 0);
        else setPlaybackClock(Number(roomState.media?.currentTime) || 0);
      } catch { setPlaybackClock(Number(roomState.media?.currentTime) || 0); }
    }, 250);
    return () => clearInterval(timer);
  }, [roomState.media?.currentTime, roomState.media?.source, roomState.media?.videoId]);

  useEffect(() => {
    const lines = (tanglishData.lyrics || '').split(/\\r?\\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) return;
    let duration = 180;
    try { duration = ytPlayerRef.current?.getDuration?.() || localMediaRef.current?.duration || 180; } catch {}
    const index = Math.min(lines.length - 1, Math.max(0, Math.floor((playbackClock / Math.max(duration, 1)) * lines.length)));
    if (roomState.media?.isPlaying && index !== lastScrolledLyricsLineRef.current && activeLyricsLineRef.current) {
      activeLyricsLineRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      lastScrolledLyricsLineRef.current = index;
    }
  }, [playbackClock, tanglishData.lyrics]);

  const handleCreateRoom = () => {
    const generatedId = Math.random().toString(36).substring(2, 8).toUpperCase();
    setRoomId(generatedId);
    socket.emit('join-room', { roomId: generatedId, userName: userName || 'Host', avatarUrl });
    setStep('source-select');
  };
  const handleJoinRoom = () => {
    const cleanCode = joinInput.trim().toUpperCase();
    if (!cleanCode) return alert('Please enter a valid Room Code!');
    setRoomId(cleanCode);
    socket.emit('join-room', { roomId: cleanCode, userName: userName || 'Friend', avatarUrl });
    setStep('source-select');
  };
  const handleAvatarCreated = (url) => {
    setAvatarUrl(url);
    if (roomId) socket.emit('update-avatar', { roomId, avatarUrl: url });
  };
  const handleSearchYouTube = async (queryOverride) => {
    const q = queryOverride || searchQuery;
    if (!q.trim()) return;
    setSuggestions([]);
    setIsSearching(true);
    try {
      const res = await axios.get(`${SERVER_URL}/api/youtube/search`, { params: { q } });
      setSearchResults(res.data || []);
    } catch { alert('Failed to search YouTube.'); }
    finally { setIsSearching(false); }
  };
  const generateTanglish = async (songTitle, artistName = '') => {
    if (!songTitle) return;
    const requestId = ++tanglishRequestRef.current;
    setLoadingTanglish(true);
    setTanglishData({ title: songTitle, lyrics: '', status: 'generating' });
    try {
      const res = await axios.post(`${SERVER_URL}/api/ai/tanglish`, { title: songTitle, artist: artistName });
      if (requestId === tanglishRequestRef.current) {
        setTanglishData({ title: res.data.title || songTitle, lyrics: res.data.lyrics || '', status: 'ready' });
      }
    } catch (error) {
      if (requestId === tanglishRequestRef.current) {
        const message = error.response?.data?.error || 'AI Tanglish generation is temporarily unavailable.';
        setTanglishData({ title: songTitle, lyrics: message, status: 'error' });
      }
    } finally {
      if (requestId === tanglishRequestRef.current) setLoadingTanglish(false);
    }
  };
  const fetchLyrics = async (songTitle, artistName = '') => {
    setLoadingLyrics(true);
    try {
      const res = await axios.get(`${SERVER_URL}/api/lyrics`, { params: { title: songTitle, artist: artistName } });
      setLyricsData(res.data);
    } catch {
      setLyricsData({ title: songTitle, artist: '', lyrics: 'Unable to load lyrics right now.' });
    } finally { setLoadingLyrics(false); }
  };
  const handleSelectYouTubeSong = (video) => {
    const media = { source: 'youtube', videoId: video.id, fileUrl: null, title: video.title, artist: video.author || '', isPlaying: true, currentTime: 0, mode: 'video' };
    setRoomState((prev) => ({ ...prev, media }));
    socket.emit('select-media', { roomId, media });
    fetchLyrics(video.title, video.author || '');
    generateTanglish(video.title, video.author || '');
    setStep('concert');
  };
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('media', file);
    try {
      const res = await axios.post(`${SERVER_URL}/api/upload`, formData);
      const isVideo = res.data.mimetype.startsWith('video/');
      const media = { source: 'upload', videoId: null, fileUrl: `${SERVER_URL}${res.data.url}`, title: res.data.title, isPlaying: true, currentTime: 0, mode: isVideo ? 'video' : 'audio' };
      setRoomState((prev) => ({ ...prev, media }));
      socket.emit('select-media', { roomId, media });
      fetchLyrics(res.data.title);
      generateTanglish(res.data.title);
      setStep('concert');
    } catch { alert('File upload failed.'); }
  };
  const broadcastPlayback = (isPlaying, currentTime, mode = roomState.media?.mode) => {
    if (isRemoteSync.current) return;
    const safeTime = Number.isFinite(currentTime) ? currentTime : 0;
    // Apply the command on the controller too; the server relays it to everyone else.
    isRemoteSync.current = true;
    setRoomState((prev) => ({ ...prev, media: { ...prev.media, isPlaying, currentTime: safeTime, mode } }));
    if (ytPlayerRef.current) {
      try {
        if (Math.abs(ytPlayerRef.current.getCurrentTime() - safeTime) > 1.5) ytPlayerRef.current.seekTo(safeTime, true);
        if (isPlaying) ytPlayerRef.current.playVideo(); else ytPlayerRef.current.pauseVideo();
      } catch (error) { console.warn('Could not control YouTube playback:', error); }
    }
    if (localMediaRef.current) {
      const el = localMediaRef.current;
      try {
        if (Math.abs(el.currentTime - safeTime) > 1.5) el.currentTime = safeTime;
        if (isPlaying) el.play().catch((error) => console.warn('Browser blocked playback:', error));
        else el.pause();
      } catch (error) { console.warn('Could not control uploaded media:', error); }
    }
    socket.emit('playback-control', { roomId, isPlaying, currentTime: safeTime, mode });
    setTimeout(() => { isRemoteSync.current = false; }, 1500);
  };
  const copyRoomCode = async () => {
    try { await navigator.clipboard.writeText(roomId); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { alert(`Room code: ${roomId}`); }
  };

  if (step === 'lobby') return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-slate-900/90 border border-indigo-500/30 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold"><Sparkles className="w-4 h-4" /> AI 3D Concert Experience</div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">Virtual AI Concert Room</h1>
          <p className="text-slate-400 text-sm">Create your Bitmoji-style 3D avatar, host or join a room, and dance together in real time.</p>
        </div>
        <div className="space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">Your Stage Name</label>
          <input type="text" placeholder="Enter your name..." value={userName} onChange={(e) => setUserName(e.target.value)} className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:outline-none" />
          <button onClick={() => setShowAvatarModal(true)} className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:opacity-95 font-semibold flex items-center justify-center gap-2 transition shadow-lg"><UserPlus className="w-5 h-5" />{avatarUrl ? 'Customize 3D Avatar Again ✓' : 'Create 3D Bitmoji Avatar (Ready Player Me)'}</button>
        </div>
        <div className="border-t border-slate-800 pt-5 space-y-4">
          <button onClick={handleCreateRoom} className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold text-white shadow-lg transition">+ Create New Concert Room (Host)</button>
          <div className="flex gap-2">
            <input type="text" placeholder="Enter Room Code (e.g. A9X2K1)" value={joinInput} onChange={(e) => setJoinInput(e.target.value)} className="flex-1 px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 uppercase focus:border-indigo-500 focus:outline-none" />
            <button onClick={handleJoinRoom} className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold transition">Join Room</button>
          </div>
        </div>
        {showAvatarModal && <AvatarCreatorModal onClose={() => setShowAvatarModal(false)} onAvatarCreated={handleAvatarCreated} />}
      </div>
    </div>
  );

  const { users = [], media = {} } = roomState;
  if (step === 'source-select') return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-5">
      <div className="w-full max-w-2xl bg-slate-900 border border-indigo-500/30 rounded-3xl p-8 space-y-6">
        <button onClick={() => setStep('lobby')} className="text-sm text-slate-400 hover:text-white">← Back to lobby</button>
        <div className="text-center"><Music className="w-12 h-12 mx-auto text-indigo-400" /><h2 className="text-3xl font-bold mt-3">Choose Your Music</h2><p className="text-slate-400 mt-2">Room <span className="font-mono text-indigo-300">{roomId}</span></p></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <button onClick={() => { setSelectedSource('youtube'); setStep('concert'); }} className="p-6 rounded-2xl bg-rose-600/20 border border-rose-500/40 hover:bg-rose-600/30 text-left"><Youtube className="w-8 h-8 text-rose-400" /><h3 className="font-bold mt-3">Search YouTube</h3><p className="text-sm text-slate-400 mt-1">Find songs and play them together.</p></button>
          <button onClick={() => { setSelectedSource('upload'); setStep('concert'); }} className="p-6 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 text-left"><Upload className="w-8 h-8 text-indigo-400" /><h3 className="font-bold mt-3">Upload Own Music</h3><p className="text-sm text-slate-400 mt-1">Play an audio or video file.</p></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="px-4 py-3 border-b border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><div className="p-2 rounded-xl bg-indigo-600"><Music className="w-5 h-5" /></div><div><h1 className="font-extrabold">Virtual AI Concert Room</h1><p className="text-xs text-slate-400">Room: <span className="font-mono text-indigo-300">{roomId}</span></p></div></div>
        <div className="flex items-center gap-2"><span className="text-xs text-slate-400 flex items-center gap-1"><Users className="w-4 h-4" />{users.length} online</span><button onClick={copyRoomCode} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-xs font-semibold flex items-center gap-1">{copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}{copied ? 'Copied' : 'Copy code'}</button><button onClick={() => setStep('source-select')} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold">Switch Source</button><button onClick={() => setStep('lobby')} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-semibold">Leave room</button></div>
      </header>
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4">
        <aside className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-4 min-h-[300px]">
          <div className="flex gap-2">
            <button onClick={() => setSelectedSource('youtube')} className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${selectedSource === 'youtube' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'}`}><Youtube className="w-4 h-4" /> YouTube</button>
            <label className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-indigo-600 text-slate-200 cursor-pointer"><Upload className="w-4 h-4" /> Own Music<input type="file" accept="audio/*,video/*" onChange={handleFileUpload} className="hidden" /></label>
          </div>
          {selectedSource === 'youtube' && <>
            <div className="relative"><div className="flex gap-1.5"><input type="text" placeholder="Search song on YouTube..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearchYouTube()} className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm" /><button onClick={() => handleSearchYouTube()} className="px-3 py-2 rounded-xl bg-indigo-600"><Search className="w-4 h-4" /></button></div>
              {suggestions.length > 0 && <div className="absolute left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-20 overflow-hidden">{suggestions.slice(0, 6).map((item, i) => <button key={i} onClick={() => { setSearchQuery(item); handleSearchYouTube(item); }} className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-600/40 flex items-center gap-2 border-b border-slate-700/50"><Search className="w-3 h-3 text-slate-400" /><span>{item}</span></button>)}</div>}
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">{isSearching && <p className="text-xs text-slate-400 text-center py-4">Searching...</p>}{searchResults.map((video) => <button key={video.id} onClick={() => handleSelectYouTubeSong(video)} className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-slate-800/60 hover:bg-indigo-600/30 border border-slate-800 text-left"><img src={video.thumbnail} alt={video.title} className="w-16 h-11 object-cover rounded-lg flex-shrink-0" /><div className="min-w-0 flex-1"><p className="text-xs font-semibold line-clamp-2">{video.title}</p><p className="text-[11px] text-slate-400 mt-0.5">{video.duration}</p></div></button>)}</div>
          </>}
        </aside>
        <main className="lg:col-span-6 flex flex-col gap-4 min-h-[500px]">
          <div className="flex-1 min-h-[320px]"><ConcertStage3D users={users} isPlaying={!!media?.isPlaying} /></div>
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="text-xs text-indigo-400 font-semibold">NOW PLAYING (SYNCED)</p><h3 className="font-bold text-sm truncate">{media?.title || 'No song selected'}</h3></div><div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl"><button onClick={() => broadcastPlayback(media?.isPlaying, media?.currentTime || 0, 'video')} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${media?.mode !== 'audio' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}><Video className="inline w-3.5 h-3.5" /> Video</button><button onClick={() => broadcastPlayback(media?.isPlaying, media?.currentTime || 0, 'audio')} className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${media?.mode === 'audio' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}><Headphones className="inline w-3.5 h-3.5" /> Audio</button></div></div>
            {media?.source === 'youtube' && media?.videoId && <div className={media?.mode === 'audio' ? 'h-0 overflow-hidden' : 'rounded-xl overflow-hidden w-full min-h-[320px] md:min-h-[440px] xl:min-h-[520px]'}><YouTube videoId={media.videoId} opts={{ width: '100%', height: '480', playerVars: { autoplay: 1, controls: 1, rel: 0 } }} onReady={(e) => { ytPlayerRef.current = e.target; const current = roomState.media || {}; if (current.source === 'youtube' && current.videoId === media.videoId) { isRemoteSync.current = true; if (current.isPlaying) e.target.playVideo(); else e.target.pauseVideo(); if (Number.isFinite(current.currentTime) && current.currentTime > 1) e.target.seekTo(current.currentTime, true); setTimeout(() => { isRemoteSync.current = false; }, 1500); } }} onPlay={(e) => { if (!isRemoteSync.current) broadcastPlayback(true, e.target.getCurrentTime()); }} onPause={(e) => { if (!isRemoteSync.current) broadcastPlayback(false, e.target.getCurrentTime()); }} /></div>}
            {media?.source === 'upload' && media?.fileUrl && <video ref={localMediaRef} src={media.fileUrl} controls autoPlay className={`w-full rounded-xl bg-black ${media?.mode === 'audio' ? 'h-12' : 'h-48'}`} onLoadedMetadata={(e) => { const current = roomState.media || {}; if (current.source === 'upload') { isRemoteSync.current = true; e.target.currentTime = Number.isFinite(current.currentTime) ? current.currentTime : 0; if (current.isPlaying) e.target.play().catch(() => {}); else e.target.pause(); setTimeout(() => { isRemoteSync.current = false; }, 1500); } }} onPlay={(e) => { if (!isRemoteSync.current) broadcastPlayback(true, e.target.currentTime); }} onPause={(e) => { if (!isRemoteSync.current) broadcastPlayback(false, e.target.currentTime); }} />}
            {media?.source && <div className="flex items-center justify-center gap-3 pt-1"><button onClick={() => { const current = ytPlayerRef.current?.getCurrentTime?.() || localMediaRef.current?.currentTime || 0; broadcastPlayback(!media.isPlaying, current); }} className="px-5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500 font-bold text-xs flex items-center gap-2">{media.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}{media.isPlaying ? 'Pause for Everyone' : 'Play for Everyone'}</button></div>}
          </section>
        </main>
        <aside className="lg:col-span-3 flex flex-col gap-4 min-h-[300px]"><section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col min-h-[220px]"><div className="flex items-center gap-2 pb-3 border-b border-slate-800"><FileText className="w-5 h-5 text-pink-400" /><div><h3 className="font-bold text-sm">Auto Lyrics</h3><p className="text-[11px] text-slate-400 truncate max-w-[200px]">{lyricsData.title}</p></div></div><div className="flex-1 overflow-y-auto pt-3 pr-1 text-sm leading-relaxed text-slate-200 whitespace-pre-line">{loadingLyrics ? <p className="text-slate-400 text-xs animate-pulse">Fetching lyrics automatically...</p> : lyricsData.unavailable ? (tanglishData.status === "ready" ? <>{tanglishData.lyrics}<p className="text-xs text-indigo-300 pt-3">Original AI-generated Tanglish is shown because catalog lyrics were unavailable.</p></> : loadingTanglish ? <p className="text-slate-400 text-xs animate-pulse">Original Tanglish lyrics are being generated automatically...</p> : tanglishData.status === "error" ? <p className="text-amber-300 text-xs">{tanglishData.lyrics}</p> : lyricsData.lyrics) : lyricsData.lyrics}</div></section><section className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-4 flex flex-col min-h-[260px]"><div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800"><div className="flex items-center gap-2"><Sparkles className="w-5 h-5 text-indigo-300" /><div><h3 className="font-bold text-sm">AI Tanglish Lyrics</h3><p className="text-[11px] text-slate-400">Original AI-created Tamil-in-English lines</p></div></div><button onClick={() => generateTanglish(media?.title || lyricsData.title, media?.artist || "")} disabled={!media?.title || loadingTanglish} className="px-2.5 py-1.5 rounded-lg bg-indigo-600 disabled:opacity-50 text-[11px] font-semibold">{loadingTanglish ? "Creating..." : "Regenerate"}</button></div><div className="flex-1 overflow-y-auto pt-3 pr-1 text-sm leading-relaxed text-slate-200" onScroll={() => {}}>{loadingTanglish ? <p className="text-slate-400 text-xs animate-pulse">Creating full-length original Tanglish lyrics...</p> : tanglishData.lyrics ? (() => { const lines = tanglishData.lyrics.split(/\\r?\\n/).map((line) => line.trim()).filter(Boolean); const duration = ytPlayerRef.current?.getDuration?.() || localMediaRef.current?.duration || 180; const activeIndex = Math.min(lines.length - 1, Math.max(0, Math.floor((playbackClock / Math.max(duration, 1)) * lines.length))); return <div className="space-y-2">{lines.map((line, index) => <div key={index} ref={index === activeIndex ? activeLyricsLineRef : null} className={`rounded-lg px-3 py-2 transition-all duration-200 ${media?.isPlaying && index === activeIndex ? 'bg-indigo-500/25 border border-indigo-400 text-white font-bold scale-[1.01]' : 'border border-transparent text-slate-300'}`}>{line}</div>)}</div>; })() : <p className="text-slate-400 text-xs">Play a song to automatically create full-length original Tanglish lyrics.</p>}</div><p className="text-[10px] text-slate-500 pt-2">Original AI-written Tanglish. Highlight timing is estimated across the track, not word-for-word vocal alignment.</p></section></aside>
      </div>
      {showAvatarModal && <AvatarCreatorModal onClose={() => setShowAvatarModal(false)} onAvatarCreated={handleAvatarCreated} />}
    </div>
  );
}
