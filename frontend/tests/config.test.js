import { test } from "node:test";
import assert from "node:assert/strict";
import { API_BASE_URL, API_TIME_LIMIT_MS, chooseApi } from "../js/config.js";


//SECTION - the API address

test("the API address is the local one and has no slash at the end", () => {
  assert.equal(API_BASE_URL, "http://localhost:5000");
});

test("the public site uses the live API", () => {
  for (const host of ["animindclips.com", "www.animindclips.com"]) {
    assert.equal(chooseApi(host), "https://api.animindclips.com", host);
  }
});

test("every other host uses the local API", () => {
  const hosts = ["localhost", "127.0.0.1", "example.com", "", undefined,
    // these only look like the public site
    "animindclips.com.example.com", "myanimindclips.com", "test.animindclips.com", "api.animindclips.com"];
  for (const host of hosts) {
    assert.equal(chooseApi(host), "http://localhost:5000", String(host));
  }
});

test("the API gets 10 seconds to answer", () => {
  assert.equal(API_TIME_LIMIT_MS, 10000);
});
