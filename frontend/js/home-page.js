// The home page: every show in a grid, with search and sort.
import { getShows } from "./api.js";
import { make, makeButton, makeErrorMessage, makeHeading, makeIcon, makeMessage, makeThumbnail }
  from "./elements.js";
import { makeHeroVideo } from "./hero-video.js";
import { chooseView, countText, fromApi } from "./show-list.js";

const ORDERS = ["A to Z", "Z to A"];
const LOADING_CARDS = 10; // two rows on a wide window

function makeShowCard(show) {
  const card = make("a", "show-card");
  card.href = show.address;

  const title = make("span", "show-card-title");
  title.append(make("span", "", show.title));

  card.append(makeThumbnail(show.image), title, make("span", "show-card-label", show.label));
  return card;
}

function makeGrid(cards) {
  const grid = make("ul", "card-grid shows");
  for (const card of cards) {
    const item = make("li");
    item.append(card);
    grid.append(item);
  }
  return grid;
}

function makeLoadingGrid() {
  const cards = [];
  for (let i = 0; i < LOADING_CARDS; i++) {
    cards.push(make("div", "thumbnail skeleton"));
  }
  const grid = makeGrid(cards);
  grid.setAttribute("aria-hidden", "true"); // the count says "Loading shows…" to screen readers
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
    onChange();
  }
  clearButton.addEventListener("click", clear);

  box.append(makeIcon("search"), input, clearButton);
  return { box, input, clear };
}

function makeSortChips(onChange) {
  const group = make("fieldset", "chips");
  group.append(make("legend", "hidden-text", "Sort"));

  for (const order of ORDERS) {
    const chip = make("label", "chip");
    const input = make("input");
    input.type = "radio";
    input.name = "sort";
    input.value = order;
    input.checked = order === ORDERS[0];
    input.addEventListener("change", onChange);
    chip.append(input, makeIcon("check"), order);
    group.append(chip);
  }
  return group;
}

export function makeHomePage() {
  let shows = [];
  const hero = makeHeroVideo();

  const heading = makeHeading("Collection");
  heading.classList.add("centred");

  const count = make("p", "details show-count");
  count.setAttribute("aria-live", "polite");

  const search = makeSearchBox(showMatches);
  const sort = makeSortChips(showMatches);
  const controls = make("div", "controls");
  controls.append(search.box, sort);

  // the grid or a message, across the full width of the window
  const results = make("div", "full-width");

  function showMatches() {
    const order = sort.querySelector("input:checked").value;
    const view = chooseView(shows, search.input.value, order);

    controls.hidden = view.kind === "empty";
    count.textContent = view.kind === "empty" ? "" : countText(view.shows.length);

    if (view.kind === "empty") {
      results.replaceChildren(makeMessage("No shows yet."));
    } else if (view.kind === "no-match") {
      results.replaceChildren(
        makeMessage("No shows match your search.", "Clear search", search.clear));
    } else {
      results.replaceChildren(makeGrid(view.shows.map(makeShowCard)));
    }
  }

  async function load() {
    controls.hidden = false;
    controls.inert = true; // there is nothing to search yet
    count.textContent = "Loading shows…";
    results.replaceChildren(makeLoadingGrid());

    try {
      shows = (await getShows()).map(fromApi);
    } catch (error) {
      console.error(error);
      controls.hidden = true;
      count.textContent = "";
      results.replaceChildren(
        makeErrorMessage("We couldn't load the shows.", "Try again", () => {
          heading.focus({ preventScroll: true }); // the button that has the focus now goes away
          load();
        }));
      return;
    }
    controls.inert = false;
    showMatches();
  }

  load();
  return {
    title: "Animind",
    parts: [hero.box, heading, count, controls, results],
    leave: hero.stop,
  };
}
