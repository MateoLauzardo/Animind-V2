// The one place where the website talks to the API. Every page uses these functions.
import { API_BASE_URL } from "./config.js";

// The API sends only 10 items if we don't ask for more, and never more than 100
const PAGE_SIZE = 100;

// What went wrong, so a page can choose its message:
//   "not-found"      the API answered 404
//   "no-connection"  there was no answer: the API is off, the network is down, or CORS blocked it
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

async function getList(path) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}?limit=${PAGE_SIZE}`);
  } catch {
    throw new ApiError("no-connection", "The API didn't answer");
  }

  if (!response.ok) {
    const kind = response.status === 404 ? "not-found" : "failed";
    throw new ApiError(kind, await readErrorMessage(response), response.status);
  }

  let list;
  try {
    list = await response.json();
  } catch {
    throw new ApiError("failed", "The API's answer wasn't JSON", response.status);
  }
  if (!Array.isArray(list)) {
    throw new ApiError("failed", "The API's answer wasn't a list", response.status);
  }
  return list;
}

export function getShows() {
  return getList("/shows");
}

export function getClips(slug) {
  return getList(`/shows/${encodeURIComponent(slug)}/clips`);
}
