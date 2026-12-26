import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { makeAnimeSearchPage } from "../js/anime-search-page.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";
import { makeAnswer, sureResult, unsureResult } from "./fixtures/trace-moe.js";

globalThis.document = fakeDocument;
console.error = () => {}; // the errors in here are made on purpose

const image = new File(["a made-up image"], "screenshot.png", { type: "image/png" });
let waiting; // the searches that were sent. A test answers them. The real trace.moe is never called

beforeEach(() => {
  waiting = [];
  globalThis.fetch = (address, options) => new Promise((resolve, reject) => {
    waiting.push((body, status = 200) => resolve(Response.json(body, { status: status })));
    options.signal.addEventListener("abort", () => reject(options.signal.reason));
  });
});

function settle() {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

function open() {
  const page = makeAnimeSearchPage();
  const whole = fakeDocument.createElement("main");
  whole.append(...page.parts);
  const find = (tag) => findAll(whole, (part) => part.tag === tag);

  return {
    leave: page.leave,
    text: () => whole.textContent,
    choose: (file) => {
      const input = find("input")[0];
      input.files = [file];
      input.dispatchEvent(new Event("change"));
    },
    press: async (text) => {
      find("button").find((button) => button.textContent === text).dispatchEvent(new Event("click"));
      await settle();
    },
  };
}


//SECTION - nothing is sent before Search

test("the page says where the image goes, and choosing one sends nothing", async () => {
  const page = open();
  assert.ok(page.text().includes("Your image is sent to trace.moe"));

  page.choose(image);
  await settle();
  assert.ok(page.text().includes("Choose another"));
  assert.equal(waiting.length, 0);

  await page.press("Search");
  assert.equal(waiting.length, 1);
});

test("Search without an image, or with a file that isn't one, sends nothing", async () => {
  const page = open();
  await page.press("Search");
  assert.ok(page.text().includes("Choose an image first."));

  page.choose(new File(["text"], "notes.txt", { type: "text/plain" }));
  assert.ok(page.text().includes("We couldn't read that image."));
  await page.press("Search");
  assert.equal(waiting.length, 0);
});


//SECTION - the answer

test("a sure result", async () => {
  const page = open();
  page.choose(image);
  await page.press("Search");
  waiting[0](makeAnswer(sureResult));
  await settle();

  assert.ok(page.text().includes("Test AnimeEpisode 5 · 12:3496% sure"));
  assert.ok(!page.text().includes("probably not"));
});

test("an unsure result says so", async () => {
  const page = open();
  page.choose(image);
  await page.press("Search");
  waiting[0](makeAnswer(unsureResult));
  await settle();

  assert.ok(page.text().includes("89% sure"));
  assert.ok(page.text().includes("This is probably not the right anime."));
});

test("no match, and then an error", async () => {
  const page = open();
  page.choose(image);
  await page.press("Search");
  waiting[0](makeAnswer());
  await settle();
  assert.ok(page.text().includes("No match found."));

  await page.press("Search");
  waiting[1]({ quota: 100, quotaUsed: 100, error: "made up" }, 402);
  await settle();
  assert.ok(page.text().includes("You've used today's free searches. Try again tomorrow."));
  assert.ok(!page.text().includes("No match found."));
});

test("one search at a time, and none after leaving", async () => {
  const page = open();
  page.choose(image);
  await page.press("Search");
  await page.press("Searching…");
  assert.equal(waiting.length, 1);

  page.leave();
  await settle();
  assert.ok(!page.text().includes("We couldn't"));
});


//SECTION - an image from anywhere on the page

function sendToPage(name, details) {
  const event = Object.assign(new Event(name, { cancelable: true }), details);
  fakeDocument.dispatchEvent(event);
  return event;
}

test("a pasted and a dropped image are chosen, and nothing is sent", async () => {
  for (const [name, holder] of [["paste", "clipboardData"], ["drop", "dataTransfer"]]) {
    const page = open();
    sendToPage(name, { [holder]: { files: [image] } });
    await settle();
    assert.ok(page.text().includes("Choose another"), name);
    assert.equal(waiting.length, 0);
    page.leave();
  }
});

test("pasted text changes nothing, and dragged text stays with the browser", () => {
  const page = open();
  sendToPage("paste", { clipboardData: { files: [] } });
  const drag = sendToPage("dragover", { dataTransfer: { types: ["text/plain"], files: [] } });
  assert.equal(drag.defaultPrevented, false);
  assert.ok(page.text().includes("Choose an image"));
  page.leave();
});

test("after leaving, the page doesn't listen any more", () => {
  const page = open();
  page.leave();
  sendToPage("paste", { clipboardData: { files: [image] } });
  assert.ok(!page.text().includes("Choose another"));
});

test("the image can't change during a search", async () => {
  const page = open();
  page.choose(image);
  await page.press("Search");
  sendToPage("paste", { clipboardData: { files: [new File(["text"], "notes.txt", { type: "text/plain" })] } });
  assert.ok(!page.text().includes("We couldn't read that image."));
  page.leave();
});
