/**
 * WebGL "circular" gallery (built on OGL): an endless, gently curved strip of
 * photos that drifts on its own and can be dragged, flicked or scrolled
 * horizontally.
 *
 * Framework-free; the React wrapper (CircularGallery.jsx) owns its lifecycle.
 */
import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from 'ogl';
import { capturePointer } from '../../lib/dom.js';
import { CARD_ASPECT } from '../../lib/frame.js';
import { cardHeight, galleryDpr } from './cardSize.js';

const MEDIA_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// "object-fit: cover" for the texture (with its focus point and zoom) plus rounded, anti-aliased corners.
const MEDIA_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec2 uImageSizes;
  uniform vec2 uPlaneSizes;
  uniform vec2 uFocus;
  uniform float uZoom;
  uniform vec2 uPixel;
  uniform float uSharpen;
  uniform sampler2D tMap;
  uniform float uBorderRadius;
  uniform float uLoaded;
  uniform float uAlpha;
  varying vec2 vUv;
  // Four samples inside each screen pixel, each from a sharper mip level than the
  // GPU would choose: crisp detail that still doesn't shimmer while the strip moves.
  vec3 photo(vec2 uv, vec2 px) {
    vec3 color = 0.25 * (
      texture2D(tMap, uv + px * vec2(-0.125, -0.375), -1.0).rgb +
      texture2D(tMap, uv + px * vec2(0.375, -0.125), -1.0).rgb +
      texture2D(tMap, uv + px * vec2(0.125, 0.375), -1.0).rgb +
      texture2D(tMap, uv + px * vec2(-0.375, 0.125), -1.0).rgb
    );
    // Shrinking a photo softens it; add back the difference from a blurrier copy.
    vec3 soft = texture2D(tMap, uv, 1.0).rgb;
    return clamp(color + (color - soft) * uSharpen, 0.0, 1.0);
  }
  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 d = abs(p) - b;
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
  }
  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    ) / uZoom;
    // Textures are stored top row first (see ImageCache), so v runs downwards.
    vec2 uv = vec2(vUv.x, 1.0 - vUv.y) * ratio + (1.0 - ratio) * uFocus;
    vec3 placeholder = vec3(0.06);
    vec3 color = mix(placeholder, photo(uv, uPixel * ratio), uLoaded);
    float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
    float alpha = 1.0 - smoothstep(-0.002, 0.002, d);
    gl_FragColor = vec4(color, alpha * uAlpha);
  }
`;

const TEXT_VERTEX = MEDIA_VERTEX;
const TEXT_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D tMap;
  varying vec2 vUv;
  void main() {
    vec4 color = texture2D(tMap, vUv);
    if (color.a < 0.1) discard;
    gl_FragColor = color;
  }
`;

const SHARPEN = 0.3;

const lerp = (a, b, t) => a + (b - a) * t;

const SCROLL_EASE = 0.05;
// Auto-scroll eases up from standstill when the gallery first appears.
const RAMP_MS = 2500;
const easeInOut = (t) => t * t * (3 - 2 * t);

function createTextTexture(gl, text, { font, color, letterSpacing }) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = letterSpacing;
  const width = Math.ceil(ctx.measureText(text).width);
  const height = Math.ceil(parseInt(font.match(/(\d+)px/)?.[1] ?? '48', 10) * 1.3);
  canvas.width = width + 24;
  canvas.height = height + 24;
  ctx.font = font;
  if ('letterSpacing' in ctx) ctx.letterSpacing = letterSpacing;
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new Texture(gl, { generateMipmaps: false });
  texture.image = canvas;
  return { texture, aspect: canvas.width / canvas.height };
}

class Media {
  constructor({ gl, geometry, scene, image, focus = [50, 50], zoom = 1, label, index, length, bend, borderRadius, labelStyle }) {
    this.index = index;
    this.length = length;
    this.bend = bend;

    this.program = new Program(gl, {
      depthTest: false,
      depthWrite: false,
      transparent: true,
      vertex: MEDIA_VERTEX,
      fragment: MEDIA_FRAGMENT,
      uniforms: {
        tMap: { value: image.texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: image.size ?? [1, 1] },
        uFocus: { value: focus.map((n) => n / 100) },
        uZoom: { value: zoom },
        uPixel: { value: [0, 0] }, // one screen pixel, as a fraction of the card
        uSharpen: { value: SHARPEN },
        uBorderRadius: { value: borderRadius },
        uLoaded: { value: image.size ? 1 : 0 },
        uAlpha: { value: 1 },
      },
    });
    this.plane = new Mesh(gl, { geometry, program: this.program });
    this.plane.setParent(scene);
    image.onReady((size) => {
      this.program.uniforms.uImageSizes.value = size;
      this.program.uniforms.uLoaded.value = 1;
    });

    // Optional caption under the photo.
    if (label) {
      const { texture, aspect } = createTextTexture(gl, label, labelStyle);
      this.labelAspect = aspect;
      this.label = new Mesh(gl, {
        geometry: new Plane(gl),
        program: new Program(gl, { vertex: TEXT_VERTEX, fragment: TEXT_FRAGMENT, uniforms: { tMap: { value: texture } }, transparent: true }),
      });
      this.label.setParent(this.plane);
    }
  }

  resize(screen, viewport, dpr) {
    this.viewport = viewport;
    const height = cardHeight(screen.height);
    const width = height * CARD_ASPECT;
    this.plane.scale.y = (viewport.height * height) / screen.height;
    this.plane.scale.x = (viewport.width * width) / screen.width;
    this.program.uniforms.uPixel.value = [1 / (width * dpr), 1 / (height * dpr)];
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];

    // Label sits under the photo; its size is relative to the (parent) plane.
    if (this.label) {
      const labelHeight = 0.13;
      this.label.scale.set((labelHeight * this.labelAspect * this.plane.scale.y) / this.plane.scale.x, labelHeight, 1);
      this.label.position.y = -0.5 - labelHeight / 2 - 0.04;
    }

    this.width = this.plane.scale.x + 2; // plane + padding
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
  }

  update(scroll) {
    // Wrap into [-total/2, total/2] around the centre, so the strip loops
    // seamlessly in either direction — and is complete even when static.
    const total = this.widthTotal;
    let x = (this.x - scroll) % total;
    if (x < -total / 2) x += total;
    else if (x > total / 2) x -= total;
    this.plane.position.x = x;
    const half = this.viewport.width / 2;

    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const b = Math.abs(this.bend);
      const radius = (half * half + b * b) / (2 * b);
      const effectiveX = Math.min(Math.abs(x), half);
      const arc = radius - Math.sqrt(radius * radius - effectiveX * effectiveX);
      const angle = Math.sign(x) * Math.asin(effectiveX / radius);
      this.plane.position.y = this.bend > 0 ? -arc : arc;
      this.plane.rotation.z = this.bend > 0 ? -angle : angle;
    }
  }

  /**
   * Where this card is on screen: centre, size (CSS px) and tilt (degrees,
   * clockwise) — the planes are flat at z = 0, so this is exact.
   */
  screenRect(bounds) {
    const { x, y } = this.plane.position;
    return {
      x: bounds.left + (x / this.viewport.width + 0.5) * bounds.width,
      y: bounds.top + (0.5 - y / this.viewport.height) * bounds.height,
      width: (this.plane.scale.x / this.viewport.width) * bounds.width,
      height: (this.plane.scale.y / this.viewport.height) * bounds.height,
      rotation: (-this.plane.rotation.z * 180) / Math.PI,
    };
  }

  contains(wx, wy) {
    const { x, y } = this.plane.position;
    return Math.abs(wx - x) <= this.plane.scale.x / 2 && Math.abs(wy - y) <= this.plane.scale.y / 2;
  }
}

const MIN_CARDS = 14;
const IMAGE_RETRIES = 3;

/** Downloads and decodes a photo off the main thread, so showing it never drops a frame. */
async function loadBitmap(url, signal) {
  const response = await fetch(url, { signal, priority: 'low' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return createImageBitmap(await response.blob());
}

/** For browsers without createImageBitmap, and for the tiny inline previews. */
async function loadImage(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  await img.decode();
  return img;
}

/**
 * Shares one texture per URL (the strip repeats items to loop seamlessly).
 * A photo's blurred preview (inlined in the page) shows until the photo arrives.
 * A failed download is retried with backoff, so a flaky connection leaves a
 * card blank for a moment rather than for good.
 */
class ImageCache {
  /** @param {() => void} onChange a texture changed: redraw if the strip is not already moving */
  constructor(gl, onChange) {
    this.gl = gl;
    this.onChange = onChange;
    this.abort = new AbortController();
    this.entries = new Map();
    this.timers = new Set();
  }

  destroy() {
    this.abort.abort();
    this.timers.forEach(clearTimeout);
    this.timers.clear();
  }

  get(url, preview) {
    if (this.entries.has(url)) return this.entries.get(url);
    const { signal } = this.abort;
    // Not flipped on upload: browsers ignore that setting for decoded bitmaps, so the shader flips instead.
    // Blends between mip levels; the default jumps to the nearest one, which is often too small and looks blurry.
    const texture = new Texture(this.gl, { generateMipmaps: true, minFilter: this.gl.LINEAR_MIPMAP_LINEAR, flipY: false });
    const listeners = new Set();
    const entry = {
      texture,
      size: null,
      onReady: (cb) => {
        listeners.add(cb);
        if (entry.size) cb(entry.size);
      },
    };
    let loaded = false;
    const show = (image) => {
      texture.image = image;
      entry.size = [image.naturalWidth || image.width, image.naturalHeight || image.height];
      // Send it to the GPU now, while nothing is moving, rather than in the first visible frame.
      texture.update();
      listeners.forEach((cb) => cb(entry.size));
      this.onChange?.();
    };

    if (preview) {
      loadImage(preview).then(
        (image) => !loaded && !signal.aborted && show(image),
        () => {}, // only a preview
      );
    }

    const load = async (attempt) => {
      try {
        const image = await (typeof createImageBitmap === 'function' ? loadBitmap(url, signal) : loadImage(url));
        if (signal.aborted) return;
        loaded = true;
        show(image);
      } catch {
        if (signal.aborted) return;
        if (attempt >= IMAGE_RETRIES) {
          if (import.meta.env.DEV) console.warn(`[gallery] Failed to load ${url}`);
          return;
        }
        const id = setTimeout(() => {
          this.timers.delete(id);
          load(attempt + 1);
        }, 1000 * 2 ** attempt);
        this.timers.add(id);
      }
    };
    load(0);
    this.entries.set(url, entry);
    return entry;
  }
}

export class GalleryEngine {
  /**
   * @param {HTMLElement} container
   * @param {object} options
   * @param {{ url: string, preview?: string, focus?: number[], zoom?: number, label?: string }[]} options.items
   * @param {(index: number, card: object) => void} [options.onSelect] tap/click on a photo;
   *   `card` gives its live screen position (getRect) and can hide it (setHidden)
   * @param {(error: Error) => void} [options.onError]   WebGL unavailable or context lost
   */
  constructor(container, { items, onSelect, onError, bend = -1, borderRadius = 0.05, autoScroll = true }) {
    this.container = container;
    this.onSelect = onSelect;
    this.onError = onError;
    this.scroll = { ease: SCROLL_EASE, current: 0, target: 0 };
    // Set when the strip is first seen: it is built early, behind the intro.
    this.rampStart = null;
    this.autoScroll = autoScroll;
    this.isPageVisible = !document.hidden;
    this.pointer = null;
    this.pauseUntil = 0;
    this.lastTime = 0;
    this.raf = 0;

    // Card edges are anti-aliased in the shader, so MSAA isn't needed.
    this.renderer = new Renderer({ alpha: true, antialias: false, dpr: galleryDpr() });
    this.gl = this.renderer.gl;
    if (!this.gl) throw new Error('WebGL is not available');
    this.gl.clearColor(0, 0, 0, 0);
    this.canvas = this.gl.canvas;
    this.canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(this.canvas);

    this.camera = new Camera(this.gl, { fov: 45 });
    this.camera.position.z = 20;
    this.scene = new Transform();
    this.geometry = new Plane(this.gl, { widthSegments: 1, heightSegments: 1 });
    this.images = new ImageCache(this.gl, () => !this.raf && !this.destroyed && this.render());

    const labelStyle = { font: '500 52px "Montserrat Variable", Montserrat, sans-serif', color: 'rgba(255,255,255,0.88)', letterSpacing: '10px' };
    // Repeat the list so there is always a plane available to wrap around,
    // and so that even a few photos fill a wide screen.
    const copies = Math.max(2, Math.ceil(MIN_CARDS / items.length));
    const looped = Array.from({ length: copies }, () => items).flat();
    this.medias = looped.map(
      (item, index) =>
        new Media({
          gl: this.gl,
          geometry: this.geometry,
          scene: this.scene,
          image: this.images.get(item.url, item.preview),
          focus: item.focus,
          zoom: item.zoom,
          label: item.label?.toUpperCase(),
          index,
          length: looped.length,
          bend,
          borderRadius,
          labelStyle,
        }),
    );
    this.itemCount = items.length;

    this.resize();
    // Start a little into the strip, still; auto-scroll then eases up to speed.
    const start = this.medias[0].width * 1.5;
    this.scroll.current = start;
    this.scroll.target = start;

    // Drawn once now; the strip starts moving when it scrolls into view (see bindEvents).
    this.isVisible = false;
    this.bindEvents();
  }

  bindEvents() {
    this.handlers = {
      pointerdown: (e) => this.onPointerDown(e),
      pointermove: (e) => this.onPointerMove(e),
      pointerup: (e) => this.onPointerUp(e),
      pointercancel: (e) => this.onPointerUp(e, true),
      wheel: (e) => this.onWheel(e),
      contextlost: (e) => {
        e.preventDefault();
        this.stop();
        this.onError?.(new Error('WebGL context lost'));
      },
      visibility: () => {
        this.isPageVisible = !document.hidden;
        this.syncRunning();
      },
    };
    const c = this.container;
    c.addEventListener('pointerdown', this.handlers.pointerdown);
    c.addEventListener('pointermove', this.handlers.pointermove);
    c.addEventListener('pointerup', this.handlers.pointerup);
    c.addEventListener('pointercancel', this.handlers.pointercancel);
    c.addEventListener('wheel', this.handlers.wheel, { passive: true });
    this.canvas.addEventListener('webglcontextlost', this.handlers.contextlost);
    document.addEventListener('visibilitychange', this.handlers.visibility);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(c);
    // Don't render frames nobody can see.
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.isVisible = entry.isIntersecting;
      this.syncRunning();
    });
    this.intersectionObserver.observe(c);
  }

  resize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.screen = { width, height };
    this.renderer.dpr = galleryDpr(); // changes with browser zoom
    this.renderer.setSize(width, height);
    this.camera.perspective({ aspect: width / height });
    const fov = (this.camera.fov * Math.PI) / 180;
    const vh = 2 * Math.tan(fov / 2) * this.camera.position.z;
    this.viewport = { width: vh * this.camera.aspect, height: vh };
    this.medias.forEach((media) => media.resize(this.screen, this.viewport, this.renderer.dpr));
    if (!this.raf) this.render();
  }

  get itemWidth() {
    return this.medias[0].width;
  }

  /** Move by whole items (keyboard / buttons). */
  step(direction) {
    this.pauseUntil = performance.now() + 2500;
    this.scroll.target += direction * this.itemWidth;
  }

  /** Index (into the original items) of the photo nearest the centre. */
  centeredItem() {
    return this.centeredMedia().index % this.itemCount;
  }

  centeredMedia() {
    return this.medias.reduce((best, media) => (Math.abs(media.plane.position.x) < Math.abs(best.plane.position.x) ? media : best));
  }

  /**
   * Handle for a card that opens: its live screen rect, and a way to hide it
   * while open. The strip stops at once (the page releases it on close).
   */
  cardHandle(media) {
    // Freeze exactly here, so the card's place doesn't drift while it is open.
    this.held = true;
    this.scroll.target = this.scroll.current;
    const glide = () => {
      // Distance from the card's slot to the centre, measured from where the strip is heading.
      const x = media.plane.position.x - (this.scroll.target - this.scroll.current);
      this.scroll.target += x;
      // About as long as the card's own rise, so the gap arrives with it.
      this.scroll.ease = 0.075;
      this.start();
    };
    return {
      getRect: () => media.screenRect(this.container.getBoundingClientRect()),
      /** Glides the strip quickly until this (hidden) card's slot is in the centre. */
      glideToCentre: () => glide(),
      /** Same glide (a no-op if already centred); returns the centre slot's screen rect. */
      returnToCentre: () => {
        glide();
        const bounds = this.container.getBoundingClientRect();
        return {
          x: bounds.left + bounds.width / 2,
          y: bounds.top + bounds.height / 2,
          width: (media.plane.scale.x / this.viewport.width) * bounds.width,
          height: (media.plane.scale.y / this.viewport.height) * bounds.height,
          rotation: 0,
        };
      },
      setHidden: (hidden) => {
        media.program.uniforms.uAlpha.value = hidden ? 0 : 1;
        this.render();
      },
    };
  }

  /** Opens the card nearest the centre (keyboard). */
  selectCentered() {
    if (!this.viewport) return;
    const media = this.centeredMedia();
    this.onSelect?.(media.index % this.itemCount, this.cardHandle(media));
  }

  onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.pointer = { id: e.pointerId, startX: e.clientX, startY: e.clientY, startScroll: this.scroll.current, moved: false, time: performance.now() };
  }

  onPointerMove(e) {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.startX;
    if (!p.moved && Math.abs(dx) > 6) {
      p.moved = true;
      capturePointer(this.container, e.pointerId);
      this.container.classList.add('is-dragging');
    }
    if (!p.moved) return;
    const maxTravel = this.itemWidth * 2;
    const target = p.startScroll - dx * 0.05;
    const delta = target - this.scroll.current;
    this.scroll.target = Math.abs(delta) > maxTravel ? this.scroll.current + Math.sign(delta) * maxTravel : target;
  }

  onPointerUp(e, cancelled = false) {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId) return;
    this.pointer = null;
    this.container.classList.remove('is-dragging');
    this.pauseUntil = performance.now() + 600;
    const isTap = !p.moved && !cancelled && performance.now() - p.time < 500;
    if (isTap && this.onSelect) {
      const media = this.hitMedia(e.clientX, e.clientY);
      if (media) this.onSelect(media.index % this.itemCount, this.cardHandle(media));
    }
  }

  onWheel(e) {
    // Only horizontal gestures (trackpads); vertical wheel keeps scrolling the page.
    if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) return;
    this.scroll.target += Math.sign(e.deltaX) * 0.3;
    this.pauseUntil = performance.now() + 250;
  }

  hitMedia(clientX, clientY) {
    if (!this.viewport) return null; // not laid out yet (e.g. mounted while hidden)
    const rect = this.container.getBoundingClientRect();
    const wx = ((clientX - rect.left) / rect.width - 0.5) * this.viewport.width;
    const wy = (0.5 - (clientY - rect.top) / rect.height) * this.viewport.height;
    return this.medias.find((media) => media.contains(wx, wy)) ?? null;
  }

  /** Holds the strip still (e.g. while a photo is open); it eases back into motion when released. */
  setHeld(held) {
    if (this.held && !held) {
      this.held = false;
      this.scroll.ease = SCROLL_EASE;
      // Straight back to full speed (the slow ease-up is only for first appearance).
      this.rampStart = performance.now() - RAMP_MS;
      this.syncRunning();
      return;
    }
    this.held = held;
  }

  syncRunning() {
    if (this.isVisible && this.isPageVisible) this.start();
    else this.stop();
  }

  start() {
    if (this.raf || this.destroyed) return;
    this.lastTime = performance.now();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  tick(time) {
    // Normalise to 60fps so speed is the same on 60Hz and 120Hz screens.
    const frames = Math.min((time - this.lastTime) / (1000 / 60), 4);
    this.lastTime = time;
    this.rampStart ??= time;

    if (this.autoScroll && !this.pointer && !this.held && time > this.pauseUntil) {
      const ramp = easeInOut(Math.min(1, (time - this.rampStart) / RAMP_MS));
      this.scroll.target += this.itemWidth * 0.006 * frames * ramp;
    }
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, 1 - Math.pow(1 - this.scroll.ease, frames));
    this.render();
    // Held and settled (a photo is open on top): stop drawing until released.
    if (this.held && Math.abs(this.scroll.target - this.scroll.current) < 0.001) {
      this.raf = 0;
      return;
    }
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  render() {
    if (!this.viewport) return;
    this.medias.forEach((media) => media.update(this.scroll.current));
    this.renderer.render({ scene: this.scene, camera: this.camera });
  }

  destroy() {
    this.destroyed = true;
    this.stop();
    this.images.destroy();
    const c = this.container;
    c.removeEventListener('pointerdown', this.handlers.pointerdown);
    c.removeEventListener('pointermove', this.handlers.pointermove);
    c.removeEventListener('pointerup', this.handlers.pointerup);
    c.removeEventListener('pointercancel', this.handlers.pointercancel);
    c.removeEventListener('wheel', this.handlers.wheel);
    this.canvas.removeEventListener('webglcontextlost', this.handlers.contextlost);
    document.removeEventListener('visibilitychange', this.handlers.visibility);
    this.resizeObserver.disconnect();
    this.intersectionObserver.disconnect();
    // Free the GPU context now rather than waiting for GC (browsers cap live contexts).
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas.remove();
  }
}
