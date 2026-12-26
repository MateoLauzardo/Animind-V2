import { test } from "node:test";
import assert from "node:assert/strict";
import { API_BASE_URL } from "../js/config.js";


//SECTION - the API address

test("the API address is the local one and has no slash at the end", () => {
  assert.equal(API_BASE_URL, "http://localhost:5000");
});
