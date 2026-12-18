// Keeps the conversation in this browser only (localStorage). Photos are shrunk before they are kept.
import { VERSION } from './chat.js';

const KEY = 'altb.thread';

export function load() {
  try {
    const st = JSON.parse(localStorage.getItem(KEY));
    return st && st.v === VERSION ? st : null;
  } catch {
    return null;
  }
}

export function save(st) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    // Storage full (photos): keep the thread without the oldest photos.
    try {
      const lean = JSON.parse(JSON.stringify(st));
      for (const m of lean.thread) if (m.kind === 'photo') m.src = '';
      localStorage.setItem(KEY, JSON.stringify(lean));
    } catch { /* keep going in memory */ }
  }
}

export function clear() {
  localStorage.removeItem(KEY);
}

// A photo file → a JPEG data URL no wider or taller than `max` pixels.
export function shrink(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}
