import { test } from "node:test";
import assert from "node:assert/strict";
import { shows } from "./fixtures/shows.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";


//SECTION - the test data matches the real examples in specs/context/plan.md

test("One Piece has all 15 episodes, with clip ids 1 to 15", () => {
  assert.equal(onePieceClips.length, 15);

  for (let i = 0; i < 15; i++) {
    assert.equal(onePieceClips[i].id, i + 1);
  }
});

test("clip 12 is Episode 25, about 399 MiB", () => {
  const clip = onePieceClips.find((clip) => clip.id === 12);

  assert.equal(clip.title, "Episode 25");
  assert.equal(Math.round(clip.size_bytes / 1024 / 1024), 399);
});


//SECTION - the test data has the fields the API sends

test("every show has the API's fields", () => {
  for (const show of shows) {
    for (const field of ["id", "slug", "title", "thumbnail_key"]) {
      assert.ok(field in show, `${show.slug} has no ${field}`);
    }
  }
});

test("every clip has the API's fields and belongs to One Piece", () => {
  const onePiece = shows.find((show) => show.slug === "one-piece");
  const fields = ["id", "show_id", "title", "file_key", "size_bytes", "duration_seconds",
    "download_count", "status"];

  for (const clip of onePieceClips) {
    for (const field of fields) {
      assert.ok(field in clip, `clip ${clip.id} has no ${field}`);
    }
    assert.equal(clip.show_id, onePiece.id);
    assert.equal(clip.status, "approved");
  }
});

// the pages have to handle all of these, so the test data must contain them
test("thumbnails can be a link, null or missing, and a duration can be null", () => {
  assert.equal(typeof shows[0].thumbnail_url, "string");
  assert.equal(shows[1].thumbnail_url, null);
  assert.equal("thumbnail_url" in shows[2], false);

  assert.ok(onePieceClips.some((clip) => clip.thumbnail_url === null));
  assert.ok(onePieceClips.some((clip) => clip.duration_seconds === null));
});
