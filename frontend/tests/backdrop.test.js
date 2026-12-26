import { test } from "node:test";
import assert from "node:assert/strict";
import { burst, moveShape } from "../js/backdrop.js";

function makeShape() {
  return { x: 0.5, y: 0.5, angle: 0, spin: 1, extra: 0, moveX: 0, moveY: 0, speedX: 0, speedY: 0 };
}

function run(shape, mouse, frames) {
  for (let i = 0; i < frames; i++) {
    moveShape(shape, mouse, 1000, 800, 1 / 60);
  }
}


//SECTION - the shapes in the background

test("a shape moves away from the mouse and comes back", () => {
  const shape = makeShape();
  run(shape, { x: 450, y: 400 }, 30); // the mouse is on its left
  assert.ok(shape.moveX > 10);
  assert.equal(Math.round(shape.moveY), 0);

  run(shape, null, 600);
  assert.ok(Math.abs(shape.moveX) < 1);
});

test("a mouse far away changes nothing, and the shape keeps turning", () => {
  const shape = makeShape();
  run(shape, { x: 10, y: 10 }, 60);
  assert.equal(shape.moveX, 0);
  assert.ok(Math.abs(shape.angle - 1) < 0.001);
});

test("sparks before the background has started do nothing", () => {
  burst(10, 10);
});
