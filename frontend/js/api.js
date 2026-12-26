// The one place where the website talks to the API. Every page uses these functions.
import { API_BASE_URL, API_TIME_LIMIT_MS } from "./config.js";

// The API sends only 10 items if we don't ask for more, and never more than 100
const PAGE_SIZE = 100;
const POPULAR_CLIPS = 10;

// What went wrong, so a page can choose its message:
//   "not-found"      the API answered 404
//   "no-connection"  there was no answer: the API is off or too slow, the network is down, or
//                    CORS blocked it
//   "failed"         any other error, or an answer we can't read
// The message is for us, in the browser's console. Visitors see the words from docs/STYLE_GUIDE.md.
export class ApiError extends Error {
  constructor(kind, message, status = null) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

// The API explains an error as {"error": "..."}. A crash or an unknown address gives an HTML page
// instead, and then we only have the status
async function readErrorMessage(response) {
  try {
    const body = await response.json();
    if (typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // not JSON, so use the status below
  }
  return `The API answered ${response.status}`;
}

// asks the API for something and gives back its JSON, or throws an ApiError
async function getJson(path, timeLimit) {
  // stops the request when the time is up, also when the answer has started but never finishes
  const signal = AbortSignal.timeout(timeLimit);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal: signal });
  } catch {
    throw new ApiError("no-connection", "The API didn't answer");
  }

  if (!response.ok) {
    const kind = response.status === 404 ? "not-found" : "failed";
    throw new ApiError(kind, await readErrorMessage(response), response.status);
  }

  try {
    return await response.json();
  } catch {
    if (signal.aborted) {
      throw new ApiError("no-connection", "The API didn't finish its answer");
    }
    throw new ApiError("failed", "The API's answer wasn't JSON", response.status);
  }
}

async function getList(path, timeLimit, limit = PAGE_SIZE) {
  const list = await getJson(`${path}?limit=${limit}`, timeLimit);
  if (!Array.isArray(list)) {
    throw new ApiError("failed", "The API's answer wasn't a list");
  }
  return list;
}

async function getLink(path, timeLimit) {
  const answer = await getJson(path, timeLimit);
  if (!answer || typeof answer.url !== "string" || !/^https?:/.test(answer.url)) {
    throw new ApiError("failed", "The API's answer had no link");
  }
  return answer.url;
}

// the time limit is only passed in by the tests, so they don't have to wait 10 seconds
export function getShows(timeLimit = API_TIME_LIMIT_MS) {
  return getList("/shows", timeLimit);
}

export function getClips(slug, timeLimit = API_TIME_LIMIT_MS) {
  return getList(`/shows/${encodeURIComponent(slug)}/clips`, timeLimit);
}

// the most downloaded clips of all shows, the most popular one first. Each has its show_title
export function getPopularClips(timeLimit = API_TIME_LIMIT_MS) {
  return getList("/clips/popular", timeLimit, POPULAR_CLIPS);
}

// Both links only work for a while, so ask for a new one each time
export function getPreviewLink(clipId, timeLimit = API_TIME_LIMIT_MS) {
  return getLink(`/clips/${clipId}/preview-url`, timeLimit);
}

// The API counts a download every time this is asked. Only for a click on Download
export function getDownloadLink(clipId, timeLimit = API_TIME_LIMIT_MS) {
  return getLink(`/clips/${clipId}/download-url`, timeLimit);
}
