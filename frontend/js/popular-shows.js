// "Most popular": a row of shows that moves from left to right, over and over. It waits while the mouse or the
// keyboard is on it. With reduced motion it stands still, and the visitor can scroll it.
import { make, makeThumbnail, openInNewTab } from "./elements.js";
import { megaShows } from "./mega-shows.js";
import { ONE_PIECE_ON_MEGA } from "./more-shows.js";
import { fromMega } from "./show-list.js";

// Tentative: a guess, which Mateo asked for. It isn't counted from anything
export const POPULAR = ["Attack on Titan", "Naruto Shippuden", "Demon Slayer", "Jujutsu Kaisen", "Bleach",
  "Dragon Ball", "Chainsaw Man", "Death Note", "Code Geass"];

export function popularShows(onePiece) {
  const found = POPULAR.map((title) => fromMega(megaShows.find((show) => show.title === title)));
  return [onePiece, ...found];
}

function makeRow(shows) {
  const row = make("ul", "popular-row");
  for (const show of shows) {
    const item = make("li");
    const link = make("a", "popular-show");
    link.href = show.address;
    const title = make("span", "hidden-text", show.title);
    if (!show.address.startsWith("#")) {
      openInNewTab(link);
      title.append(", opens on Mega in a new tab");
    }
    link.append(makeThumbnail(show.image), title);
    item.append(link);
    row.append(item);
  }
  return row;
}

export function makePopularShows() {
  const box = make("section", "popular-shows full-width");
  const heading = make("h2", "section-heading", "Most popular");
  heading.id = "popular-shows";
  box.setAttribute("aria-labelledby", heading.id);

  const belt = make("div", "popular-belt");

  // The same row twice, so there is no gap where it starts again. The second one is only for the eyes. The home
  // page calls this again when it knows whether One Piece has its own page
  function setOnePiece(onePiece) {
    const shows = popularShows(onePiece);
    const second = makeRow(shows);
    second.setAttribute("aria-hidden", "true");
    second.inert = true;
    belt.replaceChildren(makeRow(shows), second);
  }
  setOnePiece(ONE_PIECE_ON_MEGA);

  const frame = make("div", "popular-frame");
  frame.append(belt);
  box.append(heading, frame);
  return { box, setOnePiece };
}
