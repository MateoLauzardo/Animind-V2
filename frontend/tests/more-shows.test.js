import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { megaShows, moreOnMega } from "../js/mega-shows.js";
import { moreShows, ONE_PIECE_ON_MEGA, withOnePiece } from "../js/more-shows.js";
import { makeShowCard } from "../js/show-card.js";
import { fromApi, fromMega } from "../js/show-list.js";
import { fakeDocument } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the shows from the old site

test("no title, link or image is there twice, also not in the other list", () => {
  const all = [...megaShows, ...moreShows];
  assert.equal(moreShows.length, 17);
  for (const part of ["title", "link", "image"]) {
    const values = all.map((show) => show[part]).filter((value) => value !== null);
    assert.equal(new Set(values).size, values.length, part);
  }
  assert.ok(!moreShows.some((show) => show.link === moreOnMega.get("one-piece")));
});

test("every link is one whole Mega folder, and every image is there and small enough", () => {
  for (const show of moreShows) {
    assert.ok(show.link === null || /^https:\/\/mega\.nz\/folder\/[\w-]{8}#[\w-]{22}$/.test(show.link), show.title);
  }
  for (const image of [...moreShows.map((show) => `images/${show.image}`), ONE_PIECE_ON_MEGA.image]) {
    const file = new URL(`../${image}`, import.meta.url);
    assert.ok(existsSync(file), image);
    assert.ok(statSync(file).size < 150 * 1024, image);
  }
});

test("a show without a link says Coming soon and can't be clicked", () => {
  const card = makeShowCard(fromMega({ title: "Test show", link: null, image: "test.jpg" }));
  assert.equal(card.tag, "div");
  assert.equal(card.href, undefined);
  assert.ok(card.textContent.includes("Coming soon"));
});


//SECTION - One Piece, with and without the API

test("without One Piece in the API its Mega folder is there, and the test show isn't", () => {
  const shows = withOnePiece([fromApi({ slug: "compose-test", title: "Compose Test", thumbnail_url: null })]);
  assert.deepEqual(shows, [ONE_PIECE_ON_MEGA]);
});

test("One Piece from the API keeps its own page and its own image", () => {
  const [show] = withOnePiece([fromApi({ slug: "one-piece", title: "One Piece", thumbnail_url: null })]);
  assert.equal(show.address, "#/shows/one-piece");
  assert.equal(show.label, "Watch here");
  assert.equal(show.image, "images/one-piece.jpg");

  const [own] = withOnePiece([fromApi({ slug: "one-piece", title: "One Piece", thumbnail_url: "a.jpg" })]);
  assert.equal(own.image, "a.jpg");
});
