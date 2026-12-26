import { test } from "node:test";
import assert from "node:assert/strict";
import { makePack, makePacksPage, PACKS } from "../js/packs-page.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the packs

test("the page has every pack by name", () => {
  const list = makePacksPage().parts.at(-1);
  assert.equal(list.children.length, PACKS.length);
  PACKS.forEach((pack, i) => assert.ok(list.children[i].textContent.includes(pack.title)));
});

test("a pack without a link says Coming soon and has nothing to click", () => {
  const item = makePack({ title: "Test pack", text: "", details: "", link: null });
  assert.ok(item.textContent.includes("Coming soon"));
  assert.equal(findAll(item, (part) => part.tag === "a").length, 0);
});

test("a pack with a link has a download button", () => {
  const item = makePack({ title: "Test pack", text: "", details: "", link: "https://example.test/pack" });
  const [link] = findAll(item, (part) => part.tag === "a");
  assert.equal(link.href, "https://example.test/pack");
  assert.ok(link.textContent.startsWith("Download Test pack"));
  assert.ok(!item.textContent.includes("Coming soon"));
});
