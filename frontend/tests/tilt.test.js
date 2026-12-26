import { test } from "node:test";
import assert from "node:assert/strict";
import { followPointer, MOST_TILT, tiltAt } from "../js/tilt.js";

let media; // the question the code asked the browser
let answer = true;
globalThis.matchMedia = (question) => {
  media = question;
  return { matches: answer };
};

// a card in a grid item of 240 x 135 that begins at (100, 50)
function makeCard() {
  const card = new EventTarget();
  card.values = {};
  card.style = {
    setProperty: (name, value) => { card.values[name] = value; },
  };
  card.parentElement = {
    getBoundingClientRect: () => ({ left: 100, top: 50, width: 240, height: 135 }),
  };
  followPointer(card);
  return card;
}

function point(card, type, x, y, pointerType = "mouse") {
  const event = new Event(type);
  event.clientX = x;
  event.clientY = y;
  event.pointerType = pointerType;
  card.dispatchEvent(event);
}


//SECTION - how far it turns

test("no tilt in the middle", () => {
  const { turnX, turnY } = tiltAt(120, 67.5, 240, 135);
  assert.equal(Math.abs(turnX), 0);
  assert.equal(Math.abs(turnY), 0);
});

test("the most at the edges, and the side under the pointer comes forward", () => {
  assert.equal(MOST_TILT, 6);
  assert.deepEqual(tiltAt(240, 135, 240, 135), { turnX: 6, turnY: -6 });
  assert.deepEqual(tiltAt(0, 0, 240, 135), { turnX: -6, turnY: 6 });
});

test("never more than the most", () => {
  for (const place of [-5000, -1, 0, 60, 135, 240, 241, 5000]) {
    const { turnX, turnY } = tiltAt(place, place, 240, 135);
    assert.ok(Math.abs(turnX) <= MOST_TILT);
    assert.ok(Math.abs(turnY) <= MOST_TILT);
  }
});


//SECTION - following the mouse

test("the tile and its glow follow the mouse", () => {
  answer = true;
  const card = makeCard();

  point(card, "pointermove", 340, 185);
  assert.deepEqual(card.values,
    { "--turn-x": "6deg", "--turn-y": "-6deg", "--glow-x": "120px", "--glow-y": "67.5px" });
});

test("no movement with reduced motion or without a mouse", () => {
  answer = false;
  const card = makeCard();
  point(card, "pointermove", 340, 185);
  assert.deepEqual(card.values, {});
  assert.equal(media, "(hover: hover) and (prefers-reduced-motion: no-preference)");
});

test("no movement for a finger on a screen that also has a mouse", () => {
  answer = true;
  const card = makeCard();
  point(card, "pointermove", 340, 185, "touch");
  assert.deepEqual(card.values, {});
});
