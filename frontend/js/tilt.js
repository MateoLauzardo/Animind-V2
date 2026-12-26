// A show tile leans towards the mouse, and a soft glow follows it. This file only sets the numbers,
// css/components.css draws them, only while the mouse is on the tile.
export const MOST_TILT = 6; // degrees

// How far to turn a tile, with the pointer at (x, y) from its top left corner. The side under the pointer
// comes forward: nothing in the middle, the most at the edges
export function tiltAt(x, y, width, height) {
  // from -1 at one edge to 1 at the other
  const across = Math.max(-1, Math.min(1, (2 * x) / width - 1));
  const down = Math.max(-1, Math.min(1, (2 * y) / height - 1));
  return { turnX: down * MOST_TILT, turnY: -across * MOST_TILT };
}

// no movement on a touch screen, or for a visitor who asked for less of it
function canMove(event) {
  return event.pointerType !== "touch"
    && matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;
}

export function followPointer(card) {
  function follow(event) {
    if (!canMove(event)) {
      return;
    }
    // the grid item around the card, because that one doesn't turn
    const box = card.parentElement.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;

    const { turnX, turnY } = tiltAt(x, y, box.width, box.height);
    card.style.setProperty("--turn-x", `${turnX}deg`);
    card.style.setProperty("--turn-y", `${turnY}deg`);
    card.style.setProperty("--glow-x", `${x - box.width / 2}px`);
    card.style.setProperty("--glow-y", `${y - box.height / 2}px`);
  }

  card.addEventListener("pointerenter", follow);
  card.addEventListener("pointermove", follow);
}
