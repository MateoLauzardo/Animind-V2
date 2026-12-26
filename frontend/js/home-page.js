// The home page: every show in a grid, with search, filter and sort. The shows from Mega are in a file, so
// they are there at once. The ones from the API join them when they arrive.
import { makeQuestions, makeWhatIs } from "./about.js";
import { getShows } from "./api.js";
import { makeCounters } from "./counters.js";
import { makeEditors } from "./editors.js";
import { make, makeButton, makeErrorMessage, makeHeading, makeIcon, makeMessage } from "./elements.js";
import { updateItems } from "./grid.js";
import { makeHeroVideo } from "./hero-video.js";
import { megaShows } from "./mega-shows.js";
import { moreShows, ONE_PIECE_ON_MEGA, withOnePiece } from "./more-shows.js";
import { makePopularClips } from "./popular-clips.js";
import { makePopularShows } from "./popular-shows.js";
import { makeShowCard } from "./show-card.js";
import { revealOnScroll } from "./reveal.js";
import { makeRise } from "./rise.js";
import { chooseView, FILTERS, fromApi, fromMega, ON_MEGA, statusText } from "./show-list.js";
import { makeShowWindow } from "./show-window.js";
import { slideTiles } from "./slide.js";

const ORDERS = ["A to Z", "Z to A"];
const LOADING_CARDS = 10; // two rows on a wide window

function makeLoadingGrid() {
  const grid = make("ul", "card-grid shows");
  grid.setAttribute("aria-hidden", "true"); // the count says it to screen readers
  for (let i = 0; i < LOADING_CARDS; i++) {
    const item = make("li");
    item.append(make("div", "thumbnail skeleton"));
    grid.append(item);
  }
  return grid;
}

function makeSearchBox(onChange) {
  const box = make("div", "search");

  const input = make("input");
  input.type = "search";
  input.placeholder = "Search shows";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Search shows");

  const clearButton = makeButton("icon-button");
  clearButton.setAttribute("aria-label", "Clear search");
  clearButton.append(makeIcon("close"));
  clearButton.hidden = true;

  input.addEventListener("input", () => {
    clearButton.hidden = input.value === "";
    onChange();
  });

  function clear() {
    input.value = "";
    clearButton.hidden = true;
    input.focus();
  }
  clearButton.addEventListener("click", () => {
    clear();
    onChange();
  });

  box.append(makeIcon("search"), input, clearButton);
  function write(text) {
    input.value = text;
    clearButton.hidden = false;
  }
  return { box, input, clear, write };
}

// A row of chips where one is chosen, the first one to begin with
function makeChips(name, choices, onChange) {
  const group = make("fieldset", "chips");
  group.append(make("legend", "hidden-text", name));

  const inputs = [];
  for (const choice of choices) {
    const chip = make("label", "chip");
    const input = make("input");
    input.type = "radio";
    input.name = name;
    input.value = choice;
    input.checked = choice === choices[0];
    input.addEventListener("change", onChange);
    chip.append(input, choice);
    group.append(chip);
    inputs.push(input);
  }

  function chosen() {
    return inputs.find((input) => input.checked).value;
  }
  function reset() {
    inputs[0].checked = true;
  }
  function isFirst() {
    return inputs[0].checked;
  }
  return { group, chosen, reset, isFirst };
}

// how far down the grid was when the visitor left the home page, for when they come back
let keptPlace = 0;

// what the visitor searched for in the footer. The next home page starts with it
let firstSearch = "";

export function startSearchWith(text) {
  firstSearch = text;
}

export function makeHomePage() {
  const shows = [...megaShows, ...moreShows].map(fromMega);
  let status = "loading"; // of the shows from the API: "loading", "ready" or "failed"
  const hero = makeHeroVideo();

  const heading = makeHeading("Collection");
  heading.classList.add("centred");

  const count = make("p", "details show-count");
  count.setAttribute("aria-live", "polite");

  const search = makeSearchBox(showNewMatches);
  const filter = makeChips("Filter", FILTERS, showNewMatches);
  const sort = makeChips("Sort", ORDERS, showNewMatches);
  const controls = make("div", "controls");
  controls.append(search.box, filter.group, sort.group);
  if (firstSearch !== "") {
    search.write(firstSearch);
    firstSearch = "";
    keptPlace = 0;
  }

  const megaMessage = make("p", "details mega-message",
    "Most shows open their Mega folder in a new tab. Mega limits free downloads.");
  const popularShows = makePopularShows();
  const popularClips = makePopularClips();
  const editors = makeEditors();
  const counters = makeCounters();
  const whatIs = makeWhatIs();
  const questions = makeQuestions();
  const problem = make("div"); // the error, when the API can't be reached

  // the window with the grid, or a message
  const results = make("div", "show-results");
  const showWindow = makeShowWindow(keptPlace);
  const grid = make("ul", "card-grid shows");
  const rise = makeRise(grid, showWindow.box);
  const items = new Map(); // the grid item of every show, made once

  function itemOf(show) {
    if (!items.has(show)) {
      const item = make("li");
      item.append(makeShowCard(show));
      items.set(show, item);
    }
    return items.get(show);
  }

  function clearAll() {
    search.clear();
    filter.reset();
    showNewMatches();
  }

  function displayGrid(part) {
    showWindow.display(part);
    // putting the window in again would lose its place and the keyboard focus
    if (results.firstElementChild !== showWindow.box) {
      results.replaceChildren(showWindow.box);
    }
  }

  function showMatches() {
    const view = chooseView(shows, search.input.value, sort.chosen(), filter.chosen(), status);

    count.textContent = statusText(view.shows.length, status);
    megaMessage.hidden = !view.shows.some((show) => show.label === ON_MEGA);

    if (view.kind === "list") {
      updateItems(grid, view.shows.map(itemOf));
      displayGrid(grid);
    } else if (view.kind === "loading") {
      displayGrid(makeLoadingGrid());
    } else if (view.kind === "empty") {
      results.replaceChildren(makeMessage("No shows yet."));
    } else if (view.kind === "no-match") {
      results.replaceChildren(
        makeMessage("No shows match your search.", "Clear search and filter", clearAll));
    } else {
      results.replaceChildren(); // the error above says enough
    }
  }

  // after a new search, filter or sort. A show that arrives late leaves the grid where it is
  function showNewMatches() {
    slideTiles(grid, showWindow.box, () => {
      showMatches();
      showWindow.goToTop();
      rise.update();
    });
  }

  function leave() {
    hero.stop();
    rise.stop();
    // coming back starts with an empty search, so the place only fits if that is how it was left
    const unchanged = search.input.value === "" && filter.isFirst() && sort.isFirst();
    keptPlace = unchanged ? showWindow.box.scrollTop : 0;
    popularClips.leave();
  }

  async function load() {
    status = "loading";
    problem.replaceChildren();
    showMatches();

    try {
      const stored = withOnePiece((await getShows()).map(fromApi));
      const withoutCopy = shows.filter((show) => show !== ONE_PIECE_ON_MEGA); // there after a failed try
      shows.splice(0, shows.length, ...withoutCopy, ...stored);
      popularShows.setOnePiece(stored.find((show) => show.title === ONE_PIECE_ON_MEGA.title));
      status = "ready";
    } catch (error) {
      console.error(error);
      status = "failed";
      if (!shows.includes(ONE_PIECE_ON_MEGA)) {
        shows.push(ONE_PIECE_ON_MEGA);
      }
      problem.append(makeErrorMessage("We couldn't load all the shows.", "Try again", () => {
        heading.focus({ preventScroll: true }); // the button that has the focus now goes away
        load();
      }));
    }
    slideTiles(grid, showWindow.box, () => {
      showMatches();
      rise.update();
    });
  }

  load();
  rise.start(); // the shows from Mega are in the grid by now
  revealOnScroll([editors.box, ...editors.items], "editors");
  revealOnScroll([...counters.children], "counters");
  revealOnScroll([...whatIs.children, ...questions.children], "about");
  return {
    title: "Animind",
    parts: [hero.box, popularShows.box, heading, count, controls, megaMessage, problem, results,
      popularClips.box, editors.box, counters, whatIs, questions],
    leave: leave,
  };
}
