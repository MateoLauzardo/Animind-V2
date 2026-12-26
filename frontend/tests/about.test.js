import { test } from "node:test";
import assert from "node:assert/strict";
import { makeQuestions, makeWhoWeAre, QUESTIONS } from "../js/about.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;


//SECTION - who we are and the questions

test("every question has its answer in the same part, closed to begin with", () => {
  const items = findAll(makeQuestions(), (part) => part.tag === "details");
  assert.equal(items.length, QUESTIONS.length);
  items.forEach((item, i) => {
    assert.equal(item.children[0].tag, "summary");
    assert.equal(item.textContent, QUESTIONS[i].question + QUESTIONS[i].answer);
    assert.ok(!item.open);
  });
});

test("both parts are named by their heading", () => {
  for (const box of [makeWhoWeAre(), makeQuestions()]) {
    assert.equal(box.attributes["aria-labelledby"], box.children[0].id);
  }
});
