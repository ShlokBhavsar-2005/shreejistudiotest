/**
 * Picks the most interesting part of a photo for a frame of another shape:
 * the window holding the most detail, skin tones and colour, favouring what
 * sits near its middle over what its edges cut through. Pure, so it can be tested.
 */
const CLEARLY_BETTER = 1.45;

const isSkin = (r, g, b) => {
  // Hue/lightness range covering light to dark skin, without needing exact white balance.
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r > 70 && (max - min) / max < 0.6 && r > g && g >= b * 0.85 && max - min > 18 && r - b > 20 && r - g < 110 && r - g > 6;
};

/** Interest of every pixel: edges, skin with some light on it, vivid colour. */
function interestMap({ data, width, height }) {
  const luma = new Float32Array(width * height);
  for (let i = 0; i < luma.length; i++) luma[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  const map = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
      const edge = Math.abs(4 * luma[i] - luma[i - 1] - luma[i + 1] - luma[i - width] - luma[i + width]);
      const max = Math.max(r, g, b);
      const saturation = max ? (max - Math.min(r, g, b)) / max : 0;
      const lit = luma[i] > 40 && luma[i] < 245;
      map[i] = Math.min(edge, 120) / 120 + (lit && isSkin(r, g, b) ? 0.45 : 0) + (lit && saturation > 0.45 ? 0.12 * saturation : 0);
    }
  }
  return map;
}

/**
 * @param {{ data: Uint8ClampedArray, width: number, height: number }} image  a small copy (~200px) is enough
 * @param {number} aspect  the frame's width / height
 * @returns {[number, number]} focus in %, used like CSS object-position
 */
export function autoFocus(image, aspect) {
  const { width, height } = image;
  const wide = width / height > aspect;
  const length = wide ? width : height;
  const size = wide ? height * aspect : width / aspect;
  const room = length - size;
  if (room < 1) return [50, 50];

  // Only one axis can move, so add up interest along the other.
  const map = interestMap(image);
  const line = new Float32Array(length);
  for (let y = 0; y < height; y++) {
    // Across a wide photo, subjects are rarely in the very top or bottom rows.
    const rowWeight = wide ? 1 - 0.6 * Math.abs(y / height - 0.5) : 1;
    for (let x = 0; x < width; x++) line[wide ? x : y] += map[y * width + x] * rowWeight;
  }

  const scoreAt = (start) => {
    let score = 0;
    for (let i = 0; i < size; i++) {
      const t = Math.abs((i + 0.5) / size - 0.5) * 2; // 0 middle … 1 edge
      score += (line[Math.min(length - 1, Math.floor(start + i))] ?? 0) * (1 - 0.75 * t * t);
    }
    return score;
  };

  // The photographer framed this, so the middle (for tall photos: a little above it, where
  // faces are) is usually right. Move away only when another part is clearly better.
  const home = room * (wide ? 0.5 : 0.35);
  let best = home;
  let bestScore = scoreAt(home) * CLEARLY_BETTER;
  for (let start = 0; start <= room; start += Math.max(1, length / 200)) {
    const score = scoreAt(start);
    if (score > bestScore) {
      bestScore = score;
      best = start;
    }
  }
  const focus = Math.round((best / room) * 100);
  return wide ? [focus, 50] : [50, focus];
}
