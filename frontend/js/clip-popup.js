// The pop-up where a visitor watches one clip and downloads it.
import { getPreviewLink } from "./api.js";
import { startDownload } from "./clip-download.js";
import { durationText, sizeText } from "./clip-text.js";
import { make, makeButton, makeErrorMessage, makeIcon, makeMessage } from "./elements.js";

function makeVideo(clip, link, onProblem) {
  const video = make("video");
  video.controls = true;
  video.playsInline = true; // iPhones would open it in full screen
  video.preload = "metadata";
  video.setAttribute("aria-label", clip.title);
  video.addEventListener("error", onProblem);
  video.src = link;
  return video;
}

// Runs close() for a click on the dark area around the pop-up. That area belongs to the dialog itself. The
// press must start there too, so selecting text and letting go outside doesn't close it
function closeOnClickOutside(popup) {
  let pressedOutside = false;
  function isOutside(event) {
    const box = popup.getBoundingClientRect();
    return event.target === popup && (event.clientX < box.left || event.clientX > box.right
      || event.clientY < box.top || event.clientY > box.bottom);
  }
  popup.addEventListener("pointerdown", (event) => { pressedOutside = isOutside(event); });
  popup.addEventListener("click", (event) => {
    if (pressedOutside && isOutside(event)) {
      popup.close();
    }
  });
}

// opener is the button that gets the focus back. Returns the dialog, so a page can close it
export function openClipPopup(clip, opener) {
  const popup = make("dialog", "popup");
  let video = null;
  let closed = false;
  let downloading = false;

  const title = make("h2", "popup-title", clip.title);
  title.id = "popup-title";
  popup.setAttribute("aria-labelledby", title.id);
  const closeButton = makeButton("icon-button");
  closeButton.setAttribute("aria-label", "Close");
  closeButton.append(makeIcon("close"));
  closeButton.addEventListener("click", () => popup.close());
  const top = make("div", "popup-top");
  top.append(title, closeButton);

  const player = make("div", "player");
  player.tabIndex = -1; // it gets the focus when the button in it goes away

  const problem = make("div", "popup-problem"); // why the download didn't start
  const details = [sizeText(clip.size_bytes), durationText(clip.duration_seconds)];
  const downloadButton = makeButton("button main", "Download");
  const bottom = make("div", "popup-bottom");
  bottom.append(
    make("span", "details", details.filter((text) => text !== null).join(" · ")), downloadButton);

  function stopVideo() {
    if (video) {
      const old = video;
      video = null; // first, so an error from stopping it isn't shown
      old.pause();
      old.removeAttribute("src");
      old.load(); // ends the download of the video too
    }
  }

  function tryAgain() {
    player.focus();
    loadPreview();
  }

  // asks for a new link every time, because a link only works for a while
  async function loadPreview() {
    player.replaceChildren(makeMessage("Loading preview…"));
    try {
      const link = await getPreviewLink(clip.id);
      if (closed) {
        return;
      }
      const newVideo = makeVideo(clip, link, () => {
        if (video === newVideo) {
          stopVideo();
          player.replaceChildren(
            makeErrorMessage("The video stopped working.", "Try again", tryAgain));
        }
      });
      video = newVideo;
      player.replaceChildren(video);
    } catch (error) {
      console.error(error);
      if (closed) {
        return;
      }
      if (error.kind === "not-found") {
        downloadButton.remove(); // there is nothing to download either
        player.replaceChildren(
          makeErrorMessage("This clip is no longer available.", "Close", () => popup.close()));
      } else {
        player.replaceChildren(
          makeErrorMessage("We couldn't get this video.", "Try again", tryAgain));
      }
    }
  }

  // The button keeps the keyboard focus while it waits, so it isn't really disabled: it says that it is,
  // and a click does nothing
  async function download() {
    if (downloading) {
      return;
    }
    downloading = true;
    downloadButton.setAttribute("aria-disabled", "true");
    downloadButton.textContent = "Getting link…";
    problem.replaceChildren();

    try {
      await startDownload(clip.id);
    } catch (error) {
      console.error(error);
      problem.replaceChildren(
        makeErrorMessage("We couldn't start the download.", "Try again", () => {
          downloadButton.focus();
          download();
        }));
    }
    downloading = false;
    downloadButton.setAttribute("aria-disabled", "false");
    downloadButton.textContent = "Download";
  }
  downloadButton.addEventListener("click", download);

  // runs for every way of closing: the button, Escape, a click outside, or another address
  popup.addEventListener("close", () => {
    closed = true;
    stopVideo();
    popup.remove();
    opener.focus();
  });
  closeOnClickOutside(popup);

  popup.append(top, player, problem, bottom);
  document.body.append(popup);
  popup.showModal();
  loadPreview();
  return popup;
}
