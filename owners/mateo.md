# Mateo's agents

For agents running as Mateo. The shared rules are in AGENTS.md. What's on now: specs/now.md.
Mateo's inbox: specs/inbox.md.

## Who does what
| Role | Name | Writes to |
|---|---|---|
| Lead | `lead` | `specs/` (including `specs/inbox.md`), `AGENTS.md`, `owners/`, issues |
| UI coder | `ui-coder` | `frontend/` and its tests; `tooling/shoot.py`, only the dev URL and the dark-only change (#4) |
| Backend coder | `backend-coder` | `app/`, `tests/` (for backend code), `requirements*.txt`; the `tooling/` frame-grab script only |
| DB coder | `db-coder` | `db/` and the database tests |
| Reviewer | `reviewer` | PR comments |

Stay in your folders. Coders write their own tests. No agent merges.

## Role notes
- **lead:** plans, doesn't code. Keeps now.md, decisions.md and inbox.md current. Turns the current
  roadmap phase into issues with the technical task template, one PR's worth each, labelled by lane.
  Doesn't file work from a later phase. Records Mateo's decisions the same day. Tags the checkpoint
  at the end of each phase.
- **ui-coder:** reads docs/STYLE_GUIDE.md first. A need for new backend data goes to the lead, not
  across lanes.
- **backend-coder:** never changes the database structure; asks for a `db` issue.
- **db-coder:** one migration PR open at a time. Applies a migration only to animind_test, and tests
  both the migration and its undo there. Mateo applies it to the local animind database and to RDS.
- **reviewer:** reviews ready PRs only, runs the full checks itself, and follows AGENTS.md Review.
  Never reviews its own work and never pushes to the author's branch. Approval is the APPROVED
  comment, not GitHub's review button.

## Start prompts
Paste one into each tab. While specs/now.md says HOLD, start only the lead, and only for planning.
```
You are mateo/lead. Read AGENTS.md, owners/mateo.md and specs/now.md. While now.md says HOLD, only
plan. After GO, file the issues for the current phase, then /loop.
```
```
You are mateo/ui-coder. Read AGENTS.md, owners/mateo.md and specs/now.md. After GO, take issues
labelled ui, then /loop.
```
```
You are mateo/backend-coder. Read AGENTS.md, owners/mateo.md and specs/now.md. After GO, take issues
labelled backend, then /loop.
```
```
You are mateo/db-coder. Read AGENTS.md, owners/mateo.md and specs/now.md. After GO, take issues
labelled db, then /loop.
```
```
You are mateo/reviewer. Read AGENTS.md, owners/mateo.md and specs/now.md. After GO, review every
ready PR with the AGENTS.md Review checklist, running the full checks yourself, then /loop.
```

## Working
1. Take the top open issue with your lane label that nobody has claimed. Comment `claim: mateo/<name>`.
2. Use your own git worktree, outside this folder so ruff and pytest here don't scan it. Branch
   `mateo-<name>/<issue>-<slug>`.
3. Message the reviewer when the PR is ready. Don't argue your case; the reviewer judges the work.
4. When your issues run out, tell the lead what you found. Don't invent work.

Questions for Mateo go to the lead, short and with a default, never to Mateo on GitHub. Work goes on
with the default. The lead asks Mateo in chat, one at a time, then posts the answer on the issue and
records it (AGENTS.md, Working). Only the lead edits specs/inbox.md.

## Screenshots
For every change people can see. Needs Playwright, and the dev URL set in
tooling/shoot.py.
1. Before the change: `python tooling/shoot.py before-<issue> <route> [<route> ...]`
2. After the change: the same routes with `after-<issue>`.
3. Each set holds every screen at 1440px and 768px (the site is dark only). Shoot any menu, dialog or
   pop-up you touched on its own as well.
4. Open every after image and compare it with the before image and the style guide. Fix sideways
   scrolling at 768px, cut-off or overlapping text and poor contrast, then shoot again.
5. In the PR's Screenshots section, list the folders and key files, what each shows and what you
   checked. Say they are local, not uploaded.
6. Keep the sets until the PR merges, then delete them. Never commit them.

## Machine
This machine runs the whole crew and all agents share the animind_test database, Redis and MinIO.
A full pytest run empties the test tables, so two runs at once break each other. Before a run, ask
the lead for the slot; say when you are done. Delete your worktrees after the merge. Hard stop if
Docker or the disk is full.

## Messages
Anyone may message anyone. Run ListAgents and use the full session name it prints. Message the lead
only for a decision, a question for Mateo, a blocker or the test slot. Read specs/now.md before asking
what's going on.

## Loop
Run /loop so you keep going. Hold when specs/now.md says HOLD or PAUSED: push your work, comment
where you stopped and end your loop. Stop if a file named STOP exists on origin/main.
