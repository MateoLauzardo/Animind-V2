// Loads what the show page needs, and hands each part over as soon as it is there. There is no page in
// here, so it is easy to test.
import { getClips, getShows } from "./api.js";

// The clips don't come with the show's title, so it is looked up in the list of shows. A page that has
// its clips is worth showing without the title, so a problem here only means there is no title
async function findTitle(slug) {
  try {
    const show = (await getShows()).find((show) => show.slug === slug);
    return show ? show.title : null;
  } catch (error) {
    console.error(error);
    return null;
  }
}

// page has three functions:
//   setTitle(title)      runs again when a better title arrives
//   showClips(clips)
//   showProblem(error)   the clips couldn't be loaded
export async function loadShow(slug, page) {
  let title = null;
  let notFound = false;

  // the clips don't wait for this one
  const titleLookup = findTitle(slug).then((found) => {
    title = found;
    if (title !== null && !notFound) {
      page.setTitle(title);
    }
  });

  try {
    const clips = await getClips(slug);
    page.setTitle(title ?? slug); // the slug stands in until the title is there
    page.showClips(clips);
  } catch (error) {
    notFound = error.kind === "not-found";
    page.setTitle(notFound ? "Show not found" : title ?? slug);
    page.showProblem(error);
  }

  await titleLookup;
}
