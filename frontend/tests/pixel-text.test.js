import { test } from "node:test";
import assert from "node:assert/strict";
import { makePixelHeading, makePixelText, pixelPath } from "../js/pixel-text.js";
import { fakeDocument } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - words in pixel letters

test("a letter is 5 pixels wide, with 1 between two letters", () => {
  assert.equal(pixelPath("T").width, 5);
  assert.equal(pixelPath("A→Z").width, 17);
  assert.ok(pixelPath("T").path.startsWith("M0 0h5v1h-5z")); // the bar on top
});

test("a letter that isn't drawn yet is an error, and not a gap", () => {
  assert.throws(() => pixelPath("Q"), /no pixel letter/);
});

test("screen readers get the normal words", () => {
  assert.equal(makePixelHeading("Collection").textContent, "Collection");
  const [picture, spoken] = makePixelText("A → Z", "A to Z");
  assert.equal(picture.attributes["aria-hidden"], "true");
  assert.equal(spoken.textContent, "A to Z");
});
