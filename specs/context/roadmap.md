# Roadmap

**No phases** (Mateo, 2026-12-26: "no phases, just do the work"). All remaining work is filed as issues, in
the one ordered list below. Phases 0, 1 and 4 are done and stay here as a record; their tags are
`checkpoint-phase-0`, `-1` and `-4`. Phase names elsewhere in specs/ are only names.

## All remaining work, in order
Each agent takes the next issue of its lane that isn't blocked. The issue has the details.

| Order | Issue | Lane | What | Blocked by |
|---|---|---|---|---|
| 1 | #51 | ui | tiles that tilt, glow and dim (PR #59) | |
| 2 | #78 | ui | tiles rise into place when the page opens | #51 |
| 3 | #52 | ui | smooth search, filter and sort | #78 |
| 4 | #53 | ui | "Surprise me" button | #52 |
| 5 | #60 | ui | clip pop-up with preview and download | |
| 6 | #61 | ui | three-dots menu on clip cards | #60 |
| 7 | #62 | ui | previous and next in the pop-up | #60 |
| 8 | #64 | db | `clips.thumbnail_key` | |
| 9 | #65 | backend | `thumbnail_url` on both lists | #64 |
| 10 | #66 | backend | admin routes for thumbnails | #65 |
| 11 | #67 | ui | thumbnails on the site | #65 |
| 12 | #68 | backend | frame-grab script, run only by Mateo | #66 |
| 13 | #63 | ui | anime image search page (trace.moe) | |
| 14 | #69 | backend | popular clips | |
| 15 | #70 | backend | clip search | |
| 16 | #71 | backend | upload limit | |
| 17 | #72 | ui | popular clips on the home page | #60, #69 |
| 18 | #73 | ui | clips in the home page search | #60, #70 |
| 19 | #74 | ui | every page at every width | #63, #67, #73 |
| 20 | #75 | ui | accessibility of every page | #74 |

Only Mateo: #76 (the thumbnails go live, after #66 and #68) and #77 (the site goes public).
Backend-coder starts with #69 while #65 waits for the database.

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

## Backlog
Not filed until its condition is true.
- **Tentative, `backend`, P2:** raise the maximum page size (`MAX_PAGE_SIZE` in app/validation.py,
  100 today), only if a show passes 100 clips. With tests in Mateo's style (AGENTS.md,
  Non-negotiable 7).
