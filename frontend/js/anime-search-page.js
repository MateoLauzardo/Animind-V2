// The page where a visitor chooses a screenshot, and trace.moe guesses which anime it comes from.
import { make, makeButton, makeErrorMessage, makeHeading, makeMessage } from "./elements.js";
import { searchImage } from "./trace-moe.js";

const MESSAGES = {
  "unreadable": "We couldn't read that image.",
  "too-large": "That image is too large.",
  "used-up": "You've used today's free searches. Try again tomorrow.",
  "busy": "The search is busy. Try again in a moment.",
  "no-connection": "We couldn't reach the search.",
};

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

export function makeAnimeSearchPage() {
  let chosen = null; // the image file
  let imageAddress = null; // of the chosen image, inside this browser
  let searching = false;
  const left = new AbortController(); // stops a search when the visitor goes to another page

  const box = make("div", "image-box");
  const input = make("input");
  input.type = "file";
  input.accept = "image/*";
  input.hidden = true;
  const chooseButton = makeButton("button", "Choose an image");
  const preview = make("div", "image-preview");
  preview.append(make("p", "details", "Drop an image here, or choose one."));
  box.append(preview, chooseButton, input);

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
    chooseButton.textContent = "Choose another";
    results.replaceChildren();
  }

  // the buttons keep the keyboard focus while they wait, so they only say that they are disabled
  function setSearching(value) {
    searching = value;
    searchButton.textContent = value ? "Searching…" : "Search";
    searchButton.setAttribute("aria-disabled", String(value));
    chooseButton.setAttribute("aria-disabled", String(value));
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
      results.replaceChildren(result ? makeResult(result) : makeMessage("No match found."));
    } catch (error) {
      if (!left.signal.aborted) {
        console.error(error);
        results.replaceChildren(makeErrorMessage(MESSAGES[error.kind] ?? MESSAGES["no-connection"]));
      }
    }
    setSearching(false);
  }

  chooseButton.addEventListener("click", () => {
    if (!searching) {
      input.click();
    }
  });
  input.addEventListener("change", () => {
    choose(input.files[0]);
    input.value = ""; // so choosing the same image again counts too
  });

  // without preventDefault the browser would open the image instead of this page
  box.addEventListener("dragover", (event) => {
    event.preventDefault();
    box.classList.add("dragging");
  });
  box.addEventListener("dragleave", () => box.classList.remove("dragging"));
  box.addEventListener("drop", (event) => {
    event.preventDefault();
    box.classList.remove("dragging");
    choose(event.dataTransfer.files[0]);
  });
  searchButton.addEventListener("click", search);

  function leave() {
    left.abort();
    forgetImage();
  }

  const form = make("div", "image-search");
  form.append(
    make("p", "", "Choose a screenshot to find out which anime, episode and moment it comes from."),
    box,
    make("p", "details",
      "Your image is sent to trace.moe, which guesses the anime. It is not sent to us."),
    searchButton,
    results);
  return {
    title: "Anime search - Animind",
    parts: [makeHeading("Anime search"), form],
    leave: leave,
  };
}
