// The words and numbers on a clip. There is no page in here, so it is easy to test.

const MIB = 1024 * 1024;

export function sizeText(bytes) {
  const size = Math.round(bytes / MIB);
  return size === 0 ? "Under 1 MiB" : `${size} MiB`;
}

export function downloadsText(count) {
  return count === 1 ? "1 download" : `${count} downloads`;
}

export function clipCountText(count) {
  return count === 1 ? "1 clip" : `${count} clips`;
}

function splitDuration(seconds) {
  return {
    hours: Math.floor(seconds / 3600),
    minutes: Math.floor((seconds % 3600) / 60),
    seconds: seconds % 60,
  };
}

// "23:40" or "1:02:05", or null when the API doesn't know the duration. Then nothing is shown
export function durationText(duration) {
  if (!duration) {
    return null;
  }
  const { hours, minutes, seconds } = splitDuration(duration);
  const twoDigits = (number) => String(number).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`;
  }
  return `${minutes}:${twoDigits(seconds)}`;
}

// What a screen reader says for the button on a clip card: "Play Episode 25, 23 minutes 40 seconds",
// or "Play Episode 25 from One Piece, ..." in a list with clips of several shows
export function clipButtonName(clip) {
  const name = clip.show_title ? `Play ${clip.title} from ${clip.show_title}` : `Play ${clip.title}`;
  if (!clip.duration_seconds) {
    return name;
  }

  const parts = [];
  for (const [unit, number] of Object.entries(splitDuration(clip.duration_seconds))) {
    if (number > 0) {
      parts.push(number === 1 ? `1 ${unit.slice(0, -1)}` : `${number} ${unit}`);
    }
  }
  return `${name}, ${parts.join(" ")}`;
}
