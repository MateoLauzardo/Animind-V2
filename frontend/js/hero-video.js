// Mateo's intro video at the top of the home page. Rules: docs/STYLE_GUIDE.md, "Hero video".
import { make, makeButton, makeIcon } from "./elements.js";

export const VIDEO = "media/hero.mp4";
export const POSTER = "media/hero-poster.jpg";

// Sets up the video and decides when it plays. onChange(playing) runs when that changes.
// The video has no address until it has to play, so until then nothing of it is downloaded
export function controlVideo(video, onChange) {
  video.muted = true;
  video.loop = true;
  video.playsInline = true; // phones would open it full screen
  video.preload = "none";
  video.poster = POSTER;

  function tell() {
    onChange(!video.paused);
  }

  // back to the poster. This also ends the download
  function stop() {
    video.pause();
    video.removeAttribute("src");
    video.load();
    tell();
  }

  async function play() {
    if (!video.getAttribute("src")) {
      video.setAttribute("src", VIDEO);
    }
    try {
      await video.play();
    } catch (error) {
      // AbortError only means that pause or stop came first. Anything else: the browser blocked
      // autoplay, or the video can't play
      if (error.name !== "AbortError") {
        stop();
      }
    }
  }

  video.addEventListener("play", tell);
  video.addEventListener("pause", tell);
  video.addEventListener("error", stop); // the connection can also break halfway

  function toggle() {
    if (video.paused) {
      play();
    } else {
      video.pause();
    }
  }

  return { play, toggle, stop };
}

// Returns the box for the page, and stop() for when the visitor leaves it
export function makeHeroVideo() {
  const box = make("div", "hero full-width");

  const video = make("video");
  video.setAttribute("aria-label", "Animind intro video, no sound");

  const button = makeButton("icon-button hero-button");
  const control = controlVideo(video, showButton);
  button.addEventListener("click", control.toggle);

  function showButton(playing) {
    button.setAttribute("aria-label", playing ? "Pause video" : "Play video");
    button.replaceChildren(makeIcon(playing ? "pause" : "play"));
  }
  showButton(false);

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    control.play();
  }

  box.append(video, button);
  return { box, stop: control.stop };
}
