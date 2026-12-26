// Words in square pixel letters, drawn for this project, so there is no font to load. The picture is only
// for the eyes: the same words are there as hidden text for screen readers.
import { make, makeHeading } from "./elements.js";

// 7 rows of 5 for every letter. More letters can join when a word needs them
const LETTERS = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "→": ["00000", "00100", "00010", "11111", "00010", "00100", "00000"],
  " ": ["00", "00", "00", "00", "00", "00", "00"],
};

// The outline of the words and how many pixels wide they are
export function pixelPath(text) {
  let path = "";
  let left = 0;
  for (const letter of text) {
    const rows = LETTERS[letter];
    if (!rows) {
      throw new Error(`There is no pixel letter for "${letter}"`);
    }
    rows.forEach((row, y) => {
      for (const { index, 0: run } of row.matchAll(/1+/g)) {
        path += `M${left + index} ${y}h${run.length}v1h-${run.length}z`;
      }
    });
    left += rows[0].length + 1;
  }
  return { path: path, width: left - 1 };
}

// picture is what is drawn, spoken is what a screen reader says. Returns both parts
export function makePixelText(picture, spoken) {
  const space = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(space, "svg");
  const drawing = document.createElementNS(space, "path");
  const { path, width } = pixelPath(picture);
  svg.setAttribute("class", "pixel-text");
  svg.setAttribute("viewBox", `0 0 ${width} 7`);
  svg.setAttribute("style", `aspect-ratio: ${width} / 7`);
  svg.setAttribute("aria-hidden", "true");
  drawing.setAttribute("d", path);
  svg.append(drawing);
  return [svg, make("span", "hidden-text", spoken)];
}

export function makePixelHeading(text) {
  const heading = makeHeading("");
  heading.replaceChildren(...makePixelText(text.toUpperCase(), text));
  heading.classList.add("centred");
  return heading;
}
