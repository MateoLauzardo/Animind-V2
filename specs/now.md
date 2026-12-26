**HOLD: planning only. No issues are filed and no code is written until Mateo writes GO here.**

# Now

Kept by the lead. If you are a new lead, start here, then mission.md, decisions.md and inbox.md.
No agent writes GO. It counts once Mateo's GO is in this file on origin/main.

**Focus:** Phase 0, setup (specs/context/roadmap.md).
**Allowed during HOLD:** the lead drafts plans in specs/ and collects questions in inbox.md.

## Before GO (Mateo)
- [ ] Review and commit these setup files.
- [ ] Create the GitHub labels: `ui`, `db`, `backend`, `needs-all`, `needs-mateo`, `P0`, `P1`, `P2`,
      `type:feature`, `type:bug`, `type:task`.
- [ ] Turn on branch protection for main: require a PR and require CI to pass.
- [ ] Set the test environment variables (names in AGENTS.md, Commands) and restart the crew tabs.
- [ ] Start the local services.
- [ ] Answer specs/inbox.md, or accept the defaults.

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
- 2026-12-25: crew files installed. HOLD.
