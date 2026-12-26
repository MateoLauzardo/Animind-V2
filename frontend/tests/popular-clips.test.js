import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { makePopularClips } from "../js/popular-clips.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

const POPULAR = "http://localhost:5000/clips/popular?limit=10";

globalThis.document = fakeDocument;
globalThis.window = { innerHeight: 900 };
globalThis.matchMedia = () => ({ matches: true }); // reduced motion, so nothing moves in here
console.error = () => {}; // the errors in here are made on purpose

// The ten One Piece clips with the most downloads, as the API gives them: clip 15 first, Episode 25 fourth
const popular = [...onePieceClips].sort((a, b) => b.download_count - a.download_count).slice(0, 10)
  .map((clip) => ({ ...clip, show_slug: "one-piece", show_title: "One Piece" }));

let asked; // every address that was asked for
let answers; // what the API answers to each address

beforeEach(() => {
  asked = [];
  answers = {};
  globalThis.fetch = async (address) => {
    asked.push(address);
    if (!(address in answers)) {
      throw new TypeError("no connection");
    }
    const [status, body] = answers[address];
    return Response.json(body, { status: status });
  };
});

async function open() {
  const part = makePopularClips();
  await new Promise((resolve) => setTimeout(resolve, 5));
  return part;
}

function textOf(box, className) {
  return findAll(box, (part) => part.className === className).map((part) => part.textContent);
}


//SECTION - the clips

test("the clips are in the order of the API, with the name of their show", async () => {
  answers[POPULAR] = [200, popular];
  const { box } = await open();

  assert.equal(box.hidden, false);
  assert.deepEqual(asked, [POPULAR]);
  assert.deepEqual(textOf(box, "clip-title"), popular.map((clip) => clip.title));
  assert.equal(textOf(box, "clip-title")[3], "Episode 25");
  assert.deepEqual(textOf(box, "details clip-show"), Array(10).fill("One Piece"));
});

test("a click opens the pop-up, and leaving the page closes it", async () => {
  answers[POPULAR] = [200, popular];
  const { box, leave } = await open();
  const card = findAll(box, (part) => part.className === "clip-open")[3];
  assert.equal(card.attributes["aria-label"], "Play Episode 25 from One Piece, 23 minutes 40 seconds");

  card.dispatchEvent(new Event("click"));
  const popup = fakeDocument.body.children.at(-1);
  assert.equal(popup.open, true);
  assert.ok(popup.textContent.includes("Episode 25"));
  assert.equal(asked.at(-1), "http://localhost:5000/clips/12/preview-url");

  leave();
  assert.equal(popup.open, false);
});


//SECTION - nothing to show

test("without clips there is nothing, not even the heading", async () => {
  answers[POPULAR] = [200, []];
  const { box } = await open();
  assert.equal(box.hidden, true);
  assert.equal(box.children.length, 0);
});

test("without a good answer there is nothing", async () => {
  const offline = await open();
  assert.equal(offline.box.hidden, true);

  answers[POPULAR] = [404, { error: "not found" }]; // an API from before popular clips
  const old = await open();
  assert.equal(old.box.hidden, true);
  assert.equal(old.box.children.length, 0);
});
