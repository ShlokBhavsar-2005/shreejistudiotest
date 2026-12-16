import { useEffect, useRef } from 'react';
import { CARD_ASPECT } from '../lib/frame.js';
import { PHOTO_BASE } from './AdminContext.js';
import { autoFocus } from './processing/autoFrame.js';

const SAMPLE_SIZE = 200;

/** The best part of a library photo for a gallery card, as a focus point. */
export async function findFocus(photo) {
  // The query keeps this apart from copies cached without permission to read their pixels.
  const response = await fetch(`${PHOTO_BASE}/${photo.id}/${photo.widths[0]}.webp?frame`);
  if (!response.ok) throw new Error('The photo could not be read');
  const bitmap = await createImageBitmap(await response.blob());
  const scale = SAMPLE_SIZE / Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return autoFocus(context.getImageData(0, 0, canvas.width, canvas.height), CARD_ASPECT);
}

/** Frames circular gallery photos that have no framing yet (just added, or added before this existed). */
export function useAutoFrames({ content, update }, notify) {
  const tried = useRef(new Set());
  useEffect(() => {
    const todo = (content?.featured ?? []).filter((f) => !f.focus && content.photos[f.photo] && !tried.current.has(f.photo));
    if (!todo.length) return;
    todo.forEach((f) => tried.current.add(f.photo));
    (async () => {
      const found = new Map();
      for (const { photo } of todo) {
        // Unreadable photos simply stay centred.
        const focus = await findFocus(content.photos[photo]).catch(() => null);
        if (focus) found.set(photo, focus);
      }
      if (!found.size) return;
      update((c) =>
        c.featured.forEach((f) => {
          if (!f.focus && found.has(f.photo)) Object.assign(f, { focus: found.get(f.photo), zoom: 1 });
        }),
      );
      // Uploads finish one by one; a message for each would be noise.
      if (found.size > 1) notify(`${found.size} circular gallery photos framed automatically — tap a photo to adjust, then publish`);
    })();
  }, [content, update, notify]);
}
