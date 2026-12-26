import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { fadeIn, revealOnScroll } from "../js/reveal.js";

globalThis.window = { innerHeight: 700 };
globalThis.document = {
  documentElement: { getBoundingClientRect: () => ({ top: 0, bottom: 3000 }) },
};
globalThis.requestAnimationFrame = (callback) => callback();

let lessMovement;
globalThis.matchMedia = () => ({ matches: lessMovement });

// The browser tells the real one what comes into view. Here a test does it with scrollTo()
let scrollTo;
globalThis.IntersectionObserver = function FakeIntersectionObserver(callback) {
  const watched = new Set();
  scrollTo = (...parts) => callback(parts.filter((part) => watched.has(part))
    .map((part) => ({ target: part, isIntersecting: true })));
  return { observe: (part) => watched.add(part), unobserve: (part) => watched.delete(part) };
};

beforeEach(() => {
  lessMovement = false;
});

function makePart(top) {
  const part = new EventTarget();
  part.style = {};
  part.animations = [];
  part.animate = (frames, timing) => part.animations.push({ frames, timing });
  part.getBoundingClientRect = () => ({ top: top, bottom: top + 100 });
  return part;
}


//SECTION - the first time the visitor scrolls to a part

test("a part further down waits and fades in once, one after the other", () => {
  const parts = [makePart(300), makePart(900), makePart(900)];
  revealOnScroll(parts, "a");
  assert.deepEqual(parts.map((part) => part.style.opacity === "0"), [false, true, true]);

  scrollTo(...parts);
  scrollTo(...parts);
  assert.deepEqual(parts.map((part) => part.animations.length), [0, 1, 1]);
  assert.ok(parts[2].animations[0].timing.delay > parts[1].animations[0].timing.delay);
  assert.equal(parts[1].animations[0].frames[0].opacity, 0);
  assert.equal(parts[1].style.opacity, "");
});

test("on a later visit a part that has been in view is simply there", () => {
  const before = [makePart(300), makePart(900), makePart(1500)];
  revealOnScroll(before, "b");
  scrollTo(before[1]);

  const parts = [makePart(900), makePart(900), makePart(1500)];
  revealOnScroll(parts, "b");
  assert.deepEqual(parts.map((part) => part.style.opacity === "0"), [false, false, true]);
});

test("the keyboard focus makes a part visible at once", () => {
  const part = makePart(900);
  revealOnScroll([part], "c");
  part.dispatchEvent(new Event("focusin"));
  assert.equal(part.style.opacity, "");
  scrollTo(part);
  assert.equal(part.animations.length, 0);
});


//SECTION - a page that just opened

test("the parts of a new page fade in one after the other, every time", () => {
  const parts = [makePart(100), makePart(200)];
  fadeIn(parts);
  fadeIn(parts);
  assert.deepEqual(parts.map((part) => part.animations.length), [2, 2]);
  assert.ok(parts[1].animations[0].timing.delay > parts[0].animations[0].timing.delay);
});


//SECTION - without movement

test("with reduced motion everything is simply there", () => {
  lessMovement = true;
  const part = makePart(900);
  revealOnScroll([part], "d");
  assert.notEqual(part.style.opacity, "0");

  fadeIn([part]);
  assert.equal(part.animations.length, 0);
});
