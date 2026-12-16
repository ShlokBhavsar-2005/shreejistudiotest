// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { autoFocus } from './autoFrame.js';

/** A dark image with a detailed, skin-toned patch centred on (cx, cy). */
function image(width, height, cx, cy) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = Math.abs(x - cx) < 20 && Math.abs(y - cy) < 20;
      const shade = (x + y) % 2 ? 1 : 0.6;
      data.set(inside ? [210 * shade, 150 * shade, 120 * shade, 255] : [12, 12, 12, 255], (y * width + x) * 4);
    }
  }
  return { data, width, height };
}

describe('autoFocus', () => {
  it('moves to the subject on a wide photo', () => {
    expect(autoFocus(image(200, 100, 35, 50), 7 / 9)[0]).toBeLessThan(25);
    expect(autoFocus(image(200, 100, 165, 50), 7 / 9)[0]).toBeGreaterThan(75);
  });

  it('keeps a centred subject centred, and photos that already fit', () => {
    expect(autoFocus(image(200, 100, 100, 50), 7 / 9)).toEqual([50, 50]);
    expect(autoFocus(image(140, 180, 20, 20), 7 / 9)).toEqual([50, 50]);
  });
});
