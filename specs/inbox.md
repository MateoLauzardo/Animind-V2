# Inbox

Anything that needs Mateo. Newest first. Only the lead edits this file.
Format: `- [open|done] date, who (#issue): the question or decision, and the default we're using until answered`.

## Short list
The open items, most blocking first, one line each. Keep it under 10; older items stay in the Log.
1. **The UI fast lane:** yes or no? The proposal is below. Default until then: nothing changes.
2. About 12 more Mega shows (title, link and image). Also new versions of code-geass.jpg and steins-gate.jpg, whose drawn titles are misspelled. Neither holds up anything.
3. Local setup: the `minio` hosts-file line, needed to try the pop-up on the local stack (#84). Mateo adds it.
4. One small playable clip, uploaded and approved locally, for the same check (#84).
5. The thumbnails go live (#76): migration, deploy, the One Piece image, the script. The lead says when.
6. The site goes public (#77): hosting, HTTPS, branch protection, one real trace.moe search.
7. The contracts for popular clips, clip search and the upload limit are the lead's proposals (decisions.md). Default: built as proposed.

## Proposal: UI fast lane (waits for Mateo, not in force)
2026-12-26, asked for by Mateo: one PR per change is too slow for visual work. Written by the lead.
**Default until Mateo decides: nothing changes.** On a yes, the lead makes the edit below in a docs PR.
The fast lane starts when Mateo has merged that PR.

### How it works
1. Mateo tells ui-coder in its own tab what to change. No issue, no question through the lead.
2. ui-coder changes it on `mateo-ui/live`, runs the frontend tests, commits, and shows a screenshot path.
3. Mateo looks, and asks for the next change or for an undo.
4. Mateo says "batch". ui-coder opens one PR, CI and the full suite run once, the reviewer checks it once.
5. Mateo merges it. ui-coder brings main into the branch and goes on.

### Exact edit to AGENTS.md
One edit, in its own commit: this new section goes between "## Working" and "## Review". No existing
line changes, because the section names the rules it replaces.
```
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
```

### Exact undo
- **One change:** Mateo says "undo that". ui-coder runs `git revert <commit>` on the branch.
- **A merged batch:** a PR with `git revert -m 1 <merge commit>`. Bringing the same changes back later means
  reverting that revert, or making them again; merging the branch again is not enough.
- **The fast lane itself:** the lead opens a docs PR with `git revert <commit>` of the one commit that added the
  section. AGENTS.md is then exactly as before. Merge or drop the last batch first. Then ui-coder runs
  `git worktree remove` on its worktree and deletes `mateo-ui/next`, and Mateo runs `git push origin --delete mateo-ui/live`.

### Risks
1. **Problems are found later.** Between batches only the frontend tests run. That is why rule 4 has a
   batch at least once a day or after about 10 changes.
2. **Bigger reviews.** One bad change holds up the whole batch. Separate commits make it easy to take out.
3. **Conflicts.** Other ui PRs change the same home page files. Rule 10 is there for that.
4. **Less of a paper trail.** The reviewer and the lead can't see ui-coder's tab, so Mateo's exact words must
   be in the commits and the PR.
5. **The style guide can fall behind** during a batch, so the PR lists every difference.
6. **Phones and other widths** are checked once per batch, so a change can look right at one size only.
7. **Squash merging breaks the branch:** later batches would conflict with their own changes. Mateo can
   turn squash and rebase merging off in the GitHub settings; that is optional.
8. **Memory.** One more worktree and an open browser, on a PC that ran low today.

What doesn't get riskier: main still needs an approval, green CI and Mateo's merge. The API, the database and
AWS are out of reach of the fast lane.

### Mateo decides
Yes or no to the whole, or name what to change. The defaults to look at are in rules 4 and 10.

## Log
- [done, copied and checked] 2026-12-26, Mateo: the hero video. Mateo copies the file when the lead says #19 is merged.
- [done, Mateo: "Cyberpunk: Edgerunners"] 2026-12-26, lead: title of Mega show 11.
- [done, in specs/context/mega-shows.md] 2026-12-26, Mateo: titles and links of 26 shows supplied.
- [done, Mateo redeployed and checked it] 2026-12-26, backend-coder (#25): Mateo redeploys the API after PR #22 (#14) is merged. Until then
  the live `POST /shows` still works without the admin key. After it, creating shows needs `X-Admin-Key`.
- [done, Mateo: white accent, keep the rest as written] 2026-12-26, ui-coder (#3): style guide choices, with defaults. Show images: answered,
  wide 16:9, cropped to fit (decisions.md). Accent colour: amber `#FFB23E` on near-black. Logo and fonts: none, so "Animind" as
  plain text in the visitor's system font. Screenshots: the layout follows the written description.
  Then Mateo approves the guide as a whole; that one has no default.
- [done, ui-coder saw the local API accept it] 2026-12-26, ui-coder (#2): Mateo adds `http://localhost:3000` to CORS_ORIGINS in his .env and
  restarts the API, so the site can call it. Default: the site is built against fixtures until then.
- [done, in decisions.md] 2026-12-26, Mateo (#2): frontend stack approved.
- [done, Mateo: yes, no rows] 2026-12-26, lead (no issue): each Mega show was going to be a row in `shows` so it could have a
  backend thumbnail. Now the title, link and image are all in the frontend data file. Mateo: no row
  needed? Default (Tentative): no row.
- [done, Mateo: no, images from the start] 2026-12-26, lead (no issue): the Mega shows now come before the thumbnail work (Phase 3), so
  they would show plain placeholders at first. Mateo: is that fine, or should show thumbnails move up
  too? Default: placeholders until Phase 3.
- [done, Mateo: yes, right after Phase 1] 2026-12-26, ui-coder and lead (#1): Mateo wants to start with the 38 Mega shows, but the
  roadmap has them in Phase 4. Mateo: move them to right after Phase 1? The lead recommends it: they
  are most of the site and need only the data. Default: the phase order stays.
- [done, Mateo: dark only] 2026-12-26, lead (#1): Mateo asked for a dark theme, but AGENTS.md has every UI change checked
  in light and dark mode. Mateo: dark only, or a light mode too? Default (Tentative): the site starts
  dark and also has a light mode.
- [done, Mateo took them by hand] 2026-12-26, lead (#1): Mateo's answer says animeclips screenshots are attached, but the
  comment has no image in it. Mateo: add them to #1 if you want them used. Default: the style guide
  follows the written answer and the site itself.
- [done, in decisions.md] 2026-12-26, Mateo (#1): design references, structure and features answered.
- [done, Mateo: yes] 2026-12-26, ui-coder (#2): move the frontend CI job from Phase 5 to Phase 1, so CI runs the
  frontend tests from the start. The lead recommends it. Default: it stays in Phase 5.
- [open, Mateo does it himself] 2026-12-26, ui-coder (#2): docker-compose.yml gives the local API the storage address
  `http://minio:9000`, so preview and download links should carry a name that only works inside
  Docker. Read from the code, not confirmed by running it. Mateo: add `127.0.0.1 minio` to the
  Windows hosts file? No code change. Local stack only. Default: nothing changes; needed by Phase 2.
- [done, Mateo: leave it as it is] 2026-12-26, db-coder (no issue): db/migration_add_status.sql has no undo comment, which
  Non-negotiable 9 requires of every migration. Mateo: add one? Default: leave it as it is.
- [done, Mateo: off for now, on before the site goes public] 2026-12-26, lead (no issue): GitHub shows main as not protected. Mateo: turn on branch
  protection (require a PR and CI). Default: agents still never push to main.
- [done, banner set to GO in 5b14b30] 2026-12-26, lead and db-coder (no issue): specs/now.md disagrees with itself. Commit
  1487fa3 ("GO", by Mateo) changed only the newest Status line from HOLD to GO; the banner on line 1
  still says HOLD, and the "Before GO" checklist has open boxes (branch protection, test env vars,
  local services; the planning commit b3d2fc1 and the inbox answers look done but aren't ticked).
  Mateo: replace the banner with GO on origin/main if you mean GO. Default: HOLD, nothing filed.
- [done, both on PATH in the lead's Git Bash; packages are in .venv, see now.md] 2026-12-26, lead and db-coder (no issue): gh and python aren't on PATH in the crew tabs
  (Git Bash or PowerShell); db-coder reached them by full path, and its PowerShell gh can't find git.
  Mateo: fix PATH and restart the crew tabs. Default: the lead files no issues until gh works.
- [done] 2026-12-26, Mateo: the `POST /shows` admin check is scheduled as Phase 1 task 1 (P1,
  `backend`). In roadmap.md and decisions.md.
- [done] 2026-12-26, Mateo: the frame-grab script is in the `backend` lane, Tentative. In decisions.md,
  AGENTS.md Lanes and owners/mateo.md.
- [done] 2026-12-26, Mateo: each Mega show is a row in `shows`; its link is in the frontend data
  file, matched by slug. In decisions.md and thumbnail-contract.md.
- [open] 2026-12-26, Mateo: timing for the remaining items: design references and stack after GO
  (D1, D2); `POST /shows` admin check is P1; Mega link list in Phase 4; hosting and HTTPS in Phase 5.
  In decisions.md.
- [done, see above] 2026-12-25, lead (no issue yet): a show thumbnail is set with
  `PUT /admin/shows/<slug>/thumbnail`, which needs the show to be a row in the `shows` table. plan.md
  step 1 says `GET /shows` lists Mega shows too, so they would be rows. But decisions.md says each
  Mega link comes from a data file in frontend/. Mateo: is each Mega show a `shows` row (with its
  link in the data file), or only an entry in the data file? Default: a `shows` row, so it gets a
  show thumbnail like the others. Blocks nothing before Phase 3.
- [done, see above] 2026-12-25, lead (no issue yet): the frame-grab script goes in tooling/, but tooling/ is in
  the `ui` lane, limited to the shoot.py placeholders. Mateo: which lane writes it? Default
  (Tentative): `backend`, because it uploads to storage and calls an admin route, with its tests in
  tests/unit/. The lead adds this to AGENTS.md Lanes after you confirm. Blocks nothing before
  Phase 3.
- [done] 2026-12-25, Mateo: thumbnail contract approved, and "Still to decide" 5 settled (a frame-grab
  script on Mateo's PC). In decisions.md, plan.md, roadmap.md and thumbnail-contract.md.
- [done, see above] 2026-12-25, lead (no issue yet): the thumbnail contract draft is in
  specs/context/thumbnail-contract.md, with four questions at the end. Default: no thumbnail code
  until it is in decisions.md.
- [done, filed as #1 to #5] 2026-12-25, lead (no issue yet): the draft Phase 0 issues are in
  specs/context/phase-0-issues.md. They get filed only after GO and once the labels exist.
- [done] 2026-12-25, Mateo: tooling/ joins the ui lane, shoot.py placeholders only; roadmap wording
  fixed. In decisions.md.
- [done] 2026-12-25, Mateo: Playwright is installed by hand and not added to requirements-dev.txt.
  In decisions.md and now.md.
- [done] 2026-12-25, Mateo: 409 is added to plan.md's error list. In decisions.md.
- [done, see above] 2026-12-25, lead (no issue yet): two files disagree. Roadmap Phase 0 task 5 has ui-coder
  set the dev URL and theme key in tooling/shoot.py, and says ui is "questions only, no code". But
  AGENTS.md Lanes puts tooling/ in no lane and doesn't list it as a shared file. Mateo: add tooling/
  to the ui lane or to the shared files? Default: ui-coder edits it as a listed shared-file change.
- [done, see above] 2026-12-25, lead (no issue yet): owners/mateo.md "Screenshots" needs Playwright, but it isn't
  in requirements-dev.txt and the shoot.py header says `pip install playwright && playwright install
  chromium`. Default: Mateo installs it on this machine; whether to add it to a requirements file
  waits for the stack decision (D2).
- [done, see above] 2026-12-25, lead (no issue yet): plan.md "Errors" lists 400, 401, 404 and 413, but
  `POST /shows` can also return 409 (DuplicateSlugError in app/errors.py). The site never calls that
  route, so nothing is blocked. Default: the lead adds 409 to plan.md in the next specs PR, unless
  Mateo objects.
- [done, Phase 1 task 1] 2026-12-25, setup (no issue yet): `POST /shows` in app/api.py doesn't ask for the admin key,
  so anyone who can reach the API can create a show. Mateo: is that intended, or should it become
  admin only? Default: leave it as it is, and the site never calls it.
- [open] 2026-12-25, setup (no issue yet): the seven "Still to decide" items in specs/context/plan.md,
  each with its default there.
- [done, approved 2026-12-25] 2026-12-25, setup (no issue yet): the thumbnail contract in plan.md. Mateo: approve or
  change it. Default: no thumbnail code until it is in decisions.md.
