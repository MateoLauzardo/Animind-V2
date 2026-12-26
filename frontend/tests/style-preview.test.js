import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// reads a file of the website, starting from the frontend folder
function read(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}


//SECTION - the preview uses the site's own look

test("the site and the preview load the same CSS", () => {
  const site = read("index.html");
  const preview = read("style-preview.html");

  for (const file of ["css/tokens.css", "css/site.css", "css/components.css"]) {
    assert.ok(site.includes(`href="${file}"`), `the site doesn't load ${file}`);
    assert.ok(preview.includes(`href="${file}"`), `the preview doesn't load ${file}`);
  }
});

test("colour values are only written in tokens.css", () => {
  const hexColour = /#[0-9a-f]{6}\b/gi;
  assert.ok(read("css/tokens.css").match(hexColour).length >= 12);

  const files = ["index.html", "style-preview.html", "css/site.css", "css/components.css",
    "css/style-preview.css", "js/style-preview.js"];
  for (const file of files) {
    assert.equal(read(file).match(hexColour), null, `${file} has its own colour`);
  }
});

test("the preview shows every colour in tokens.css", () => {
  const preview = read("js/style-preview.js");

  for (const match of read("css/tokens.css").matchAll(/(--[a-z-]+): #/g)) {
    assert.ok(preview.includes(`"${match[1]}"`), `${match[1]} is missing`);
  }
});


//SECTION - the preview stays on its own

test("the site doesn't link to the preview", () => {
  for (const file of ["index.html", "js/app.js", "js/router.js"]) {
    assert.equal(read(file).includes("style-preview"), false, file);
  }
});

test("the preview never calls an API or loads anything from the web", () => {
  const page = read("style-preview.html") + read("css/style-preview.css") + read("css/components.css");
  assert.equal(/https?:/.test(page), false);

  const code = read("js/style-preview.js");
  assert.equal(code.includes("fetch("), false);
  assert.equal(code.includes("config.js"), false);

  // the only web address in the code is the name of the SVG format, which is never opened
  for (const match of code.matchAll(/https?:\/\/[^"' ]+/g)) {
    assert.equal(match[0], "http://www.w3.org/2000/svg");
  }
});
