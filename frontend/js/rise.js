// The show tiles fade in and rise into place, each one once until the page is loaded again: the ones in view
// when the home page opens, one shortly after the other, and the ones further down the first time the
// visitor scrolls to them. Nothing is hidden in the CSS, so if this doesn't run, the tiles are simply there.
const DISTANCE = 24; // pixels
const ONE_TILE = 350; // milliseconds
const LAST_START = 250; // milliseconds, so all of it takes 600
const EASE = "cubic-bezier(0.2, 0, 0, 1)"; // the same as --ease in css/tokens.css

let opened = false; // the home page has been opened before
const seen = new Set(); // the addresses of the shows whose tile has been in view

function addressOf(tile) {
  return tile.firstElementChild.href;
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

// grid is the list of tiles, scrollBox is the window it scrolls in. Returns:
//   start()    when the page opens
//   update()   when the grid has other tiles or another order. Results are there at once, so tiles that are
//              in view now don't rise anymore
//   stop()     when the visitor leaves the page
export function makeRise(grid, scrollBox) {
  const waiting = new Set(); // the tiles that are still invisible, because they haven't been in view
  let observer = null; // null while nothing should move

  function show(tile) {
    seen.add(addressOf(tile));
    waiting.delete(tile);
    tile.style.opacity = "";
    observer.unobserve(tile);
  }

  // the tiles in the part of the scroll window that is inside the browser window
  function tilesInView() {
    const box = scrollBox.getBoundingClientRect();
    const top = Math.max(box.top, 0);
    const bottom = Math.min(box.bottom, window.innerHeight);

    return [...grid.children].filter((tile) => {
      const place = tile.getBoundingClientRect();
      return place.bottom > top && place.top < bottom;
    });
  }

  function update() {
    if (!observer) {
      return;
    }
    tilesInView().forEach(show);
    for (const tile of grid.children) {
      if (!seen.has(addressOf(tile)) && !waiting.has(tile)) {
        waiting.add(tile);
        tile.style.opacity = "0";
        observer.observe(tile);
      }
    }
  }

  // the browser calls this when tiles come into view
  function useScroll(entries) {
    const tiles = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target)
      .filter((tile) => waiting.has(tile));
    tiles.forEach(show);
    rise(tiles);
  }

  // The tile with the keyboard focus is visible at once. The browser scrolls to it, so its row may already
  // be rising
  function showFocused(event) {
    const tile = [...grid.children].find((one) => one.contains(event.target));
    show(tile);
    for (const animation of tile.getAnimations()) {
      animation.finish();
    }
  }

  function start() {
    const first = !opened;
    opened = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    // just before the first time the tiles are painted, so they don't flash
    requestAnimationFrame(() => {
      if (first) {
        rise(tilesInView());
      }
      observer = new IntersectionObserver(useScroll, { threshold: 0.01 }); // 0 counts a tile that only touches
      grid.addEventListener("focusin", showFocused);
      update();
    });
  }

  function stop() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  return { start, update, stop };
}
