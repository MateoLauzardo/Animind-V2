import { test } from "node:test";
import assert from "node:assert/strict";
import { clipButtonName, clipCountText, downloadsText, durationText, sizeText } from "../js/clip-text.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

const clip12 = onePieceClips.find((clip) => clip.id === 12);


//SECTION - size and counts

test("clip 12 is Episode 25 and shows 399 MiB", () => {
  assert.equal(clip12.title, "Episode 25");
  assert.equal(sizeText(clip12.size_bytes), "399 MiB");
});

test("a tiny file doesn't show 0 MiB", () => {
  assert.equal(sizeText(0), "Under 1 MiB");
  assert.equal(sizeText(1000), "Under 1 MiB");
  assert.equal(sizeText(1024 * 1024), "1 MiB");
});

test("one download or clip has no s", () => {
  assert.equal(downloadsText(0), "0 downloads");
  assert.equal(downloadsText(1), "1 download");
  assert.equal(downloadsText(12), "12 downloads");
  assert.equal(clipCountText(1), "1 clip");
  assert.equal(clipCountText(15), "15 clips");
});


//SECTION - duration

test("a duration reads 23:40 or 1:02:05", () => {
  assert.equal(durationText(1420), "23:40");
  assert.equal(durationText(3725), "1:02:05");
  assert.equal(durationText(5), "0:05");
});

test("an unknown duration shows nothing, and never 0:00", () => {
  assert.equal(durationText(null), null);
  assert.equal(durationText(undefined), null);
  assert.equal(durationText(0), null);
});


//SECTION - the name of the clip button for screen readers

test("the button says the title first, then the duration", () => {
  assert.equal(clipButtonName(clip12), "Play Episode 25, 23 minutes 40 seconds");
  assert.equal(clipButtonName({ title: "A", duration_seconds: 3661 }), "Play A, 1 hour 1 minute 1 second");
  assert.equal(clipButtonName({ title: "A", duration_seconds: 3600 }), "Play A, 1 hour");
});

test("the button leaves out a duration the API doesn't know", () => {
  const clip3 = onePieceClips.find((clip) => clip.id === 3);

  assert.equal(clip3.duration_seconds, null);
  assert.equal(clipButtonName(clip3), "Play Test episode 3");
});
