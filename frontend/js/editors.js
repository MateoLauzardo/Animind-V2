// The panel at the end of the home page: the video editors that a clip from this site can go into. The API
// only accepts .mp4 files (app/validation.py), and each of these editors can open those.
import { make } from "./elements.js";

// Plain letters, not the makers' own logos
export const EDITORS = [
  { name: "Adobe Premiere Pro", letters: "Pr" },
  { name: "Adobe After Effects", letters: "Ae" },
  { name: "DaVinci Resolve", letters: "Da" },
  { name: "Vegas Pro", letters: "Ve" },
  { name: "Filmora", letters: "Fi" },
  { name: "CapCut", letters: "Ca" },
  { name: "KineMaster", letters: "Ki" },
  { name: "Alight Motion", letters: "Al" },
];

export function makeEditors() {
  const box = make("section", "editors");
  const heading = make("h2", "section-heading", "Take the clips into your editor");
  heading.id = "editors";
  box.setAttribute("aria-labelledby", heading.id);

  const bar = make("div", "editors-bar");
  bar.append(make("span", "", "Video editors"), make("span", "editors-format", ".mp4"));

  const list = make("ul", "editors-list");
  for (const editor of EDITORS) {
    const item = make("li", "editor");
    const letters = make("span", "editor-letters", editor.letters);
    letters.setAttribute("aria-hidden", "true"); // the name says it
    item.append(letters, make("span", "", editor.name));
    list.append(item);
  }

  const body = make("div", "editors-body");
  body.append(
    heading,
    make("p", "editors-text",
      "Every clip you download on this site is an .mp4 file. Drop it on your timeline and start cutting."),
    list);
  box.append(bar, body);
  return { box, items: [...list.children] };
}
