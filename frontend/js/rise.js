// When the home page opens, the show tiles in view fade in and rise into place, one shortly after the
// other. It happens once, until the page is loaded again. Nothing is hidden in the CSS, so if this doesn't
// run, the tiles are simply there.
const DISTANCE = 24; // pixels
const ONE_TILE = 350; // milliseconds
const LAST_START = 250; // milliseconds, so all of it takes 600
const EASE = "cubic-bezier(0.2, 0, 0, 1)"; // the same as --ease in css/tokens.css

let done = false;

function tilesInView(grid, scrollBox) {
  // the part of the scroll window that is inside the browser window
  const box = scrollBox.getBoundingClientRect();
  const top = Math.max(box.top, 0);
  const bottom = Math.min(box.bottom, window.innerHeight);

  return [...grid.children].filter((tile) => {
    const place = tile.getBoundingClientRect();
    return place.bottom > top && place.top < bottom;
  });
}

function rise(tiles) {
  tiles.forEach((tile, i) => {
    tile.animate(
      [{ opacity: 0, transform: `translateY(${DISTANCE}px)` }, { opacity: 1, transform: "none" }],
      {
        duration: ONE_TILE,
        delay: tiles.length > 1 ? (LAST_START * i) / (tiles.length - 1) : 0,
        easing: EASE,
        fill: "backwards", // a tile that waits for its turn isn't visible yet
      });
  });
}

// grid is the list of tiles, scrollBox is the window it scrolls in
export function riseOnce(grid, scrollBox) {
  if (done) {
    return;
  }
  done = true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  // just before the first time the tiles are painted, so they don't flash
  requestAnimationFrame(() => rise(tilesInView(grid, scrollBox)));
}
