// The one place where the website talks to trace.moe, the public service that guesses which anime an image
// comes from. It needs no key, so there is none in here. Its rules:
// https://github.com/soruly/trace.moe-api/tree/master/docs
import { durationText } from "./clip-text.js";
import { TRACE_MOE_TIME_LIMIT_MS, TRACE_MOE_URL } from "./config.js";

// A bigger image gives no better result, says trace.moe
const WIDEST = 640;
const HIGHEST = 360;
const LARGEST_FILE = 25 * 1024 * 1024; // trace.moe refuses more
const SURE = 0.9; // trace.moe says that anything lower is most likely wrong

// What went wrong, so the page can choose its message:
//   "unreadable"     not an image that trace.moe can read
//   "too-large"
//   "used-up"        today's free searches are used
//   "busy"
//   "no-connection"  no answer, or one that we can't use
export class SearchError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = "SearchError";
    this.kind = kind;
  }
}

// the size of the image that is sent: it fits in 640 x 360 with the same shape, and never grows
export function fitSize(width, height) {
  const scale = Math.min(1, WIDEST / width, HIGHEST / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

// A small copy also leaves out what a camera hides in a file, such as the place. The original goes when the
// browser can't read the image, because trace.moe may still know it
async function makeSmaller(file) {
  try {
    const image = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    Object.assign(canvas, fitSize(image.width, image.height));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const copy = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (copy) {
      return copy;
    }
  } catch (error) {
    console.error(error);
  }
  if (file.size > LARGEST_FILE) {
    throw new SearchError("too-large", "The original image is over 25 MB");
  }
  return file;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null; // an overloaded server can answer with an HTML page
  }
}

function errorKind(status, body) {
  if (status === 400) {
    return "unreadable";
  }
  if (status === 413) {
    return "too-large";
  }
  if (status === 402) {
    // also for two searches at the same time. Only a used up quota comes with its numbers
    return body && typeof body.quotaUsed === "number" ? "used-up" : "busy";
  }
  return [429, 503, 504].includes(status) ? "busy" : "no-connection";
}

function titleOf(result) {
  // without its extra information, anilist is only a number
  const title = (result.anilist && result.anilist.title) || {};
  return title.english || title.romaji || title.native || result.filename || "Unknown title";
}

// trace.moe reads the episode from a file name, so it can be a number, a text, a list or null
export function episodeText(episode) {
  const parts = [episode].flat(Infinity).filter((part) => part !== null && part !== undefined && part !== "");
  if (parts.length === 0) {
    return null;
  }
  return `${parts.length === 1 ? "Episode" : "Episodes"} ${parts.join(", ")}`;
}

// The best result in words, or null when there is none. The list has the best one first
export function readResult(results) {
  const best = results.find((result) => !(result.anilist && result.anilist.isAdult));
  if (!best) {
    return null;
  }
  return {
    title: titleOf(best),
    episode: episodeText(best.episode),
    time: typeof best.at === "number" ? durationText(Math.floor(best.at)) ?? "0:00" : null,
    percent: Math.floor(best.similarity * 100), // down, so 89.9 never looks like 90
    sure: best.similarity >= SURE,
  };
}

// Sends the image to trace.moe, so only call this when the visitor presses Search. signal stops it
export async function searchImage(file, signal, timeLimit = TRACE_MOE_TIME_LIMIT_MS) {
  const form = new FormData();
  form.append("image", await makeSmaller(file), "image");
  signal.throwIfAborted();

  let response;
  let body;
  try {
    response = await fetch(TRACE_MOE_URL, {
      method: "POST",
      body: form,
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeLimit)]),
    });
    body = await readJson(response);
  } catch {
    throw new SearchError("no-connection", "trace.moe didn't answer");
  }

  if (!response.ok) {
    throw new SearchError(errorKind(response.status, body), `trace.moe answered ${response.status}`);
  }
  if (!body || !Array.isArray(body.result)) {
    throw new SearchError("no-connection", "trace.moe's answer had no list of results");
  }
  return readResult(body.result);
}
