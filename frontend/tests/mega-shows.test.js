import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { megaShows, moreOnMega } from "../js/mega-shows.js";
import { chooseView, fromApi, fromMega, statusText } from "../js/show-list.js";
import { shows as apiShows } from "./fixtures/shows.js";

const onePiece = fromApi(apiShows[0]);
const allShows = [...megaShows.map(fromMega), onePiece];

function titlesOf(list) {
  return list.map((show) => show.title);
}

// Mateo's list, read from the table in specs/context/mega-shows.md
function readMateosList() {
  const text = readFileSync(new URL("../../specs/context/mega-shows.md", import.meta.url), "utf8");
  const rows = [...text.matchAll(/^\| (\d+) \| (.+?) \| (https:\S+) \|/gm)];
  return rows.map((row) => ({ number: Number(row[1]), title: row[2], link: row[3] }));
}

// The size of a JPEG, in pixels. The file is a row of blocks, and one of them holds the size
function readJpegSize(file) {
  assert.equal(file.readUInt16BE(0), 0xffd8, "not a JPEG");
  let place = 2;
  while (place < file.length) {
    const kind = file[place + 1];
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) {
      return { width: file.readUInt16BE(place + 7), height: file.readUInt16BE(place + 5) };
    }
    place += 2 + file.readUInt16BE(place + 2);
  }
  throw new Error("no size found");
}


//SECTION - the data file

test("the data file is exactly Mateo's list, without One Piece", () => {
  const list = readMateosList();
  assert.deepEqual(list[0].title, "One Piece");

  const wanted = list.slice(1).map((show) => ({ title: show.title, link: show.link }));
  const have = megaShows.map((show) => ({ title: show.title, link: show.link }));
  assert.equal(have.length, 25);
  assert.deepEqual(have, wanted);
  assert.equal(moreOnMega.get("one-piece"), list[0].link);
});

test("no title, link or image is there twice", () => {
  for (const part of ["title", "link", "image"]) {
    assert.equal(new Set(megaShows.map((show) => show[part])).size, megaShows.length, part);
  }
});

test("every image exists, is 16:9 and is under 150 KB", () => {
  for (const show of megaShows) {
    const file = readFileSync(new URL(`../images/${show.image}`, import.meta.url));
    assert.ok(file.length < 150 * 1024, `${show.image} is too big`);

    // 2% difference is allowed, because the card crops to fit
    const { width, height } = readJpegSize(file);
    assert.ok(Math.abs(width / height / (16 / 9) - 1) <= 0.02, `${show.image} is ${width}x${height}`);
  }
});


//SECTION - both lists together

test("the home page has all 26 shows from A to Z", () => {
  const view = chooseView(allShows, "", "A to Z", "All");

  assert.equal(view.shows.length, 26);
  assert.equal(view.shows[0].title, "Attack on Titan");
  assert.equal(view.shows.at(-1).title, "Tokyo Revengers");
  const place = titlesOf(view.shows).indexOf("One Piece");
  assert.equal(view.shows[place + 1].title, "One Punch Man");
});

test("the filter keeps One Piece apart from the Mega shows", () => {
  const onMega = chooseView(allShows, "", "A to Z", "Opens on Mega").shows;
  assert.equal(onMega.length, 25);
  assert.equal(titlesOf(onMega).includes("One Piece"), false);

  assert.deepEqual(titlesOf(chooseView(allShows, "", "A to Z", "Watch here").shows), ["One Piece"]);
});

test("search finds titles with signs in them", () => {
  const examples = [["re:z", "Re:Zero"], ["K-ON!", "K-On!"], ["jojo's", "JoJo's Bizarre Adventure"],
    ["steins;", "Steins;Gate"]];
  for (const [text, title] of examples) {
    assert.deepEqual(titlesOf(chooseView(allShows, text, "A to Z", "All").shows), [title], text);
  }
});

test("search, sort and filter work together", () => {
  assert.deepEqual(titlesOf(chooseView(allShows, " one ", "Z to A", "All").shows),
    ["One Punch Man", "One Piece"]);
  assert.deepEqual(titlesOf(chooseView(allShows, " one ", "Z to A", "Opens on Mega").shows),
    ["One Punch Man"]);
  assert.equal(chooseView(allShows, "naruto", "A to Z", "Watch here").kind, "no-match");
});


//SECTION - the API is slow or can't be reached

test("the Mega shows are there without the API", () => {
  const megaOnly = megaShows.map(fromMega);

  for (const status of ["loading", "failed"]) {
    const view = chooseView(megaOnly, "", "A to Z", "All", status);
    assert.equal(view.kind, "list", status);
    assert.equal(view.shows.length, 25, status);
    // "Watch here" has nothing yet, which isn't the same as "nothing matches"
    assert.equal(chooseView(megaOnly, "", "A to Z", "Watch here", status).kind, status);
  }
});

test("the count says what is still loading", () => {
  const megaOnly = megaShows.map(fromMega);

  // what the line under the heading says for a filter
  function lineFor(shows, filter, status) {
    return statusText(chooseView(shows, "", "A to Z", filter, status).shows.length, status);
  }

  assert.equal(lineFor(megaOnly, "Watch here", "loading"), "Loading shows…");
  assert.equal(lineFor(megaOnly, "All", "loading"), "25 shows, loading more…");
  // One Piece arrives
  assert.equal(lineFor(allShows, "Watch here", "ready"), "1 show");
  assert.equal(lineFor(allShows, "All", "ready"), "26 shows");
  // the API can't be reached
  assert.equal(lineFor(megaOnly, "Watch here", "failed"), "0 shows");
});
