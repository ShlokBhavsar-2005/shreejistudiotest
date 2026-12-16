import { useEffect, useRef, useState } from 'react';
import { MAX_ZOOM } from '../../lib/frame.js';
import { PHOTO_BASE } from '../AdminContext.js';
import { findFocus } from '../useAutoFrames.js';

const FRAME_HEIGHT = 324;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Drag and zoom a photo behind a fixed frame, exactly as the site will crop it.
 * The parts left out stay faintly visible around the frame.
 *
 * @param photo   library entry
 * @param aspect  the frame's width / height
 * @param value   { focus, zoom }
 */
export default function FrameEditor({ photo, aspect, value, onSave, onClose }) {
  const dialogRef = useRef(null);
  const dragRef = useRef(null);
  const [focus, setFocus] = useState(value.focus ?? [50, 50]);
  const [zoom, setZoom] = useState(value.zoom ?? 1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const frame = { width: FRAME_HEIGHT * aspect, height: FRAME_HEIGHT };
  const cover = Math.max(frame.width / photo.width, frame.height / photo.height) * zoom;
  const size = { width: photo.width * cover, height: photo.height * cover };
  const spare = [size.width - frame.width, size.height - frame.height];

  const moveBy = (dx, dy, from = focus) =>
    setFocus([dx, dy].map((d, i) => (spare[i] > 0.5 ? Math.round(clamp(from[i] - (d / spare[i]) * 100, 0, 100) * 10) / 10 : from[i])));

  const auto = async () => {
    setBusy(true);
    try {
      setFocus(await findFocus(photo));
      setZoom(1);
    } catch {
      setFocus([50, 50]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="adm-dialog adm-frame-dialog" onClose={onClose} aria-label="Adjust photo">
      <header className="adm-dialog-head">
        <h2>Adjust photo</h2>
        <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </header>
      <div
        className="adm-frame-stage"
        role="application"
        tabIndex={0}
        aria-label="Photo position. Drag, or use the arrow keys."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, focus };
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current;
          if (drag?.id === e.pointerId) moveBy(e.clientX - drag.x, e.clientY - drag.y, drag.focus);
        }}
        onPointerUp={() => (dragRef.current = null)}
        onPointerCancel={() => (dragRef.current = null)}
        onKeyDown={(e) => {
          const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
          if (!step) return;
          e.preventDefault();
          moveBy(...step);
        }}
      >
        <div className="adm-frame" style={frame}>
          <img
            src={`${PHOTO_BASE}/${photo.id}/${photo.widths.find((w) => w >= 960) ?? photo.widths.at(-1)}.webp`}
            alt=""
            draggable={false}
            style={{ ...size, left: -spare[0] * (focus[0] / 100), top: -spare[1] * (focus[1] / 100) }}
          />
          <span className="adm-frame-mask" aria-hidden="true" />
        </div>
      </div>
      <div className="adm-frame-tools">
        <p>Drag the photo to choose what shows in the card.</p>
        <label className="adm-frame-zoom">
          <span>Zoom</span>
          <input type="range" min={1} max={MAX_ZOOM} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
      </div>
      <footer className="adm-dialog-foot">
        <button type="button" className="adm-btn" disabled={busy} onClick={auto}>
          Auto
        </button>
        <button
          type="button"
          className="adm-btn adm-btn--primary"
          onClick={() => {
            onSave({ focus, zoom });
            onClose();
          }}
        >
          Done
        </button>
      </footer>
    </dialog>
  );
}
