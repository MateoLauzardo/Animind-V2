// The home page: every show in a grid, with search, filter and sort. The shows from Mega are in a file, so
// they are there at once. The ones from the API join them when they arrive.
import { getShows } from "./api.js";
import { make, makeButton, makeErrorMessage, makeHeading, makeIcon, makeMessage } from "./elements.js";
import { updateItems } from "./grid.js";
import { makeHeroVideo } from "./hero-video.js";
import { megaShows } from "./mega-shows.js";
import { makeShowCard } from "./show-card.js";
import { chooseView, countText, FILTERS, fromApi, fromMega, ON_MEGA } from "./show-list.js";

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
  return { box, input, clear };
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
    chip.append(input, makeIcon("check"), choice);
    group.append(chip);
    inputs.push(input);
  }

  function chosen() {
    return inputs.find((input) => input.checked).value;
  }
  function reset() {
    inputs[0].checked = true;
  }
  return { group, chosen, reset };
}

export function makeHomePage() {
  const shows = megaShows.map(fromMega);
  let status = "loading"; // of the shows from the API: "loading", "ready" or "failed"
  const hero = makeHeroVideo();

  const heading = makeHeading("Collection");
  heading.classList.add("centred");

  const count = make("p", "details show-count");
  count.setAttribute("aria-live", "polite");

  const search = makeSearchBox(showMatches);
  const filter = makeChips("Filter", FILTERS, showMatches);
  const sort = makeChips("Sort", ORDERS, showMatches);
  const controls = make("div", "controls");
  controls.append(search.box, filter.group, sort.group);

  const megaMessage = make("p", "details mega-message",
    "Shows marked Opens on Mega are stored on Mega, which limits free downloads.");
  const problem = make("div"); // the error, when the API can't be reached

  // the grid or a message, across the full width of the window
  const results = make("div", "full-width show-results");
  const grid = make("ul", "card-grid shows");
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
    showMatches();
  }

  function display(part) {
    if (part !== grid || !grid.isConnected) {
      results.replaceChildren(part);
    }
  }

  function showMatches() {
    const view = chooseView(shows, search.input.value, sort.chosen(), filter.chosen(), status);

    const more = status === "loading" ? ", loading more…" : "";
    count.textContent = countText(view.shows.length) + more;
    megaMessage.hidden = !view.shows.some((show) => show.label === ON_MEGA);

    if (view.kind === "list") {
      updateItems(grid, view.shows.map(itemOf));
      display(grid);
    } else if (view.kind === "loading") {
      display(makeLoadingGrid());
    } else if (view.kind === "empty") {
      display(makeMessage("No shows yet."));
    } else if (view.kind === "no-match") {
      display(makeMessage("No shows match your search.", "Clear search and filter", clearAll));
    } else {
      results.replaceChildren(); // the error above says enough
    }
  }

  async function load() {
    status = "loading";
    problem.replaceChildren();
    showMatches();

    try {
      shows.push(...(await getShows()).map(fromApi));
      status = "ready";
    } catch (error) {
      console.error(error);
      status = "failed";
      problem.append(makeErrorMessage("We couldn't load all the shows.", "Try again", () => {
        heading.focus({ preventScroll: true }); // the button that has the focus now goes away
        load();
      }));
    }
    showMatches();
  }

  load();
  return {
    title: "Animind",
    parts: [hero.box, heading, count, controls, megaMessage, problem, results],
    leave: hero.stop,
  };
}
