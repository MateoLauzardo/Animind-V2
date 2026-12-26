// The page of one show: all its clips in a grid.
import { closeClipMenu, makeClipMenu } from "./clip-menu.js";
import { openClipPopup } from "./clip-popup.js";
import { clipButtonName, clipCountText, downloadsText, durationText, sizeText } from "./clip-text.js";
import { make, makeBackLink, makeButton, makeErrorMessage, makeHeading, makeIcon, makeMessage,
  makeThumbnail, markNewTab } from "./elements.js";
import { loadShow } from "./load-show.js";
import { moreOnMega } from "./mega-shows.js";
import { revealOnScroll } from "./reveal.js";

const LOADING_CARDS = 8; // two rows on a wide window

// onOpen(clip, button) runs when the visitor chooses this clip
export function makeClipCard(clip, onOpen) {
  const card = make("li", "clip-card");

  const open = makeButton("clip-open");
  open.setAttribute("aria-label", clipButtonName(clip));
  open.setAttribute("aria-haspopup", "dialog");
  open.addEventListener("click", () => onOpen(clip, open));

  const thumbnail = makeThumbnail(clip.thumbnail_url);
  // under the image, so it only shows when there is no image or it can't load
  thumbnail.prepend(make("span", "thumbnail-letter", Array.from(clip.title)[0]));
  const play = make("span", "clip-play");
  play.append(makeIcon("play"));
  thumbnail.append(play);

  const duration = durationText(clip.duration_seconds);
  if (duration !== null) {
    thumbnail.append(make("span", "clip-duration", duration));
  }
  open.append(thumbnail, make("span", "clip-title", clip.title));
  if (clip.show_title) { // only in a list with clips of several shows
    open.append(make("span", "details clip-show", clip.show_title));
  }

  const footer = make("div", "clip-footer");
  const details = `${sizeText(clip.size_bytes)} · ${downloadsText(clip.download_count)}`;
  const menu = makeClipMenu(clip, onOpen);
  footer.append(menu.waiting, make("span", "details", details), menu.area);

  card.append(open, footer, menu.problem);
  return card;
}

function makeLoadingGrid() {
  const grid = make("ul", "card-grid");
  grid.setAttribute("aria-hidden", "true"); // the count says "Loading clips…" to screen readers
  for (let i = 0; i < LOADING_CARDS; i++) {
    const card = make("li", "clip-card loading");
    card.append(make("div", "thumbnail"), make("div", "skeleton skeleton-line"),
      make("div", "skeleton skeleton-line short"));
    grid.append(card);
  }
  return grid;
}

// Some shows also have a folder on Mega. Returns the link in a list, or an empty list
function makeMegaLinks(slug) {
  if (!moreOnMega.has(slug)) {
    return [];
  }
  const link = make("a", "mega-link", "More on Mega");
  link.href = moreOnMega.get(slug);
  markNewTab(link);
  return [link];
}

function goHome() {
  window.location.hash = "#/";
}

export function makeShowPage(slug) {
  const heading = makeHeading("Loading…");
  const count = make("p", "details clip-count");
  count.setAttribute("aria-live", "polite");
  const results = make("div");
  const clipButtons = new Map(); // the button of every clip, in the order of the grid
  let popup = null;

  function openPopup(clip, button) {
    popup = openClipPopup(clip, button, [...clipButtons.keys()], (other) => clipButtons.get(other));
  }

  // the pop-up lies over every page, so it closes when the address changes
  function leave() {
    closeClipMenu();
    if (popup) {
      popup.close();
    }
  }

  function setTitle(title) {
    heading.textContent = title;
    // the visitor may have gone to another page while this one was loading
    if (heading.isConnected) {
      document.title = `${title} - Animind`;
    }
  }

  function showClips(clips) {
    if (clips.length === 0) {
      count.textContent = "";
      results.replaceChildren(makeMessage("This show has no clips yet.", "Back to shows", goHome));
      return;
    }

    count.textContent = clipCountText(clips.length);
    const grid = make("ul", "card-grid");
    for (const clip of clips) {
      const card = makeClipCard(clip, openPopup);
      clipButtons.set(clip, card.querySelector(".clip-open"));
      grid.append(card);
    }
    results.replaceChildren(grid);
    revealOnScroll([...grid.children], `clips of ${slug}`);
  }

  function showProblem(error) {
    console.error(error);
    count.textContent = "";
    if (error.kind === "not-found") {
      results.replaceChildren(
        makeErrorMessage("We couldn't find that show.", "Back to shows", goHome));
    } else {
      results.replaceChildren(makeErrorMessage("We couldn't load the clips.", "Try again", () => {
        heading.focus({ preventScroll: true }); // the button that has the focus now goes away
        load();
      }));
    }
  }

  function load() {
    count.textContent = "Loading clips…";
    results.replaceChildren(makeLoadingGrid());
    loadShow(slug, { setTitle, showClips, showProblem });
  }

  load();
  return {
    title: "Animind",
    parts: [makeBackLink(), heading, count, ...makeMegaLinks(slug), results],
    leave: leave,
  };
}
