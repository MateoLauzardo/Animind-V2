// "Popular clips" on the home page: the clips that were downloaded most, from every show. It is an extra,
// so without clips, or without an answer from the API, there is simply nothing.
import { getPopularClips } from "./api.js";
import { closeClipMenu } from "./clip-menu.js";
import { openClipPopup } from "./clip-popup.js";
import { make } from "./elements.js";
import { revealOnScroll } from "./reveal.js";
import { makeClipCard } from "./show-page.js";

// Returns the box for the page, and leave() for when the visitor goes to another page
export function makePopularClips() {
  const box = make("section", "popular-clips");
  box.hidden = true; // until there are clips
  let popup = null;

  function openPopup(clip, button) {
    popup = openClipPopup(clip, button);
  }

  function leave() {
    closeClipMenu();
    if (popup) {
      popup.close();
    }
  }

  async function load() {
    try {
      const clips = await getPopularClips();
      if (clips.length === 0) {
        return;
      }
      const heading = make("h2", "section-heading", "Popular clips");
      heading.id = "popular-clips";
      box.setAttribute("aria-labelledby", heading.id);

      const grid = make("ul", "card-grid");
      for (const clip of clips) {
        grid.append(makeClipCard(clip, openPopup));
      }
      box.append(heading, grid);
      box.hidden = false;
      revealOnScroll([heading, ...grid.children], "popular clips");
    } catch (error) {
      console.error(error);
    }
  }

  load();
  return { box, leave };
}
