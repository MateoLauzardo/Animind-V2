// The window that the show grid scrolls in. It is a few rows high (the numbers are in
// css/components.css), so a row that is cut off shows that there is more below.
import { make } from "./elements.js";

// startPlace is how far down the window begins, in pixels
export function makeShowWindow(startPlace = 0) {
  const box = make("div", "show-window");
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", "Shows");
  box.tabIndex = 0; // the arrow keys and Page Down scroll it when it has the focus

  let grid = null;
  let placeToRestore = startPlace; // 0 when there is nothing left to restore
  let placeReached = 0;

  // The height of the window depends on the height of a tile, which depends on the browser window.
  // This runs before the first time the grid is painted, and each time its size changes
  function measure() {
    const tile = grid.firstElementChild;
    if (!tile) {
      return;
    }
    box.style.setProperty("--tile-height", `${tile.getBoundingClientRect().height}px`);
    restorePlace();
  }

  // The grid can be too short at first, because a show arrives late from the API. Then this goes as far
  // as it can, and further when the grid grows, unless the visitor has scrolled in the meantime
  function restorePlace() {
    if (placeToRestore === 0) {
      return;
    }
    if (box.scrollTop !== placeReached) {
      placeToRestore = 0;
      return;
    }
    box.scrollTop = placeToRestore;
    placeReached = box.scrollTop;
    if (placeReached >= placeToRestore - 1) { // browsers can round it
      placeToRestore = 0;
    }
  }
  const observer = new ResizeObserver(measure);

  function display(newGrid) {
    if (newGrid !== grid) {
      observer.disconnect();
      grid = newGrid;
      box.replaceChildren(grid);
      observer.observe(grid);
    }
  }

  function goToTop() {
    placeToRestore = 0;
    box.scrollTop = 0;
  }

  return { box, display, goToTop };
}
