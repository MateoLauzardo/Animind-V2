// Small helpers that build the parts every page uses. They look like docs/STYLE_GUIDE.md through
// css/components.css. Text always goes in as text, never as HTML, so nothing from the address or the
// API can become code.

export function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

export function makeButton(className, text) {
  const button = make("button", className, text);
  button.type = "button";
  return button;
}

// The icons are drawn in index.html, and so are the logos of the video editors
export function makeIcon(name, kind = "icon") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  svg.setAttribute("class", kind);
  svg.setAttribute("aria-hidden", "true");
  use.setAttribute("href", `#${kind}-${name}`);
  svg.append(use);
  return svg;
}

export function makeHeading(text) {
  const heading = make("h1", "page-heading", text);
  heading.tabIndex = -1; // lets app.js move focus here when the page changes
  return heading;
}

export function makeBackLink() {
  const link = make("a", "back-link", "Back to shows");
  link.href = "#/";
  return link;
}

// A thumbnail box. The image only joins it when there is one, and leaves again when it can't load.
// The empty box is the plain placeholder. onMissing runs when the image can't load
export function makeThumbnail(imageAddress, onMissing = () => {}) {
  const box = make("span", "thumbnail");
  if (imageAddress) {
    const image = make("img");
    image.alt = ""; // the title is always there as text, in or below the card
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.remove();
      onMissing();
    });
    image.src = imageAddress;
    box.append(image);
  }
  return box;
}

export function openInNewTab(link) {
  link.target = "_blank";
  link.rel = "noopener noreferrer"; // the other site gets no hold on this one
}

// A link that opens in a new tab and says so, with an arrow and hidden words
export function markNewTab(link) {
  openInNewTab(link);
  link.append(makeIcon("out"), make("span", "hidden-text", ", opens in a new tab"));
}

// An empty or error message with one button. onClick runs when the button is clicked
export function makeMessage(text, buttonText, onClick) {
  const message = make("div", "message");
  message.append(make("p", "", text));
  if (buttonText) {
    const button = makeButton("button", buttonText);
    button.addEventListener("click", onClick);
    message.append(button);
  }
  return message;
}

export function makeErrorMessage(text, buttonText, onClick) {
  const message = makeMessage(text, buttonText, onClick);
  message.classList.add("error");
  message.setAttribute("role", "alert");
  message.querySelector("p").prepend(makeIcon("error"));
  return message;
}
