// After a search, a filter or a sort, the show tiles that stay slide to their new place, and new ones fade
// in. The change itself happens at once, this only shows it: a tile starts from where it was on the screen.
// A tile that wasn't in view is new to the visitor, so it fades in too, instead of coming from far away.
import { EASE, makeViewCheck, wantsLessMovement } from "./motion.js";

const TIME = 200; // milliseconds

function stop(tile) {
  for (const animation of tile.getAnimations()) {
    animation.cancel();
  }
}

// change() gives the grid its new tiles. grid is the list of tiles, scrollBox is the window it scrolls in
export function slideTiles(grid, scrollBox, change) {
  if (wantsLessMovement() || !grid.animate) {
    change();
    return;
  }

  // Where every tile is now, also halfway a movement. A tile that isn't on the page has no size
  const before = new Map();
  const scrolled = scrollBox.scrollTop;
  const wasInView = makeViewCheck(scrollBox);
  for (const tile of grid.children) {
    const place = tile.getBoundingClientRect();
    if (place.width > 0) {
      before.set(tile, {
        place: place,
        opacity: getComputedStyle(tile).opacity,
        left: tile.offsetLeft,
        top: tile.offsetTop,
      });
    }
  }

  change();

  // a tile that keeps its place goes on with what it was doing
  const changed = [...grid.children].filter((tile) => {
    const old = before.get(tile);
    return !old || old.left !== tile.offsetLeft || old.top !== tile.offsetTop
      || scrolled !== scrollBox.scrollTop;
  });
  changed.forEach(stop); // so what comes next measures its real new place

  const isInView = makeViewCheck(scrollBox);
  // first all the places, then the movements, so the browser works out the page only once
  const moves = changed.map((tile) => ({ tile, old: before.get(tile), place: tile.getBoundingClientRect() }));
  for (const { tile, old, place } of moves) {
    let start = null;
    if (old && wasInView(old.place)) {
      const across = old.place.left - place.left;
      const down = old.place.top - place.top;
      start = { opacity: old.opacity, transform: `translate(${across}px, ${down}px)` };
    } else if (isInView(place)) {
      start = { opacity: 0, transform: "none" };
    }
    if (start) {
      tile.animate([start, { opacity: 1, transform: "none" }], { duration: TIME, easing: EASE });
    }
  }
}
