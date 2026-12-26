import { test } from "node:test";
import assert from "node:assert/strict";
import { makeShowWindow } from "../js/show-window.js";
import { fakeDocument } from "./fixtures/fake-page.js";

globalThis.document = fakeDocument;

// The browser calls the real one before it paints. Here a test calls measure() itself
let measure;
globalThis.ResizeObserver = function FakeResizeObserver(callback) {
  measure = callback;
  return { observe: () => {}, disconnect: () => {} };
};

// a grid with one tile of this height
function makeGrid(height) {
  const tile = { getBoundingClientRect: () => ({ height: height }) };
  return { firstElementChild: height === null ? null : tile };
}

// adds the parts of a real element that only this window uses
function makeTestWindow(startPlace) {
  const showWindow = makeShowWindow(startPlace);
  showWindow.styles = {};
  showWindow.box.style = {
    setProperty: (name, value) => { showWindow.styles[name] = value; },
  };
  showWindow.box.replaceChildren = (child) => { showWindow.box.children = [child]; };
  showWindow.box.scrollTop = 0;
  return showWindow;
}


//SECTION - keyboard and screen readers

test("the window can take the focus and is called Shows", () => {
  const { box } = makeTestWindow();

  assert.equal(box.tabIndex, 0);
  assert.equal(box.attributes.role, "region");
  assert.equal(box.attributes["aria-label"], "Shows");
});


//SECTION - its height and its place

test("the height of a tile goes to the CSS", () => {
  const showWindow = makeTestWindow();

  showWindow.display(makeGrid(135));
  measure();
  assert.equal(showWindow.styles["--tile-height"], "135px");
});

test("an empty grid changes nothing", () => {
  const showWindow = makeTestWindow();

  showWindow.display(makeGrid(null));
  measure();
  assert.deepEqual(showWindow.styles, {});
});

test("the place is restored once, and a new search goes to the top", () => {
  const showWindow = makeTestWindow(300);
  showWindow.display(makeGrid(135));
  measure();
  assert.equal(showWindow.box.scrollTop, 300);

  // the visitor scrolls on, and the browser window changes size
  showWindow.box.scrollTop = 420;
  measure();
  assert.equal(showWindow.box.scrollTop, 420);

  showWindow.goToTop();
  measure();
  assert.equal(showWindow.box.scrollTop, 0);
});

// like a real element, it can't scroll further than the grid is long
function limitScrolling(box, furthest) {
  let place = 0;
  box.furthest = furthest;
  Object.defineProperty(box, "scrollTop", {
    get: () => place,
    set: (value) => { place = Math.min(value, box.furthest); },
  });
}

test("the place is right when One Piece arrives late and adds a row", () => {
  const showWindow = makeTestWindow(451);
  limitScrolling(showWindow.box, 345); // 25 shows in 5 rows
  showWindow.display(makeGrid(135));
  measure();
  assert.equal(showWindow.box.scrollTop, 345);

  showWindow.box.furthest = 484; // One Piece starts the sixth row
  measure();
  assert.equal(showWindow.box.scrollTop, 451);
});

test("a late show doesn't move a visitor who has scrolled or searched", () => {
  const scrolled = makeTestWindow(451);
  limitScrolling(scrolled.box, 345);
  scrolled.display(makeGrid(135));
  measure();
  scrolled.box.scrollTop = 200;
  scrolled.box.furthest = 484;
  measure();
  assert.equal(scrolled.box.scrollTop, 200);

  const searched = makeTestWindow(451);
  limitScrolling(searched.box, 345);
  searched.display(makeGrid(135));
  measure();
  searched.goToTop();
  searched.box.furthest = 484;
  measure();
  assert.equal(searched.box.scrollTop, 0);
});
