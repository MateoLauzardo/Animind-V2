import { test } from "node:test";
import assert from "node:assert/strict";
import { makeClipCard } from "../js/show-page.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

globalThis.document = fakeDocument;

function makeCard(id) {
  return makeClipCard(onePieceClips.find((clip) => clip.id === id), () => {});
}

function imagesOf(card) {
  return findAll(card, (part) => part.tag === "img");
}

function textOf(card, className) {
  return findAll(card, (part) => part.className === className).map((part) => part.textContent);
}


//SECTION - thumbnails

test("Episode 25 shows its thumbnail, with the duration on it", () => {
  const card = makeCard(12);
  const [image] = imagesOf(card);

  assert.equal(image.src, "http://storage.test/thumbnails/clips/12.jpg");
  assert.equal(image.alt, ""); // the title is on the card as text
  assert.deepEqual(textOf(image.parent, "clip-duration"), ["23:40"]);
});

test("a clip without a thumbnail has the placeholder with its first letter", () => {
  for (const clip of onePieceClips) {
    if (clip.id !== 12) {
      const card = makeCard(clip.id);
      assert.equal(imagesOf(card).length, 0);
      assert.deepEqual(textOf(card, "thumbnail-letter"), ["T"]);
    }
  }
});

test("a thumbnail whose link has expired gives the placeholder, not a broken image", () => {
  const card = makeCard(12);
  imagesOf(card)[0].dispatchEvent(new Event("error"));

  assert.equal(imagesOf(card).length, 0);
  assert.deepEqual(textOf(card, "thumbnail-letter"), ["E"]);
  assert.deepEqual(textOf(card, "clip-duration"), ["23:40"]);
  assert.deepEqual(textOf(card, "clip-title"), ["Episode 25"]);
});
