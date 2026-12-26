import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { GROUPS, makeQuestions, makeWhatIs, WALL } from "../js/about.js";
import { fakeDocument, findAll } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;
globalThis.window = {};

const all = GROUPS.flatMap((group) => group.questions);

function findParts() {
  const box = makeQuestions();
  return {
    buttons: findAll(box, (part) => part.tag === "button"),
    answers: findAll(box, (part) => part.className === "answer"),
  };
}


//SECTION - the questions

test("the first question is open and the others are closed", () => {
  const { buttons, answers } = findParts();
  assert.equal(buttons.length, all.length);
  assert.deepEqual(answers.map((answer) => answer.hidden), all.map((one, i) => i !== 0));
  assert.equal(buttons[0].attributes["aria-expanded"], "true");
  assert.equal(buttons[1].attributes["aria-expanded"], "false");
});

test("a click opens that question and closes the one before it", () => {
  const { buttons, answers } = findParts();
  buttons[3].dispatchEvent(new Event("click"));
  assert.deepEqual(answers.map((answer) => answer.hidden), all.map((one, i) => i !== 3));
  assert.equal(buttons[0].attributes["aria-expanded"], "false");
  assert.equal(buttons[3].attributes["aria-expanded"], "true");
});

test("every button belongs to its own answer", () => {
  const { buttons, answers } = findParts();
  buttons.forEach((button, i) => {
    assert.equal(button.attributes["aria-controls"], answers[i].id);
    assert.ok(answers[i].textContent.includes(all[i].answer));
  });
});


//SECTION - pictures and icons

test("every picture and icon is there, three for each answer", () => {
  const page = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const one of all) {
    assert.equal(one.images.length, 3, one.question);
    assert.equal(one.points.length, 3, one.question);
    for (const { icon } of one.points) {
      assert.ok(page.includes(`id="icon-${icon}"`), icon);
    }
  }
  for (const image of [...WALL, ...all.flatMap((one) => one.images)]) {
    assert.ok(existsSync(new URL(`../images/${image}.jpg`, import.meta.url)), image);
  }
});

test("no picture is used twice in the two sections", () => {
  const images = [...WALL, ...all.flatMap((one) => one.images)];
  assert.equal(new Set(images).size, images.length);
});

test("both sections are named by their heading", () => {
  for (const box of [makeWhatIs(), makeQuestions()]) {
    const [heading] = findAll(box, (part) => part.tag === "h2");
    assert.equal(box.attributes["aria-labelledby"], heading.id);
  }
});
