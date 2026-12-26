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

// The browser tells the real one which tiles come into view. Here a test does it with scrollTo()
let watched;
let scrollTo;
globalThis.IntersectionObserver = function FakeIntersectionObserver(callback) {
  watched = new Set();
  scrollTo = (...tiles) => callback(tiles.filter((tile) => watched.has(tile))
    .map((tile) => ({ target: tile, isIntersecting: true })));
  return {
    observe: (tile) => watched.add(tile),
    unobserve: (tile) => watched.delete(tile),
    disconnect: () => watched.clear(),
  };
};

function makeBox(top, bottom) {
  return { getBoundingClientRect: () => ({ top: top, bottom: bottom }) };
}
const scrollBox = makeBox(400, 800); // the browser window ends at 700

// a tile of 100 pixels high that keeps the animations it was given
function makeTile(name, top) {
  const card = {}; // without a link, like a show that is coming soon
  const tile = {
    top: top,
    textContent: name,
    firstElementChild: card,
    style: {},
    animations: [],
    getBoundingClientRect: () => ({ top: tile.top, bottom: tile.top + 100 }),
    animate: (frames, timing) => {
      const animation = { frames, timing, finish: () => { animation.finished = true; } };
      tile.animations.push(animation);
    },
    getAnimations: () => tile.animations,
    contains: (other) => other === card,
  };
  return tile;
}

function makeGrid(tops) {
  const grid = new EventTarget();
  grid.children = tops.map((top, i) => makeTile(`show-${i}`, top));
  return grid;
}

function focus(grid, place) {
  const event = new Event("focusin");
  Object.defineProperty(event, "target", { value: grid.children[place].firstElementChild });
  grid.dispatchEvent(event);
}

function countRises(grid) {
  return grid.children.map((tile) => tile.animations.length);
}
function findHidden(grid) {
  return grid.children.map((tile) => tile.style.opacity === "0");
}

// a new copy of the file is like loading the page again
let copies = 0;
async function loadPage() {
  copies += 1;
  waiting = [];
  lessMovement = false;
  const { makeRise } = await import(`../js/rise.js?copy=${copies}`);
  return (grid) => {
    const rise = makeRise(grid, scrollBox);
    rise.start();
    paint();
    return rise;
  };
}


//SECTION - when the page opens

test("the tiles in view rise, one after the other, within 600ms", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 400, 500, 650, 750, 850]);
  openHomePage(grid);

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

test("a tile at the edge of the view rises once, although it starts lower", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 690]); // the browser window ends at 700
  for (const tile of grid.children) {
    const { animate } = tile;
    tile.animate = (...how) => { animate(...how); tile.top += 24; };
  }
  openHomePage(grid);
  assert.deepEqual(findHidden(grid), [false, false]);
  scrollTo(...grid.children);
  assert.deepEqual(countRises(grid), [1, 1]);
});

test("a single tile rises at once", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400]);
  openHomePage(grid);
  assert.equal(grid.children[0].animations[0].timing.delay, 0);
});


//SECTION - the first time the visitor scrolls to a tile

test("a tile further down waits, and rises once when it comes into view", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 750, 850]);
  openHomePage(grid);
  assert.deepEqual(findHidden(grid), [false, true, true]);

  const second = grid.children[1];
  scrollTo(second);
  assert.deepEqual(countRises(grid), [1, 1, 0]);
  assert.deepEqual(findHidden(grid), [false, false, true]);

  scrollTo(...grid.children); // away and back
  scrollTo(...grid.children);
  assert.deepEqual(countRises(grid), [1, 1, 1]);
});

test("tiles without a link each rise once", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 750, 850]); // the first one is in view, and the others still have to wait
  openHomePage(grid);
  assert.deepEqual(findHidden(grid), [false, true, true]);
  scrollTo(grid.children[1], grid.children[2]);
  assert.deepEqual(countRises(grid), [1, 1, 1]);
});

test("the keyboard focus makes a waiting tile visible at once", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 750]);
  openHomePage(grid);

  focus(grid, 1);
  assert.deepEqual(findHidden(grid), [false, false]);
  scrollTo(...grid.children);
  assert.deepEqual(countRises(grid), [1, 0]);
});

test("the keyboard focus ends a rise that is still going on", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 750]);
  openHomePage(grid);
  scrollTo(grid.children[1]);
  focus(grid, 1);

  assert.ok(!grid.children[0].animations[0].finished);
  assert.equal(grid.children[1].animations[0].finished, true);
});


//SECTION - after a search, and later visits

test("after a search the results in view are simply there", async () => {
  const openHomePage = await loadPage();
  const grid = makeGrid([400, 750, 850]);
  const rise = openHomePage(grid);

  grid.children[2].top = 400; // the search moved it up
  grid.children[0].top = 850;
  rise.update();
  assert.deepEqual(findHidden(grid), [false, true, false]);
  scrollTo(...grid.children);
  assert.deepEqual(countRises(grid), [1, 1, 0]); // the first two rise once
});

test("One Piece arriving late waits when it is further down, and is simply there in view", async () => {
  const openHomePage = await loadPage();
  const below = makeGrid([400]);
  const rise = openHomePage(below);
  below.children.push(makeTile("one-piece", 750));
  rise.update();
  assert.deepEqual(findHidden(below), [false, true]);

  const openAgain = await loadPage();
  const inView = makeGrid([400]);
  const secondRise = openAgain(inView);
  inView.children.push(makeTile("one-piece", 500));
  secondRise.update();
  assert.deepEqual(findHidden(inView), [false, false]);
  assert.deepEqual(countRises(inView), [1, 0]);
});

test("coming back to the home page, only a tile that was never in view can still rise", async () => {
  const openHomePage = await loadPage();
  const before = makeGrid([400, 750, 850]);
  const rise = openHomePage(before);
  scrollTo(before.children[1]);
  rise.stop();
  assert.equal(watched.size, 0);

  const grid = makeGrid([400, 750, 850]);
  openHomePage(grid);
  assert.deepEqual(countRises(grid), [0, 0, 0]);
  assert.deepEqual(findHidden(grid), [false, false, true]);
  scrollTo(...grid.children);
  assert.deepEqual(countRises(grid), [0, 0, 1]);
});


//SECTION - without movement

test("with reduced motion every tile is simply there", async () => {
  const openHomePage = await loadPage();
  lessMovement = true;
  const grid = makeGrid([400, 750]);
  const rise = openHomePage(grid);
  rise.update();

  assert.deepEqual(countRises(grid), [0, 0]);
  assert.deepEqual(findHidden(grid), [false, false]);
});
