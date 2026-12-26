// The card of one show in the grid. The whole card is one link, or no link when there is nothing to open yet.
import { make, makeThumbnail, openInNewTab } from "./elements.js";
import { COMING_SOON, ON_MEGA } from "./show-list.js";

// The images have the title drawn on them, so the card's own title is hidden text for screen readers.
// Without an image it is visible, so a card always has a name
const HIDDEN_TITLE = "hidden-text";
const VISIBLE_TITLE = "show-card-title";

export function makeShowCard(show) {
  const card = make(show.label === COMING_SOON ? "div" : "a", "show-card");
  if (show.address) {
    card.href = show.address;
  }

  const title = make("span", show.image ? HIDDEN_TITLE : VISIBLE_TITLE);
  title.append(make("span", "", show.title));
  const thumbnail = makeThumbnail(show.image, () => {
    title.className = VISIBLE_TITLE;
  });

  // most shows are on Mega, so only the others get a label. Screen readers hear it for every show
  let place;
  if (show.label === ON_MEGA) {
    openInNewTab(card);
    place = make("span", "hidden-text", "Opens on Mega in a new tab");
  } else {
    place = make("span", "show-card-label", show.label);
  }

  card.append(thumbnail, title, place);
  return card;
}
