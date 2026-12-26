import { test } from "node:test";
import assert from "node:assert/strict";
import { updateItems } from "../js/grid.js";
import { megaShows } from "../js/mega-shows.js";
import { makeShowCard } from "../js/show-card.js";
import { fromApi, fromMega } from "../js/show-list.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { shows as apiShows } from "./fixtures/shows.js";

globalThis.document = fakeDocument;

const alchemist = fromMega(megaShows.find((show) => show.title === "Fullmetal Alchemist"));

function imagesOf(card) {
  return findAll(card, (element) => element.tag === "img");
}

function withClass(card, name) {
  return findAll(card, (element) => element.className === name);
}


//SECTION - the title on a card

test("a card with an image shows the image, and its name is hidden text", () => {
  const card = makeShowCard(alchemist);

  assert.equal(imagesOf(card)[0].src, "images/fullmetal-alchemist.jpg");
  assert.equal(withClass(card, "show-card-title").length, 0);
  assert.equal(withClass(card, "hidden-text")[0].textContent, "Fullmetal Alchemist");
});

test("a card without an image shows its title", () => {
  const card = makeShowCard(fromApi({ slug: "one-piece", title: "One Piece", thumbnail_url: null }));

  assert.equal(imagesOf(card).length, 0);
  assert.equal(withClass(card, "show-card-title")[0].textContent, "One Piece");
});

test("a card whose image can't load shows its title", () => {
  const card = makeShowCard(alchemist);

  imagesOf(card)[0].dispatchEvent(new Event("error"));
  assert.equal(imagesOf(card).length, 0);
  assert.equal(withClass(card, "show-card-title")[0].textContent, "Fullmetal Alchemist");
});

test("One Piece's image from the API works like the others, and keeps its label", () => {
  const card = makeShowCard(fromApi(apiShows[0]));
  assert.equal(imagesOf(card)[0].src, "http://storage.test/thumbnails/shows/one-piece.jpg");
  assert.equal(withClass(card, "show-card-title").length, 0);
  assert.equal(withClass(card, "hidden-text")[0].textContent, "One Piece");
  assert.equal(withClass(card, "show-card-label")[0].textContent, "Watch here");

  // the link has expired
  imagesOf(card)[0].dispatchEvent(new Event("error"));
  assert.equal(imagesOf(card).length, 0);
  assert.equal(withClass(card, "show-card-title")[0].textContent, "One Piece");
  assert.equal(withClass(card, "show-card-label")[0].textContent, "Watch here");
});


//SECTION - where a card goes

test("a Mega show opens its own folder in a new tab and says so", () => {
  const card = makeShowCard(alchemist);

  assert.equal(card.href, "https://mega.nz/folder/QDFjXCpY#hxFwmvSi8_avjMqxOPEHew");
  assert.equal(card.target, "_blank");
  assert.equal(card.rel, "noopener noreferrer");
  assert.equal(card.textContent, "Fullmetal AlchemistOpens on Mega in a new tab");
});

test("a stored show opens its page in the same tab", () => {
  const card = makeShowCard(fromApi(apiShows[0]));

  assert.equal(card.href, "#/shows/one-piece");
  assert.equal(card.target, undefined);
  assert.ok(card.textContent.endsWith("Watch here"));
});

test("only a stored show has a visible label", () => {
  const mega = makeShowCard(alchemist);
  assert.equal(withClass(mega, "show-card-label").length, 0);
  assert.equal(withClass(mega, "icon").length, 0);
  // the name and where it opens are both there for screen readers
  assert.deepEqual(withClass(mega, "hidden-text").map((part) => part.textContent),
    ["Fullmetal Alchemist", "Opens on Mega in a new tab"]);

  const stored = makeShowCard(fromApi(apiShows[0]));
  assert.equal(withClass(stored, "show-card-label")[0].textContent, "Watch here");
});


//SECTION - a show that arrives later

test("a card that arrives late doesn't move the others, so they keep the focus", () => {
  const list = document.createElement("ul");
  const [first, late, last] = ["li", "li", "li"].map((tag) => document.createElement(tag));

  updateItems(list, [first, last]);
  updateItems(list, [first, late, last]);
  assert.deepEqual(list.children, [first, late, last]);
  assert.deepEqual([first.moves, late.moves, last.moves], [1, 1, 1]);
});

test("the list follows a search and a new order", () => {
  const list = document.createElement("ul");
  const [a, b, c] = ["li", "li", "li"].map((tag) => document.createElement(tag));

  updateItems(list, [a, b, c]);
  updateItems(list, [b]);
  assert.deepEqual(list.children, [b]);
  updateItems(list, [c, b, a]);
  assert.deepEqual(list.children, [c, b, a]);
});
