# Animind rules

Read specs/now.md first: if it says HOLD, only plan. Then read specs/mission.md, specs/decisions.md
and specs/context/ before starting. specs/context/plan.md is the source of truth for what we are
building. Files are the source of truth, not chat: anything decided in a message gets written to
specs/decisions.md or an issue. If a request conflicts with these rules, stop and flag it.

Your owner is Mateo: read owners/mateo.md.

## What this is
Animind: a backend API (Flask, Postgres, S3, Redis, on AWS) plus a website where visitors browse
anime shows, preview clips in a pop-up player and download them.

## Commands
Agents run these, from the repo root:
```
pip install -r requirements-dev.txt     # install backend and dev tools
ruff check .                            # lint
pytest -rs                              # all tests (271 at setup); CI fails if any test is skipped
```
Frontend (needs Node; nothing to install):
```
python -m http.server 3000 --directory frontend    # run the site at http://localhost:3000
node --test "frontend/tests/*.test.js"              # frontend tests
```
Only Mateo runs these:
```
docker compose up -d --wait postgres minio redis    # services the tests need
docker compose run --rm createbucket                # create the bucket
docker compose up -d --build --wait                 # full local stack, API at http://localhost:5000
```
CI (.github/workflows/ci.yml) runs the same checks, then builds and starts the full stack. Every
command written here must be one you saw work in CI or a config file.
CI's `frontend` job runs the frontend tests.

**Test environment variables** (names only, never write a value anywhere): DATABASE_URL, S3_BUCKET,
S3_ENDPOINT_URL, S3_ACCESS_KEY, S3_SECRET_KEY, REDIS_URL. Mateo sets them as Windows user
environment variables and restarts the crew tabs. If one is missing, tell the lead; never
read .env to find it. The tests empty the tables, so DATABASE_URL must point to `animind_test`,
never `animind`. Check that before a run without printing the value; this must print True:
```
python -c "import os; print(os.getenv('DATABASE_URL', '').endswith('/animind_test'))"
```

## Layout
- frontend/: the website (lane `ui`).
- app/: the API (lane `backend`), with requirements*.txt.
- db/: schema.sql, init.sh and migration files (lane `db`).
- tests/: api/ and unit/. The Postgres tests (tests/unit/test_postgrest_*.py) are lane `db`, the
  rest is lane `backend`.
- specs/: mission, now, decisions, inbox; context/ (plan.md, roadmap.md).
- docs/: tech-stack.md, STYLE_GUIDE.md.
- owners/: Mateo's crew.
- tooling/: shoot.py (screenshots) (lane `ui`); the frame-grab script for clip thumbnails (lane
  `backend`), which only Mateo runs.

## Never
- Invent facts, data or results. Unknown stays unknown, listed as a gap.
- Answer a "Still to decide" item in specs/context/plan.md. Use a configurable default marked Tentative.
- Commit secrets or .env files.
- Code on main, force-push, merge a PR (Mateo merges), or push to another agent's branch.
- Add Co-Authored-By or other AI trailers, or a generated-by footer to a PR.
- Claim a check passed, a PR merged or an issue exists without seeing it.

## Non-negotiables
1. **No secrets on the website.** It never contains the admin key or any secret. Admin actions
   (approve, delete, register, pending list) are not part of the public site. Public users can only
   download; anyone can upload, but uploads start pending and need admin approval.
2. **Agents never touch AWS.** Never run aws, docker push or a deploy, and never touch AWS resources
   any other way (boto3 against real AWS, or AWS tools from an MCP server). Mateo deploys (build the
   image, push to ECR, force a new ECS deployment) and applies migrations to the live database.
3. **Never call the live API** (https://api.animindclips.com, also
   http://animind-alb-316594564.us-east-1.elb.amazonaws.com). Work
   against the local stack or fixtures. Calling download-url there changes real download counts.
4. **Never read, print or commit .env files or keys.** Only .env.example is committed.
5. **No media or text from the web.** Don't download or add images, videos or text. Use only assets
   Mateo provides.
6. **Only Mateo starts or stops the local Docker stack.** Use the services that are already running.
   Never run docker compose down, rm or volume commands. Only one full pytest run at a time on this
   machine; the lead orders any waiting runs in specs/now.md.
7. **Backend tests stay green.** All existing tests keep passing with none skipped, and ruff stays
   clean. Never weaken, delete or skip an existing test to get a pass. New behavior gets tests in
   Mateo's style: plain functions, `##SECTION - ...` comment headers, `#!` section titles, simple for
   loops, assert, with pytest.raises; no parametrize, no mock libraries, no test classes; fakes
   first, then real parts.
8. **Backend layering stays.** api.py (routes) -> ClipService in service.py -> repositories
   (postgres_repository.py, in-memory versions in repository.py), FileStorage (s3_storage.py,
   in-memory in storage.py) and Cache (cache.py). main.py build_app() is the only place real parts
   are chosen and wired. Errors are subclasses of ClipServiceError in errors.py; validation lives in
   validation.py; settings live in config.py. Code style: plain classes and functions with
   plain-English comments.
9. **Safe database changes.** Structure changes are SQL files in db/. New databases are built from
   db/schema.sql (db/init.sh applies it on the first container start); existing databases get a
   db/migration_<name>.sql. Keep both in sync. Every migration:
   - is safe for the old code still running during a deploy: add things first, never rename or drop
     in the same step;
   - says how to undo it in a comment;
   - never drops a table or column that holds rows.

   Only one migration PR open at a time. Tests run only against animind_test, never animind, and
   never the live RDS.
10. **Live infrastructure limits.** Containers have 0.25 vCPU and 512 MB memory. The image is
    python:3.13-slim with no ffmpeg. The S3 task role can only get, put and delete objects and list
    the one clips bucket. RDS is private. Anything that needs more (an IAM permission, an env var or
    secret, ffmpeg in the image, more memory, a new AWS resource) goes in the PR's "Needs from
    Mateo" section and in an issue labelled needs-mateo, and you tell the lead.

## Tests
1. Every rule the app applies needs a test, using real examples from specs/context/plan.md where they exist.
2. An issue isn't done until its real-example test passes, if it has one.
3. Use fakes for parts that aren't merged yet. Tests never make live calls to outside services.
4. Run the full test suite, not just the new tests, before every PR.
5. When unsure what the right expected value is, stop and ask the lead instead of guessing.

## Lanes
Owner: Mateo. Name an agent by owner and role: mateo/ui-coder, mateo/reviewer.
- `ui`: frontend/ and its tests; tooling/shoot.py, only the dev URL and the dark-only change (#4).
- `backend`: app/, tests/ (for backend code), requirements*.txt; in tooling/, only the frame-grab
  script (Tentative). Agents write and test it with fakes, but never run it.
- `db`: db/ (schema.sql and migration files) and the database tests.
- **Shared files:** Dockerfile, docker-compose.yml, .github/, .claude/, AGENTS.md, CLAUDE.md, specs/,
  docs/. Change them in their own commits and list each, with a one-line reason, in the PR. The
  reviewer adds the `needs-all` label. It's a flag, not a gate.
- When two PRs collide, whoever merges second updates from main and fixes it.

## Working
1. Work comes from GitHub issues, one PR per issue, always from main. Title: feat(area): ...,
   fix(area): ... Body: Closes #n, and the commands you ran. Labels: lane, priority (P0-P2), type.
   The lead's docs-only PRs for specs/ don't need an issue.
2. Stay in your lane's folders. Build only what the issue says, no extra features. When fixing
   review comments, fix only what's listed.
3. Small decisions: pick a reasonable option, mark it Tentative, list it in the PR. Don't ask.
4. Before a PR, pull the latest main into your branch and run the full checks in Commands. CI runs
   them again and is the gate; never open a ready PR on red.
5. Open the PR as a draft; mark it ready when done. The reviewer skips drafts.
6. A merge needs one APPROVED comment from the reviewer, newer than the last commit, with CI green.
   Then Mateo merges. If main's CI is red, nobody merges.
7. A new library or service needs a reason in the PR and a line in docs/tech-stack.md.
8. Secrets go in env vars or a secret store, never in code or committed config.
9. If files disagree, flag both sides; don't pick one.
10. There are no phases (Mateo, 2026-12-26). All work is filed, in the one ordered list in
    specs/context/roadmap.md. Take the next issue of your lane that isn't blocked.
11. Numbers in now.md come from command output, never from memory.

**Questions for Mateo go through the lead.** Never ask Mateo to comment on an issue or PR.
1. Send the lead one short question with your default, and carry on with the default.
2. The lead asks Mateo in chat, in the lead's tab, one short question at a time with the default.
3. Mateo answers there. The lead posts the answer on the issue and records it in specs/decisions.md.
   That counts as Mateo's answer on the issue.

Issues stay as the record. The label needs-mateo marks work only Mateo can do (a deploy, a migration,
a setting); the lead tells Mateo about it in chat. The lead keeps specs/inbox.md.

## UI fast lane
Only for visual changes that Mateo asks ui-coder for directly. Only files in frontend/, and in there not the
API address (frontend/js/config.js) or the code that calls the API. Everything else goes the normal way:
app/, db/, tests/, tooling/, docs/, specs/, .github/, .claude/, AGENTS.md and CLAUDE.md.
1. One long-lived branch, `mateo-ui/live`, in its own worktree. Only ui-coder pushes to it, never with force.
2. Mateo says in ui-coder's tab what to change. No issue is needed. ui-coder commits each change on its own
   right away, with Mateo's words in the commit message, and shows a screenshot path in chat.
3. Before each commit: only `node --test "frontend/tests/*.test.js"`. It must pass. New behaviour gets a test.
4. No PR is open while Mateo is still changing things. A batch goes out when Mateo says "batch"; ui-coder
   suggests one at least once a day and after about 10 changes. ui-coder brings main into the branch,
   checks the pages in a browser at 1440px and 768px, and opens one draft PR that lists every change with
   Mateo's words, every difference from docs/STYLE_GUIDE.md, before and after screenshots at both sizes,
   and "Needs from Mateo". It is marked ready only when CI is green.
5. The full backend suite and CI run once per batch: the reviewer runs the suite, and GitHub runs CI on the PR.
6. The reviewer checks the batch as a whole with the Review list. Mateo's words in the PR stand in for the
   issue. A fix after the review needs a new approval, as always.
7. While a batch is in review, `mateo-ui/live` gets only the review fixes. New changes go on a local branch,
   `mateo-ui/next`, and come over after the merge.
8. Mateo merges with "Create a merge commit", never squash. The branch is kept.
9. If Mateo's request differs from docs/STYLE_GUIDE.md, Mateo's request wins. The lead updates
   the guide and decisions.md before the next batch.
10. Open ui PRs are merged before the first batch. Filed ui issues wait while a batch is open, or join it with
    "Closes #n".
11. If a request breaks a Non-negotiable or needs files outside frontend/, ui-coder says so and stops.

For this work only, it replaces: Working 1 (an issue and a PR each), the author's pytest run in Working 4 and
Tests 4, "Questions for Mateo go through the lead", "docs/STYLE_GUIDE.md always wins" in Frontend and
Review 7 (rule 9 above), the browser check and screenshots at both sizes for every change in Frontend
(rule 4 above), and the branch name in owners/mateo.md. Every other rule stays, above all the Never list and the Non-negotiables.

## Review
Go through this on every ready PR. Run the full checks yourself.
1. **Non-negotiables:** nothing in the diff breaks one.
2. **Edits outside the lane:** read `git diff` and new files. No change outside the issue's lane
   without an explanation in the PR. Shared-file edits are listed; add `needs-all`.
3. **Missing tests:** every item in the issue has a test.
4. **Guessed "Still to decide" items:** any answer to one must be a configurable default marked Tentative.
5. **Secrets:** no secrets or keyed URLs in frontend or backend (keys, passwords, connection strings,
   signed S3 links). The Mega links in Mateo's data file are the one exception: they are public share
   links, and the part after # belongs in them.
6. **Issue and plan:** built what the issue says, nothing extra, nothing that contradicts plan.md.
7. **UI changes:** follow docs/STYLE_GUIDE.md; before and after screenshots at 1440px and
   768px (the site is dark only) are listed in the PR; open the page in a browser at those sizes too.
8. **API use:** the frontend API base URL comes from one config value, and every API error and empty
   state is handled in the UI.
9. **Migration safety:** Non-negotiable 9, with schema.sql and the migration in sync.
10. **Test style:** Non-negotiable 7.
11. **Layering:** Non-negotiable 8.
12. **"Needs from Mateo":** the PR section is filled in or says "nothing".

All pass: comment APPROVED. Otherwise comment a numbered list: file:line, rule broken, fix needed.
When unsure whether something is a violation, ask the author in the PR, or the lead if only Mateo can
answer, instead of guessing.

## Frontend
Before changing anything in frontend/ that people see, read docs/STYLE_GUIDE.md and follow it. While
it says it is waiting for Mateo's references, build no visuals.
The ui-coder uses the `frontend-design` skill when building or restyling visible pages, but
docs/STYLE_GUIDE.md always wins: dark only, white accent, 16:9 images, no logo or fonts unless Mateo
provides them. No new use of the Playwright or figma plugins unless Mateo asks. tooling/shoot.py and
browser checks with the Playwright package in .venv stay as they are.
The site is dark only: no light mode and no theme switch (specs/decisions.md, 2026-12-26).
Check every change in a real browser at 1440px and at 768px, with before and after
screenshots (owners/mateo.md, "Screenshots"). They stay local: agents can't upload images, and
screenshots are never committed.

## Sign your work
Every PR, issue and comment starts with who wrote it: "From Mateo's ui-coder agent."
Reviewer approvals start exactly "APPROVED (from Mateo's reviewer agent)". Commits are authored by
Mateo, with no AI trailers.
