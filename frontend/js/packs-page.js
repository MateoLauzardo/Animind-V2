// The packs page: presets and overlays for video editors.
import { make, makeHeading, markNewTab } from "./elements.js";

// What is in Mateo's packs folder. link is null until Mateo says which files may be shared, and where they are
export const PACKS = [
  { title: "After Effects presets",
    text: "22 presets for shakes, twitches, camera moves, color and sharpening.",
    details: "FFX files for After Effects. Some also need the Sapphire plugin.",
    link: null },
  { title: "Light leaks",
    text: "5 light leak videos to lay over your clips.",
    details: "MP4 files for any video editor.",
    link: null },
  { title: "Overlays and textures",
    text: "Film burns, ink, smoke, particles, sparkles, VHS static and paper textures.",
    details: "Video and image files for any video editor.",
    link: null },
];

export function makePack(pack) {
  const item = make("li", "pack");
  const words = make("div", "pack-words");
  words.append(make("h2", "pack-title", pack.title), make("p", "", pack.text),
    make("p", "details", pack.details));
  item.append(words);
  if (pack.link) {
    const link = make("a", "button pack-get", "Download");
    link.href = pack.link;
    link.append(make("span", "hidden-text", ` ${pack.title}`));
    markNewTab(link);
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
