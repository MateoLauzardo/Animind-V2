// The three-dots menu on a clip card, with "Quick preview" and "Download".
import { startDownload } from "./clip-download.js";
import { make, makeButton, makeErrorMessage, makeIcon } from "./elements.js";

let openMenu = null; // the menu that is open now, if there is one: { area, menu, button, items }

export function closeClipMenu() {
  if (!openMenu) {
    return;
  }
  openMenu.menu.hidden = true;
  openMenu.button.setAttribute("aria-expanded", "false");
  openMenu = null;
  document.removeEventListener("click", closeOnClickOutside);
  document.removeEventListener("keydown", useKey);
}

function closeOnClickOutside(event) {
  const { area, button } = openMenu;
  if (area.contains(event.target)) {
    return;
  }
  closeClipMenu();
  // a click on something else that takes the focus keeps it there
  if (document.activeElement === document.body) {
    button.focus({ preventScroll: true });
  }
}

function useKey(event) {
  const { button, items } = openMenu;
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault(); // the arrow keys would also scroll the page
    const place = items.indexOf(document.activeElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    items[(place + step + items.length) % items.length].focus();
  } else if (event.key === "Escape") {
    closeClipMenu();
    button.focus();
  } else if (event.key === "Tab") {
    closeClipMenu(); // and the focus moves on as usual
  }
}

function open(parts) {
  closeClipMenu(); // only one at a time
  openMenu = parts;
  parts.menu.hidden = false;
  // Above the button when there is no room below. Scrolling to it instead would put "Download" under the
  // mouse, where a double click starts a download
  parts.menu.className = "menu";
  if (parts.menu.getBoundingClientRect().bottom > window.innerHeight) {
    parts.menu.className = "menu above";
  }
  parts.button.setAttribute("aria-expanded", "true");
  parts.items[0].focus({ preventScroll: true });
  document.addEventListener("click", closeOnClickOutside);
  document.addEventListener("keydown", useKey);
}

function makeItem(icon, text) {
  const item = makeButton("");
  const label = make("span", "", text);
  item.setAttribute("role", "menuitem");
  item.tabIndex = -1; // the arrow keys move between items, Tab leaves the menu
  item.append(makeIcon(icon), label);
  return { item, label };
}

// onPreview(clip, button) opens the pop-up. Returns the parts for the card:
//   area      the button with its menu
//   waiting   says "Getting link…" while the download waits for its link
//   problem   says why the download didn't start
export function makeClipMenu(clip, onPreview) {
  const button = makeButton("icon-button");
  button.setAttribute("aria-label", `Options for ${clip.title}`);
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.append(makeIcon("more"));

  const preview = makeItem("play", "Quick preview").item;
  const { item: download, label: downloadLabel } = makeItem("download", "Download");
  const menu = make("div", "menu");
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", `Options for ${clip.title}`);
  menu.hidden = true;
  menu.append(preview, download);

  const area = make("div", "menu-area");
  area.append(button, menu);
  const waiting = make("span", "details clip-waiting");
  waiting.setAttribute("role", "status");
  const problem = make("div", "clip-problem");

  button.addEventListener("click", () => {
    if (menu.hidden) {
      open({ area, menu, button, items: [preview, download] });
    } else {
      closeClipMenu();
    }
  });

  preview.addEventListener("click", () => {
    closeClipMenu();
    onPreview(clip, button);
  });

  let downloading = false;
  function setDownloading(value) {
    downloading = value;
    download.setAttribute("aria-disabled", String(value));
    downloadLabel.textContent = value ? "Getting link…" : "Download";
    waiting.textContent = value ? "Getting link…" : "";
  }

  // a click while the last one still waits for its link does nothing
  async function startOnce() {
    if (downloading) {
      return;
    }
    closeClipMenu();
    button.focus();
    setDownloading(true);
    problem.replaceChildren();
    try {
      await startDownload(clip.id);
    } catch (error) {
      console.error(error);
      problem.replaceChildren(
        makeErrorMessage("We couldn't start the download.", "Try again", startOnce));
    }
    setDownloading(false);
  }
  download.addEventListener("click", startOnce);

  return { area, waiting, problem };
}
