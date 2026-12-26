// The page where a visitor chooses a screenshot, and trace.moe guesses which anime it comes from.
import { make, makeButton, makeErrorMessage, makeHeading, makeMessage } from "./elements.js";
import { EASE, wantsLessMovement } from "./motion.js";
import { searchImage } from "./trace-moe.js";

const MESSAGES = {
  "unreadable": "We couldn't read that image.",
  "too-large": "That image is too large.",
  "used-up": "You've used today's free searches. Try again tomorrow.",
  "busy": "The search is busy. Try again in a moment.",
  "no-connection": "We couldn't reach the search.",
};

// shows a part that just came onto the page: it fades in from the given transform
function bringIn(part, transform, time) {
  if (part.animate && !wantsLessMovement()) {
    part.animate([{ opacity: 0, transform: transform }, { opacity: 1, transform: "none" }],
      { duration: time, easing: EASE });
  }
}

// A bar that fills up to how sure the answer is. The words above it say the same
function makeSureBar(percent) {
  const bar = make("div", "sure-bar");
  const filled = make("div", "sure-bar-filled");
  bar.setAttribute("aria-hidden", "true");
  filled.style = `transform: scaleX(${percent / 100})`;
  bar.append(filled);
  return { bar, fill: () => {
    if (filled.animate && !wantsLessMovement()) {
      filled.animate([{ transform: "scaleX(0)" }, { transform: `scaleX(${percent / 100})` }],
        { duration: 900, delay: 150, easing: EASE, fill: "backwards" });
    }
  } };
}

// A folder with an image in it. It is made of parts, because it opens (css/components.css)
function makeFolder() {
  const space = "http://www.w3.org/2000/svg";
  const folder = document.createElementNS(space, "svg");
  folder.setAttribute("class", "folder");
  folder.setAttribute("viewBox", "0 0 24 24");
  folder.setAttribute("aria-hidden", "true");
  for (const [name, path] of [
    ["folder-back", "M3 19.5v-14h6l2 2.5h10v11.5z"],
    ["folder-image", "M6 6.5h12v9h-12zM7.5 14l3-3.5 2.5 2.5 1.5-1.5 2 2.5"],
    ["folder-front", "M3 19.5v-9h18v9z"],
  ]) {
    const part = document.createElementNS(space, "path");
    part.setAttribute("class", name);
    part.setAttribute("d", path);
    folder.append(part);
  }
  return folder;
}

function makeResult(result) {
  const box = make("div", "search-result");
  const place = [result.episode, result.time].filter((text) => text !== null).join(" · ");
  box.append(make("h2", "popup-title", result.title));
  if (place !== "") {
    box.append(make("p", "", place));
  }
  box.append(make("p", "details", `${result.percent}% sure`));
  if (!result.sure) {
    box.append(make("p", "", "This is probably not the right anime."));
  }
  return box;
}

// the image in a drop or a paste, or undefined
function findFile(data) {
  return data ? data.files[0] : undefined;
}

export function makeAnimeSearchPage() {
  let chosen = null; // the image file
  let imageAddress = null; // of the chosen image, inside this browser
  let searching = false;
  const left = new AbortController(); // stops a search when the visitor goes to another page

  const stage = make("div", "image-stage");
  const box = make("div", "image-box");
  stage.append(box);
  const input = make("input");
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  const chooseButton = makeButton("button", "Choose an image");
  const preview = make("div", "image-preview");
  preview.append(makeFolder(), make("p", "details", "Drop an image anywhere on this page, paste one, or choose one."));
  box.append(preview, chooseButton);

  const searchButton = makeButton("button main", "Search");
  const results = make("div", "search-results");
  results.setAttribute("aria-live", "polite");

  function forgetImage() {
    if (imageAddress !== null) {
      URL.revokeObjectURL(imageAddress);
      imageAddress = null;
    }
  }

  function choose(file) {
    if (!file || searching) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      results.replaceChildren(makeErrorMessage(MESSAGES.unreadable));
      return;
    }

    forgetImage();
    chosen = file;
    imageAddress = URL.createObjectURL(file);
    const image = make("img");
    image.alt = "The image you chose";
    // some kinds of image only trace.moe can read, so then the name stands in
    image.addEventListener("error", () => preview.replaceChildren(make("p", "details", file.name)));
    image.src = imageAddress;
    preview.replaceChildren(image);
    bringIn(image, "scale(0.94)", 250);
    box.classList.add("chosen");
    chooseButton.textContent = "Choose another";
    results.replaceChildren();
  }

  // the buttons keep the keyboard focus while they wait, so they only say that they are disabled
  function setSearching(value) {
    searching = value;
    box.classList.toggle("searching", value);
    searchButton.textContent = value ? "Searching…" : "Search";
    searchButton.setAttribute("aria-disabled", String(value));
    chooseButton.setAttribute("aria-disabled", String(value));
  }

  function showAnswer(result) {
    if (!result) {
      results.replaceChildren(makeMessage("No match found."));
      return;
    }
    const answer = makeResult(result);
    const sureBar = makeSureBar(result.percent);
    answer.append(sureBar.bar);
    results.replaceChildren(answer);
    if (answer.scrollIntoView) {
      answer.scrollIntoView({ block: "nearest" }); // it can be below the window
    }
    bringIn(answer, "translateY(24px)", 400);
    sureBar.fill();
  }

  async function search() {
    if (searching) {
      return; // trace.moe allows one search at a time
    }
    if (chosen === null) {
      results.replaceChildren(makeMessage("Choose an image first."));
      return;
    }

    setSearching(true);
    results.replaceChildren();
    try {
      const result = await searchImage(chosen, left.signal);
      showAnswer(result);
    } catch (error) {
      if (!left.signal.aborted) {
        console.error(error);
        results.replaceChildren(makeErrorMessage(MESSAGES[error.kind] ?? MESSAGES["no-connection"]));
      }
    }
    setSearching(false);
  }

  // a click on the button arrives here too
  box.addEventListener("click", () => {
    if (!searching) {
      input.click();
    }
  });
  input.addEventListener("change", () => {
    choose(input.files[0]);
    input.value = ""; // so choosing the same image again counts too
  });

  // An image can land anywhere on the page. Without preventDefault the browser would open it instead.
  // left stops these when the visitor goes to another page
  const whileHere = { signal: left.signal };
  document.addEventListener("dragover", (event) => {
    if (event.dataTransfer.types.includes("Files")) {
      event.preventDefault();
      box.classList.toggle("dragging", !searching);
    }
  }, whileHere);
  document.addEventListener("dragleave", (event) => {
    if (event.relatedTarget === null) { // out of the window, and not only to another part of the page
      box.classList.toggle("dragging", false);
    }
  }, whileHere);
  document.addEventListener("drop", (event) => {
    box.classList.toggle("dragging", false);
    const file = findFile(event.dataTransfer);
    if (file) {
      event.preventDefault();
      choose(file);
    }
  }, whileHere);
  document.addEventListener("paste", (event) => choose(findFile(event.clipboardData)), whileHere);
  searchButton.addEventListener("click", search);

  function leave() {
    left.abort();
    forgetImage();
  }

  const heading = makeHeading("Anime search");
  heading.classList.add("centred");
  const form = make("div", "image-search");
  const intro = make("p", "",
    "Choose a screenshot to find out which anime, episode and moment it comes from.");
  const notice = make("p", "details",
    "Your image is sent to trace.moe, which guesses the anime. It is not sent to us.");
  form.append(
    intro,
    stage,
    input,
    notice,
    searchButton,
    results);
  return {
    title: "Anime search - Animind",
    parts: [heading, form],
    fadeIn: [heading, intro, stage, notice, searchButton], // when the page opens
    leave: leave,
  };
}
