import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { ApiError, getClips, getDownloadLink, getPreviewLink, getShows } from "../js/api.js";
import { shows } from "./fixtures/shows.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

// These tests replace fetch with a fake one, so they never call a real API
const realFetch = globalThis.fetch;
let addresses = [];

afterEach(() => {
  globalThis.fetch = realFetch;
  addresses = [];
});

// answers every request the same way, and remembers which addresses were asked
function fakeAnswer(body, status = 200, type = "application/json") {
  globalThis.fetch = async (address) => {
    addresses.push(address);
    return new Response(body, { status: status, headers: { "Content-Type": type } });
  };
}

// works like the real API: only 10 items unless the address asks for more
function fakeApi(list) {
  globalThis.fetch = async (address) => {
    addresses.push(address);
    const limit = Number(new URL(address).searchParams.get("limit") ?? 10);
    return Response.json(list.slice(0, limit));
  };
}

// runs the request and gives back its error, or fails when there is none
async function getError(request) {
  try {
    await request();
  } catch (error) {
    assert.ok(error instanceof ApiError, `not an ApiError: ${error}`);
    return error;
  }
  assert.fail("there was no error");
}

const HTML_PAGE = "<!doctype html><title>Error</title><h1>Something broke</h1>";


//SECTION - the lists

test("the shows come back, and the address asks for 100", async () => {
  fakeApi(shows);

  assert.deepEqual(await getShows(), shows);
  assert.deepEqual(addresses, ["http://localhost:5000/shows?limit=100"]);
});

test("all 15 One Piece episodes come back, not the first 10", async () => {
  fakeApi(onePieceClips);

  const clips = await getClips("one-piece");

  assert.equal(clips.length, 15);
  assert.equal(clips[11].title, "Episode 25");
  assert.deepEqual(addresses, ["http://localhost:5000/shows/one-piece/clips?limit=100"]);
});

test("an empty list is not an error", async () => {
  fakeApi([]);

  assert.deepEqual(await getShows(), []);
});


//SECTION - errors from the API

test("a JSON error keeps the API's message and status", async () => {
  fakeAnswer('{"error": "limit is wrong"}', 400);

  const error = await getError(getShows);

  assert.equal(error.kind, "failed");
  assert.equal(error.status, 400);
  assert.equal(error.message, "limit is wrong");
});

test("a crash with an HTML page is an error, without the HTML", async () => {
  fakeAnswer(HTML_PAGE, 500, "text/html");

  const error = await getError(getShows);

  assert.equal(error.kind, "failed");
  assert.equal(error.status, 500);
  assert.equal(error.message, "The API answered 500");
});

test("a 404 is not-found, with a JSON body or an HTML page", async () => {
  fakeAnswer('{"error": "show not found"}', 404);
  const jsonError = await getError(() => getClips("no-such-show"));
  assert.equal(jsonError.kind, "not-found");
  assert.equal(jsonError.message, "show not found");

  fakeAnswer(HTML_PAGE, 404, "text/html");
  const htmlError = await getError(() => getClips("no-such-show"));
  assert.equal(htmlError.kind, "not-found");
  assert.equal(htmlError.message, "The API answered 404");
});

test("an error body without a message still gives the status", async () => {
  for (const body of ["null", "[]", "{}", '{"error": 5}', ""]) {
    fakeAnswer(body, 500);

    const error = await getError(getShows);

    assert.equal(error.kind, "failed", body);
    assert.equal(error.message, "The API answered 500", body);
  }
});


//SECTION - no answer, or one we can't read

test("no connection is its own kind of error", async () => {
  // what the browser does when the API is off, or when CORS blocks the answer
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };

  const error = await getError(getShows);

  assert.equal(error.kind, "no-connection");
  assert.equal(error.status, null);
});

test("a good answer that isn't a list is an error", async () => {
  fakeAnswer(HTML_PAGE, 200, "text/html");
  assert.equal((await getError(getShows)).kind, "failed");

  fakeAnswer('{"shows": []}');
  assert.equal((await getError(getShows)).kind, "failed");
});


//SECTION - the time limit

test("an API that never answers is no-connection when the time is up", async () => {
  // like the real fetch, it only ends when the signal stops it
  globalThis.fetch = (address, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(options.signal.reason));
  });

  assert.equal((await getError(() => getShows(20))).kind, "no-connection");
  assert.equal((await getError(() => getClips("one-piece", 20))).kind, "no-connection");
});

test("an answer that starts but never finishes is no-connection too", async () => {
  globalThis.fetch = async (address, options) => {
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("["));
        options.signal.addEventListener("abort", () => controller.error(options.signal.reason));
      },
    });
    return new Response(body, { headers: { "Content-Type": "application/json" } });
  };

  assert.equal((await getError(() => getShows(20))).kind, "no-connection");
});


//SECTION - the links of a clip

test("the links of clip 12 come back", async () => {
  fakeAnswer('{"url": "http://storage.test/12.mp4?signed"}');

  assert.equal(await getPreviewLink(12), "http://storage.test/12.mp4?signed");
  assert.equal(await getDownloadLink(12), "http://storage.test/12.mp4?signed");
  assert.deepEqual(addresses, [
    "http://localhost:5000/clips/12/preview-url",
    "http://localhost:5000/clips/12/download-url",
  ]);
});

test("a link has the same errors as the lists", async () => {
  fakeAnswer('{"error": "clip not found: 99"}', 404);
  assert.equal((await getError(() => getPreviewLink(99))).kind, "not-found");

  fakeAnswer(HTML_PAGE, 500, "text/html");
  assert.equal((await getError(() => getDownloadLink(12))).kind, "failed");

  globalThis.fetch = async () => { throw new TypeError("no network"); };
  assert.equal((await getError(() => getPreviewLink(12))).kind, "no-connection");
});

test("an answer without a usable link is an error", async () => {
  for (const body of ["{}", "null", "[]", '{"url": null}', '{"url": ""}', '{"url": "javascript:1"}']) {
    fakeAnswer(body);
    assert.equal((await getError(() => getPreviewLink(12))).kind, "failed");
  }
});
