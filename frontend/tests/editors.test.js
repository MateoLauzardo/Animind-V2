import { test } from "node:test";
import assert from "node:assert/strict";
import { EDITORS, makeEditors } from "../js/editors.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the panel with video editors

test("every editor has its name, and the letters are only decoration", () => {
  const { box, items } = makeEditors();

  assert.equal(items.length, EDITORS.length);
  items.forEach((item, i) => {
    const [letters, name] = item.children;
    assert.equal(name.textContent, EDITORS[i].name);
    assert.equal(letters.attributes["aria-hidden"], "true");
  });
  assert.equal(findAll(box, (part) => part.tag === "img").length, 0); // no logos
});

test("the panel is named by its heading", () => {
  const { box } = makeEditors();
  const heading = findAll(box, (part) => part.tag === "h2")[0];
  assert.equal(box.attributes["aria-labelledby"], heading.id);
});
