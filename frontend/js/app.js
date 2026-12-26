// Starts the site: shows the right page for the address, and again each time the address changes.
import { findPage } from "./router.js";

const pageArea = document.querySelector("#page");

// textContent, never innerHTML, so text from the address or the API can't become code
function makeHeading(text) {
  const heading = document.createElement("h1");
  heading.className = "page-heading";
  heading.textContent = text;
  heading.tabIndex = -1; // lets us move focus here when the page changes
  return heading;
}

function makeBackLink() {
  const link = document.createElement("a");
  link.className = "back-link";
  link.href = "#/";
  link.textContent = "Back to shows";
  return link;
}

// The shows list goes here in issue #19
function makeHomePage() {
  const heading = makeHeading("Collection");
  heading.classList.add("centred");
  return { title: "Animind", parts: [heading] };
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

function showPage() {
  const address = findPage(window.location.hash);

  let page;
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
