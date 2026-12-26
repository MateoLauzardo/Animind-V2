**GO: Mateo has approved. All work is filed; agents take the next issue that isn't blocked.**

# Now

Kept by the lead. If you are a new lead, start here, then mission.md, decisions.md and inbox.md.
No agent writes GO. It counts once Mateo's GO is in this file on origin/main.

**Focus:** all remaining work, in the order of specs/context/roadmap.md. No phases (Mateo, 2026-12-26).
**Allowed during HOLD:** the lead drafts plans in specs/ and collects questions in inbox.md.

## Before GO (Mateo)
- [x] Review and commit the setup files: commit 719c9f0, on origin/main.
- [x] Create the GitHub labels: `ui`, `db`, `backend`, `needs-all`, `needs-mateo`, `P0`, `P1`, `P2`,
      `type:feature`, `type:bug`, `type:task`. All 11 seen with `gh label list` on 2026-12-26.
- [x] Review and commit the lead's planning changes from 2026-12-25 and 2026-12-26 (specs/,
      AGENTS.md, owners/mateo.md): commit b3d2fc1, on origin/main.
- [x] Set the test environment variables (names in AGENTS.md, Commands) and restart the crew tabs. All
      six seen set in the lead's tab on 2026-12-26, with DATABASE_URL on animind_test.
- [x] Start the local services: postgres, minio and redis seen healthy on 2026-12-26.
- [ ] Answer specs/inbox.md, or accept the defaults.

## To do before the site goes public (Mateo)
- [x] Branch protection for main: the lead saw the active ruleset "protect main" on 2026-12-26. It requires a PR
      and the checks `test`, `frontend` and `docker-build`, and blocks force-pushes and deletion.
- [ ] Take `http://localhost:3000` out of the live `CORS_ORIGINS` (#77).

## Machine setup (Mateo)
- Python packages are in the repo's .venv, not in the `python` on PATH. Run the checks with
  `.venv/Scripts/python.exe -m ruff check .` and `.venv/Scripts/python.exe -m pytest -rs`. From a
  worktree, use the full path to the main folder's .venv. The Playwright package is in there too;
  ui-coder saw it launch Chromium on 2026-12-26.
- Playwright is not in requirements-dev.txt and won't be added there. It is already installed (line
  above). If it goes missing, screenshots wait; ask the lead, don't install it into a requirements file.
- ffmpeg (with ffprobe) on Mateo's PC only, for the frame-grab script (#68) in tooling/. It is
  never added to the API image or to a requirements file. Agents never run the script. One exception:
  ui-coder uses ffmpeg once, to make the hero video's poster image (decisions.md, 2026-12-26).

## Known failures (not a gate)
- None known.

## Hard stops: anyone pauses and tells the lead, who writes it in the inbox
- A migration would drop a table or column that holds rows, has no undo, or would break the old code
  still running during a deploy.
- db/schema.sql and the migration files don't give the same structure.
- Tests would run against anything other than animind_test, or anything would touch the live RDS,
  the live API or AWS.
- A secret or .env value was printed, or is about to be committed.
- A Non-negotiable would break.
- plan.md contradicts itself or an answer from Mateo.
- A blocking "Still to decide" item has no safe default (today: the look of the site).
- Tests still fail after 3 fix attempts.
- main has been red for more than 20 minutes.
- A local service is down: ask Mateo, don't restart it.
- Docker or the disk is full.

## Rules for this sprint
- No visuals until docs/STYLE_GUIDE.md is filled in.
- No thumbnail code until Mateo approves the contract in plan.md and it is in decisions.md.
- One migration PR open at a time.
- One full pytest run at a time. The lead gives out the slot and keeps the order below.
- After a db PR merges, backend work that needs it waits until the migration is on animind_test.

## Test run order
The lead hands out the slot by message, in the order it is asked for.

## Status
Dated lines, newest first. What merged, what's waiting on whom.
- 2026-12-26: Mateo is putting the site online (#77). Done, as Mateo reports: the certificate, and
  https://api.animindclips.com/health answers over HTTPS; the thumbnail migration is on the local database and on
  RDS; the API runs image `bfc2572`. `/clips/popular` answers, `CORS_ORIGINS` allows both site addresses and
  `http://localhost:3000`, and the logs show no Redis failure (#76, steps 1 and 2). PR #102 (#101) has the live
  address for the site. Next: the One Piece image, then hosting the site. The clip thumbnails wait until the site
  is up (Mateo). GO.
- 2026-12-26: the first UI batch (PR #99) is merged at a11092f and #52 is closed. Mateo merged it before the
  review was posted. The review after the merge found nothing to undo and five small fixes for the next batch
  (390 backend and 192 frontend tests passed, none skipped). Everything else filed for
  backend and db is merged. Mateo tried a copy of the site against the live API: One Piece, its 15 episodes and
  playback worked. Waiting on Mateo: the domain for #77, and the local steps for #84. GO.
- 2026-12-26: merged: #51, #60 pop-up, #63 image search, #64 thumbnail column, #69 popular clips, #71 upload
  limit. The reviewer ran main at 3826113: 330 backend and 122 frontend tests passed, none skipped, CI
  green. ui-coder is on #78, backend-coder on #65. #84 waits for Mateo's hosts file line and test clip. GO.
- 2026-12-26: Mateo: "no phases, just do the work". All remaining work is filed: #52, #53 and #60 to #78, in
  the order of roadmap.md. db-coder starts #64, backend-coder #69, ui-coder #78 once PR #59 (approved) is
  merged. Phase 4 was tagged `checkpoint-phase-4` at b6397af; Mateo confirmed the Mega links. GO.
- 2026-12-26: Mateo chose four interactive features. Order for ui-coder: #50, #56, #51, #52, #53, then Phase 2 with
  Previous and Next. Mateo is checking the Mega links. GO.
- 2026-12-26: the Mega shows (#41) and the loading count (#45) are merged.
  ui-coder is on #47 (the show grid in a centred column); Mateo chose look B, only the grid. Then #50, no
  "Opens on Mega" label on the tiles. GO.
- 2026-12-26: **Phase 1 is done**, tagged `checkpoint-phase-1` at 4d42e01 after the reviewer checked it: 273
  backend and 58 frontend tests passed, none skipped, main's CI green. The Mega shows (#41) are built and
  in review as PR #43, with Mateo's 25 images. GO.
- 2026-12-26: the Mega-shows issue is filed (#41). Mateo's 26 images are checked: all 800x450 .jpg, under
  115 KB. It starts when they are in frontend/images/ and #39 and #40 are merged. GO.
- 2026-12-26: PRs #33 (home page) and #34 are merged. The show page (#20, PR #36) is approved and waits for
  Mateo to merge. ui-coder is on the hero video (#35); Mateo's file is there. Then #37, a small bug. GO.
- 2026-12-26: Mateo approved the style preview (#23), and PR #27 is merged. The home page (#19) is next. GO.
- 2026-12-26: Mateo approved the hero video for the home page. Its issue is filed when #19 is merged. GO.
- 2026-12-26: Mateo redeployed the API with #14 and saw `POST /shows` return 401 without the admin key on
  the live API. #25 is closed. GO.
- 2026-12-26: PRs #13, #22 (#14) and #24 (#15) are merged. ui-coder's style preview (#23) is built and
  Mateo is looking at it. The API needs a redeploy by Mateo (#25). GO.
- 2026-12-26: Mateo supplied the Mega titles and links (specs/context/mega-shows.md). The Mega-shows
  issue still waits for the images. GO.
- 2026-12-26: Phase 0 is tagged `checkpoint-phase-0` at 06d8da7. Phase 1 issues are #14 to #21, plus
  the style preview (#23). GO.
- 2026-12-26: Phase 0's "Done when" is true on main: the stack, the style guide (Mateo merged PR #9)
  and the thumbnail contract are approved. Phase 1 starts. GO.
- 2026-12-26: Mateo decided that Mega shows live only in the frontend data file, with their images. The
  Mega-shows issue waits for the data and images from Mateo. GO.
- 2026-12-26: Mateo answered the style guide questions (#3): 16:9 images, white accent, the rest as
  written. ui-coder finishes PR #9. #2 is closed, and #4 is merged (PR #11). Phase 0 is done when #9 is
  on main. GO.
- 2026-12-26: Mateo approved the frontend stack (#2) and moved the frontend CI job to Phase 1. #4 can
  start once this is on main. Phase 0 then needs only #3 and #4. GO.
- 2026-12-26: Mateo decided: dark only, Mega shows right after Phase 1, and one show filter. Rules
  and roadmap updated. #1 is closed and #3 is open for ui-coder. Mateo will answer #2 on GitHub; #4
  waits on it. GO.
- 2026-12-26: Mateo answered #1 (look, structure, features, anime search, shows); it is in
  decisions.md, plan.md and roadmap.md. #3 (style guide) can start once this is on main. #2 (stack)
  still waits on Mateo, and #4 waits on #2. GO.
- 2026-12-26: Phase 0 issues filed: #1 design references, #2 frontend stack, #3 style guide (after
  #1), #4 tooling/shoot.py placeholders (after #2), #5 epic. ui-coder has posted its questions on
  #1 and its proposal on #2. Both wait on Mateo's answers. No backend or db issues in this phase. GO.
- 2026-12-26: `POST /shows` admin check scheduled as Phase 1 task 1, the first backend issue (P1),
  in roadmap.md and decisions.md. Checklist corrected: the setup commit (719c9f0) and the labels are
  done. Planning changes not committed. GO.
- 2026-12-26: Mateo settled the last two inbox questions: the frame-grab script is in the `backend`
  lane, Tentative (AGENTS.md and owners/mateo.md updated), and each Mega show is a `shows` row with its
  link in the frontend data file, matched by slug. Timing for the rest: design references and stack
  after GO (D1, D2), `POST /shows` admin check P1, Mega links in Phase 4, hosting and HTTPS in
  Phase 5. In decisions.md. Not committed. Waiting on Mateo's checklist and GO. HOLD.
- 2026-12-25: Mateo approved the thumbnail contract (show and clip thumbnails, frame-grab script as
  the last Phase 3 task). Recorded in decisions.md, plan.md, roadmap.md and thumbnail-contract.md.
  Two new open inbox items (Mega shows as `shows` rows; the script's lane), neither blocking before
  Phase 3. Not committed. HOLD.
- 2026-12-25: Mateo answered three inbox items: tooling/ joins the ui lane (shoot.py placeholders
  only), Playwright is installed by hand, and 409 is added to plan.md. Applied, not committed. HOLD.
- 2026-12-25: lead drafted the thumbnail contract (specs/context/thumbnail-contract.md) and the
  Phase 0 issues (specs/context/phase-0-issues.md), and added 5 items to the inbox.md log. Not committed,
  for Mateo to review. HOLD.
- 2026-12-25: crew files installed. HOLD.
