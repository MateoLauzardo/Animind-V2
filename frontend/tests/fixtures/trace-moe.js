// Made-up answers of trace.moe, in the shape from its documentation. Every title, file name, time and
// number in here is invented for the tests. The real service is never called.

export function makeAnswer(...results) {
  return { frameCount: 1000, error: "", quota: 100, quotaUsed: 1, result: results };
}

export const sureResult = {
  anilist: {
    id: 1,
    title: { native: "テスト", romaji: "Tesuto", english: "Test Anime" },
    isAdult: false,
  },
  filename: "Test Anime - 05.mp4",
  episode: 5,
  from: 753.1,
  to: 756.2,
  at: 754.9,
  similarity: 0.9671,
};

export const unsureResult = { ...sureResult, similarity: 0.8999 };

export const adultResult = {
  ...sureResult,
  anilist: { id: 2, title: { native: null, romaji: null, english: "Hidden Anime" }, isAdult: true },
  similarity: 0.99,
};
