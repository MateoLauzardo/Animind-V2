// What the home page shows, worked out from a plain list of shows. There is no page and no API in here,
// so it is easy to test.
//
// Every show in the list looks like this, wherever it comes from:
//   { title, image, address, label }
// The Mega shows join the same list in Phase 4.

// turns a show from GET /shows into one for the list
export function fromApi(show) {
  return {
    title: show.title,
    image: show.thumbnail_url || null, // it can be missing, null or empty
    address: `#/shows/${encodeURIComponent(show.slug)}`,
    label: "Watch here",
  };
}

export function searchShows(shows, text) {
  const wanted = text.trim().toLowerCase();
  return shows.filter((show) => show.title.toLowerCase().includes(wanted));
}

// "base" ignores capitals and accents, and "numeric" puts 2 before 10
const titleOrder = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export function sortShows(shows, order) {
  const sorted = [...shows].sort((a, b) => titleOrder.compare(a.title, b.title));
  if (order === "Z to A") {
    sorted.reverse();
  }
  return sorted;
}

export function countText(count) {
  return count === 1 ? "1 show" : `${count} shows`;
}

// Decides what goes below the heading:
//   "empty"     there are no shows at all
//   "no-match"  there are shows, but none fit the search
//   "list"      the shows to display, in order
export function chooseView(shows, text, order) {
  if (shows.length === 0) {
    return { kind: "empty", shows: [] };
  }
  const matches = sortShows(searchShows(shows, text), order);
  return { kind: matches.length === 0 ? "no-match" : "list", shows: matches };
}
