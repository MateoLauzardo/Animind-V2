import { test } from "node:test";
import assert from "node:assert/strict";
import { makeFooter } from "../js/footer.js";
import { findPage } from "../js/router.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - the footer

test("every link goes to a page that exists, or opens in a new tab", () => {
  const links = findAll(makeFooter(() => {}), (part) => part.tag === "a");
  assert.equal(links.length, 3);

  for (const link of links) {
    if (link.href.startsWith("#")) {
      assert.notEqual(findPage(link.href).name, "not-found", link.href);
    } else {
      assert.equal(link.target, "_blank");
      assert.equal(link.rel, "noopener noreferrer");
    }
  }
});

test("the search gives its text without spaces around it, and is empty again", () => {
  const searches = [];
  const footer = makeFooter((text) => searches.push(text));
  const input = findAll(footer, (part) => part.tag === "input")[0];
  const form = findAll(footer, (part) => part.tag === "form")[0];

  input.value = "  naruto ";
  const event = new Event("submit", { cancelable: true });
  form.dispatchEvent(event);
  assert.deepEqual(searches, ["naruto"]);
  assert.equal(input.value, "");
  assert.equal(event.defaultPrevented, true);
});
