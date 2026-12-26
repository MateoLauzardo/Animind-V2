// The page of one show: all its clips in a grid.
import { getClips, getShows } from "./api.js";
import { clipButtonName, clipCountText, downloadsText, durationText, sizeText } from "./clip-text.js";
import { make, makeBackLink, makeButton, makeErrorMessage, makeHeading, makeIcon, makeMessage,
  makeThumbnail } from "./elements.js";

const LOADING_CARDS = 8; // two rows on a wide window

function makeClipCard(clip) {
  const card = make("li", "clip-card");

  // the pop-up opens from this button in Phase 2. Until then it does nothing
  const open = makeButton("clip-open");
  open.setAttribute("aria-label", clipButtonName(clip));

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

  const footer = make("div", "clip-footer");
  const details = `${sizeText(clip.size_bytes)} · ${downloadsText(clip.download_count)}`;
  footer.append(make("span", "details", details));

  card.append(open, footer);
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

// The clips don't come with the show's title, so it is looked up in the list of shows. A page that has
// its clips is worth showing without the title, so a problem here only means the slug is used
async function findTitle(slug) {
  try {
    const show = (await getShows()).find((show) => show.slug === slug);
    return show ? show.title : slug;
  } catch (error) {
    console.error(error);
    return slug;
  }
}

function goHome() {
  window.location.hash = "#/";
}

export function makeShowPage(slug) {
  const heading = makeHeading("Loading…");
  const count = make("p", "details clip-count");
  count.setAttribute("aria-live", "polite");
  const results = make("div");

  function setTitle(title) {
    heading.textContent = title;
    // the visitor may have gone to another page while this one was loading
    if (heading.isConnected) {
      document.title = `${title} - Animind`;
    }
  }

  async function load() {
    count.textContent = "Loading clips…";
    results.replaceChildren(makeLoadingGrid());

    let clips;
    let title;
    try {
      [clips, title] = await Promise.all([getClips(slug), findTitle(slug)]);
    } catch (error) {
      console.error(error);
      count.textContent = "";
      if (error.kind === "not-found") {
        setTitle("Show not found");
        results.replaceChildren(
          makeErrorMessage("We couldn't find that show.", "Back to shows", goHome));
      } else {
        setTitle(slug);
        results.replaceChildren(makeErrorMessage("We couldn't load the clips.", "Try again", () => {
          heading.focus({ preventScroll: true }); // the button that has the focus now goes away
          load();
        }));
      }
      return;
    }

    setTitle(title);
    if (clips.length === 0) {
      count.textContent = "";
      results.replaceChildren(makeMessage("This show has no clips yet.", "Back to shows", goHome));
      return;
    }

    count.textContent = clipCountText(clips.length);
    const grid = make("ul", "card-grid");
    for (const clip of clips) {
      grid.append(makeClipCard(clip));
    }
    results.replaceChildren(grid);
  }

  load();
  return { title: "Animind", parts: [makeBackLink(), heading, count, results] };
}
