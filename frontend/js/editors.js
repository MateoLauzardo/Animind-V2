// The panel at the end of the home page: the video editors that a clip from this site can go into. The API
// only accepts .mp4 files (app/validation.py), and each of these editors can open those.
import { make, makeIcon } from "./elements.js";

// The logos are drawn in index.html
export const EDITORS = [
  { name: "Adobe Premiere Pro", logo: "premiere" },
  { name: "Adobe After Effects", logo: "after-effects" },
  { name: "DaVinci Resolve", logo: "davinci" },
  { name: "Vegas Pro", logo: "vegas" },
  { name: "Filmora", logo: "filmora" },
  { name: "CapCut", logo: "capcut" },
  { name: "KineMaster", logo: "kinemaster" },
  { name: "Alight Motion", logo: "alight" },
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
    item.append(makeIcon(editor.logo, "logo"), make("span", "", editor.name));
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
