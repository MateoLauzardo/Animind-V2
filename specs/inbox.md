# Inbox

Anything that needs Mateo. Newest first. Only the lead edits this file.
Format: `- [open|done] date, who (#issue): the question or decision, and the default we're using until answered`.

## Short list
The open items, most blocking first, one line each. Keep it under 10; older items stay in the Log.
1. Design references for the look and structure. Mateo answers after GO in Phase 0 issue D1. No default: visuals wait for this.
2. Frontend stack. Mateo answers after GO in Phase 0 issue D2.
3. Mega link list. Mateo provides it in Phase 4.
4. Hosting and HTTPS. Phase 5 (CloudFront or a domain). Nothing to do now.

## Log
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
- [open] 2026-12-25, lead (no issue yet): the draft Phase 0 issues are in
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
