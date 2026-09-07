import React from 'react';

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
    <circle cx="12" cy="13" r="4"/>
  </svg>
);

export default function ImgPlaceholder({ label, style }) {
  return (
    <div className="img-placeholder" style={style}>
      <div className="img-placeholder-inner">
        <div className="ph-icon"><CameraIcon /></div>
        {label && <p>{label}</p>}
      </div>
    </div>
  );
}
