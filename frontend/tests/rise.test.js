import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.window = { innerHeight: 700 };

// The browser calls the real one. Here a test says where the box is
let move;
let watching;
globalThis.IntersectionObserver = function FakeIntersectionObserver(callback) {
  watching = true;
  move = (top) => callback([{ boundingClientRect: { top: top }, isIntersecting: top < 620 }]);
  return { observe: () => {}, disconnect: () => { watching = false; } };
};

function makeBox() {
  const classes = new Set();
  return {
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    isWaiting: () => classes.has("waiting-to-rise"),
  };
}

// a new copy of the file is like loading the page again
let copies = 0;
async function loadPage() {
  copies += 1;
  watching = false;
  return import(`../js/rise.js?copy=${copies}`);
}


//SECTION - the grid rises once

test("a grid below the view waits, and rises when the visitor gets there", async () => {
  const { riseOnce } = await loadPage();
  const box = makeBox();
  riseOnce(box);

  move(900);
  assert.equal(box.isWaiting(), true);
  move(660); // only 40 pixels of it are in view
  assert.equal(box.isWaiting(), true);
  move(600);
  assert.equal(box.isWaiting(), false);
  assert.equal(watching, false);

  // coming back to the home page doesn't do it again
  riseOnce(makeBox());
  assert.equal(watching, false);
});

test("a grid that is in view when the page opens is simply there", async () => {
  const { riseOnce } = await loadPage();
  const box = makeBox();
  riseOnce(box);

  move(690); // the first 10 pixels
  assert.equal(box.isWaiting(), false);
  assert.equal(watching, false);
});
