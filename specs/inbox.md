# Inbox

Anything that needs Mateo. Newest first. Only the lead edits this file.
Format: `- [open|done] date, who (#issue): the question or decision, and the default we're using until answered`.

## Short list
The open items, most blocking first, one line each. Keep it under 10; older items stay in the Log.
1. Design references for the look and structure. No default: visuals wait for this.
2. Approve the thumbnail contract (plan.md, "Proposed API additions"). Default: no thumbnail code until then.
3. Frontend stack. Default: plain HTML/CSS/JavaScript, no build step.
4. `POST /shows` has no admin check. Default: leave it, and the site never calls it.
5. How thumbnails are made. Default: Mateo makes and uploads them.
6. Mega link list. Default: a data file in frontend/ that Mateo provides.
7. Hosting and HTTPS. Default: local only.

## Log
- [open] 2026-12-25, setup (no issue yet): `POST /shows` in app/api.py doesn't ask for the admin key,
  so anyone who can reach the API can create a show. Mateo: is that intended, or should it become
  admin only? Default: leave it as it is, and the site never calls it.
- [open] 2026-12-25, setup (no issue yet): the seven "Still to decide" items in specs/context/plan.md,
  each with its default there.
- [open] 2026-12-25, setup (no issue yet): the thumbnail contract in plan.md. Mateo: approve or
  change it. Default: no thumbnail code until it is in decisions.md.
