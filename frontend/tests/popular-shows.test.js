import { test } from "node:test";
import assert from "node:assert/strict";
import { makePopularShows, POPULAR, popularShows } from "../js/popular-shows.js";
import { ONE_PIECE_ON_MEGA } from "../js/more-shows.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the moving row

test("every popular show has its link and its image", () => {
  const shows = popularShows(ONE_PIECE_ON_MEGA);
  assert.equal(shows.length, POPULAR.length + 1);
  assert.ok(shows[0].address.startsWith("https://mega.nz/"));
  for (const show of shows) {
    assert.ok(show.address && show.image, show.title);
  }
});

test("the second row is left out for the keyboard and screen readers", () => {
  const rows = findAll(makePopularShows().box, (part) => part.tag === "ul");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].inert, undefined);
  assert.equal(rows[1].inert, true);
  assert.equal(rows[1].attributes["aria-hidden"], "true");
});
