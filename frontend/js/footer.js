// The panel at the bottom of every page: the name, the links and a search for a show. Only things that
// exist are in it.
import { make, makeButton, markNewTab } from "./elements.js";

function makeLinks(title, links) {
  const box = make("div");
  const list = make("ul", "footer-links");
  for (const { text, address, newTab } of links) {
    const item = make("li");
    const link = make("a", "", text);
    link.href = address;
    if (newTab) {
      markNewTab(link);
    }
    item.append(link);
    list.append(item);
  }
  box.append(make("h2", "footer-title", title), list);
  return box;
}

// onSearch(text) runs when the visitor searches for a show
export function makeFooter(onSearch) {
  const footer = make("footer", "site-footer");

  const name = make("div", "footer-name", "Animind");

  const columns = make("div", "footer-columns");
  columns.append(
    makeLinks("Pages", [
      { text: "Shows", address: "#/" },
      { text: "Anime search", address: "#/anime-search" },
      { text: "Packs", address: "#/packs" },
    ]),
    makeLinks("Thanks to", [{ text: "trace.moe", address: "https://trace.moe", newTab: true }]));

  const form = make("form", "footer-search");
  const input = make("input");
  input.type = "search";
  input.placeholder = "Naruto";
  input.autocomplete = "off";
  input.setAttribute("aria-label", "Find a show");
  const button = makeButton("footer-button", "Search");
  button.type = "submit";
  form.append(input, button);
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // stays on the page
    onSearch(input.value.trim());
    input.value = "";
  });

  const right = make("div", "footer-right");
  right.append(columns, make("h2", "footer-title", "Find a show"), form,
    make("p", "footer-note", "Most shows open their Mega folder in a new tab. Mega limits free downloads."));

  const bottom = make("div", "footer-bottom");
  bottom.append(make("span", "", "Animind"), make("span", "", "UI and web design by Mateo"));

  footer.append(name, right, bottom);
  return footer;
}
