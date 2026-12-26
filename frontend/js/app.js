// Starts the site: shows the right page for the address, and again each time the address changes.
import { makeAnimeSearchPage } from "./anime-search-page.js";
import { showShapes, startBackdrop } from "./backdrop.js";
import { makeBackLink, makeHeading } from "./elements.js";
import { makeFooter } from "./footer.js";
import { makeHomePage, startSearchWith } from "./home-page.js";
import { makePacksPage } from "./packs-page.js";
import { fadeIn, revealOnScroll } from "./reveal.js";
import { findPage } from "./router.js";
import { makeShowPage } from "./show-page.js";

const pageArea = document.querySelector("#page");

function makeNotFoundPage() {
  return {
    title: "Page not found - Animind",
    parts: [makeBackLink(), makeHeading("We couldn't find that page.")],
  };
}

let page;

function showPage() {
  const address = findPage(window.location.hash);

  // a page with something running, like the hero video, stops it when the visitor leaves
  if (page && page.leave) {
    page.leave();
  }

  if (address.name === "home") {
    page = makeHomePage();
  } else if (address.name === "show") {
    page = makeShowPage(address.slug);
  } else if (address.name === "anime-search") {
    page = makeAnimeSearchPage();
  } else if (address.name === "packs") {
    page = makePacksPage();
  } else {
    page = makeNotFoundPage();
  }

  showShapes(address.name !== "anime-search");
  document.title = page.title;
  pageArea.replaceChildren(...page.parts);
  fadeIn(page.fadeIn ?? []);

  for (const link of document.querySelectorAll(".nav-link")) {
    if (link.dataset.page === address.name) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

// A search in the footer opens the home page with the matches in view
let toMatches = false;

function searchShows(text) {
  startSearchWith(text);
  toMatches = true;
  if (findPage(window.location.hash).name === "home") {
    openPage(); // the address stays the same, so nothing else would do it
  } else {
    window.location.hash = "#/";
  }
}

startBackdrop();
showPage();
const footer = makeFooter(searchShows);
pageArea.after(footer);
revealOnScroll([footer], "footer");

// A new address doesn't reload the page, so go back to the top and tell screen readers what opened
function openPage() {
  showPage();
  window.scrollTo(0, 0);
  const heading = pageArea.querySelector(".page-heading");
  heading.focus({ preventScroll: true });
  if (toMatches) {
    toMatches = false;
    heading.scrollIntoView();
  }
}

window.addEventListener("hashchange", openPage);
