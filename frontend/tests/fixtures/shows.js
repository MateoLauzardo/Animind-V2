// Made-up answer of GET /shows, in the shape of the real API (specs/context/plan.md).
// From Mateo: the slug "one-piece".
// Made up for tests: the ids, the other shows and the thumbnail address.
// thumbnail_url is null for a show without an image. An older API leaves it out, like the last show here.

export const shows = [
  {
    id: 1,
    slug: "one-piece",
    title: "One Piece",
    thumbnail_key: "thumbnails/shows/one-piece.jpg",
    thumbnail_url: "http://storage.test/thumbnails/shows/one-piece.jpg",
  },
  { id: 2, slug: "test-show-b", title: "Test show B", thumbnail_key: null, thumbnail_url: null },
  { id: 3, slug: "test-show-a", title: "Test show A", thumbnail_key: null },
];
