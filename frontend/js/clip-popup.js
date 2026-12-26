// The pop-up where a visitor watches a clip, downloads it, and goes to the previous or next one.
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

// The button can keep the keyboard focus while it can't be used, so it isn't really disabled: it says that
// it is, and a click does nothing
function setUsable(button, usable) {
  button.setAttribute("aria-disabled", String(!usable));
}

function makeStepButton(text, onClick) {
  const button = makeButton("button", text);
  button.setAttribute("aria-label", `${text} clip`);
  button.addEventListener("click", onClick);
  return button;
}

// Opens the pop-up with firstClip. Returns the dialog, so a page can close it.
//   opener           the button that was clicked. It gets the focus back
//   clips            the clips that Previous and Next go through, in the order of the grid
//   buttonOf(clip)   the button of another clip, which gets the focus when that clip was the last one here
export function openClipPopup(firstClip, opener, clips = [firstClip], buttonOf = () => opener) {
  const popup = make("dialog", "popup");
  let clip = firstClip; // the one that is displayed now
  let turn = 0; // goes up with every change of clip and when closing, so late answers can be ignored
  let video = null;
  let downloading = false;

  const title = make("h2", "popup-title");
  title.id = "popup-title";
  title.setAttribute("aria-live", "polite"); // says the new title after Previous or Next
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
  const previousButton = makeStepButton("Previous", () => step(-1));
  const nextButton = makeStepButton("Next", () => step(1));
  const details = make("span", "details");
  const downloadButton = makeButton("button main", "Download");
  const bottom = make("div", "popup-bottom");
  if (clips.length > 1) {
    const steps = make("div", "popup-steps");
    steps.append(previousButton, nextButton);
    bottom.append(steps);
  }
  bottom.append(details, downloadButton);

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
    const myTurn = turn;
    player.replaceChildren(makeMessage("Loading preview…"));
    try {
      const link = await getPreviewLink(clip.id);
      if (turn !== myTurn) {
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
      if (turn !== myTurn) {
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

  function setDownloading(value) {
    downloading = value;
    setUsable(downloadButton, !value);
    downloadButton.textContent = value ? "Getting link…" : "Download";
  }

  async function download() {
    if (downloading) {
      return;
    }
    const myTurn = turn;
    setDownloading(true);
    problem.replaceChildren();

    try {
      await startDownload(clip.id);
    } catch (error) {
      console.error(error);
      if (turn !== myTurn) {
        return; // the message would be about another clip
      }
      problem.replaceChildren(
        makeErrorMessage("We couldn't start the download.", "Try again", () => {
          downloadButton.focus();
          download();
        }));
    }
    if (turn === myTurn) {
      setDownloading(false);
    }
  }
  downloadButton.addEventListener("click", download);

  function display(newClip) {
    clip = newClip;
    turn += 1;
    stopVideo();
    // the parts that go away can't keep the focus
    if (player.contains(document.activeElement) || problem.contains(document.activeElement)) {
      player.focus();
    }

    const place = clips.indexOf(clip);
    title.textContent = clip.title;
    details.textContent = [sizeText(clip.size_bytes), durationText(clip.duration_seconds)]
      .filter((text) => text !== null).join(" · ");
    setUsable(previousButton, place > 0);
    setUsable(nextButton, place < clips.length - 1);
    problem.replaceChildren();
    setDownloading(false);
    if (!bottom.contains(downloadButton)) { // the clip before was gone
      bottom.append(downloadButton);
    }
    loadPreview();
  }

  // -1 for the previous clip, 1 for the next one. Before the first and after the last there is nothing
  function step(by) {
    const newClip = clips[clips.indexOf(clip) + by];
    if (newClip) {
      display(newClip);
    }
  }

  // On the video the arrow keys skip through it. With Alt they are the browser's own Back and Forward
  function useKey(event) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by || event.target === video || event.repeat
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    step(by);
  }
  document.addEventListener("keydown", useKey); // the focus isn't always on something in the pop-up

  // runs for every way of closing: the button, Escape, a click outside, or another address
  popup.addEventListener("close", () => {
    turn += 1;
    stopVideo();
    document.removeEventListener("keydown", useKey);
    popup.remove();
    (clip === firstClip ? opener : buttonOf(clip)).focus();
  });
  closeOnClickOutside(popup);

  popup.append(top, player, problem, bottom);
  document.body.append(popup);
  popup.showModal();
  display(firstClip);
  return popup;
}
