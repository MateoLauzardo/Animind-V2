import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.window = { innerHeight: 700 };

let lessMovement = false;
globalThis.matchMedia = () => ({ matches: lessMovement });

// The browser calls these just before it paints. Here a test does it with paint()
let waiting = [];
globalThis.requestAnimationFrame = (callback) => { waiting.push(callback); };
function paint() {
  const callbacks = waiting;
  waiting = [];
  for (const callback of callbacks) {
    callback();
  }
}

function makeBox(top, bottom) {
  return { getBoundingClientRect: () => ({ top: top, bottom: bottom }) };
}

// tiles of 100 pixels high, with these tops, that keep the animations they were given
function makeGrid(tops) {
  const children = tops.map((top) => {
    const tile = makeBox(top, top + 100);
    tile.animations = [];
    tile.animate = (frames, timing) => { tile.animations.push({ frames, timing }); };
    return tile;
  });
  return { children };
}

function countRises(grid) {
  return grid.children.map((tile) => tile.animations.length);
}

// a new copy of the file is like loading the page again
let copies = 0;
async function loadPage() {
  copies += 1;
  waiting = [];
  lessMovement = false;
  return import(`../js/rise.js?copy=${copies}`);
}


//SECTION - the tiles rise once

test("the tiles in view rise, one after the other, within 600ms", async () => {
  const { riseOnce } = await loadPage();
  // the scroll window ends at 800 and the browser window at 700
  const grid = makeGrid([400, 400, 500, 650, 750, 850]);
  riseOnce(grid, makeBox(400, 800));
  paint();

  assert.deepEqual(countRises(grid), [1, 1, 1, 1, 0, 0]);

  let previous = -1;
  for (const tile of grid.children.slice(0, 4)) {
    const { frames, timing } = tile.animations[0];
    assert.deepEqual(frames[0], { opacity: 0, transform: "translateY(24px)" });
    assert.deepEqual(frames[1], { opacity: 1, transform: "none" });
    assert.ok(timing.delay > previous);
    assert.ok(timing.delay + timing.duration <= 600);
    previous = timing.delay;
  }
});

test("a single tile rises at once", async () => {
  const { riseOnce } = await loadPage();
  const grid = makeGrid([400]);
  riseOnce(grid, makeBox(400, 800));
  paint();

  assert.equal(grid.children[0].animations[0].timing.delay, 0);
});

test("it doesn't happen again when the visitor comes back to the home page", async () => {
  const { riseOnce } = await loadPage();
  riseOnce(makeGrid([400]), makeBox(400, 800));
  paint();

  const grid = makeGrid([400, 400]);
  riseOnce(grid, makeBox(400, 800));
  paint();
  assert.deepEqual(countRises(grid), [0, 0]);
});

test("with reduced motion the tiles are simply there", async () => {
  const { riseOnce } = await loadPage();
  lessMovement = true;
  const grid = makeGrid([400, 400]);
  riseOnce(grid, makeBox(400, 800));
  paint();

  assert.deepEqual(countRises(grid), [0, 0]);
});
