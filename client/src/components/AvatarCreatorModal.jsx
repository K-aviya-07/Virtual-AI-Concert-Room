import React, { useState } from 'react';
import { X, Check, UserRound } from 'lucide-react';

const skinTones = ['#f8d7bd', '#e9b58f', '#c9875b', '#8d573c', '#593727'];
const outfitColors = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ef4444', '#f8fafc'];
const hairColors = ['#1f2937', '#5b3825', '#a16207', '#d6b36a', '#e5e7eb', '#7c3aed'];

export default function AvatarCreatorModal({ onClose, onAvatarCreated }) {
  const [skinColor, setSkinColor] = useState(skinTones[1]);
  const [outfitColor, setOutfitColor] = useState(outfitColors[0]);
  const [hairColor, setHairColor] = useState(hairColors[0]);
  const [hairStyle, setHairStyle] = useState('short');

  const createAvatar = () => {
    const avatar = { kind: 'local-avatar', skinColor, outfitColor, hairColor, hairStyle };
    onAvatarCreated('local-avatar:' + JSON.stringify(avatar));
    onClose();
  };

  const swatches = (label, colors, value, setter) => (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {colors.map((color) => (
          <button key={color} type="button" aria-label={label + ' ' + color} onClick={() => setter(color)}
            className={`w-8 h-8 rounded-full border-2 transition ${value === color ? 'border-white scale-110 ring-2 ring-indigo-400' : 'border-slate-600'}`}
            style={{ backgroundColor: color }} />
        ))}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 bg-slate-800 border-b border-slate-700 sticky top-0 z-10">
          <div><h2 className="text-lg font-bold text-indigo-300">Create Your 3D Concert Avatar</h2><p className="text-xs text-slate-400">Customize your look, then join the stage.</p></div>
          <button onClick={onClose} aria-label="Close avatar creator" className="p-2 rounded-lg bg-slate-700 hover:bg-rose-600 transition"><X className="w-5 h-5" /></button>
        </div>
        <div className="grid md:grid-cols-[220px_minmax(0,1fr)] gap-5 p-5">
          <div className="rounded-2xl bg-gradient-to-b from-indigo-950 to-slate-950 border border-indigo-500/30 w-[220px] h-[220px] min-h-0 mx-auto flex flex-col items-center justify-center">
            <div className="relative flex flex-col items-center">
              <div className="w-20 h-20 rounded-full relative shadow-xl" style={{ backgroundColor: skinColor }}>
                <div className="absolute -top-1 left-2 right-2 h-8 rounded-t-full" style={{ backgroundColor: hairColor, borderRadius: hairStyle === 'curly' ? '50%' : '48% 48% 12% 12%' }} />
                {hairStyle === 'long' && <><div className="absolute -left-1 top-5 w-5 h-16 rounded-full" style={{ backgroundColor: hairColor }} /><div className="absolute -right-1 top-5 w-5 h-16 rounded-full" style={{ backgroundColor: hairColor }} /></>}
                <div className="absolute top-11 left-6 w-2 h-2 rounded-full bg-slate-900" /><div className="absolute top-11 right-6 w-2 h-2 rounded-full bg-slate-900" />
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-5 h-2 border-b-2 border-slate-800 rounded-full" />
              </div>
              <div className="w-24 h-24 -mt-1 rounded-t-[2.5rem] rounded-b-xl" style={{ backgroundColor: outfitColor }} />
              <div className="flex gap-3 -mt-1"><div className="w-6 h-11 rounded-b-xl bg-slate-700" /><div className="w-7 h-14 rounded-b-xl bg-slate-700" /></div>
            </div>
            <p className="mt-4 text-sm font-semibold text-indigo-200 flex items-center gap-2"><UserRound className="w-4 h-4" /> Avatar preview</p>
          </div>
          <div className="space-y-4">
            {swatches('Skin tone', skinTones, skinColor, setSkinColor)}
            {swatches('Outfit color', outfitColors, outfitColor, setOutfitColor)}
            {swatches('Hair color', hairColors, hairColor, setHairColor)}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Hair style</p>
              <div className="grid grid-cols-3 gap-2">
                {['short', 'long', 'curly'].map((style) => <button key={style} onClick={() => setHairStyle(style)}
                  className={`py-2 rounded-lg border text-sm capitalize ${hairStyle === style ? 'bg-indigo-600 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>{style}</button>)}
              </div>
            </div>
            <button onClick={createAvatar} className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-pink-600 hover:opacity-95 font-bold flex items-center justify-center gap-2">
              <Check className="w-5 h-5" /> Use This Avatar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
