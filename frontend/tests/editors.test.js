import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EDITORS, makeEditors } from "../js/editors.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the panel with video editors

test("every editor has its name and its logo, and the logo is only decoration", () => {
  const page = readFileSync(new URL("../index.html", import.meta.url), "utf-8");
  const { items } = makeEditors();

  assert.equal(items.length, EDITORS.length);
  items.forEach((item, i) => {
    const [logo, name] = item.children;
    assert.equal(name.textContent, EDITORS[i].name);
    assert.equal(logo.attributes["aria-hidden"], "true");
    assert.ok(page.includes(`<symbol id="logo-${EDITORS[i].logo}"`), EDITORS[i].name);
  });
});

test("the panel is named by its heading", () => {
  const { box } = makeEditors();
  const heading = findAll(box, (part) => part.tag === "h2")[0];
  assert.equal(box.attributes["aria-labelledby"], heading.id);
});
