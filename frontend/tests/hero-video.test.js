import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { controlVideo, POSTER, VIDEO } from "../js/hero-video.js";

// Behaves like a <video> for the parts the code uses. problem is the error play() ends with
function makeFakeVideo(problem = null) {
  const video = new EventTarget();
  let src = null;
  video.paused = true;
  video.getAttribute = () => src;
  video.setAttribute = (name, value) => { src = value; };
  video.removeAttribute = () => { src = null; };
  video.load = () => { video.paused = true; };
  video.pause = () => {
    if (!video.paused) {
      video.paused = true;
      video.dispatchEvent(new Event("pause"));
    }
  };
  video.play = async () => {
    if (problem) {
      throw problem;
    }
    video.paused = false;
    video.dispatchEvent(new Event("play"));
  };
  return video;
}

function start(video) {
  return { control: controlVideo(video) };
}

function makeProblem(name) {
  const problem = new Error(name);
  problem.name = name;
  return problem;
}


//SECTION - how it plays

test("the video is muted, loops, plays inside the page and has a poster", () => {
  const video = makeFakeVideo();
  start(video);

  assert.equal(video.muted, true);
  assert.equal(video.loop, true);
  assert.equal(video.playsInline, true);
  assert.equal(video.poster, POSTER);
});

test("nothing is downloaded until it has to play", async () => {
  const video = makeFakeVideo();
  const { control } = start(video);
  // with reduced motion the page stops here
  assert.equal(video.getAttribute("src"), null);
  assert.equal(video.preload, "none");

  await control.play();
  assert.equal(video.getAttribute("src"), VIDEO);
});


//SECTION - when it can't play

test("blocked autoplay or a broken video goes back to the poster", async () => {
  for (const name of ["NotAllowedError", "NotSupportedError"]) {
    const video = makeFakeVideo(makeProblem(name));
    const { control } = start(video);

    await control.play();
    assert.equal(video.getAttribute("src"), null, name);
    assert.equal(video.paused, true, name);
  }
});

test("an error halfway goes back to the poster", async () => {
  const video = makeFakeVideo();
  const { control } = start(video);

  await control.play();
  video.dispatchEvent(new Event("error"));
  assert.equal(video.getAttribute("src"), null);
  assert.equal(video.paused, true);
});

test("pausing before it has started isn't treated as an error", async () => {
  const video = makeFakeVideo(makeProblem("AbortError"));
  const { control } = start(video);

  await control.play();
  assert.equal(video.getAttribute("src"), VIDEO);
});

test("leaving the page stops the video and its download", async () => {
  const video = makeFakeVideo();
  const { control } = start(video);

  await control.play();
  control.stop();
  assert.equal(video.paused, true);
  assert.equal(video.getAttribute("src"), null);
});


//SECTION - the files

test("the video is Mateo's file and the poster is there", () => {
  assert.equal(statSync(new URL(`../${VIDEO}`, import.meta.url)).size, 5808577);
  assert.ok(statSync(new URL(`../${POSTER}`, import.meta.url)).size > 0);
});

test("only the home page uses the video", () => {
  const folder = new URL("../js/", import.meta.url);
  const users = readdirSync(folder).filter((name) =>
    readFileSync(new URL(name, folder), "utf-8").includes('from "./hero-video.js"'));

  assert.deepEqual(users, ["home-page.js"]);
});
