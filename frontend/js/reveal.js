// The parts of a page further down fade in and rise the first time the visitor scrolls to them, each one
// once until the page is loaded again. The show tiles have their own version of this (js/rise.js). Nothing is
// hidden in the CSS, so if this doesn't run, everything is simply there.
import { EASE, makeViewCheck, wantsLessMovement } from "./motion.js";

const DISTANCE = 32; // pixels
const TIME = 600; // milliseconds
const NEXT = 70; // milliseconds between two parts that come into view together
const PART_IN_VIEW = 40; // pixels of a part that are in view when it starts, so the visitor sees it

const seen = new Set(); // the names of the parts that have been in view

function comeIn(part, place) {
  part.animate(
    [{ opacity: 0, transform: `translateY(${DISTANCE}px)` }, { opacity: 1, transform: "none" }],
    { duration: TIME, delay: place * NEXT, easing: EASE, fill: "backwards" });
}

// For a page that just opened: its parts fade in one after the other, every time
export function fadeIn(parts) {
  if (!wantsLessMovement()) {
    parts.forEach(comeIn);
  }
}

// parts are elements that are on the page now, in order. name is different for every group of parts
export function revealOnScroll(parts, name) {
  if (wantsLessMovement()) {
    return;
  }

  // just before the parts are painted for the first time, so they don't flash
  requestAnimationFrame(() => {
    const names = new Map(parts.map((part, i) => [part, `${name} ${i}`]));
    const waiting = new Set();

    function show(part) {
      waiting.delete(part);
      seen.add(names.get(part));
      part.style.opacity = "";
      part.removeEventListener("focusin", showFocused);
      observer.unobserve(part);
    }

    // a part with the keyboard focus is visible at once
    function showFocused(event) {
      show(event.currentTarget);
    }

    const observer = new IntersectionObserver((entries) => {
      const coming = entries.filter((entry) => entry.isIntersecting && waiting.has(entry.target));
      coming.forEach(({ target: part }, i) => {
        show(part);
        comeIn(part, i);
      });
    }, { rootMargin: `0px 0px -${PART_IN_VIEW}px 0px` });

    const isInView = makeViewCheck(document.documentElement);
    for (const part of parts) {
      if (isInView(part.getBoundingClientRect())) {
        seen.add(names.get(part));
      } else if (!seen.has(names.get(part))) {
        waiting.add(part);
        part.style.opacity = "0";
        part.addEventListener("focusin", showFocused);
        observer.observe(part);
      }
    }
  });
}
