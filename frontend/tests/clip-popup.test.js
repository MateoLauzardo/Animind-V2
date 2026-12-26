import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { openClipPopup } from "../js/clip-popup.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { onePieceClips } from "./fixtures/one-piece-clips.js";

const clip12 = onePieceClips.find((clip) => clip.id === 12); // Episode 25
const PREVIEW = "http://localhost:5000/clips/12/preview-url";
const DOWNLOAD = "http://localhost:5000/clips/12/download-url";

globalThis.document = fakeDocument;
console.error = () => {}; // the errors in here are made on purpose

let requests; // every request that was made: { address, answer(status, body) }
let visited; // where the browser was sent for a download

// The requests wait until a test answers them, so it decides the order. No real API is called
beforeEach(() => {
  requests = [];
  visited = [];
  globalThis.window = { location: { assign: (address) => visited.push(address) } };
  globalThis.fetch = (address) => new Promise((resolve) => {
    requests.push({
      address: address,
      answer: (status, body) => resolve(Response.json(body, { status: status })),
    });
  });
});

function asked(address) {
  return requests.filter((request) => request.address === address);
}

// lets everything that waits for an answer finish
function settle() {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

async function answerLast(address, status, body) {
  asked(address).at(-1).answer(status, body);
  await settle();
}

function open(clip = clip12) {
  const card = fakeDocument.createElement("button");
  return { popup: openClipPopup(clip, card), card: card };
}

function findButton(popup, text) {
  return findAll(popup, (part) => part.tag === "button" && part.textContent === text)[0];
}

function click(button) {
  button.dispatchEvent(new Event("click"));
}

function findVideo(popup) {
  return findAll(popup, (part) => part.tag === "video")[0];
}


//SECTION - opening

test("opening Episode 25 asks for a preview, never for a download", async () => {
  const { popup } = open();
  assert.ok(popup.open);
  assert.ok(popup.textContent.includes("Episode 25"));
  assert.ok(popup.textContent.includes("399 MiB · 23:40"));
  assert.ok(popup.textContent.includes("Loading preview…"));

  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  const video = findVideo(popup);
  assert.equal(video.src, "http://storage.test/12.mp4");
  assert.equal(video.controls, true);
  assert.ok(!video.autoplay);
  assert.equal(asked(PREVIEW).length, 1);
  assert.equal(asked(DOWNLOAD).length, 0);
});

test("a clip without a duration leaves it out", () => {
  const { popup } = open(onePieceClips.find((clip) => clip.id === 3));
  assert.ok(popup.textContent.includes("382 MiB"));
  assert.ok(!popup.textContent.includes("·"));
});

test("every opening asks for a new link", async () => {
  for (let i = 1; i <= 3; i++) {
    const { popup } = open();
    await answerLast(PREVIEW, 200, { url: `http://storage.test/12.mp4?link=${i}` });
    assert.equal(findVideo(popup).src, `http://storage.test/12.mp4?link=${i}`);
    popup.close();
  }
  assert.equal(asked(PREVIEW).length, 3);
});


//SECTION - closing

test("closing stops the video and gives the focus back to the card", async () => {
  const { popup, card } = open();
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  const video = findVideo(popup);

  popup.close();
  assert.equal(video.paused, true);
  assert.equal(video.src, undefined);
  assert.equal(fakeDocument.activeElement, card);
  assert.ok(!fakeDocument.body.children.includes(popup));
});

test("an answer after closing is ignored", async () => {
  const { popup } = open();
  popup.close();
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  assert.equal(findVideo(popup), undefined);

  const second = open().popup;
  second.close();
  await answerLast(PREVIEW, 500, { error: "broken" });
  assert.ok(!second.textContent.includes("We couldn't"));
});


//SECTION - the preview doesn't work

test("a clip that is gone can only be closed", async () => {
  const { popup } = open();
  await answerLast(PREVIEW, 404, { error: "clip not found: 12" });

  assert.ok(popup.textContent.includes("This clip is no longer available."));
  assert.equal(findButton(popup, "Download"), undefined);
  click(findButton(popup, "Close"));
  assert.equal(popup.open, false);
});

test("without a link, Try again asks for one", async () => {
  const { popup } = open();
  await answerLast(PREVIEW, 500, { error: "broken" });
  assert.ok(popup.textContent.includes("We couldn't get this video."));

  click(findButton(popup, "Try again"));
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  assert.equal(findVideo(popup).src, "http://storage.test/12.mp4");
  assert.equal(asked(PREVIEW).length, 2);
});

test("when the video stops working, Try again asks for a new link", async () => {
  const { popup } = open();
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4?old" });
  findVideo(popup).dispatchEvent(new Event("error"));
  assert.ok(popup.textContent.includes("The video stopped working."));
  assert.equal(findVideo(popup), undefined);

  click(findButton(popup, "Try again"));
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4?new" });
  assert.equal(findVideo(popup).src, "http://storage.test/12.mp4?new");
  assert.equal(asked(DOWNLOAD).length, 0);
});


//SECTION - download

test("one click on Download asks for exactly one link", async () => {
  const { popup } = open();
  click(findButton(popup, "Download"));
  assert.equal(findButton(popup, "Getting link…").attributes["aria-disabled"], "true");

  await answerLast(DOWNLOAD, 200, { url: "http://storage.test/12.mp4?download" });
  assert.equal(asked(DOWNLOAD).length, 1);
  assert.deepEqual(visited, ["http://storage.test/12.mp4?download"]);
  assert.equal(findButton(popup, "Download").attributes["aria-disabled"], "false");
});

test("a double click asks for one link too", async () => {
  const { popup } = open();
  const button = findButton(popup, "Download");
  click(button);
  click(button);

  await answerLast(DOWNLOAD, 200, { url: "http://storage.test/12.mp4?download" });
  assert.equal(asked(DOWNLOAD).length, 1);
  assert.equal(visited.length, 1);
});

test("when the download can't start, the video stays and Try again asks once more", async () => {
  const { popup } = open();
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  const video = findVideo(popup);
  click(findButton(popup, "Download"));
  await answerLast(DOWNLOAD, 500, { error: "broken" });

  assert.ok(popup.textContent.includes("We couldn't start the download."));
  assert.equal(findVideo(popup), video);
  assert.ok(!video.paused);
  assert.equal(asked(DOWNLOAD).length, 1); // nothing is asked again without a click

  click(findButton(popup, "Try again"));
  assert.ok(!popup.textContent.includes("We couldn't"));
  await answerLast(DOWNLOAD, 200, { url: "http://storage.test/12.mp4?download" });
  assert.equal(asked(DOWNLOAD).length, 2);
  assert.equal(visited.length, 1);
});
