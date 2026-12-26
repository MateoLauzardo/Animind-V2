# Phase 0 issues (FILED 2026-12-26)

Filed as D1 = #1, D2 = #2, D4 = #3, D5 = #4, E = #5. The GitHub issues are the current version; the
text below is the draft they came from.

Drafted by Mateo's lead agent, 2026-12-25, during HOLD. Filed on GitHub only after Mateo writes GO
in specs/now.md on origin/main and the labels exist. Each issue body starts "From Mateo's lead agent."
Source: specs/context/roadmap.md, Phase 0. Numbers below are draft order, not GitHub numbers.

## E. epic(ui): Phase 0: Setup  (`ui`, `type:task`, P0)
- **Goal:** everything Mateo must decide first is asked and written down.
- **Real-example tests:** none in this phase.
- **Issues:** D1, D2, D4, D5. The thumbnail contract (D3) is already approved.
- **Done when:** the stack, the style guide and the thumbnail contract are approved in decisions.md.

## D1. ui: ask Mateo for design references  (`ui`, `needs-mateo`, `type:task`, P0)
- **What:** an issue comment to Mateo asking for 3 to 5 reference sites or images and what he likes
  about each (layout, colours, type, the clip pop-up, the show grid). Questions only, no code.
- **Files:** none.
- **Tests:** none.
- **Tentative:** none. Look and structure has no default (plan.md, Still to decide 2).
- **Done when:** Mateo's references are in the issue and the lead has recorded them in decisions.md.

## D2. ui: propose the frontend stack  (`ui`, `needs-mateo`, `type:task`, P0)
- **What:** a comment that proposes the stack, with its install, test and run commands and a dev URL.
  Start from the default: plain HTML/CSS/JavaScript, no build step (plan.md, Still to decide 1). Say
  how the UI gets tested and how the dev URL gets into the API's `CORS_ORIGINS` (Mateo's .env).
- **Files:** none.
- **Tests:** none.
- **Tentative:** the stack stays the default until Mateo decides.
- **Done when:** Mateo approves or changes it and the lead has recorded it in decisions.md.

## D3. Approve the thumbnail contract: DONE, don't file
Mateo approved specs/context/thumbnail-contract.md on 2026-12-25, and it is in decisions.md. No
issue is needed. The epic lists this task as done.

## D4. ui: draft docs/STYLE_GUIDE.md from the references  (`ui`, `type:task`, P1), after D1
- **What:** turn Mateo's references into the style guide: colours for light and dark, type, spacing,
  the show card, the clip card, the pop-up, and the loading, empty and error states. No visuals in
  frontend/.
- **Files:** Shared: docs/STYLE_GUIDE.md (list it in the PR; reviewer adds `needs-all`).
- **Tests:** none.
- **Done when:** Mateo approves the guide and the lead records it in decisions.md.

## D5. ui: set the dev URL and theme key in tooling/shoot.py  (`ui`, `type:task`, P1), after D2
- **What:** replace `<DEV_URL>` and `<THEME_STORAGE_KEY>` in tooling/shoot.py with the approved
  stack's values. The lead adds the frontend commands to AGENTS.md in its own docs PR.
- **Files:** tooling/shoot.py, the two placeholders only (lane `ui`, decisions.md 2026-12-25).
- **Tests:** none possible yet: frontend/ doesn't exist in Phase 0, so the first real run of
  shoot.py is in Phase 1 (Mateo installs Playwright by hand, see specs/now.md).
- **Done when:** both values are set to what decisions.md records for the stack.

## Not in Phase 0
The `POST /shows` admin check is Phase 1, task 1 (P1, `backend`) in specs/context/roadmap.md. It is
filed with the Phase 1 issues, not with these.
