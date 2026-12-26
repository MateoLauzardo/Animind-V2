import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { loadShow } from "../js/load-show.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";
import { shows } from "./fixtures/shows.js";

const realFetch = globalThis.fetch;
const realError = console.error;

afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

function makeAnswer(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: { "Content-Type": "application/json" },
  });
}

// clips and titles are the answers, or promises of them that a test keeps waiting
function makeFakeFetch(clips, titles) {
  globalThis.fetch = async (address) => (address.includes("/clips") ? clips : titles);
}

// writes down everything the page is told, in order
function makeFakePage() {
  const told = [];
  return {
    told: told,
    setTitle: (title) => told.push(title),
    showClips: (clips) => told.push(`${clips.length} clips`),
    showProblem: (error) => told.push(error.kind),
  };
}

// long enough for every answer that is already there
function wait() {
  return new Promise((resolve) => setTimeout(resolve, 20));
}


//SECTION - the title is slow

test("the clips show while the title hasn't arrived, and the title replaces the slug", async () => {
  let sendTitles;
  makeFakeFetch(makeAnswer(onePieceClips), new Promise((resolve) => { sendTitles = resolve; }));
  const page = makeFakePage();

  const loading = loadShow("one-piece", page);
  await wait();
  assert.deepEqual(page.told, ["one-piece", "15 clips"]);

  sendTitles(makeAnswer(shows));
  await loading;
  assert.deepEqual(page.told, ["one-piece", "15 clips", "One Piece"]);
});

test("a title that arrives first isn't replaced by the slug", async () => {
  let sendClips;
  makeFakeFetch(new Promise((resolve) => { sendClips = resolve; }), makeAnswer(shows));
  const page = makeFakePage();

  const loading = loadShow("one-piece", page);
  await wait();
  sendClips(makeAnswer(onePieceClips));
  await loading;
  assert.deepEqual(page.told, ["One Piece", "One Piece", "15 clips"]);
});


//SECTION - something fails

test("a failed title lookup changes nothing else", async () => {
  console.error = () => {}; // the problem is logged on purpose
  makeFakeFetch(makeAnswer(onePieceClips), makeAnswer({ error: "broken" }, 500));
  const page = makeFakePage();

  await loadShow("one-piece", page);
  assert.deepEqual(page.told, ["one-piece", "15 clips"]);
});

test("a show that doesn't exist says so", async () => {
  makeFakeFetch(makeAnswer({ error: "show not found: nope" }, 404), makeAnswer(shows));
  const page = makeFakePage();

  await loadShow("nope", page);
  assert.deepEqual(page.told, ["Show not found", "not-found"]);
});

test("a title that arrives late doesn't replace 'Show not found'", async () => {
  let sendTitles;
  makeFakeFetch(makeAnswer({ error: "show not found: one-piece" }, 404),
    new Promise((resolve) => { sendTitles = resolve; }));
  const page = makeFakePage();

  const loading = loadShow("one-piece", page);
  await wait();
  sendTitles(makeAnswer(shows));
  await loading;
  assert.deepEqual(page.told, ["Show not found", "not-found"]);
});

test("clips that can't load keep the title that is there", async () => {
  let sendClips;
  makeFakeFetch(new Promise((resolve) => { sendClips = resolve; }), makeAnswer(shows));
  const page = makeFakePage();

  const loading = loadShow("one-piece", page);
  await wait();
  sendClips(makeAnswer({ error: "broken" }, 500));
  await loading;
  assert.deepEqual(page.told, ["One Piece", "One Piece", "failed"]);
});
