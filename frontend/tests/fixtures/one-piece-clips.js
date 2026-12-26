// Made-up answer of GET /shows/one-piece/clips?limit=100, in the shape of the real API
// (specs/context/plan.md).
// From Mateo: 15 episodes with clip ids 1-15, and clip 12 is Episode 25, about 399 MiB.
// Made up for tests: every other title and size, and all durations, download counts, file keys and
// thumbnail addresses.
// thumbnail_url comes in Phase 3. Until then the API leaves it out, and it can also be null.

const MIB = 1024 * 1024;

function makeClip(id, title, sizeMib, durationSeconds, downloadCount) {
  return {
    id: id,
    show_id: 1,
    title: title,
    file_key: `one-piece/test-${id}.mp4`,
    size_bytes: sizeMib * MIB,
    duration_seconds: durationSeconds,
    download_count: downloadCount,
    status: "approved",
    thumbnail_key: null,
    thumbnail_url: null,
  };
}

export const onePieceClips = [
  makeClip(1, "Test episode 1", 380, 1420, 0),
  makeClip(2, "Test episode 2", 381, 1420, 1),
  makeClip(3, "Test episode 3", 382, null, 2), // the API may not know the duration
  makeClip(4, "Test episode 4", 383, 1420, 3),
  makeClip(5, "Test episode 5", 384, 1420, 4),
  makeClip(6, "Test episode 6", 385, 1420, 5),
  makeClip(7, "Test episode 7", 386, 1420, 6),
  makeClip(8, "Test episode 8", 387, 1420, 7),
  makeClip(9, "Test episode 9", 388, 1420, 8),
  makeClip(10, "Test episode 10", 389, 1420, 9),
  makeClip(11, "Test episode 11", 390, 1420, 10),
  makeClip(12, "Episode 25", 399, 1420, 12),
  makeClip(13, "Test episode 13", 391, 1420, 13),
  makeClip(14, "Test episode 14", 392, 3725, 14), // longer than an hour
  makeClip(15, "Test episode 15", 393, 1420, 15),
];

// one clip with a thumbnail, the rest without
onePieceClips[11].thumbnail_key = "thumbnails/clips/12.jpg";
onePieceClips[11].thumbnail_url = "http://storage.test/thumbnails/clips/12.jpg";
