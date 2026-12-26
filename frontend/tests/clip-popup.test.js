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


//SECTION - previous and next

function previewOf(id) {
  return `http://localhost:5000/clips/${id}/preview-url`;
}

// opens a clip of One Piece's 15, each with its own card
function openInGrid(id) {
  const cards = new Map(onePieceClips.map((clip) => [clip, fakeDocument.createElement("button")]));
  const clip = onePieceClips.find((one) => one.id === id);
  const opener = fakeDocument.createElement("button");
  const popup = openClipPopup(clip, opener, onePieceClips, (other) => cards.get(other));
  return {
    popup, opener,
    cardOf: (wanted) => cards.get(onePieceClips.find((one) => one.id === wanted)),
    previous: findButton(popup, "Previous"),
    next: findButton(popup, "Next"),
    title: findAll(popup, (part) => part.tag === "h2")[0],
  };
}

function press(key, more = {}) {
  fakeDocument.dispatchEvent(Object.assign(new Event("keydown"), { key: key }, more));
}

test("Next from Episode 25 opens the clip after it, with one new preview and no download", async () => {
  const { popup, next, title } = openInGrid(12);
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  const old = findVideo(popup);
  click(next);

  assert.equal(title.textContent, "Test episode 13");
  assert.ok(popup.textContent.includes("391 MiB"));
  assert.equal(old.paused, true);
  assert.equal(old.src, undefined);
  assert.deepEqual(requests.map((request) => request.address), [PREVIEW, previewOf(13)]);

  await answerLast(previewOf(13), 200, { url: "http://storage.test/13.mp4" });
  assert.equal(findVideo(popup).src, "http://storage.test/13.mp4");
  assert.equal(findVideo(popup).attributes["aria-label"], "Test episode 13");
  assert.equal(requests.length, 2);
  popup.close();
});

test("the first clip has no Previous and the last one has no Next", () => {
  const first = openInGrid(1);
  assert.equal(first.previous.attributes["aria-disabled"], "true");
  assert.equal(first.next.attributes["aria-disabled"], "false");
  click(first.previous);
  assert.equal(first.title.textContent, "Test episode 1");
  first.popup.close();

  const last = openInGrid(14);
  assert.equal(last.next.attributes["aria-disabled"], "false");
  click(last.next);
  assert.equal(last.next.attributes["aria-disabled"], "true");
  assert.equal(last.previous.attributes["aria-disabled"], "false");
  click(last.next);
  assert.equal(last.title.textContent, "Test episode 15");
  assert.equal(requests.length, 3); // clips 1, 14 and 15
  last.popup.close();
});

test("after quick clicks on Next only the last clip is displayed", async () => {
  const { popup, next } = openInGrid(1);
  click(next);
  click(next);
  await answerLast(previewOf(3), 200, { url: "http://storage.test/3.mp4" });
  // the answers for the clips before come late
  await answerLast(previewOf(1), 200, { url: "http://storage.test/1.mp4" });
  await answerLast(previewOf(2), 500, { error: "broken" });

  assert.equal(findVideo(popup).src, "http://storage.test/3.mp4");
  assert.ok(!popup.textContent.includes("We couldn't"));
  popup.close();
});

test("the arrow keys go to the clip before and after, but not on the video", async () => {
  const { popup, title } = openInGrid(12);
  await answerLast(PREVIEW, 200, { url: "http://storage.test/12.mp4" });
  const onVideo = new Event("keydown");
  Object.defineProperty(onVideo, "target", { value: findVideo(popup) });
  fakeDocument.dispatchEvent(Object.assign(onVideo, { key: "ArrowRight" }));
  assert.equal(title.textContent, "Episode 25");

  press("ArrowRight", { altKey: true }); // the browser's own Forward
  press("ArrowRight", { repeat: true }); // the key is held down
  assert.equal(title.textContent, "Episode 25");

  press("ArrowRight");
  assert.equal(title.textContent, "Test episode 13");
  press("ArrowLeft");
  press("ArrowLeft");
  assert.equal(title.textContent, "Test episode 11");

  popup.close();
  const before = requests.length;
  press("ArrowRight");
  assert.equal(requests.length, before);
});

test("closing gives the focus to the card of the last clip", () => {
  const moved = openInGrid(12);
  click(moved.next);
  moved.popup.close();
  assert.equal(fakeDocument.activeElement, moved.cardOf(13));

  const back = openInGrid(12);
  click(back.next);
  click(back.previous);
  back.popup.close();
  assert.equal(fakeDocument.activeElement, back.opener);
});

test("a download of the clip before doesn't change the new one", async () => {
  const { popup, next } = openInGrid(12);
  click(findButton(popup, "Download"));
  click(next);
  assert.equal(findButton(popup, "Download").attributes["aria-disabled"], "false");

  await answerLast(DOWNLOAD, 500, { error: "broken" });
  assert.ok(!popup.textContent.includes("We couldn't start the download."));
  popup.close();
});

test("a clip after one that is gone can be downloaded", async () => {
  const { popup, next } = openInGrid(12);
  await answerLast(PREVIEW, 404, { error: "clip not found: 12" });
  assert.equal(findButton(popup, "Download"), undefined);
  click(next);
  assert.ok(findButton(popup, "Download"));
  popup.close();
});

test("a single clip has no Previous or Next", () => {
  const { popup } = open();
  assert.equal(findButton(popup, "Previous"), undefined);
  assert.equal(findButton(popup, "Next"), undefined);
  popup.close();
});
