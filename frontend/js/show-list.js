// What the home page shows, worked out from a plain list of shows. There is no page and no API in here,
// so it is easy to test.
//
// Every show in the list looks like this, wherever it comes from:
//   { title, image, address, label }
// The label says where a click goes, in the words of the filter.

export const WATCH_HERE = "Watch here";
export const ON_MEGA = "Opens on Mega";
export const COMING_SOON = "Coming soon"; // no folder to open yet
export const FILTERS = ["All", WATCH_HERE, ON_MEGA];

// turns a show from GET /shows into one for the list
export function fromApi(show) {
  return {
    title: show.title,
    image: show.thumbnail_url || null, // it can be missing, null or empty
    address: `#/shows/${encodeURIComponent(show.slug)}`,
    label: WATCH_HERE,
  };
}

// turns a show from mega-shows.js into one for the list
export function fromMega(show) {
  return {
    title: show.title,
    image: `images/${show.image}`,
    address: show.link,
    label: show.link ? ON_MEGA : COMING_SOON,
  };
}

export function searchShows(shows, text) {
  const wanted = text.trim().toLowerCase();
  return shows.filter((show) => show.title.toLowerCase().includes(wanted));
}

export function filterShows(shows, filter) {
  return filter === "All" ? shows : shows.filter((show) => show.label === filter);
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

// The line under the heading. status is about the shows from the API, as in chooseView
export function statusText(count, status) {
  if (status !== "loading") {
    return countText(count);
  }
  return count === 0 ? "Loading shows…" : `${countText(count)}, loading more…`;
}

// Decides what goes below the search box:
//   "list"      the shows to display, in order
//   "no-match"  there are shows, but none fit the search and the filter
//   "empty"     there are no shows at all
//   "loading"   nothing to display yet, but more shows are on their way
//   "failed"    nothing to display, and the rest couldn't be loaded
// status is about the shows from the API: "ready", "loading" or "failed"
export function chooseView(shows, text, order, filter = "All", status = "ready") {
  const matches = sortShows(filterShows(searchShows(shows, text), filter), order);
  if (matches.length > 0) {
    return { kind: "list", shows: matches };
  }
  if (status !== "ready") {
    return { kind: status, shows: [] };
  }
  return { kind: shows.length === 0 ? "empty" : "no-match", shows: [] };
}
