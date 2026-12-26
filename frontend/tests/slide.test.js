import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { slideTiles } from "../js/slide.js";

globalThis.window = { innerHeight: 700 };
globalThis.getComputedStyle = (tile) => ({ opacity: tile.opacity });

let lessMovement;
globalThis.matchMedia = () => ({ matches: lessMovement });
beforeEach(() => {
  lessMovement = false;
});

// the scroll window, from 400 to 800. The browser window ends at 700
function makeScrollBox() {
  return { scrollTop: 0, getBoundingClientRect: () => ({ top: 400, bottom: 800 }) };
}

// A tile of 240 x 135. left and top are its place in the page. moved is how far a movement has brought it
// away from there, until that is cancelled
function makeTile(left, top) {
  const tile = {
    offsetLeft: left, offsetTop: top, moved: 0, opacity: "1", started: [],
    getBoundingClientRect: () => ({
      left: tile.offsetLeft, top: tile.offsetTop + tile.moved, bottom: tile.offsetTop + tile.moved + 135,
      width: 240,
    }),
    getAnimations: () => [{ cancel: () => { tile.moved = 0; tile.cancelled = true; } }],
    animate: (frames, timing) => { tile.started.push({ start: frames[0], end: frames[1], timing }); },
  };
  return tile;
}

function makeGrid(...children) {
  return { children: children, animate: () => {} };
}

function place(tile, left, top) {
  tile.offsetLeft = left;
  tile.offsetTop = top;
}


//SECTION - what moves

test("a tile that stays slides from its old place, and a new one fades in", () => {
  const stays = makeTile(244, 539);
  const arrives = makeTile(244, 400);
  const grid = makeGrid(makeTile(0, 400), stays);

  slideTiles(grid, makeScrollBox(), () => {
    grid.children = [stays, arrives];
    place(stays, 0, 400);
  });

  assert.deepEqual(stays.started, [{
    start: { opacity: "1", transform: "translate(244px, 139px)" },
    end: { opacity: 1, transform: "none" },
    timing: { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)" },
  }]);
  assert.deepEqual(arrives.started[0].start, { opacity: 0, transform: "none" });
});

test("a quick second change starts from where the tile is now", () => {
  const tile = makeTile(0, 400);
  tile.moved = 60; // halfway the first movement
  tile.opacity = "0.4";
  const grid = makeGrid(tile);

  slideTiles(grid, makeScrollBox(), () => place(tile, 0, 539));
  assert.equal(tile.cancelled, true);
  assert.equal(tile.started.length, 1);
  assert.deepEqual(tile.started[0].start, { opacity: "0.4", transform: "translate(0px, -79px)" });
});

test("a tile that keeps its place goes on with what it was doing", () => {
  const first = makeTile(0, 400);
  const second = makeTile(244, 400);
  const grid = makeGrid(first, second);

  slideTiles(grid, makeScrollBox(), () => place(second, 488, 400)); // One Piece arrives between them
  assert.equal(first.started.length, 0);
  assert.ok(!first.cancelled);
  assert.equal(second.started.length, 1);
});

test("a tile that wasn't in view fades in, and one that stays out of view doesn't move", () => {
  const below = makeTile(0, 900);
  const comesIntoView = makeTile(0, 1100);
  const grid = makeGrid(below, comesIntoView);

  slideTiles(grid, makeScrollBox(), () => {
    place(below, 0, 1000);
    place(comesIntoView, 0, 400);
  });
  assert.equal(below.started.length, 0);
  assert.deepEqual(comesIntoView.started[0].start, { opacity: 0, transform: "none" });
});


//SECTION - without movement

test("with reduced motion the change happens and nothing moves", () => {
  lessMovement = true;
  const tile = makeTile(0, 400);
  let changes = 0;
  slideTiles(makeGrid(tile), makeScrollBox(), () => {
    changes += 1;
    place(tile, 0, 539);
  });
  assert.equal(changes, 1);
  assert.equal(tile.started.length, 0);
});

test("a browser that can't animate still makes the change", () => {
  let changes = 0;
  slideTiles({ children: [] }, makeScrollBox(), () => { changes += 1; });
  assert.equal(changes, 1);
});
