// The three big numbers on the home page. They count up the first time they come into view.
import { make } from "./elements.js";
import { wantsLessMovement } from "./motion.js";

const TIME = 1600; // milliseconds

// Mateo's own numbers, from the old site
export const COUNTERS = [
  { number: 150, name: "Anime" },
  { number: 1000, name: "Anime clips" },
  { number: 10000, name: "Minutes of footage" },
];

export function numberText(number) {
  return `${number.toLocaleString("en-US")}+`;
}

// What a counter shows on its way, with part from 0 to 1. It starts fast and slows down
export function numberAt(end, part) {
  return Math.round(end * (1 - (1 - Math.min(1, part)) ** 3));
}

export function makeCounters() {
  const box = make("dl", "counters");
  const shown = [];
  for (const { number, name } of COUNTERS) {
    const item = make("div", "counter");
    const value = make("dd", "");
    const moving = make("span", "", numberText(number));
    moving.setAttribute("aria-hidden", "true"); // screen readers only hear the end
    value.append(moving, make("span", "hidden-text", numberText(number)));
    item.append(make("dt", "", name), value);
    box.append(item);
    shown.push({ moving, number });
  }

  if (!wantsLessMovement()) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) {
        return;
      }
      observer.disconnect();
      const start = performance.now();
      const step = (now) => {
        const part = Math.max(0, now - start) / TIME;
        for (const { moving, number } of shown) {
          moving.textContent = numberText(numberAt(number, part));
        }
        if (part < 1) {
          requestAnimationFrame(step);
        }
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    observer.observe(box);
  }
  return box;
}
