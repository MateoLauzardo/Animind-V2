# Roadmap

Phases in the order they run: 0, 1, 4, 2, 3, 5 (Mateo moved the Mega shows up on 2026-12-26; the
numbers stay the same). The lead files issues for the current phase only, about one per numbered task.
Nothing is filed while specs/now.md says HOLD. **Current phase: 4.**

## Phase 0: Setup
- **Goal:** everything Mateo must decide first is asked and written down.
- **Lanes:** lead, ui (questions and docs; the only code change is in tooling/shoot.py,
  task 5)
- **Tasks:**
  1. ui-coder: ask Mateo for design references (sites, images, what he likes about each).
  2. ui-coder: propose the frontend stack, with its install, test and run commands and a dev URL.
  3. lead: draft the thumbnail contract from plan.md ("Proposed API additions") for Mateo's approval.
  4. lead: record the answers in decisions.md. ui-coder drafts docs/STYLE_GUIDE.md from the
     references, and Mateo approves it.
  5. lead: add the frontend commands to AGENTS.md. ui-coder sets the dev URL in
     tooling/shoot.py and makes it dark only.
- **Real-example test:** none.
- **Done when:** the stack, the style guide and the thumbnail contract are approved in decisions.md.

## Phase 1: Shows list and show page
- **Goal:** a visitor can browse real data from the API.
- **Lanes:** backend (task 1), ui (tasks 2-9)
- **Tasks:**
  1. backend-coder (P1, label `backend`, the first backend issue): `POST /shows` needs the admin key
     (`X-Admin-Key`, 401 `UnauthorizedError` without it), like the other admin routes. Update the
     existing `POST /shows` tests in tests/api/test_api.py to send the key, without weakening any,
     and add tests in Mateo's style (Non-negotiable 7) for a missing key and a wrong key. The site
     never calls this route. **Needs from Mateo:** redeploy, and creating shows now needs the
     `X-Admin-Key` header.
  2. ui-coder: create frontend/ with one config value for the API base URL and fixtures in the real
     API shapes (including `thumbnail_url`, which may be null).
  3. ui-coder: API client: lists, paging, and one way to report errors, including error bodies that
     aren't JSON.
  4. ui-coder: shows list page (home), requesting `?limit=100`, with show search and A-Z sort in the
     browser (built so Phase 4 can add the Mega list to the same search and sort), loading, empty and
     error states and a placeholder for a missing image.
  5. ui-coder: show page with the clip grid, requesting `?limit=100`: title, size, duration (may be
     null) and download count. Same three states, plus "show not found" for a 404.
  6. ui-coder: a frontend job in the existing CI that runs `node --test` (shared file .github/; the two
     existing jobs stay as they are). Do it with or right after task 2, so the later tasks are covered.
  7. ui-coder, before the first screenshots: tooling/shoot.py stops when a page doesn't answer 200, and
     opens a new page for each route (reviewer's notes on PR #11). In Git Bash, run it with
     `MSYS_NO_PATHCONV=1`, or use PowerShell.
  8. ui-coder, right after task 2: a one-page visual style preview built from docs/STYLE_GUIDE.md, for
     Mateo to look at (#23).
  9. ui-coder, after task 4 (#19) is merged: the hero video at the top of the home page, as in
     docs/STYLE_GUIDE.md, "Hero video". The issue is filed then. **Needs from Mateo:** the file, copied to
     `frontend/media/hero.mp4` when the lead says so. Filed as #35; the file is there.
- **Real-example test:** a fixture of One Piece shows all 15 episodes, not the first 10. Backend:
  `POST /shows` without the key gives 401 and creates no show; with it, it gives 201.
- **Done when:** both pages work against the local API and against fixtures, and `POST /shows` is
  admin only with the full test suite green.

## Phase 4: Mega shows
- **Goal:** shows we don't store sit next to the ones we do.
- **Lanes:** ui. **Starts only when Mateo has supplied the data and the images.**
- **Tasks:**
  1. The data file in frontend/ (title, Mega link and image name for each show) and the image files in
     `frontend/images/`, both supplied by Mateo first. Agents download nothing and make nothing up.
     Every Mega show has its image from this first issue: 16:9, cropped to fit, about 800px wide and
     under 150 KB. The title is drawn on the image, so the card adds none of its own (STYLE_GUIDE.md). The home page joins this list with `GET /shows`, and search and sort run in the
     browser over both. If `GET /shows` fails, the Mega shows still appear, with a short error for the
     rest (Tentative).
  2. A link or button per show that opens its Mega folder page in a new tab, with a plain message
     that Mega limits free downloads.
  3. The show grid's filter: "Watch here" or "Opens on Mega".
  4. An extra "more on Mega" link for One Piece, which stays an AWS show with one card. Tentative: on
     its show page.
- **Needs from Mateo:** an image file for each show, checked on 2026-12-26. Filed as #41. The titles and links are in
  specs/context/mega-shows.md: 25 Mega shows so far, about 12 more to come. No database rows: Mega shows live only in the data file (decisions.md, 2026-12-26).
- **Real-example test:** one show from Mateo's file shows its image and opens the right Mega folder
  page, and "Opens on Mega" hides One Piece.
- **Done when:** every show in the data file shows its image and opens its Mega folder, and no link was
  made up.

## Home page extras (Mateo, 2026-12-26), between Phase 4 and Phase 2
- **Lanes:** ui. In this order, each from main: #47 the grid column, #50 no "Opens on Mega" label, #56 the
  scroll window, #51
  livelier tiles, #52 smooth search, filter and sort, #53 "Surprise me".
- They have no checkpoint tag of their own; the Phase 2 check covers them.

## Phase 2: Clip pop-up
- **Goal:** a visitor can watch and download a clip.
- **Lanes:** ui
- **Tasks:**
  1. Pop-up with `<video controls>`. It asks for a fresh preview link on every open and stops the
     video on close. Closes with Escape, and keyboard focus stays inside while it is open.
  2. Download button: calls `download-url` only on click, once per click, then navigates to the link.
  3. Error states: clip not found, the link can't be fetched, the video won't play or its link expired.
  4. After the pop-up, each as its own issue: the three-dots menu on clip cards, and Previous and Next in
     the pop-up (Mateo, 2026-12-26).
- **Real-example test:** with clip 12 (Episode 25) in fixtures, opening the pop-up makes no
  `download-url` call and one click on Download makes exactly one.
- **Done when:** preview and download work against the local stack.

## Phase 3: Thumbnails
- **Goal:** AWS shows (One Piece) and their clips have images from the backend. Mega shows already have
  theirs from the frontend data file (Phase 4).
- **Lanes:** db, then backend, then ui, then the script. Contract: specs/context/thumbnail-contract.md
  (approved 2026-12-25).
- **Tasks:**
  1. db-coder: add the nullable `clips.thumbnail_key` in a migration file and in schema.sql, with the
     undo in a comment and database tests. Nothing for shows: the column exists.
  2. backend-coder: `thumbnail_url` on both lists (a temporary link, or null when there is no key).
  3. backend-coder: `PUT /admin/shows/<slug>/thumbnail` and `PUT /admin/clips/<id>/thumbnail`.
     They need the admin key, use the existing error types, check the image type and that the file
     is in storage, and clear the cached lists. Deleting a clip also deletes its thumbnail file.
  4. ui-coder: the AWS show's thumbnail on the shows list and the clip thumbnails on the show page, with a
     plain placeholder when the value is null or the image fails to load.
  5. Frame-grab script in tooling/ that Mateo runs on his PC: a random time between 10% and 90% of
     the video, one ffmpeg frame as a jpg about 640px wide, upload it as
     `thumbnails/clips/<id>.jpg`, then call the clip route with the admin key. Agents write it and
     test it with fakes, but never run it. The admin key is never stored in the repo. Lane:
     `backend`, Tentative (decisions.md, 2026-12-26).
- **Needs from Mateo:** run the migration on the local animind database and on RDS before deploying
  the new API; install ffmpeg on his PC; pick and upload the image for One Piece; run the script for clips.
- **Real-example test:** One Piece in the local stack or a fixture: clip 12 with a thumbnail returns
  a link, a clip without one returns null, and all 15 still list. The script, with fakes, picks a
  time between 10 and 90 seconds for a 100-second video.
- **Done when:** the thumbnails show on both pages, the old API code still works on the new
  database, and the script passes its tests with fakes.

## Phase 5: Polish and stretch
- **Goal:** ready for the public, plus backend extras one at a time.
- **Lanes:** ui, backend, db if an item needs it
- **Frontend tasks:**
  1. Responsive check at 768px on every page.
  2. Accessibility: keyboard use, focus, labels, contrast, image alt text.
  3. Anime search page on its own route (decisions.md, 2026-12-26): upload a
     screenshot, show the guessed anime, episode and timestamp from trace.moe. First read trace.moe's
     current docs for its limits and errors and put them in the issue. Tests use a fake reply, never
     the live service. Tell visitors that their image is sent to trace.moe. The
     PR adds trace.moe to docs/tech-stack.md.
- **Backend tasks, one at a time, each with its contract in decisions.md first:**
  1. Search (clips; show search is in Phase 1, in the browser).
  2. Popular clips, ordered by `download_count`.
  3. Rate limiting for uploads.

  Each one that visitors see gets a ui issue after its backend PR merges.
- **Real-example test:** searching the One Piece data for "Episode 25" finds clip 12.
- **Done when:** the three frontend tasks are merged and Mateo has accepted or dropped each backend item.

## Backlog
Not in a phase. Not filed until its condition is true.
- **Tentative, `backend`, P2:** raise the maximum page size (`MAX_PAGE_SIZE` in app/validation.py,
  100 today), only if a show passes 100 clips. With tests in Mateo's style (AGENTS.md,
  Non-negotiable 7).
