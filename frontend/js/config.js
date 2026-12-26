// Settings for the website. Everything here is public, so never put a key or a password in this file.

// The addresses of the API, without a slash at the end. This is the only place they are written.
const LIVE_API = "https://api.animindclips.com";
const LOCAL_API = "http://localhost:5000";

// the public site. Any other host gets the local API, so a test never calls the live one by accident
const LIVE_HOSTS = ["animindclips.com", "www.animindclips.com"];

// host is the name in the address bar, without a port. There is none outside a browser, as in the tests
export function chooseApi(host) {
  return LIVE_HOSTS.includes(host) ? LIVE_API : LOCAL_API;
}

export const API_BASE_URL = chooseApi(globalThis.location?.hostname);

// How long to wait for the API before giving up, in milliseconds
export const API_TIME_LIMIT_MS = 10000;

// The public service behind the anime search page. anilistInfo asks for the titles too
export const TRACE_MOE_URL = "https://api.trace.moe/search?anilistInfo";

// How long to wait for it. Longer than for our API, because an image has to be sent (Tentative)
export const TRACE_MOE_TIME_LIMIT_MS = 30000;
