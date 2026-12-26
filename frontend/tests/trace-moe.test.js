import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { episodeText, fitSize, readResult, searchImage } from "../js/trace-moe.js";
import { adultResult, makeAnswer, sureResult, unsureResult } from "./fixtures/trace-moe.js";

console.error = () => {}; // the errors in here are made on purpose

const file = new File(["a made-up image"], "screenshot.png", { type: "image/png" });
const stay = new AbortController().signal; // the visitor stays on the page
let sent; // every request: { address, options }

// No test calls the real trace.moe. Node can't read images, so the original file is sent here
beforeEach(() => {
  sent = [];
});

function fakeAnswer(body, status = 200) {
  globalThis.fetch = async (address, options) => {
    sent.push({ address: address, options: options });
    return typeof body === "string"
      ? new Response(body, { status: status })
      : Response.json(body, { status: status });
  };
}

async function errorKind(image = file, timeLimit = 1000) {
  try {
    await searchImage(image, stay, timeLimit);
  } catch (error) {
    return error.kind;
  }
  assert.fail("there was no error");
}


//SECTION - the size of the image

test("an image fits in 640 x 360, keeps its shape and never grows", () => {
  assert.deepEqual(fitSize(1920, 1080), { width: 640, height: 360 });
  assert.deepEqual(fitSize(1080, 1920), { width: 203, height: 360 });
  assert.deepEqual(fitSize(4000, 100), { width: 640, height: 16 });
  assert.deepEqual(fitSize(320, 180), { width: 320, height: 180 });
  assert.deepEqual(fitSize(10000, 1), { width: 640, height: 1 });
});


//SECTION - reading the results

test("a sure result has its title, episode, time and percentage", () => {
  assert.deepEqual(readResult([sureResult, unsureResult]),
    { title: "Test Anime", episode: "Episode 5", time: "12:34", percent: 96, sure: true });
});

test("under 90% is not sure, and is never rounded up to 90", () => {
  const result = readResult([unsureResult]);
  assert.equal(result.sure, false);
  assert.equal(result.percent, 89);
  assert.equal(readResult([{ ...sureResult, similarity: 0.9 }]).sure, true);
});

test("the title is english, then romaji, then native, then the file name", () => {
  const titles = { native: "テスト", romaji: "Tesuto", english: null };
  const withTitle = (title) => readResult([{ ...sureResult, anilist: { id: 1, title: title } }]).title;

  assert.equal(withTitle(titles), "Tesuto");
  assert.equal(withTitle({ ...titles, romaji: null }), "テスト");
  assert.equal(withTitle({ native: null, romaji: null, english: null }), "Test Anime - 05.mp4");
  assert.equal(readResult([{ ...sureResult, anilist: 1 }]).title, "Test Anime - 05.mp4");
});

test("an episode can be a number, a text, a list or unknown", () => {
  assert.equal(episodeText(5), "Episode 5");
  assert.equal(episodeText("OVA"), "Episode OVA");
  assert.equal(episodeText([1, 2]), "Episodes 1, 2");
  for (const unknown of [null, undefined, "", []]) {
    assert.equal(episodeText(unknown), null);
  }
});

test("the first second has a time too", () => {
  assert.equal(readResult([{ ...sureResult, at: 0.4 }]).time, "0:00");
});

test("an adult result is left out", () => {
  assert.equal(readResult([adultResult, sureResult]).title, "Test Anime");
  assert.equal(readResult([adultResult]), null);
  assert.equal(readResult([]), null);
});


//SECTION - asking trace.moe

test("the image is sent in the field that trace.moe reads, without a key", async () => {
  fakeAnswer(makeAnswer(sureResult));

  assert.equal((await searchImage(file, stay)).title, "Test Anime");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].address, "https://api.trace.moe/search?anilistInfo");
  assert.equal(sent[0].options.method, "POST");
  assert.equal(sent[0].options.headers, undefined);
  assert.deepEqual([...sent[0].options.body.keys()], ["image"]);
  assert.equal(sent[0].options.body.get("image").size, file.size);
});

test("every error has its own kind", async () => {
  const kinds = { 400: "unreadable", 413: "too-large", 429: "busy", 503: "busy", 504: "busy",
    500: "no-connection" };
  for (const [status, kind] of Object.entries(kinds)) {
    fakeAnswer({ error: "made up" }, Number(status));
    assert.equal(await errorKind(), kind, status);
    fakeAnswer("<h1>made up</h1>", Number(status));
    assert.equal(await errorKind(), kind, status);
  }
});

test("402 means used up or two searches at once", async () => {
  fakeAnswer({ quota: 100, quotaUsed: 100, error: "Search quota depleted" }, 402);
  assert.equal(await errorKind(), "used-up");
  fakeAnswer({ error: "Concurrency limit exceeded" }, 402);
  assert.equal(await errorKind(), "busy");
});

test("no answer, a slow answer and a strange answer", async () => {
  globalThis.fetch = async () => { throw new TypeError("no network"); };
  assert.equal(await errorKind(), "no-connection");

  globalThis.fetch = (address, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(options.signal.reason));
  });
  // Node stops when only the time limit is left, so this keeps it awake
  const awake = setTimeout(() => {}, 1000);
  assert.equal(await errorKind(file, 10), "no-connection");
  clearTimeout(awake);

  for (const body of ["<h1>hello</h1>", {}, { result: null }]) {
    fakeAnswer(body);
    assert.equal(await errorKind(), "no-connection");
  }
});

test("an original over 25 MB is never sent", async () => {
  fakeAnswer(makeAnswer(sureResult));
  const large = { size: 25 * 1024 * 1024 + 1, type: "image/png" };
  assert.equal(await errorKind(large), "too-large");
  assert.equal(sent.length, 0);
});
