// Changes the items of a list so that it has exactly these ones, in this order. An item that is already in
// its place isn't touched, so a card keeps the keyboard focus when another one arrives before it.
export function updateItems(list, items) {
  const wanted = new Set(items);
  for (const item of [...list.children]) {
    if (!wanted.has(item)) {
      item.remove();
    }
  }
  items.forEach((item, place) => {
    if (list.children[place] !== item) {
      list.insertBefore(item, list.children[place] ?? null);
    }
  });
}
