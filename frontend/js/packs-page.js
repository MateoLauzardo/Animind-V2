// The packs page: presets and overlays for video editors.
import { make, makeHeading, makeIcon, makeThumbnail, markNewTab } from "./elements.js";

// What is in Mateo's packs folder. file is a zip on this site, link is a folder somewhere else. A pack without
// either isn't online yet. The images are frames of the videos in the pack, and a pack without one gets a folder.
// Mateo collected the presets, and says they are free to share
export const PACKS = [
  { title: "After Effects presets",
    text: "22 free presets from the editing community: shakes, twitches, camera moves, color and sharpening.",
    details: "FFX files for After Effects. Some also need the Sapphire plugin.",
    file: "packs/after-effects-presets.zip" },
  { title: "Light leaks",
    text: "5 light leak videos to lay over your clips.",
    details: "MP4 files for any video editor. Opens Google Drive.",
    image: "packs/light-leaks.jpg",
    link: "https://drive.google.com/drive/folders/1enbrndKKAv31mhO3KZ3O0VFKepmNoG4D" },
  { title: "Overlays and textures",
    text: "Film burns, ink, smoke, particles, sparkles, VHS static and paper textures.",
    details: "Video and image files for any video editor. Opens Google Drive.",
    image: "packs/overlays.jpg",
    link: "https://drive.google.com/drive/folders/1c36I7I77Bypgz6UBTmPT8ZJU1doxJ1qm" },
];

export function makePack(pack) {
  const item = make("li", "pack");
  const words = make("div", "pack-words");
  words.append(make("h2", "pack-title", pack.title), make("p", "", pack.text),
    make("p", "details", pack.details));
  const picture = make("div", "pack-picture");
  picture.append(pack.image ? makeThumbnail(pack.image) : makeIcon("folder", "logo"));
  item.append(picture, words);
  if (pack.file || pack.link) {
    const link = make("a", "button pack-get", "Download");
    link.href = pack.file ?? pack.link;
    link.append(make("span", "hidden-text", ` ${pack.title}`));
    if (pack.file) {
      link.setAttribute("download", ""); // saves it under its own name
    } else {
      markNewTab(link);
    }
    item.append(link);
  } else {
    item.append(make("span", "pack-soon", "Coming soon"));
  }
  return item;
}

export function makePacksPage() {
  const heading = makeHeading("Packs");
  heading.classList.add("packs-heading");
  const intro = make("p", "details packs-intro", "Presets, light leaks and overlays for your edits.");
  const list = make("ul", "packs");
  list.append(...PACKS.map(makePack));
  return { title: "Packs - Animind", parts: [heading, intro, list], fadeIn: [heading, intro, ...list.children] };
}
