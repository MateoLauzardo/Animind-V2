// Mateo's intro video at the top of the home page. Rules: docs/STYLE_GUIDE.md, "Hero video".
import { make } from "./elements.js";

export const VIDEO = "media/hero.mp4";
export const POSTER = "media/hero-poster.jpg";

// Sets up the video and decides when it plays.
// The video has no address until it has to play, so until then nothing of it is downloaded
export function controlVideo(video) {
  video.muted = true;
  video.loop = true;
  video.playsInline = true; // phones would open it full screen
  video.preload = "none";
  video.poster = POSTER;

  // back to the poster. This also ends the download
  function stop() {
    video.pause();
    video.removeAttribute("src");
    video.load();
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

  video.addEventListener("error", stop); // the connection can also break halfway

  return { play, stop };
}

// Returns the box for the page, and stop() for when the visitor leaves it
export function makeHeroVideo() {
  const box = make("div", "hero full-width");

  const video = make("video");
  video.setAttribute("aria-label", "Animind intro video, no sound");

  const control = controlVideo(video);

  // Mateo wants no button on the video. With reduced motion only the poster shows
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    control.play();
  }

  box.append(video);
  return { box, stop: control.stop };
}
