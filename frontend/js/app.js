// Starts the site: shows the right page for the address, and again each time the address changes.
import { makeAnimeSearchPage } from "./anime-search-page.js";
import { showShapes, startBackdrop } from "./backdrop.js";
import { makeBackLink, makeHeading } from "./elements.js";
import { makeHomePage } from "./home-page.js";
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
  } else {
    page = makeNotFoundPage();
  }

  showShapes(address.name !== "anime-search");
  document.title = page.title;
  pageArea.replaceChildren(...page.parts);

  for (const link of document.querySelectorAll(".nav-link")) {
    if (link.dataset.page === address.name) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

startBackdrop();
showPage();

// A new address doesn't reload the page, so go back to the top and tell screen readers what opened
window.addEventListener("hashchange", () => {
  showPage();
  window.scrollTo(0, 0);
  pageArea.querySelector(".page-heading").focus({ preventScroll: true });
});
