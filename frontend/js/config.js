// Settings for the website. Everything here is public, so never put a key or a password in this file.

// The address of the API, without a slash at the end. This is the only place it is written.
export const API_BASE_URL = "http://localhost:5000";

// How long to wait for the API before giving up, in milliseconds
export const API_TIME_LIMIT_MS = 10000;

// The public service behind the anime search page. anilistInfo asks for the titles too
export const TRACE_MOE_URL = "https://api.trace.moe/search?anilistInfo";

// How long to wait for it. Longer than for our API, because an image has to be sent (Tentative)
export const TRACE_MOE_TIME_LIMIT_MS = 30000;
