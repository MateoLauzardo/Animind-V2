# Decisions

Newest first. Who decided, and why. Change a decision by adding a line, never by editing history.
Anything decided in chat is written here (or in an issue) the same day.

- 2026-12-26, Mateo (#77): **the domain is animindclips.com**, bought at Cloudflare. DNS stays at Cloudflare with the
  proxy off, so the API still sees each visitor's own address. The site goes on CloudFront with a private S3
  bucket, and the API is `https://api.animindclips.com` on the load balancer, with one ACM certificate.
- 2026-12-26, Mateo (#101): `config.js` uses the live API on the public site, in a normal PR. Every other host gets
  the local API (the lead's default, Tentative).
- 2026-12-26, Mateo, in the first UI batch (PR #99, which has the exact words). The style guide follows these:
  - **Look:** a black page, darker panels with a gradient and little grain, white and grey only, no neon and no
    blocky letters. A small zoom on hover instead of the tilt and glow from #51.
  - **More things move on their own:** the background, parts of a page that fade in, and the counters. Replaces "the only
    two things that move on their own" (#78). Reduced motion still stops all of it.
  - **No pause button on the hero video.** Replaces the button from #35.
  - **New on the home page:** video editors, three counters with Mateo's numbers (50+ anime, 1,000+ clips,
    10,000+ minutes), "What is Animind" and an FAQ. The "Most popular" row was tried and removed.
  - **A Packs page:** a zip of 22 After Effects presets, which Mateo says are free to share, and Mateo's public
    Google Drive folders for light leaks and for overlays and textures. A footer on every page.
  - **17 more shows** from Mateo's old site, with their images; 7 have no link yet (mega-shows.md).
- 2026-12-26, lead: Mateo also asked for anime pictures from the web for the FAQ. Not done, because of
  Non-negotiable 5. The FAQ uses Mateo's own show images.
- 2026-12-26, Mateo: **UI fast lane: yes.** Visual changes that Mateo asks ui-coder for directly go on one branch,
  `mateo-ui/live`, and are reviewed and merged per batch. The rules are in AGENTS.md, "UI fast lane"; the
  undo and the risks are in inbox.md. Mateo merges batches with "Create a merge commit", never squash.
- 2026-12-26, Mateo (#91): **tiles further down rise too: yes**, once each, the first time the visitor scrolls to
  them, and not with reduced motion. This is movement that answers the visitor, so the two things that
  move on their own stay the same.
- 2026-12-26, Mateo: **no phases, just do the work.** The rule "issues come from the current phase only" is
  gone. All remaining work is filed at once, in one ordered list with "blocked by" (roadmap.md). Every
  other rule stays. Phase names in older notes are only names, and there are no new checkpoint tags.
- 2026-12-26, Mateo (#78): **the show tiles rise into place when the page opens**, once, with a short
  stagger, and not with reduced motion. This and the hero video are the only two things that move on
  their own. Replaces the rise on scrolling from #51 (#91 brings that back for the tiles further down).
- 2026-12-26, lead, Tentative (#69): **popular clips.** `GET /clips/popular?limit=&offset=`, public: approved
  clips, most downloads first, then the lowest id. The fields of the clip list plus `show_slug` and
  `show_title`. Cached for 60 seconds under the `clips:` prefix.
- 2026-12-26, lead, Tentative (#70): **clip search.** `GET /clips/search?q=&limit=&offset=`, public: approved
  clips whose title contains the text, in any letter case. `q` is 1 to 100 characters, otherwise 400.
  Same fields as popular clips. Not cached.
- 2026-12-26, lead, Tentative (#71): **upload limit.** 10 uploads per hour for each address, 429 above it, as
  settings; 0 turns it off. A counter in Redis that fails open. An admin isn't limited. The address is
  the last one in `X-Forwarded-For`. If CloudFront goes in front of the load balancer, that becomes
  CloudFront's address and visitors would share one limit, so the API must change first (#77).
- 2026-12-26, Mateo (#56): **the show grid scrolls inside a cut-off window**, like the collection section on
  Mateo's old site (mateolauzardo.github.io), instead of all shows being laid out. That site is a
  reference for this feature only. More interaction too: the other tiles dim on hover, and the grid
  rises when the visitor scrolls down to it (both #51, the lead's picks, Tentative; the rise is replaced
  by #78). The images keep their size: Mateo said to leave them as they are.
- 2026-12-26, Mateo: **more interactive features**, each its own small issue, with the motion off for
  reduced motion: livelier tiles that tilt and glow (#51), smooth search, filter and sort (#52), a
  "Surprise me" button (#53), and Previous and Next in the pop-up (Phase 2). Favourites are skipped for
  now.
- 2026-12-26, Mateo (#50): **no "Opens on Mega" label on the tiles.** The filter keeps its "Opens on Mega" choice,
  screen readers still hear it, and the message above the grid says it instead. "Watch here" stays on One
  Piece's tile (Tentative). Replaces the label part of the decision on #41.
- 2026-12-26, Mateo (#47): **the show grid sits in a centred column** and doesn't touch the edges of the
  window: at most about 1280px wide, with at least 24px on each side on small screens. The thin gaps and
  the tile style stay. Replaces the full-width grid from the animeclips reference. Mateo chose look B
  from screenshots: only the grid is in the column; the header and the hero video stay full width.
- 2026-12-26, Mateo's lead, for Phase 2 (Tentative): the three-dots menu is its own issue after the
  pop-up; the download count on a card changes only when the page is loaded again; "Try again" after a
  slow download answer may count twice.
- 2026-12-26, Mateo (#41): **show images are used as they are.** The tile shows the image with its drawn
  title: no visible title of our own, and no darkening except behind the small label. The show's name
  stays as hidden text for search and screen readers. Replaces the 60% black layer on show images from
  the approved style preview (#23). code-geass.jpg and steins-gate.jpg have misspelled drawn titles; they
  stay, and Mateo replaces them later. The lead applies the same to One Piece, whose image also has its
  title drawn on it, once it has one in Phase 3 (Tentative).
- 2026-12-26, Mateo: **ui-coder uses the `frontend-design` skill** when building or restyling visible
  pages. docs/STYLE_GUIDE.md always wins: dark only, white accent, 16:9 images, no logo or fonts unless
  Mateo provides them. The home page (#19), show page (#20) and style preview (#23) were built without the
  skill, from Mateo's references and the style guide; the hero video (#35) is the first to use it.
- 2026-12-26, Mateo: no new use of the Playwright or figma plugins unless Mateo asks. The lead reads this
  as leaving tooling/shoot.py and the browser checks with the Playwright package in .venv as they are.
- 2026-12-26, Mateo: branch protection on main stays off for now. It is to be turned on before the site
  goes public (now.md). Agents still never push to main.
- 2026-12-26, Mateo (#23): **style preview approved** as it is, including the show images under 60% black
  and the card sizes (5 across at 1440px, 3 at 768px).
- 2026-12-26, Mateo: **hero video at the top of the home page**, from his own file (Animind_Website.mp4, 5.5
  MB, 20 seconds), used as it is, with no compression. That includes its "animind.com" ending and the
  image search scene, which Phase 5 delivers. The whole video shows, never cropped, at most 60% of the
  window height, on black. Muted, looping, autoplay, with a pause button, a poster, a fallback and no
  autoplay with reduced motion. It is the one exception to "nothing moves on its own"
  (docs/STYLE_GUIDE.md).
- 2026-12-26, Mateo: the hero video is its own Phase 1 issue, filed when #19 is merged. Mateo then copies
  the file to `frontend/media/hero.mp4`. ui-coder makes the poster from it with the ffmpeg on Mateo's PC;
  this covers only that one image.
- 2026-12-26, Mateo: **Mega titles and links supplied**, in specs/context/mega-shows.md. The links may be
  public and committed. Agents never open them or download from them. Mateo supplies a 16:9 image for
  each show later, and about 12 more shows will come. Number 11 is "Cyberpunk: Edgerunners".
- 2026-12-26, Mateo: One Piece stays an AWS show. Its Mega link is only an extra "more on Mega" link.
  Tentative (lead): that link is on the One Piece show page, and One Piece has one card in the grid.
- 2026-12-26, Mateo: ui-coder builds a one-page visual style preview right after #15 (#23), so Mateo can
  see the whole look at once.
- 2026-12-26, Mateo: db/migration_add_status.sql stays as it is, without an undo comment.
- 2026-12-26, Mateo: **docs/STYLE_GUIDE.md is approved.** Mateo merged PR #9 after the lead said that
  merging it confirms the look. Visuals can be built from it.
- 2026-12-26, Mateo: **Mega shows have their images from the first Mega-shows issue**, never titles
  only. The frontend data file holds each show's title, Mega link and image, and the image files are in
  `frontend/images/`. Mateo supplies the data and the images first; agents download nothing. The show
  thumbnail route in the backend is only for AWS shows (One Piece). Phase 3 keeps only the clip
  frame-grab and the backend thumbnails for AWS shows. Replaces the part of the thumbnail contract
  that gave Mega shows a backend thumbnail.
- 2026-12-26, Mateo: **Mega shows live only in the frontend data file**, with no database rows. Only AWS
  shows (One Piece) come from the API. Search and sort run in the browser over both lists together.
  Replaces the earlier decision of the same day that made each Mega show a row in `shows`.
- 2026-12-26, Mateo: show images in `frontend/images/` are about 800px wide and under 150 KB each.
- 2026-12-26, Mateo (#3): **style guide.** "White accent, as in animeclips. Keep the rest as ui-coder
  wrote it." The accent is white, not amber. The rest of the guide in PR #9 stays as written, with
  "Animind" as plain text and the visitor's system font.
- 2026-12-26, Mateo (#3): the site blocked ui-coder's browser (403), so Mateo took nine animeclips
  screenshots by hand. They stay on his PC as design references only and never go into the repo or the
  site. The lead updated the style guide notes from them, for ui-coder to merge into #9.
- 2026-12-26, Mateo (#3): **one-time exception, for this task only.** ui-coder may open
  https://animeclips.online/clips/ with Playwright and take reference screenshots at 1440px and 768px:
  the header, the tile grid, a hovered tile and, if it works without logging in, the clip pop-up.
  Public pages only, no login, no clicking Download, no scraping text or assets. They are saved in
  `D:\design-refs\animeclips`, outside the repo, and never copied into the site. ui-coder then updates
  the style guide notes. If the site blocks the browser, ui-coder stops and Mateo takes them.
  Non-negotiable 5 is otherwise unchanged.
- 2026-12-26, Mateo (#3): show images are wide, 16:9, like animeclips. Any image that isn't 16:9 is
  cropped to fit.
- 2026-12-26, Mateo: **questions go through the lead.** Agents never ask Mateo to comment on a GitHub
  issue or PR. They send the lead one short question with a default. The lead asks Mateo in chat, one
  at a time, then posts the answer on the issue and records it here. That counts as the answer on the
  issue. Issues stay as the record.
- 2026-12-26, Mateo (#2): **frontend stack approved:** plain HTML, CSS and JavaScript, no framework, no
  build step. Dev URL `http://localhost:3000`. API address in `frontend/js/config.js`. Tests with
  `node --test`. There is no theme toggle and no localStorage theme key. This settles plan.md "Still
  to decide" 1.
- 2026-12-26, Mateo (#2): the frontend CI job (`node --test`) moves from Phase 5 to Phase 1.
- 2026-12-26, Mateo (#2): the anime search page (trace.moe) is its own route, built in Phase 5.
- 2026-12-26, Mateo (#2): Mateo makes the hosts-file fix for local video links himself.
- 2026-12-26, Mateo: the site is **dark only**. No light mode, no theme switch and no light-mode
  screenshots. AGENTS.md, owners/mateo.md, the PR template, mission.md and the roadmap are updated.
  tooling/shoot.py takes one dark set and loses its theme key (#4). Replaces the theme key part of
  the 2026-12-25 tooling/ decision.
- 2026-12-26, Mateo: the Mega shows (Phase 4) are built right after Phase 1. The phases keep their
  numbers, so older notes stay right. The order is 0, 1, 4, 2, 3, 5.
- 2026-12-26, Mateo: the show grid has one filter: "Watch here" (stored by us) or "Opens on Mega".
- 2026-12-26, Mateo (#1): **look.** Dark theme, like https://animeclips.online/clips/. Layout and feel
  only: header, "collection" heading, tile grid, sort and search bar, clip menu with Download, quick
  preview. Never copy their code, logo, text or images. Interactive: hover effects, a smooth pop-up,
  filter and sort. This settles plan.md "Still to decide" 2, except whether there is a light mode too
  (inbox.md).
- 2026-12-26, Mateo (#1): **structure.** The home page is the show grid, with thumbnails. A Mega show
  opens its Mega folder page in a new tab. One Piece (stored on AWS) opens its own page with the
  episode list, a pop-up player and a Download button.
- 2026-12-26, Mateo (#1): **features.** Show search and A-Z sort. Not wanted: login, perks, events, blog.
- 2026-12-26, Mateo (#1): **anime search page.** A visitor uploads a screenshot and the site shows the
  guessed anime, episode and timestamp. The browser calls the public trace.moe API directly, with no
  backend work.
- 2026-12-26, Mateo (#1): **shows.** Start with the same 38 shows and Mega links as the old site. Mateo
  provides the data (title, thumbnail image, Mega link). Agents never scrape or download any of it.

- 2026-12-26, Mateo: the `POST /shows` admin check goes in Phase 1 as task 1, the first backend issue
  (P1, label `backend`). The route then needs `X-Admin-Key`. The existing tests are updated to send
  the key, in Mateo's style. Needs from Mateo: redeploy, and creating shows needs the header from
  then on. Phase 1 lanes are now backend and ui.

- 2026-12-26, Mateo: the frame-grab script in tooling/ is in the `backend` lane, Tentative. This
  covers only that script in tooling/; shoot.py stays `ui`. AGENTS.md Lanes and owners/mateo.md updated.
- 2026-12-26, Mateo: each Mega show is a row in `shows`, so it can have a show thumbnail. Its Mega
  link lives in the frontend data file, matched by slug.
- 2026-12-26, Mateo: design references and the frontend stack are answered by Mateo after GO,
  through the Phase 0 issues (D1, D2). Visuals have no default until then.
- 2026-12-26, Mateo: the `POST /shows` admin check stays a P1 item. Until it is built, the site
  never calls that route.
- 2026-12-26, Mateo: the Mega link list comes from Mateo in Phase 4.
- 2026-12-26, Mateo: hosting and HTTPS are Phase 5 (CloudFront or a domain). Nothing to do now;
  development stays local.

- 2026-12-25, Mateo: **thumbnail contract approved** (specs/context/thumbnail-contract.md). Show
  thumbnail: one image Mateo picks, shown on the shows list, from the existing `shows.thumbnail_key`,
  set with `PUT /admin/shows/<slug>/thumbnail`, key `thumbnails/shows/<slug>.<ext>`. Mega shows have
  only this. Clip thumbnail: only for clips stored on AWS, a random frame from the video: nullable
  `clips.thumbnail_key` (with an undo note), `thumbnail_url` on the clip lists (a temporary link or
  null), `PUT /admin/clips/<id>/thumbnail` (same style as register, admin key, existing error types,
  clears the cached lists), key `thumbnails/clips/<id>.<ext>`, and the file is deleted with the clip.
  A clip without a thumbnail shows a plain placeholder. Accepted defaults: PUT; `.jpg`, `.jpeg`,
  `.png` and `.webp`; replacing an image keeps the old file.
- 2026-12-25, Mateo: the server never makes frames (no ffmpeg). This settles plan.md "Still to
  decide" 5: a tooling/ script that Mateo runs on his PC picks a random time between 10% and 90% of
  the video, grabs one ffmpeg frame as a jpg about 640px wide, uploads it and calls the clip route
  with the admin key. Agents may write it but never run it. The admin key is never stored in the
  repo. It is a new Phase 3 task; Phase 3 order: db, backend, ui, then the script.
- 2026-12-25, Mateo: tooling/ is in the `ui` lane, limited to the dev URL and theme key placeholders
  in tooling/shoot.py. The Phase 0 roadmap wording now matches this.
- 2026-12-25, Mateo: Playwright is not added to requirements-dev.txt. Mateo installs it by hand on
  this machine.
- 2026-12-25, Mateo: plan.md's error list includes 409 (`POST /shows` with an existing slug).
- 2026-12-25, Mateo: Mega shows only link to their Mega folder page: a link or button per show, from a
  data file. Nothing from Mega plays or is listed on our site. Replaces the earlier Phase 4 plan.
- 2026-12-25, Mateo: the show page for AWS shows requests `?limit=100`. No backend change now. Raising
  the maximum page size is a Tentative P2 backend item, only if a show passes 100 clips.
- 2026-12-25, Mateo: the crew is lead, ui-coder, backend-coder, db-coder and reviewer. The lead keeps
  specs/inbox.md. One checkpoint tag at the end of each phase.
- 2026-12-25, Mateo: tests use the shared animind_test database, one full run at a time.
- 2026-12-25, Mateo: planning only until he writes GO in specs/now.md.
