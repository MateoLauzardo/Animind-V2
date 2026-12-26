// What the moving show tiles have in common (js/rise.js and js/slide.js).
export const EASE = "cubic-bezier(0.2, 0, 0, 1)"; // the same as --ease in css/tokens.css

export function wantsLessMovement() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Returns a check for the place of a tile: is a part of it in view? scrollBox is the window that the tiles
// scroll in, and only the part of it that is inside the browser window counts
export function makeViewCheck(scrollBox) {
  const box = scrollBox.getBoundingClientRect();
  const top = Math.max(box.top, 0);
  const bottom = Math.min(box.bottom, window.innerHeight);
  return (place) => place.bottom > top && place.top < bottom;
}
