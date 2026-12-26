import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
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

test("the presets are a zip on this site with all 22 presets in it", () => {
  const pack = PACKS.find((one) => one.title === "After Effects presets");
  const zip = readFileSync(new URL(`../${pack.file}`, import.meta.url));
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); // the last block of a zip has the number of files
  assert.equal(zip.readUInt16LE(end + 10), 22);

  const [link] = findAll(makePack(pack), (part) => part.tag === "a");
  assert.equal(link.href, "packs/after-effects-presets.zip");
  assert.equal(link.attributes.download, "");
  assert.equal(link.target, undefined);
});

test("the other packs open their own Google Drive folder in a new tab", () => {
  const packs = PACKS.filter((pack) => pack.link);
  assert.deepEqual(packs.map((pack) => pack.title), ["Light leaks", "Overlays and textures"]);
  assert.notEqual(packs[0].link, packs[1].link);
  for (const pack of packs) {
    assert.match(pack.link, /^https:\/\/drive\.google\.com\/drive\/folders\/[\w-]{33}$/);
    const [link] = findAll(makePack(pack), (part) => part.tag === "a");
    assert.equal(link.target, "_blank");
    assert.equal(link.rel, "noopener noreferrer");
  }
});

test("every pack has a picture: its image, or a folder", () => {
  for (const pack of PACKS) {
    const pictures = findAll(makePack(pack), (part) => part.tag === (pack.image ? "img" : "svg")
      && part.attributes.class !== "icon");
    assert.equal(pictures.length, 1, pack.title);
    assert.ok(!pack.image || existsSync(new URL(`../${pack.image}`, import.meta.url)), pack.title);
  }
});
