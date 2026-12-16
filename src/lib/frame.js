/** Shape (width / height) of the circular gallery's cards. */
export const CARD_ASPECT = 7 / 9;
export const MAX_ZOOM = 3;

/**
 * CSS that shows the same part of an `object-fit: cover` image as the gallery's
 * shader: `focus` works like object-position, `zoom` enlarges around it.
 */
export const frameStyle = ({ focus = [50, 50], zoom = 1 } = {}) => {
  const point = `${focus[0]}% ${focus[1]}%`;
  return { objectPosition: point, ...(zoom > 1 && { transform: `scale(${zoom})`, transformOrigin: point }) };
};
