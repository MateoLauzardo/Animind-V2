// Starts the site: shows the right page for the address, and again each time the address changes.
import { make, makeHeading } from "./elements.js";
import { makeHomePage } from "./home-page.js";
import { findPage } from "./router.js";

const pageArea = document.querySelector("#page");

function makeBackLink() {
  const link = make("a", "back-link", "Back to shows");
  link.href = "#/";
  return link;
}

// The clip grid goes here in issue #20. Until then the slug stands in for the show's title
function makeShowPage(slug) {
  return { title: `${slug} - Animind`, parts: [makeBackLink(), makeHeading(slug)] };
}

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
  } else {
    page = makeNotFoundPage();
  }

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

showPage();

// A new address doesn't reload the page, so go back to the top and tell screen readers what opened
window.addEventListener("hashchange", () => {
  showPage();
  window.scrollTo(0, 0);
  pageArea.querySelector(".page-heading").focus({ preventScroll: true });
});
