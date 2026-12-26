import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { closeClipMenu } from "../js/clip-menu.js";
import { makeClipCard } from "../js/show-page.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

const clip12 = onePieceClips.find((clip) => clip.id === 12); // Episode 25
const DOWNLOAD = "http://localhost:5000/clips/12/download-url";

globalThis.document = fakeDocument;
console.error = () => {}; // the errors in here are made on purpose

let requests; // every request that was made: { address, answer(status, body) }
let visited; // where the browser was sent for a download
let opened; // every time the pop-up was asked for: [clip id, button]

// The requests wait until a test answers them. No real API is called
beforeEach(() => {
  closeClipMenu();
  requests = [];
  visited = [];
  opened = [];
  globalThis.window = { innerHeight: 900, location: { assign: (address) => visited.push(address) } };
  globalThis.fetch = (address) => new Promise((resolve) => {
    requests.push({
      address: address,
      answer: (status, body) => resolve(Response.json(body, { status: status })),
    });
  });
});

// lets everything that waits for an answer finish
async function answerLast(status, body) {
  requests.at(-1).answer(status, body);
  await new Promise((resolve) => setTimeout(resolve, 5));
}

function makeCard(clip = clip12) {
  const card = makeClipCard(clip, (chosen, button) => opened.push([chosen.id, button]));
  const button = findAll(card, (part) => part.className === "icon-button")[0];
  const menu = findAll(card, (part) => part.className === "menu")[0];
  const [preview, download] = menu.children;
  return { card, button, menu, preview, download };
}

function click(button) {
  button.dispatchEvent(new Event("click"));
}

function press(key) {
  const event = new Event("keydown", { cancelable: true });
  event.key = key;
  fakeDocument.dispatchEvent(event);
}


//SECTION - opening and closing

test("opening the menu of Episode 25 asks for nothing and doesn't open the pop-up", () => {
  const { button, menu, preview, download } = makeCard();
  assert.equal(button.attributes["aria-label"], "Options for Episode 25");
  assert.equal(menu.hidden, true);

  click(button);
  assert.equal(menu.hidden, false);
  assert.equal(button.attributes["aria-expanded"], "true");
  assert.equal(preview.textContent, "Quick preview");
  assert.equal(download.textContent, "Download");
  assert.equal(requests.length, 0);
  assert.equal(opened.length, 0);

  click(button);
  assert.equal(menu.hidden, true);
  assert.equal(button.attributes["aria-expanded"], "false");
});

test("the menu button is outside the button that opens the pop-up", () => {
  const { card, button } = makeCard();
  const open = findAll(card, (part) => part.className === "clip-open")[0];
  assert.equal(open.contains(button), false);
});

test("only one menu is open at a time", () => {
  const first = makeCard();
  const second = makeCard(onePieceClips[0]);
  click(first.button);
  click(second.button);

  assert.equal(first.menu.hidden, true);
  assert.equal(second.menu.hidden, false);
});

test("without room below, the menu opens above its button", () => {
  const { button, menu } = makeCard();
  menu.getBoundingClientRect = () => ({ bottom: 901 });
  click(button);
  assert.equal(menu.className, "menu above");

  // the visitor scrolled, and now it fits
  click(button);
  menu.getBoundingClientRect = () => ({ bottom: 900 });
  click(button);
  assert.equal(menu.className, "menu");
});

test("a click outside closes it, and the focus goes back to its button", () => {
  const { button, menu } = makeCard();
  click(button);
  fakeDocument.activeElement = fakeDocument.body; // what a browser does for a click on nothing
  fakeDocument.dispatchEvent(new Event("click"));

  assert.equal(menu.hidden, true);
  assert.equal(fakeDocument.activeElement, button);
});

test("a click on something that takes the focus leaves it there", () => {
  const { button, menu } = makeCard();
  const link = fakeDocument.createElement("a");
  click(button);
  link.focus();
  fakeDocument.dispatchEvent(new Event("click"));

  assert.equal(menu.hidden, true);
  assert.equal(fakeDocument.activeElement, link);
});


//SECTION - keyboard

test("the arrow keys move between the items, and Escape goes back to the button", () => {
  const { button, menu, preview, download } = makeCard();
  click(button);
  assert.equal(fakeDocument.activeElement, preview);

  press("ArrowDown");
  assert.equal(fakeDocument.activeElement, download);
  press("ArrowDown"); // from the last one to the first
  assert.equal(fakeDocument.activeElement, preview);
  press("ArrowUp");
  assert.equal(fakeDocument.activeElement, download);

  press("Escape");
  assert.equal(menu.hidden, true);
  assert.equal(fakeDocument.activeElement, button);

  // a closed menu leaves the keys alone
  press("ArrowDown");
  assert.equal(fakeDocument.activeElement, button);
});

test("Tab closes the menu", () => {
  const { button, menu } = makeCard();
  click(button);
  press("Tab");
  assert.equal(menu.hidden, true);
});


//SECTION - quick preview

test("Quick preview opens the pop-up, which gives the focus back to the menu button", () => {
  const { button, menu, preview } = makeCard();
  click(button);
  click(preview);

  assert.equal(menu.hidden, true);
  assert.deepEqual(opened, [[12, button]]);
  assert.equal(requests.length, 0); // the pop-up asks for its own link
});


//SECTION - download

test("Download asks for exactly one link for Episode 25", async () => {
  const { card, button, menu, download } = makeCard();
  click(button);
  click(download);
  assert.equal(menu.hidden, true);
  assert.equal(fakeDocument.activeElement, button);
  assert.equal(download.textContent, "Getting link…");
  assert.equal(download.attributes["aria-disabled"], "true");

  // once more while the first one waits
  click(button);
  click(download);
  assert.deepEqual(requests.map((request) => request.address), [DOWNLOAD]);

  await answerLast(200, { url: "http://storage.test/12.mp4?download" });
  assert.equal(requests.length, 1);
  assert.deepEqual(visited, ["http://storage.test/12.mp4?download"]);
  assert.equal(download.textContent, "Download");
  assert.equal(download.attributes["aria-disabled"], "false");
  assert.ok(!card.textContent.includes("Getting link…"));
});

test("when the download can't start, the card says so and Try again asks once more", async () => {
  const { card, button, download } = makeCard();
  click(button);
  click(download);
  await answerLast(500, { error: "broken" });
  assert.ok(card.textContent.includes("We couldn't start the download."));
  assert.equal(requests.length, 1); // nothing is asked again without a click

  click(findAll(card, (part) => part.textContent === "Try again" && part.tag === "button")[0]);
  assert.ok(!card.textContent.includes("We couldn't"));
  assert.equal(fakeDocument.activeElement, button);
  await answerLast(200, { url: "http://storage.test/12.mp4?download" });
  assert.equal(requests.length, 2);
  assert.equal(visited.length, 1);
});
