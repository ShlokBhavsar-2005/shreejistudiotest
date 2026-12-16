import { useState } from 'react';
import { frameStyle } from '../../lib/frame.js';
import { resolvePhoto } from '../../lib/photos.js';
import { CameraIcon } from '../Icons.jsx';
import './Photo.css';

const cx = (...classes) => classes.filter(Boolean).join(' ');

/**
 * Responsive photo for both local (build-optimized) and placeholder images.
 *
 * - Serves AVIF/WebP at the right width via srcset + `sizes`.
 * - Reserves its aspect ratio up front, so nothing shifts as images load.
 * - Shows a blurred preview / dominant colour, then fades the image in.
 * - Lazy by default; pass `priority` for above-the-fold (LCP) images.
 * - `fill` covers a positioned parent instead of sizing itself.
 */
export default function Photo({
  photo,
  sizes = '100vw',
  priority = false,
  loading = priority ? 'eager' : 'lazy',
  fill = false,
  fit = 'cover',
  alt,
  className,
  onLoad,
}) {
  const resolved = resolvePhoto(photo);
  const src = resolved?.src;
  // Track load/error per source so a reused instance (e.g. a new route param) fades in again.
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [failedSrc, setFailedSrc] = useState(null);
  const loaded = src !== undefined && loadedSrc === src;
  const failed = src !== undefined && failedSrc === src;

  const label = alt ?? photo?.alt ?? '';

  if (!resolved) {
    if (import.meta.env.DEV && photo?.type === 'local') {
      console.warn(`[Photo] "${photo.key}" is not in /photos (or failed to process).`);
    }
    return (
      <span className={cx('photo', 'photo--empty', fill && 'photo--fill', className)} role="img" aria-label={label}>
        <CameraIcon className="photo__icon" />
      </span>
    );
  }

  const style = {
    '--photo-ratio': `${resolved.width} / ${resolved.height}`,
    '--photo-ar': resolved.width / resolved.height,
    backgroundColor: resolved.color ?? undefined,
    backgroundImage: resolved.placeholder && !loaded ? `url("${resolved.placeholder}")` : undefined,
  };

  return (
    <span
      className={cx('photo', fill && 'photo--fill', fit === 'contain' && 'photo--contain', loaded && 'is-loaded', failed && 'is-failed', className)}
      style={style}
    >
      <picture>
        {resolved.sources.map((source) => (
          <source key={source.type} type={source.type} srcSet={source.srcset} sizes={sizes} />
        ))}
        <img
          src={src}
          srcSet={resolved.srcSet}
          sizes={resolved.srcSet ? sizes : undefined}
          width={resolved.width}
          height={resolved.height}
          alt={label}
          loading={loading}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          draggable={false}
          style={photo.focus || photo.zoom ? frameStyle(photo) : undefined}
          onLoad={(event) => {
            setLoadedSrc(src);
            onLoad?.(event);
          }}
          onError={() => setFailedSrc(src)}
        />
      </picture>
      {failed && <CameraIcon className="photo__icon" />}
    </span>
  );
}
