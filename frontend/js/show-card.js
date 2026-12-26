// The card of one show in the grid. The whole card is one link.
import { make, makeThumbnail, markNewTab } from "./elements.js";
import { ON_MEGA } from "./show-list.js";

// The images have the title drawn on them, so the card's own title is hidden text for screen readers.
// Without an image it is visible, so a card always has a name
const HIDDEN_TITLE = "hidden-text";
const VISIBLE_TITLE = "show-card-title";

export function makeShowCard(show) {
  const card = make("a", "show-card");
  card.href = show.address;

  const title = make("span", show.image ? HIDDEN_TITLE : VISIBLE_TITLE);
  title.append(make("span", "", show.title));
  const thumbnail = makeThumbnail(show.image, () => {
    title.className = VISIBLE_TITLE;
  });

  const label = make("span", "show-card-label", show.label);
  if (show.label === ON_MEGA) {
    markNewTab(card, label);
  }

  card.append(thumbnail, title, label);
  return card;
}
