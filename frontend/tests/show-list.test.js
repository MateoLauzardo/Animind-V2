import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseView, countText, fromApi, searchShows, sortShows } from "../js/show-list.js";
import { shows as apiShows } from "./fixtures/shows.js";

const shows = apiShows.map(fromApi);

function titlesOf(list) {
  return list.map((show) => show.title);
}


//SECTION - from the API to the list

test("a show from the API gets its page, its label and its image", () => {
  assert.deepEqual(fromApi(apiShows[0]), {
    title: "One Piece",
    image: "http://storage.test/thumbnails/shows/one-piece.jpg",
    address: "#/shows/one-piece",
    label: "Watch here",
  });
});

test("a show without an image gets null, so the page uses the placeholder", () => {
  const show = { slug: "a", title: "A" };

  assert.equal(fromApi(show).image, null);
  assert.equal(fromApi({ ...show, thumbnail_url: null }).image, null);
  assert.equal(fromApi({ ...show, thumbnail_url: "" }).image, null);
});


//SECTION - search

test("search ignores capitals and spaces at the ends", () => {
  for (const text of ["one piece", "ONE PIECE", "  One Piece  ", "piece"]) {
    assert.deepEqual(titlesOf(searchShows(shows, text)), ["One Piece"], text);
  }
});

test("an empty search keeps every show", () => {
  assert.equal(searchShows(shows, "").length, 3);
  assert.equal(searchShows(shows, "   ").length, 3);
});


//SECTION - sort

test("A to Z and Z to A", () => {
  assert.deepEqual(titlesOf(sortShows(shows, "A to Z")), ["One Piece", "Test show A", "Test show B"]);
  assert.deepEqual(titlesOf(sortShows(shows, "Z to A")), ["Test show B", "Test show A", "One Piece"]);
});

test("sorting ignores capitals and accents, and puts 2 before 10", () => {
  const list = [{ title: "Show 10" }, { title: "élan" }, { title: "show 2" }, { title: "Zed" }];

  assert.deepEqual(titlesOf(sortShows(list, "A to Z")), ["élan", "show 2", "Show 10", "Zed"]);
});

test("sorting leaves the original list alone", () => {
  const before = titlesOf(shows);
  sortShows(shows, "Z to A");
  assert.deepEqual(titlesOf(shows), before);
});


//SECTION - what the page displays

test("an empty list, nothing matches, or the shows in order", () => {
  assert.deepEqual(chooseView([], "", "A to Z"), { kind: "empty", shows: [] });
  // no shows at all stays "empty", whatever is in the search box
  assert.equal(chooseView([], "one", "A to Z").kind, "empty");
  assert.deepEqual(chooseView(shows, "zzz", "A to Z"), { kind: "no-match", shows: [] });

  const view = chooseView(shows, " TEST ", "Z to A");
  assert.equal(view.kind, "list");
  assert.deepEqual(titlesOf(view.shows), ["Test show B", "Test show A"]);
});

test("the count says show or shows", () => {
  assert.equal(countText(0), "0 shows");
  assert.equal(countText(1), "1 show");
  assert.equal(countText(38), "38 shows");
});
