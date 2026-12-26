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
  let placeToRestore = startPlace;

  // The height of the window depends on the height of a tile, which depends on the browser window.
  // This runs before the first time the grid is painted, and each time its size changes
  function measure() {
    const tile = grid.firstElementChild;
    if (!tile) {
      return;
    }
    box.style.setProperty("--tile-height", `${tile.getBoundingClientRect().height}px`);
    if (placeToRestore > 0) {
      box.scrollTop = placeToRestore;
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
