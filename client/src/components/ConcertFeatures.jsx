import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Send, Heart, Flame, PartyPopper, Hand, Lightbulb, CalendarDays, Trophy, ThumbsUp, Sparkles } from 'lucide-react';

const reactions = ['❤️', '🔥', '👏', '🎉', '😍', '🤘'];
const venues = [
  { id: 'festival', label: 'Festival', colors: 'from-fuchsia-600/20 to-indigo-600/20' },
  { id: 'stadium', label: 'Stadium', colors: 'from-blue-600/20 to-cyan-600/20' },
  { id: 'beach', label: 'Beach', colors: 'from-amber-500/20 to-orange-600/20' },
  { id: 'rooftop', label: 'Rooftop', colors: 'from-violet-600/20 to-pink-600/20' },
  { id: 'club', label: 'Neon club', colors: 'from-emerald-600/20 to-cyan-600/20' }
];

export default function ConcertFeatures({ roomId, roomState, onCinematicToggle, cinematic }) {
  const features = roomState?.features || {};
  const chat = features.chat || [];
  const requests = features.requests || [];
  const activeReactions = features.reactions || [];
  const event = features.event || null;
  const [message, setMessage] = useState('');
  const [requestTitle, setRequestTitle] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [chatOpen, setChatOpen] = useState(true);
  const [profile, setProfile] = useState({ concerts: 0, reactions: 0, requests: 0 });
  const [profileReady, setProfileReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('vai-concert-fan-profile') || '{}');
      setProfile({ concerts: Number(saved.concerts) || 0, reactions: Number(saved.reactions) || 0, requests: Number(saved.requests) || 0 });
      const seen = JSON.parse(sessionStorage.getItem('vai-seen-rooms') || '[]');
      if (!seen.includes(roomId)) {
        const next = { ...saved, concerts: (Number(saved.concerts) || 0) + 1 };
        localStorage.setItem('vai-concert-fan-profile', JSON.stringify(next));
        sessionStorage.setItem('vai-seen-rooms', JSON.stringify([...seen, roomId]));
        setProfile((p) => ({ ...p, concerts: next.concerts }));
      }
    } catch { /* Storage may be unavailable; the concert still works. */ }
    setProfileReady(true);
  }, [roomId]);

  const sendAction = (action, payload = {}) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('vai-room-action', { detail: { roomId, action, ...payload } }));
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    const text = message.trim().slice(0, 240);
    if (!text) return;
    sendAction('chat', { text });
    setMessage('');
  };

  const requestSong = (e) => {
    e.preventDefault();
    const title = requestTitle.trim().slice(0, 100);
    if (!title) return;
    sendAction('request', { title });
    setRequestTitle('');
    try {
      const next = { ...profile, requests: profile.requests + 1 };
      setProfile(next);
      localStorage.setItem('vai-concert-fan-profile', JSON.stringify(next));
    } catch { /* Optional profile persistence. */ }
  };

  const scheduleEvent = (e) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate || new Date(eventDate).getTime() <= Date.now()) return;
    sendAction('schedule', { title: eventTitle.trim().slice(0, 80), date: new Date(eventDate).toISOString() });
    setEventTitle('');
    setEventDate('');
  };

  const waveLightStick = (color) => {
    sendAction('lightstick', { color });
    try {
      const next = { ...profile, reactions: profile.reactions + 1 };
      setProfile(next);
      localStorage.setItem('vai-concert-fan-profile', JSON.stringify(next));
    } catch { /* Optional profile persistence. */ }
  };

  const eventDateLabel = event?.date ? new Date(event.date).toLocaleString() : '';
  const sortedRequests = useMemo(() => [...requests].sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0)), [requests]);

  return (
    <section className="concert-panel rounded-3xl p-4 md:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div><p className="eyebrow">INTERACTIVE CONCERT</p><h3 className="font-extrabold text-lg mt-1">Join the experience</h3></div>
        <button onClick={onCinematicToggle} className="px-3 py-2 rounded-xl bg-fuchsia-600/20 border border-fuchsia-400/30 text-xs font-bold">{cinematic ? 'Exit cinema' : 'Cinema mode'}</button>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Live reactions</p>
        <div className="flex flex-wrap gap-2">
          {reactions.map((emoji) => <button key={emoji} onClick={() => sendAction('reaction', { emoji })} className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 hover:bg-fuchsia-500/20 text-xl" aria-label={'Send ' + emoji + ' reaction'}>{emoji}</button>)}
        </div>
        <div className="flex flex-wrap gap-2 min-h-7">
          {activeReactions.slice(-8).map((item) => <span key={item.id} className="px-2 py-1 rounded-full bg-fuchsia-500/15 text-xs">{item.emoji} <span className="text-slate-300">{item.name}</span></span>)}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Choose concert environment</p>
        <div className="grid grid-cols-2 gap-2">
          {venues.map((venue) => <button key={venue.id} onClick={() => sendAction('environment', { environment: venue.id })} className={'rounded-xl border px-3 py-2 text-xs font-bold bg-gradient-to-br ' + venue.colors + ' ' + ((features.environment || 'festival') === venue.id ? 'border-fuchsia-300 text-white' : 'border-white/10 text-slate-300')}>{venue.label}</button>)}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Wave a virtual light stick</p>
        <div className="flex gap-2">
          {['#22d3ee', '#f472b6', '#a3e635', '#facc15'].map((color) => <button key={color} onClick={() => waveLightStick(color)} className="h-9 flex-1 rounded-xl border border-white/15" style={{ background: color, boxShadow: '0 0 18px ' + color }} aria-label={'Wave light stick ' + color} />)}
        </div>
        <p className="text-[11px] text-slate-500">{(features.lightSticks || []).length} light-stick waves shared with the crowd</p>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between"><p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Song requests & voting</p><span className="text-[10px] text-slate-500">Top votes play first</span></div>
        <form onSubmit={requestSong} className="flex gap-2"><input value={requestTitle} onChange={(e) => setRequestTitle(e.target.value)} maxLength={100} placeholder="Request a song..." className="min-w-0 flex-1 rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-xs outline-none focus:border-fuchsia-400" /><button className="px-3 rounded-xl bg-indigo-600 text-xs font-bold">Request</button></form>
        <div className="space-y-2 max-h-36 overflow-y-auto">
          {sortedRequests.length ? sortedRequests.map((item) => <div key={item.id} className="flex items-center gap-2 rounded-xl bg-white/[0.04] p-2"><div className="min-w-0 flex-1"><p className="text-xs font-semibold truncate">{item.title}</p><p className="text-[10px] text-slate-500">by {item.name}</p></div><button onClick={() => sendAction('vote', { requestId: item.id })} className="flex items-center gap-1 rounded-lg bg-indigo-500/20 px-2 py-1 text-xs"><ThumbsUp className="w-3 h-3" />{item.votes?.length || 0}</button></div>) : <p className="text-xs text-slate-500">No requests yet. Be the first!</p>}
        </div>
      </div>

      <div className="space-y-2">
        <button onClick={() => setChatOpen((v) => !v)} className="flex w-full items-center justify-between text-xs text-slate-300 font-bold uppercase tracking-wider"><span className="flex items-center gap-2"><MessageCircle className="w-4 h-4 text-cyan-300" /> Live chat ({chat.length})</span><span>{chatOpen ? '−' : '+'}</span></button>
        {chatOpen && <><div className="max-h-40 overflow-y-auto space-y-2 rounded-xl bg-slate-950/35 p-2">{chat.length ? chat.slice(-30).map((item) => <p key={item.id} className="text-xs break-words"><span className="font-bold text-fuchsia-200">{item.name}: </span><span className="text-slate-300">{item.text}</span></p>) : <p className="text-xs text-slate-500">Say hello to the crowd.</p>}</div><form onSubmit={sendMessage} className="flex gap-2"><input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={240} placeholder="Send a message..." className="min-w-0 flex-1 rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-xs outline-none focus:border-cyan-400" /><button className="px-3 rounded-xl bg-cyan-600 text-xs font-bold" aria-label="Send chat message"><Send className="w-4 h-4" /></button></form></>}
      </div>

      <div className="space-y-2 border-t border-white/10 pt-3">
        <p className="flex items-center gap-2 text-xs text-slate-400 font-bold uppercase tracking-wider"><CalendarDays className="w-4 h-4" /> Schedule a concert</p>
        {event ? <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/20 p-3"><p className="text-sm font-bold">{event.title}</p><p className="text-xs text-slate-400 mt-1">{eventDateLabel}</p></div> : <form onSubmit={scheduleEvent} className="space-y-2"><input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} maxLength={80} placeholder="Concert event name" className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-xs" /><input type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-xs text-slate-300" /><button className="w-full rounded-xl bg-fuchsia-600/80 py-2 text-xs font-bold">Create event</button></form>}
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 to-fuchsia-500/10 border border-white/10 p-3">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200"><Trophy className="w-4 h-4" /> Fan profile & achievements</p>
        <div className="grid grid-cols-3 gap-2 mt-3 text-center"><div><p className="text-lg font-black">{profile.concerts}</p><p className="text-[9px] text-slate-400">Concerts</p></div><div><p className="text-lg font-black">{profile.reactions}</p><p className="text-[9px] text-slate-400">Reactions</p></div><div><p className="text-lg font-black">{profile.requests}</p><p className="text-[9px] text-slate-400">Requests</p></div></div>
        <p className="text-[10px] text-amber-100/70 mt-2">{profile.concerts >= 5 ? '🏆 Concert regular' : profile.concerts >= 2 ? '✨ Returning fan' : '🌟 New fan'}{profileReady ? ' · Saved on this device' : ''}</p>
      </div>
    </section>
  );
}
