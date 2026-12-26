// Fills in style-preview.html, the page where Mateo checks the look. The site itself never loads this.
// It uses the test data and never calls the API. The real pages get their own code in their own issues;
// what they share with this page is the CSS.
import { shows } from "../tests/fixtures/shows.js";
import { onePieceClips } from "../tests/fixtures/one-piece-clips.js";

const find = (selector) => document.querySelector(selector);

// Makes an element with a class and, if given, text. Text always goes in as text, never as HTML
function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function makeButton(className, text) {
  const button = make("button", className, text);
  button.type = "button";
  return button;
}

function makeIcon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#icon-${name}`);
  svg.append(use);
  return svg;
}

// A drawn picture that stands in for artwork, so the darkening and the hover can be seen.
// "tall" is a poster shape, to show how an image that isn't 16:9 is cropped.
function makeStandIn(hue, tall) {
  const width = tall ? 400 : 800;
  const height = tall ? 600 : 450;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="hsl(${hue} 70% 60%)"/>
    <circle cx="70%" cy="35%" r="25%" fill="hsl(${hue + 40} 90% 85%)"/>
    <path d="M0 ${height} L${width * 0.35} ${height * 0.4} L${width * 0.8} ${height} Z" fill="hsl(${hue + 200} 45% 35%)"/>
  </svg>`;
  const image = make("img");
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  image.alt = ""; // the title is already written on or below the image
  return image;
}


//SECTION - colours and type

const COLOURS = [
  ["--bg", "Page"],
  ["--surface", "Header, clip cards, search box, pop-up"],
  ["--raised", "Menus, a hovered clip card, placeholders"],
  ["--line", "Dividers and clip card edges"],
  ["--control", "Borders of inputs and buttons"],
  ["--text", "Main text"],
  ["--muted", "Details such as size and duration"],
  ["--accent", "Fill of the main button and chosen chips"],
  ["--accent-hover", "Main button on hover"],
  ["--on-accent", "Text on the accent"],
  ["--danger", "Error icon and heading"],
  ["--focus", "Keyboard focus ring"],
];

function fillColours() {
  // the value is read from tokens.css, so this page can't show an old one
  const styles = getComputedStyle(document.documentElement);

  for (const [name, use] of COLOURS) {
    const swatch = make("li", "swatch");
    const colour = make("div", "swatch-colour");
    colour.style.background = `var(${name})`;
    swatch.append(
      colour,
      make("code", "", `${name} ${styles.getPropertyValue(name).trim()}`),
      make("span", "details", use),
    );
    find("#swatches").append(swatch);
  }
}

const TYPE_SAMPLES = [
  ["Page heading, 32px", "page-heading", "Collection"],
  ["Section and pop-up heading, 20px", "popup-title", "Episode 25"],
  ["Show card title, 20px", "popup-title", "One Piece"],
  ["Clip card title, 16px", "type-clip-title", "Episode 25"],
  ["Body, buttons and inputs, 16px", "", "Browse anime shows, preview clips and download them."],
  ["Details, 14px", "details", "399 MiB · 12 downloads"],
];

function fillType() {
  for (const [label, className, text] of TYPE_SAMPLES) {
    const row = make("div", "type-sample");
    row.append(make("span", "details", label), make("span", className, text));
    find("#type-samples").append(row);
  }
}


//SECTION - show cards, with search, filter and sort

const LONG_TITLE = "Test show with a very long title that has to stop after two lines whatever happens";

// the titles that aren't in the test data are made up
const sampleShows = [
  { title: shows[0].title, onMega: false, picture: makeStandIn(200) },
  { title: shows[1].title, onMega: true, picture: makeStandIn(50) },
  { title: shows[2].title, onMega: true, picture: makeStandIn(340, true) },
  { title: LONG_TITLE, onMega: true, picture: makeStandIn(120) },
  { title: "Test show without an image", onMega: true, picture: null },
  { title: "Test show C", onMega: true, picture: makeStandIn(270) },
  { title: "Test show D", onMega: false, picture: null },
  { title: "Test show E", onMega: true, picture: makeStandIn(20) },
];

function makeShowCard(show) {
  const card = make("a", "show-card");
  card.href = "#shows";
  card.addEventListener("click", (event) => event.preventDefault());

  const picture = make("span", "thumbnail");
  if (show.picture) {
    picture.append(show.picture);
  }

  const title = make("span", "show-card-title");
  title.append(make("span", "", show.title));

  const label = make("span", "show-card-label", show.onMega ? "Opens on Mega" : "Watch here");
  if (show.onMega) {
    label.append(makeIcon("out"), make("span", "hidden-text", ", opens in a new tab"));
  }

  card.append(picture, title, label);
  return card;
}

function makeChips(area, name, choices) {
  for (const choice of choices) {
    const chip = make("label", "chip");
    const input = make("input");
    input.type = "radio";
    input.name = name;
    input.value = choice;
    input.checked = choice === choices[0];
    input.addEventListener("change", showMatches);
    chip.append(input, makeIcon("check"), choice);
    find(area).append(chip);
  }
}

function chosen(name) {
  return find(`input[name="${name}"]:checked`).value;
}

function showMatches() {
  const search = find("#search").value.trim().toLowerCase();
  const filter = chosen("filter");

  const matches = sampleShows.filter((show) => {
    const rightPlace = filter === "All" || (filter === "Opens on Mega") === show.onMega;
    return rightPlace && show.title.toLowerCase().includes(search);
  });

  matches.sort((a, b) => a.title.localeCompare(b.title));
  if (chosen("sort") === "Z to A") {
    matches.reverse();
  }

  const items = [];
  for (const show of matches) {
    const item = make("li");
    item.append(makeShowCard(show));
    items.push(item);
  }
  find("#show-grid").replaceChildren(...items);

  find("#show-count").textContent = matches.length === 1 ? "1 show" : `${matches.length} shows`;
  find("#clear-search").hidden = find("#search").value === "";
  find("#no-match").hidden = matches.length > 0;
  find("#mega-message").hidden = !matches.some((show) => show.onMega);
}

function clearSearch() {
  find("#search").value = "";
  find("#search").focus();
  showMatches();
}

function startShows() {
  makeChips("#filter-chips", "filter", ["All", "Watch here", "Opens on Mega"]);
  makeChips("#sort-chips", "sort", ["A to Z", "Z to A"]);
  find("#search").addEventListener("input", showMatches);
  find("#clear-search").addEventListener("click", clearSearch);
  find("#clear-all").addEventListener("click", () => {
    find('input[name="filter"][value="All"]').checked = true;
    clearSearch();
  });
  showMatches();
}


//SECTION - clip cards and their menu

function sizeText(bytes) {
  return `${Math.round(bytes / 1024 / 1024)} MiB`;
}

function durationText(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = String(seconds % 60).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${rest}`;
  }
  return `${minutes}:${rest}`;
}

function downloadsText(count) {
  return count === 1 ? "1 download" : `${count} downloads`;
}

let openMenu = null; // the clip menu that is open now, if there is one

function closeMenu() {
  if (openMenu) {
    openMenu.menu.hidden = true;
    openMenu.button.setAttribute("aria-expanded", "false");
    openMenu = null;
  }
}

function makeMenu(clip) {
  const area = make("div", "menu-area");

  const button = makeButton("icon-button");
  button.setAttribute("aria-label", `Options for ${clip.title}`);
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.append(makeIcon("more"));

  const menu = make("div", "menu");
  menu.setAttribute("role", "menu");
  menu.hidden = true;

  const preview = makeButton("");
  preview.append(makeIcon("play"), "Quick preview");
  const download = makeButton("");
  download.append(makeIcon("download"), "Download");
  const items = [preview, download];
  for (const item of items) {
    item.setAttribute("role", "menuitem");
    item.tabIndex = -1; // the arrow keys move between items, Tab leaves the menu
    menu.append(item);
  }

  button.addEventListener("click", () => {
    const wasOpen = !menu.hidden;
    closeMenu();
    if (!wasOpen) {
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      openMenu = { menu, button };
      preview.focus();
    }
  });

  menu.addEventListener("keydown", (event) => {
    const place = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault(); // the arrow keys would also scroll the page
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(place + step + items.length) % items.length].focus();
    } else if (event.key === "Escape") {
      closeMenu();
      button.focus();
    } else if (event.key === "Tab") {
      closeMenu();
    }
  });

  preview.addEventListener("click", () => {
    closeMenu();
    openPopup(clip, "ready", button);
  });
  // on the real site this asks for a download link. Here it only closes the menu
  download.addEventListener("click", () => {
    closeMenu();
    button.focus();
  });

  area.append(button, menu);
  return area;
}

function makeClipCard(clip, picture) {
  const card = make("li", "clip-card");
  const open = makeButton("clip-open");

  const thumbnail = make("span", "thumbnail");
  if (picture) {
    thumbnail.append(picture);
  } else {
    const letter = make("span", "thumbnail-letter", clip.title[0]);
    letter.setAttribute("aria-hidden", "true");
    thumbnail.append(letter);
  }
  const play = make("span", "clip-play");
  play.append(makeIcon("play"));
  thumbnail.append(play);
  if (clip.duration_seconds !== null) {
    thumbnail.append(make("span", "clip-duration", durationText(clip.duration_seconds)));
  }

  open.append(thumbnail, make("span", "clip-title", clip.title));
  open.addEventListener("click", () => openPopup(clip, "ready", open));

  const footer = make("div", "clip-footer");
  const details = `${sizeText(clip.size_bytes)} · ${downloadsText(clip.download_count)}`;
  footer.append(make("span", "details", details), makeMenu(clip));

  card.append(open, footer);
  return card;
}

function startClips() {
  const clip12 = onePieceClips.find((clip) => clip.id === 12);
  const clip14 = onePieceClips.find((clip) => clip.id === 14);
  const longTitle = { ...onePieceClips[3], title: LONG_TITLE };

  find("#clip-grid").append(
    makeClipCard(clip12, makeStandIn(200)),
    makeClipCard(onePieceClips[1], null),
    makeClipCard(onePieceClips[2], null),
    makeClipCard(clip14, makeStandIn(50)),
    makeClipCard(longTitle, null),
  );

  document.addEventListener("click", (event) => {
    if (openMenu && !openMenu.menu.parentElement.contains(event.target)) {
      closeMenu();
    }
  });
}


//SECTION - the pop-up

const popup = find("#clip-popup");
let popupOpener = null; // gets the focus back when the pop-up closes
let downloadTimer = null;

function makeMessage(text, action, isError) {
  const message = make("div", isError ? "message error" : "message");
  const line = make("p");
  if (isError) {
    line.append(makeIcon("error"));
  }
  line.append(text);
  message.append(line);
  if (action) {
    message.append(makeButton("button", action));
  }
  return message;
}

function resetDownload() {
  clearTimeout(downloadTimer);
  find("#popup-download").disabled = false;
  find("#popup-download").textContent = "Download";
}

function openPopup(clip, state, opener) {
  const player = {
    ready: () => makeMessage("The video plays here.", null, false),
    loading: () => makeMessage("Loading preview…", null, false),
    error: () => makeMessage("We couldn't get this video.", "Try again", true),
  };

  const details = [sizeText(clip.size_bytes)];
  if (clip.duration_seconds !== null) {
    details.push(durationText(clip.duration_seconds));
  }

  find("#popup-title").textContent = clip.title;
  find("#popup-details").textContent = details.join(" · ");
  find("#popup-player").replaceChildren(player[state]());
  resetDownload();
  popupOpener = opener;
  popup.showModal();
}

function startPopup() {
  const clip12 = onePieceClips.find((clip) => clip.id === 12);
  const samples = [["Open the pop-up", "ready"], ["While it loads", "loading"], ["With an error", "error"]];

  for (const [text, state] of samples) {
    const button = makeButton("button", text);
    button.addEventListener("click", () => openPopup(clip12, state, button));
    find("#popup-buttons").append(button);
  }

  find("#popup-close").addEventListener("click", () => popup.close());

  // the dark area around the pop-up belongs to the dialog element itself. Only a press that starts there
  // closes it, so selecting text and letting go outside doesn't
  let pressedOutside = false;
  const isOutside = (event) => {
    const box = popup.getBoundingClientRect();
    return event.target === popup && (event.clientX < box.left || event.clientX > box.right
      || event.clientY < box.top || event.clientY > box.bottom);
  };
  popup.addEventListener("pointerdown", (event) => { pressedOutside = isOutside(event); });
  popup.addEventListener("click", (event) => {
    if (pressedOutside && isOutside(event)) {
      popup.close();
    }
  });

  popup.addEventListener("close", () => {
    resetDownload();
    popupOpener.focus();
  });

  // shows the waiting text for a moment. Nothing is downloaded
  find("#popup-download").addEventListener("click", () => {
    find("#popup-download").disabled = true;
    find("#popup-download").textContent = "Getting link…";
    downloadTimer = setTimeout(resetDownload, 1500);
  });
}


//SECTION - loading, empty and error states

// where, the message, the button, and if it is an error. The words come from docs/STYLE_GUIDE.md
const MESSAGES = [
  ["Home: no shows at all", "No shows yet.", null, false],
  ["Home: nothing matches", "No shows match your search.", "Clear search and filter", false],
  ["Home: can't load", "We couldn't load the shows.", "Try again", true],
  ["Show page: no clips", "This show has no clips yet.", "Back to shows", false],
  ["Show page: unknown show", "We couldn't find that show.", "Back to shows", true],
  ["Show page: can't load", "We couldn't load the clips.", "Try again", true],
  ["Pop-up: clip not found", "This clip is no longer available.", "Close", true],
  ["Pop-up: no link", "We couldn't get this video.", "Try again", true],
  ["Pop-up: won't play", "The video stopped working.", "Try again", true],
  ["Download: no link", "We couldn't start the download.", "Try again", true],
];

function fillStates() {
  for (let i = 0; i < 4; i++) {
    const show = make("li");
    show.append(make("div", "thumbnail skeleton"));
    find("#show-skeletons").append(show);

    const clip = make("li", "clip-card");
    clip.append(make("div", "thumbnail"), make("div", "skeleton skeleton-line"),
      make("div", "skeleton skeleton-line short"));
    find("#clip-skeletons").append(clip);
  }

  // no role="alert" here: ten alerts at once would all be read aloud
  for (const [where, text, action, isError] of MESSAGES) {
    const box = make("div");
    box.append(make("h3", "", where), makeMessage(text, action, isError));
    find("#messages").append(box);
  }
}

fillColours();
fillType();
startShows();
startClips();
startPopup();
fillStates();
