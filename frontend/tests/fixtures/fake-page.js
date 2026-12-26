// A very small stand-in for the browser's document, because Node has no page. It only knows what
// js/elements.js, js/grid.js, js/clip-popup.js and js/clip-menu.js use. Real browsers are checked by
// hand before each PR.

function makeFakeElement(tag) {
  const element = new EventTarget();
  element.tag = tag;
  element.className = "";
  element.children = [];
  element.attributes = {};
  element.parent = null;
  element.moves = 0; // how many times it was put somewhere, because a move loses the keyboard focus

  function put(child, place) {
    if (typeof child !== "string") {
      child.remove();
      child.parent = element;
      child.moves += 1;
    }
    element.children.splice(place, 0, child);
  }

  element.append = (...children) => {
    for (const child of children) {
      put(child, element.children.length);
    }
  };
  element.insertBefore = (child, next) => {
    put(child, next === null ? element.children.length : element.children.indexOf(next));
  };
  element.remove = () => {
    if (element.parent) {
      element.parent.children.splice(element.parent.children.indexOf(element), 1);
      element.parent = null;
    }
  };
  element.prepend = (child) => put(child, 0);
  element.replaceChildren = (...children) => {
    for (const child of [...element.children]) {
      if (typeof child !== "string") {
        child.remove();
      }
    }
    element.children = [];
    element.append(...children);
  };
  element.setAttribute = (name, value) => { element.attributes[name] = value; };
  element.removeAttribute = (name) => { delete element[name]; };
  element.classList = {
    add: (name) => { element.className += ` ${name}`; },
    toggle: (name, wanted) => {
      const others = element.className.split(" ").filter((other) => other !== name);
      element.className = [...others, ...(wanted ? [name] : [])].join(" ");
    },
  };
  element.querySelector = (wantedTag) => findAll(element, (child) => child.tag === wantedTag)[0];

  element.contains = (other) => other === element
    || findAll(element, (child) => child === other).length > 0;
  element.getBoundingClientRect = () => ({ bottom: 0 }); // a test can put it somewhere else

  element.focus = () => { fakeDocument.activeElement = element; };
  element.showModal = () => { element.open = true; };
  element.close = () => {
    if (element.open) {
      element.open = false;
      element.dispatchEvent(new Event("close"));
    }
  };
  element.value = ""; // an input
  element.style = {};
  // a video
  element.pause = () => { element.paused = true; };
  element.load = () => {};

  Object.defineProperty(element, "firstElementChild", {
    get: () => element.children.find((child) => typeof child !== "string") ?? null,
  });
  Object.defineProperty(element, "textContent", {
    get: () => element.children
      .map((child) => (typeof child === "string" ? child : child.textContent)).join(""),
    set: (text) => { element.children = [text]; },
  });
  return element;
}

// a real event also reaches the document, but here a test sends it there itself
export const fakeDocument = Object.assign(new EventTarget(), {
  createElement: makeFakeElement,
  createElementNS: (space, tag) => makeFakeElement(tag),
  body: makeFakeElement("body"),
  activeElement: null,
});

// every element inside this one that passes the check
export function findAll(element, check) {
  const found = [];
  for (const child of element.children) {
    if (typeof child !== "string") {
      if (check(child)) {
        found.push(child);
      }
      found.push(...findAll(child, check));
    }
  }
  return found;
}
