# Plan

The source of truth for what Animind does. Agents never change a "Still to decide" item; only Mateo
settles one, recorded in specs/decisions.md.

## What it does, step by step
1. **Shows list (home page):** the site shows every show in one grid: the stored ones from
   `GET /shows?limit=100` (the default page is only 10) and the Mega ones from the frontend data
   file. Show search, A-Z sort and one filter ("Watch here" / "Opens on Mega") run in the browser
   over both lists. Mateo's hero video plays at the top (docs/STYLE_GUIDE.md).
2. **Show page:** for a stored show, it calls `GET /shows/<slug>/clips?limit=100` and shows a
   grid of clips.
3. **Pop-up:** clicking a clip asks for a fresh preview link and plays it in a `<video controls>`.
4. **Download:** the Download button asks for a download link and navigates to it. This counts one
   download.
5. **Mega show:** a link or button opens the show's Mega folder page in a new tab. It has no show page
   or episode list on our site.
6. **Anime search:** on its own page, a visitor uploads a screenshot, and the site shows the anime,
   episode and timestamp guessed by the public trace.moe API. The browser calls trace.moe directly.
   The backend isn't involved.

## The API today
The base URL is one config value. Local default: `http://localhost:5000`.

| Route | Returns | Notes |
|---|---|---|
| `GET /shows` | `[{id, slug, thumbnail_key, title}]` | `thumbnail_key` is empty today |
| `GET /shows/<slug>/clips` | `[{id, show_id, title, file_key, size_bytes, duration_seconds, download_count, status}]` | Approved clips only. `duration_seconds` may be null. No thumbnail field yet |
| `GET /clips/<id>/preview-url` | `{"url": "..."}` | Temporary S3 link, valid about 1 hour. Ask for a fresh one each time a pop-up opens. Doesn't count a download |
| `GET /clips/<id>/download-url` | `{"url": "..."}` | Counts a download, and the link saves the file. Call it only when the visitor clicks Download |
| `POST /shows/<slug>/clips` | the new clip | Form fields `title` and `file`. Starts pending. Not used by the site in the first phases |

Admin routes (`X-Admin-Key` header, never used by the site): `DELETE /clips/<id>`,
`POST /clips/<id>/approve`, `GET /admin/clips/pending`, `POST /admin/clips/register` (JSON
`show_slug`, `title`, `storage_key`).

**Paging:** both lists take `?limit=` and `?offset=`. The default is **10** and the maximum is 100,
so the 15 One Piece episodes don't fit on a default page. The show page requests `?limit=100`. The
response has no total: a page shorter than `limit` is the last one. No backend change now; raising the
maximum is a Tentative backlog item (roadmap.md, Backlog).

**Errors:** `{"error": "..."}` with 400, 401, 404, 409 or 413 (409: `POST /shows` with a slug that
already exists). An unknown address or a crash (500) gives
Flask's HTML page instead, so the frontend must not assume an error body is JSON.

**Limits:** uploads up to 100 MB. Lists are cached for 60 seconds.

**Don't use `GET /clips/<id>/download`.** It loads the whole video into the API's memory, and the
container has 512 MB. Use `download-url`.

**CORS:** the API allows another website only if its address is in the `CORS_ORIGINS` setting. Mateo
adds his local dev address to his own .env; agents never touch .env. The live API has HTTPS
at https://api.animindclips.com, and its setting allows the public site's two addresses (#77).

## Mega shows
- Not stored by us. Mateo supplies the title, thumbnail image and Mega link of each one, starting with
  the list in specs/context/mega-shows.md (25 Mega shows, about 12 more to come); agents never invent, scrape or download them.
- The title, link and image name are in one data file in frontend/, and the images are in
  `frontend/images/`, about 800px wide and under 150 KB each. Mega shows have no database rows, and
  the backend isn't involved.
- Each Mega show has one link or button that opens its Mega folder page. Nothing from Mega plays or is
  listed on our site.
- Mega limits free visitors' downloads, so show a plain message about it.

## API additions
**Thumbnails: approved by Mateo, 2026-12-25.** The full contract is in
specs/context/thumbnail-contract.md, and decisions.md records the approval.
- **`thumbnail_url`** (string or null): a temporary S3 link on every (stored) show in `GET /shows` and every
  clip in `GET /shows/<slug>/clips`. The frontend codes against fixtures with this field until the
  backend PR merges, and treats a missing field as null.
- **Show thumbnail:** one image Mateo picks, shown on the shows list. It uses the existing
  `shows.thumbnail_key`, set with `PUT /admin/shows/<slug>/thumbnail`, key
  `thumbnails/shows/<slug>.<ext>`. Only for shows stored
  on AWS. Mega shows use the images in `frontend/images/`.
- **Clip thumbnail:** only for clips stored on AWS. It is a random frame from the video. New nullable
  column `clips.thumbnail_key`, set with `PUT /admin/clips/<id>/thumbnail`, key
  `thumbnails/clips/<id>.<ext>`. Deleting a clip deletes its thumbnail file. A clip without one
  shows a plain placeholder.
- **Images:** `.jpg`, `.jpeg`, `.png` or `.webp`. Replacing an image keeps the old file. The server
  never makes frames (no ffmpeg). A script in tooling/ that Mateo runs on his PC makes them.
- **Also filed:** clip search (#70), popular clips (#69) and the upload limit (#71). Their contracts are the
  lead's proposals, marked Tentative in decisions.md.

## Rules and settings
| Setting | Default | Source | Tentative? |
|---|---|---|---|
| API base URL (frontend) | `http://localhost:5000`, one config value | Mateo | no |
| Maximum page size | 100 | app/validation.py | no |
| Upload limit | 100 MB | app/service.py | no |
| Temporary link lifetime | 1 hour | app/s3_storage.py | no |
| List cache time | 60 seconds | app/service.py | no |
| Allowed websites | `CORS_ORIGINS`, empty means none | app/config.py | no |
| Uploads per visitor | `UPLOAD_LIMIT`, 10; 0 turns it off | app/config.py | yes |
| Period for that limit | `UPLOAD_LIMIT_SECONDS`, 3600; 0 turns it off | app/config.py | yes |

## Real examples (answer key)
Live data, for reference and fixtures only. Agents never call the live API.

| Example | Expected result | Source |
|---|---|---|
| Show `one-piece` | 15 episodes, clip ids 1-15 | Mateo |
| Clip 12 | Episode 25, about 399 MiB | Mateo |

## Still to decide
Mateo decides. Until then agents use the default, marked Tentative.
1. **Frontend stack.** **Decided by Mateo, 2026-12-26** (#2, decisions.md): plain HTML, CSS and
   JavaScript, no framework and no build step.
2. **Look and structure.** **Decided by Mateo, 2026-12-26** (#1, decisions.md): dark only, with
   the layout and feel of animeclips.online.
3. **Where the frontend is hosted and how the API gets HTTPS.** **Decided by Mateo, 2026-12-26** (#77,
   decisions.md): animindclips.com on CloudFront and S3, the API at api.animindclips.com on the load balancer.
4. **Where the Mega link list lives.** **Decided by Mateo, 2026-12-26** (decisions.md): a data file in
   frontend/ with title, link and image, which Mateo provides.
5. **How thumbnails are made.** **Decided by Mateo, 2026-12-25:** Mateo picks show images by hand.
   A tooling/ script that he runs on his PC grabs each clip's frame with ffmpeg, uploads it and calls
   the clip route. The API never runs ffmpeg. Details: specs/context/thumbnail-contract.md.
6. **Visitor upload page.** Default: not in this task.
7. **How upload rate limiting works.** Default: a counter in Redis that fails open like the cache.
