import { test } from "node:test";
import assert from "node:assert/strict";
import { API_BASE_URL, API_TIME_LIMIT_MS } from "../js/config.js";


//SECTION - the API address

test("the API address is the local one and has no slash at the end", () => {
  assert.equal(API_BASE_URL, "http://localhost:5000");
});

test("the API gets 10 seconds to answer", () => {
  assert.equal(API_TIME_LIMIT_MS, 10000);
});
