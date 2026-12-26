// Turns the part of the address after the # into a page.
//   #/                    the home page
//   #/shows/one-piece     the page of one show
//   #/anime-search        the anime search page
//   #/packs               the packs page
// Anything else is "not-found".

// the API only accepts lowercase letters, digits and hyphens in a slug (app/validation.py)
const SHOW_ADDRESS = /^#\/shows\/([a-z0-9-]+)\/?$/;

export function findPage(hash) {

  // opening the site without a # is the home page too
  if (hash === "" || hash === "#" || hash === "#/") {
    return { name: "home" };
  }

  if (hash === "#/packs" || hash === "#/packs/") {
    return { name: "packs" };
  }
  if (hash === "#/anime-search" || hash === "#/anime-search/") {
    return { name: "anime-search" };
  }

  const match = SHOW_ADDRESS.exec(hash);
  if (match) {
    return { name: "show", slug: match[1] };
  }

  return { name: "not-found" };
}
