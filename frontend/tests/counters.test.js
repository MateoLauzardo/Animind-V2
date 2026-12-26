import { test } from "node:test";
import assert from "node:assert/strict";
import { COUNTERS, makeCounters, numberAt, numberText } from "../js/counters.js";
import { fakeDocument } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;
globalThis.matchMedia = () => ({ matches: true }); // reduced motion


//SECTION - the numbers

test("a counter goes from 0 to its number and never past it", () => {
  assert.equal(numberAt(1000, 0), 0);
  assert.ok(numberAt(1000, 0.5) > 500);
  assert.equal(numberAt(1000, 1), 1000);
  assert.equal(numberAt(1000, 3), 1000);
});

test("with reduced motion the end is there at once", () => {
  const text = makeCounters().textContent;
  for (const { number, name } of COUNTERS) {
    assert.ok(text.includes(name));
    assert.ok(text.includes(numberText(number)));
  }
  assert.equal(numberText(10000), "10,000+");
});
