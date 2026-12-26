// The show grid fades in and rises, once, when the visitor scrolls down to it. A grid that is in view when
// the page opens is simply there. The movement is in css/components.css.
const WAITING = "waiting-to-rise";
const PART_IN_VIEW = 80; // pixels of the grid that are in view when it starts, so the visitor sees it

let done = false; // until the page is loaded again

export function riseOnce(box) {
  if (done) {
    return;
  }

  // the browser calls this once at the start, and again when the box comes into view
  const observer = new IntersectionObserver(([entry]) => {
    const below = entry.boundingClientRect.top >= window.innerHeight;
    if (below) {
      box.classList.add(WAITING);
    } else if (entry.isIntersecting || !box.classList.contains(WAITING)) {
      box.classList.remove(WAITING);
      done = true;
      observer.disconnect();
    }
  }, { rootMargin: `0px 0px -${PART_IN_VIEW}px 0px` });
  observer.observe(box);
}
