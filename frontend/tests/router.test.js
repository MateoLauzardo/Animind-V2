import { test } from "node:test";
import assert from "node:assert/strict";
import { findPage } from "../js/router.js";


//SECTION - each address goes to the right page

test("the home page opens with and without the #", () => {
  for (const hash of ["", "#", "#/"]) {
    assert.deepEqual(findPage(hash), { name: "home" });
  }
});

test("a show's address opens that show", () => {
  assert.deepEqual(findPage("#/shows/one-piece"), { name: "show", slug: "one-piece" });
  assert.deepEqual(findPage("#/shows/one-piece/"), { name: "show", slug: "one-piece" });
});

test("the anime search has its own address", () => {
  assert.deepEqual(findPage("#/anime-search"), { name: "anime-search" });
  assert.deepEqual(findPage("#/anime-search/"), { name: "anime-search" });
  assert.deepEqual(findPage("#/packs"), { name: "packs" });
  assert.deepEqual(findPage("#/packs/"), { name: "packs" });
});

test("any other address is not found", () => {
  const addresses = ["#/shows", "#/shows/", "#/nothing", "#nothing", "#/shows/one-piece/extra"];

  for (const hash of addresses) {
    assert.deepEqual(findPage(hash), { name: "not-found" }, hash);
  }
});

// the API answers 400 to these, so the site never sends them
test("a slug the API would refuse is not found", () => {
  const addresses = ["#/shows/One-Piece", "#/shows/one%20piece", "#/shows/..", "#/shows/<b>"];

  for (const hash of addresses) {
    assert.deepEqual(findPage(hash), { name: "not-found" }, hash);
  }
});
