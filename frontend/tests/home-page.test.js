import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { makeHomePage } from "../js/home-page.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { shows } from "./fixtures/shows.js";

globalThis.document = fakeDocument;
globalThis.matchMedia = () => ({ matches: true }); // reduced motion, nothing moves
globalThis.window = { innerHeight: 900, matchMedia: globalThis.matchMedia };
globalThis.ResizeObserver = function FakeResizeObserver() {
  return { observe: () => {}, disconnect: () => {} };
};
globalThis.requestAnimationFrame = () => {};

let answerShows; // gives the answer of GET /shows

beforeEach(() => {
  globalThis.fetch = (address) => new Promise((resolve) => {
    if (address.includes("/shows?")) {
      answerShows = (list) => resolve(Response.json(list));
    } else {
      resolve(Response.json([])); // no popular clips
    }
  });
});

async function openHomePage() {
  const page = makeHomePage();
  answerShows([shows[0]]); // One Piece
  await new Promise((resolve) => setTimeout(resolve, 5));

  const root = fakeDocument.createElement("main");
  root.append(...page.parts);
  const grid = findAll(root, (part) => part.className === "card-grid shows")[0];
  const inputs = findAll(root, (part) => part.tag === "input");
  return {
    tiles: () => [...grid.children],
    titles: () => grid.children.map((tile) => findAll(tile, (part) => part.tag === "span"
      && ["hidden-text", "show-card-title"].includes(part.className))[0].textContent),
    count: () => findAll(root, (part) => part.className === "details show-count")[0].textContent,
    search: (text) => {
      const input = inputs.find((one) => one.type === "search");
      input.value = text;
      input.dispatchEvent(new Event("input"));
    },
    sort: (order) => {
      for (const input of inputs.filter((one) => one.name === "Sort")) {
        input.checked = input.value === order;
      }
      inputs.find((one) => one.value === order).dispatchEvent(new Event("change"));
    },
  };
}


//SECTION - the chips

test("every filter and sort chip has a check mark for when it is chosen", () => {
  const root = fakeDocument.createElement("main");
  root.append(...makeHomePage().parts);
  const chips = findAll(root, (part) => part.className === "chip");
  assert.equal(chips.length, 5);
  for (const chip of chips) {
    const [use] = findAll(chip, (part) => part.tag === "use");
    assert.equal(use.attributes.href, "#icon-check", chip.textContent);
  }
});


//SECTION - the tiles are kept

test("searching naruto leaves Naruto and Naruto Shippuden, the same tiles as before", async () => {
  const page = await openHomePage();
  assert.equal(page.count(), "43 shows");
  const before = new Map(page.titles().map((title, i) => [title, page.tiles()[i]]));

  page.search("naruto");
  assert.deepEqual(page.titles(), ["Naruto", "Naruto Shippuden"]);
  assert.equal(page.count(), "2 shows");
  assert.equal(page.tiles()[0], before.get("Naruto"));
  assert.equal(page.tiles()[1], before.get("Naruto Shippuden"));

  page.search("");
  assert.deepEqual(page.tiles(), [...before.values()]);
});

test("Z to A reverses the order, also when it is chosen twice quickly", async () => {
  const page = await openHomePage();
  const before = page.tiles();

  page.sort("Z to A");
  assert.deepEqual(page.tiles(), [...before].reverse());
  page.sort("A to Z");
  page.sort("Z to A");
  page.sort("Z to A");
  assert.deepEqual(page.tiles(), [...before].reverse());
  assert.equal(page.count(), "43 shows");
});
