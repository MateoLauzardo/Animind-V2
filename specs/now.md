**HOLD: planning only. No issues are filed and no code is written until Mateo writes GO here.**

# Now

Kept by the lead. If you are a new lead, start here, then mission.md, decisions.md and inbox.md.
No agent writes GO. It counts once Mateo's GO is in this file on origin/main.

**Focus:** Phase 0, setup (specs/context/roadmap.md).
**Allowed during HOLD:** the lead drafts plans in specs/ and collects questions in inbox.md.

## Before GO (Mateo)
- [x] Review and commit the setup files: commit 719c9f0, on origin/main.
- [x] Create the GitHub labels: `ui`, `db`, `backend`, `needs-all`, `needs-mateo`, `P0`, `P1`, `P2`,
      `type:feature`, `type:bug`, `type:task`. All 11 seen with `gh label list` on 2026-12-26.
- [ ] Review and commit the lead's planning changes from 2026-12-25 and 2026-12-26 (specs/,
      AGENTS.md, owners/mateo.md). Lead's docs-only changes, no issue needed.
- [ ] Turn on branch protection for main: require a PR and require CI to pass.
- [ ] Set the test environment variables (names in AGENTS.md, Commands) and restart the crew tabs.
- [ ] Start the local services.
- [ ] Answer specs/inbox.md, or accept the defaults.

## Machine setup (Mateo)
- Playwright is not in requirements-dev.txt and won't be added there. Mateo installs it by hand
  (`pip install playwright` and `playwright install chromium`, from the tooling/shoot.py header). If
  it is missing, screenshots wait; ask the lead, don't install it into a requirements file.
- ffmpeg (with ffprobe) on Mateo's PC only, for the Phase 3 frame-grab script in tooling/. It is
  never added to the API image or to a requirements file. Agents never run the script.

## Phase checkpoint
One tag per phase. When the phase's "Done when" is true, CI on main is green and the reviewer has
checked that commit, the lead tags it `checkpoint-phase-<n>` and writes the tag here under Status.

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
- Issues come from the current phase only.
- No visuals until docs/STYLE_GUIDE.md is filled in.
- No thumbnail code until Mateo approves the contract in plan.md and it is in decisions.md.
- One migration PR open at a time.
- One full pytest run at a time. The lead gives out the slot and keeps the order below.
- After a db PR merges, backend work that needs it waits until the migration is on animind_test.

## Test run order
- Nobody is waiting.

## Status
Dated lines, newest first. What merged, what's waiting on whom.
- 2026-12-26: `POST /shows` admin check scheduled as Phase 1 task 1, the first backend issue (P1),
  in roadmap.md and decisions.md. Checklist corrected: the setup commit (719c9f0) and the labels are
  done. Planning changes not committed. HOLD.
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
