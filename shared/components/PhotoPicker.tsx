import React from 'react';
import { readPhoto } from '../photo';
import { useToast } from '../store';
import { Icon } from './ui';

// Two big buttons: open the camera, or pick a photo already on the phone.
export function PhotoPicker({ value, onChange, hi }: { value: string | null; onChange: (p: string | null) => void; hi?: boolean }) {
  const toast = useToast();
  async function read(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = ''; // so the same file can be chosen again
    if (!f) return;
    const p = await readPhoto(f);
    if (p) onChange(p);
    else toast(hi ? 'फोटो पढ़ी नहीं जा सकी। दूसरी फोटो चुनें।' : 'Could not read that photo. Try another one.');
  }

  if (value) return (
    <div className="shot">
      <img src={value} alt={hi ? 'चुनी हुई फोटो' : 'Chosen photo'} />
      <button type="button" className="btn sm ghost" onClick={() => onChange(null)}>{hi ? 'हटाएँ' : 'Remove'}</button>
    </div>
  );
  return (
    <div className="shotbtns">
      <label><input type="file" accept="image/*" capture="environment" onChange={read} /><Icon name="cam" />{hi ? 'फोटो खींचें' : 'Take photo'}</label>
      <label><input type="file" accept="image/*" onChange={read} /><Icon name="image" />{hi ? 'गैलरी से' : 'From gallery'}</label>
    </div>
  );
}
