import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function AvatarCreatorModal({ onClose, onAvatarCreated }) {
  const subdomain = 'demo';

  useEffect(() => {
    const handleMessage = (event) => {
      let json;
      try { json = typeof event.data === 'string' ? JSON.parse(event.data) : event.data; }
      catch { return; }
      if (json?.source !== 'readyplayerme') return;
      if (json.eventName === 'v1.frame.ready') {
        event.source.postMessage(JSON.stringify({ target: 'readyplayerme', type: 'subscribe', eventName: 'v1.**' }), '*');
      }
      if (json.eventName === 'v1.avatar.exported') {
        onAvatarCreated(json.data.url);
        onClose();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAvatarCreated, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3 bg-slate-800 border-b border-slate-700">
          <h2 className="text-lg font-bold text-indigo-300">Create Your 3D Bitmoji Avatar (Ready Player Me)</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-700 hover:bg-rose-600 transition"><X className="w-5 h-5" /></button>
        </div>
        <iframe title="Ready Player Me Avatar Creator" src={`https://${subdomain}.readyplayer.me/avatar?frameApi`} allow="camera *; microphone *" className="w-full flex-1 border-0" />
      </div>
    </div>
  );
}
