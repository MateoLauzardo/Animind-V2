# Style guide

How the Animind site looks and behaves. Read it before changing anything visible in frontend/.

Source: Mateo's answers in #1 and specs/decisions.md. He asked for a dark theme with the layout and
feel of https://animeclips.online/clips/. Never copy that site's code, logo, text or images, and never
download anything from it.

Mateo approved this guide on 2026-12-26 (#3): a white accent, "Animind" as plain text, the device's own
font, and the rest as written here.

**Tentative** marks a detail an agent picked and Mateo didn't ask for himself. Build it as written; he can
still change it.

## What the reference shows
From nine screenshots Mateo took on 2026-12-26. They stay on his PC as references only, and nothing in
them goes into the site.
- A near-black page. Panels are only slightly lighter, with thin, quiet borders.
- A slim header that stays at the top while scrolling: name on the left, links in the middle.
- A centred "collection" heading, with one centred row of small round controls under it: search,
  filter (which opens a dark menu), then A to Z and Z to A. The chosen control is filled white.
- Wide image tiles almost touching each other, across the full width of the window. Each image is
  darkened, with the show title in white in the middle.
- Colour comes almost only from the artwork.

**Left out on purpose:** the news bar, events, perks, blog and newsletter (not wanted, or not asked
for), grain over the whole page (it would also cover the video; panels have a fine one), the large banner image (we have
Mateo's own hero video instead), and their pixel lettering.
**Not in the screenshots:** a hovered tile, the clip menu, the clip pop-up and the 768px layout. Those
sections follow Mateo's written answer and stay Tentative.
**One difference:** the reference tiles on the clips page are about 3:1. Mateo chose 16:9 for ours.

## Principles
1. **The artwork is the colour.** The page stays dark and quiet, so thumbnails stand out.
2. **White is the accent.** A white fill marks the main action or what is chosen, never decoration.
3. **Always say where a click goes.** The message above the grid says that most shows open on Mega.
4. **Movement is slow and quiet.** Most of it answers the visitor: hover, focus, open, close and scroll. Four
   things move on their own (Mateo, 2026-12-26): the hero video, the background, the parts that rise when a
   page opens, and the counters, which count up once. All of it stops with reduced motion.
5. **No neon and no colour of our own** (Mateo, 2026-12-26). Black, white and grey only, also on hover.
   The logos of the video editors are grey too.

## Colours
Dark only: no light mode and no theme switch. The page sets `color-scheme: dark`, so scrollbars and
form controls are dark too. Mateo chose the white accent, the black page and the darker panels; the exact
values are Tentative. Use the
variable, never the hex value, outside the file that defines them.

| Variable | Value | Use |
|---|---|---|
| `--bg` | `#000000` | page |
| `--surface` | `#08080A` | the folder drawing on the anime search page |
| `--raised` | `#17171A` | menus, placeholders |
| `--line` | `#222226` | dividers and clip card edges (decoration only) |
| `--control` | `#7A808D` | borders of inputs and buttons |
| `--control-line` | `#3A3A40` | edge of the small round controls (decoration only) |
| `--text` | `#F2F3F5` | main text |
| `--muted` | `#A9AFBA` | details such as size and duration |
| `--accent` | `#F2F3F5` | fill of the main button and of the chosen filter and sort chips |
| `--accent-hover` | `#D3D6DC` | main button on hover |
| `--on-accent` | `#0A0A0B` | text on the accent |
| `--danger` | `#FF8A80` | error icon and heading |
| `--focus` | `#7CC4FF` | keyboard focus ring |

**Panels** (Mateo, 2026-12-26: "this gradient look", then darker with less grain): the header, cards, buttons
and boxes go from dark grey at the top to almost black, with a very fine grain and a thin light edge on top.
The video editors, the open FAQ answer and the footer are the darkest. The main button and the chosen chip go
from white to light grey. The values are the `--panel` and `--white-panel` variables. Never on an image.

**Contrast** (calculated with the WCAG formula). The lowest result for each colour is on the lightest panel,
`#1A1A1D`: text 15.6, muted 7.9, danger 7.6, focus 9.3, control 4.4. Text on the accent is 17.8, 13.6 on hover
and 11.9 at the darkest end of the white gradient. `--control-line` is only 1.5, so it never marks something
alone: the text or icon in the control does. Text needs at least 4.5; borders and focus rings need at
least 3. A new colour pair needs the same check.

The accent is the same white as `--text`, so it only works as a fill, never as coloured text. In the
header, the current page is `--text` with `aria-current="page"`, and the other links are `--muted`.

Never show meaning by colour alone: a chosen filter also has a check mark, and an error also has words.

## Type
The device's own font (Mateo, #3). Nothing is downloaded.
`system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`

The small round controls use `--control-font`, also only fonts that are on the device. No blocky or pixel
letters anywhere (Mateo, 2026-12-26).

| Use | Size / line height | Weight |
|---|---|---|
| Page heading | 32 / 40px (26 / 32px under 600px wide) | 700 |
| Section and pop-up heading | 20 / 28px | 600 |
| Show card title | 20 / 28px | 600 |
| Clip card title | 16 / 22px | 600 |
| Body, buttons, inputs | 16 / 24px | 400, buttons 600 |
| Details | 14 / 20px | 400 |

- The new parts of the home page and the Packs page have larger headings than this table (Tentative; the sizes
  are in `components.css`).
- Set sizes in `rem`, so the browser's text size setting works.
- Numbers that line up (duration, size) use `font-variant-numeric: tabular-nums`.
- Headings and buttons use sentence case, not capitals.

## Spacing and shape (Tentative)
- Steps: 4, 8, 12, 16, 24, 32 and 48px. Nothing in between.
- Page: at most 1280px wide, centred. Side margin 32px, or 24px under 600px wide. The show grid is in
  this column too, with empty space on both sides (Mateo, 2026-12-26, #47). It never touches the edges
  of the window.
- The header and the hero video are not in the column: they use the full width of the window (Mateo's
  choice from screenshots, #47).
- Corners: 4px on show cards, 8px on buttons and inputs, 10px on clip cards, panels and the pop-up, 14px on
  the footer, 16px on the image box and the result of the anime search. Round only on the search, filter and
  sort controls and on the main button of the anime search page (22px).
- Shadows only on things that float: the menu and the pop-up.
- Anything clickable is at least 44px high. The filter and sort chips look 32px high (Mateo's
  example, 2026-12-26), but the area that takes the click is 44px.

## Page structure
**Header**, on every page: the name "Animind" as plain text on the left (Mateo, #3), then
links in the middle: "Shows" (the home page), "Anime search" and "Packs" (Mateo, 2026-12-26).
No login, perks, events or blog. The header is slim and stays at the top while scrolling,
as in the reference. It is a panel with a `--line` edge below. It is never see-through, so images don't show through it.
Set `scroll-padding-top` to its height, so it never covers the item with keyboard focus.

**Home page**, top to bottom:
1. The hero video.
2. Heading "Collection" and the number of shows displayed, centred.
3. One centred row with the search box, the filter, the sort control and, once it is built (#53), the
   "Surprise me" button.
4. The show grid.
5. "Popular clips" (#72, Tentative): the 10 most downloaded clips, as clip cards with the name of their show.
   Without clips, or without an answer from the API, this part isn't there.
6. "Take the clips into your editor": the logos of eight video editors.
7. Three counters.
8. "What is Animind".
9. "Frequently asked questions".

Mateo asked for parts 6 to 9 on 2026-12-26; their order is Tentative. See "More on the home page". There is no
"Most popular" row of shows: Mateo tried it and had it removed.

**Footer**, on every page (Mateo, 2026-12-26): see "Footer".

**Show page**, top to bottom: a "Shows" link back, the show title, the number of clips, then the clip
grid in the order the API gives.

## Hero video
Mateo's own video, `frontend/media/hero.mp4` (20 seconds, 16:9). Only on the home page. It moves on its own
(rule 4).
- **Never cropped:** the whole picture shows (`object-fit: contain`), at most 60% of the window height, on
  black. Its captions sit near the edges, so cropping would cut them off.
- Muted, looping, plays by itself, and plays inside the page on phones (`playsinline`).
- **No pause button** and nothing else on top of the video (Mateo, 2026-12-26). Known gap: WCAG 2.2.2 asks for
  a way to stop movement that lasts longer than 5 seconds. Only the reduced motion setting stops it (#75).
- **Screen readers** hear one short name for the video, "Animind intro video, no sound" (Tentative).
- **Poster:** one frame of the video with the "AniMind" name. It shows until the video plays, and stays
  if the video can't load or play, or the browser blocks autoplay. No error message.
- **With `prefers-reduced-motion: reduce`:** only the poster shows and the video isn't downloaded.
- The space is reserved from the start, so the page doesn't jump. The show grid never waits for the video.

## Search, filter and sort
- They work on the shows already loaded, as the visitor types. There is no submit button.
- **Look** (Mateo's example, 2026-12-26): small, round and centred. The search is a round button with an icon
  that grows into a box when it has the focus or text. The chosen chip is white.
- **Search box:** a visible label or icon plus an accessible name, "Search shows". It ignores capitals
  and spaces at the ends. A clear button appears when it has text.
- **Filter:** one group of chips where one is chosen: "All" (the default), "Watch here", "Opens on Mega".
  A show that is "Coming soon" is only under "All".
- **Sort:** two chips where one is chosen, "A to Z" (the default) and "Z to A". Z to A is in the
  reference, but Mateo asked only for A to Z, so it is Tentative.
- **"Surprise me"** (Mateo, 2026-12-26, #53): a normal button that opens a random show from the ones
  displayed (Tentative), like a click on its tile. Its accessible name says it can open a new tab.
- The number of shows updates with the results and is announced to screen readers
  (`aria-live="polite"`).
- Under 600px wide, the search box takes a full row and the filter and sort go below it.

## Grid
`grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr))`, used for both shows and
clips. Show cards are 4px apart, so the images read as one wall. Clip cards are 24px apart, or 16px
under 600px wide, because they have text below the image. A page never scrolls sideways.
For shows the smallest tile is 220px instead of 240px (Tentative), so the column still fits 3 tiles per
row at 768px, and 5 at 1440px and wider.

**Scroll window** (Mateo, 2026-12-26, #56): the show grid sits in a window about two and a half rows high,
at most 70% of the browser window, and scrolls inside it (Tentative sizes). The rows at the edges are cut off,
without a fade or a visible scrollbar. At its end the page scrolls on. With few results it shrinks to
fit. It can take keyboard focus, and a focused tile always scrolls fully into view.

## Show card
- The image fills the card and isn't darkened. Mateo's images already have the show's title drawn on
  them, so the card adds no visible title of its own (Mateo, 2026-12-26).
- The show's name is hidden text in the card, for screen readers. Search, filter and sort use the title
  from the data, so they never depend on the drawn one.
- A Mega show has no label on its tile (Mateo, 2026-12-26, #50). A stored show keeps one in the bottom
  left corner, "Watch here" (Tentative), in `--text` on its own small backing of black at 60%. That gives a contrast of at least 5.1 on any image, even a white one. Don't
  make the backing lighter. Nothing else on the image is darkened.
- **No image, or it fails to load:** the placeholder, with the title visible and centred (20px, at most 2
  lines), so a card is never without a name.
- The hidden text of a Mega show also says that it opens on Mega in a new tab.
- **Thumbnail shape: 16:9** (Mateo, #3). Any other shape is cropped to fit: the image fills the box from
  its centre (`object-fit: cover`). The file itself is never changed.
- Images load lazily. The box keeps its shape before the image arrives, so nothing jumps.
- The whole card is one link. A stored show opens its show page. A Mega show opens its Mega folder in a
  new tab with `rel="noopener noreferrer"`.
- **Coming soon** (Mateo's shows without a link, 2026-12-26): the same tile with the label "Coming soon", like
  "Watch here". It isn't a link and doesn't take the keyboard focus.
- **One Piece is always there.** Without it in the API, its tile opens Mateo's Mega folder. The local test show
  `compose-test` is never displayed.
- **The others dim** (#51): while one tile has the pointer or the keyboard focus, the other tiles go to about
  60% opacity (Tentative).
- **Hover and focus** (Mateo, 2026-12-26: a small zoom, no neon and no leaning): the image grows to 1.06
  inside its box in 400ms. This replaces the tilt and the glow of #51. On hover the card also gets
  a 1px `--text` edge with a 1px `--bg` line inside it, so it can be seen on a bright image too.
- **Focus ring:** drawn inside the card (`outline-offset: -2px`), because the 4px gap would hide it behind
  the next card. It is 2px of `--focus` with a 2px `--bg` line inside it (Tentative), because `--focus`
  alone is too faint on a bright image that isn't darkened.
- The edge and the ring are outlines, not borders, so nothing moves when they appear.

**Mega message**, above the grid whenever Mega shows are displayed: "Most shows open
their Mega folder in a new tab. Mega limits free downloads." Wording is Tentative.

## Clip card
- A 16:9 thumbnail with the duration in a corner, then the title (at most 2 lines), then size and
  download count, such as "399 MiB · 12 downloads".
- `duration_seconds` can be null: then leave the duration out. Never show "0:00" or "unknown".
- Clicking the card opens the pop-up.
- **Hover and focus** (Tentative): the card gets lighter, the image grows to 1.06 inside its box in 400ms
  and a play icon appears on it.
- The duration and the play icon sit on black at 60% or darker, in `--text`, so they can be read on any
  image.
- **Menu button** (three dots, accessible name "Options for" and the clip title), always visible, with
  "Quick preview" (opens the pop-up) and "Download".
- The menu opens on click, closes on Escape or a click outside, and gives focus back to its button. The
  arrow keys move between items.
- Hovering never plays a video or asks the API for a link.

## Thumbnail placeholder
Used when `thumbnail_url` is null or missing, or the image fails to load. A plain `--raised` box in the
same shape. No stock picture and no broken-image icon.
- **Show card:** the title, centred, and the label on a stored show. This is the only time the card shows its own title.
- **Clip card:** the first letter of the title in `--muted`, because the title is below the image.

## Pop-up
- A `<dialog>` opened with `showModal()`. At most 960px wide, 24px from the edges, or the full screen
  under 600px wide. The page behind is dimmed with black at 70% and doesn't scroll.
- From top to bottom: the title and a Close button, the 16:9 player (`<video controls>`), then size,
  duration and the main button, "Download".
- It asks for a fresh preview link every time it opens. Tentative: the video doesn't start by itself.
- Closes with the Close button, Escape or a click outside. Closing stops the video and gives focus back
  to the card that opened it. Focus stays inside while it is open.
- **Previous and Next** (Mateo, 2026-12-26): go through the show's clips in grid order. The left and right
  arrow keys do the same, except when the focus is on the video player.
- **Download:** one click asks for one download link. The button reads "Getting link…" and can't be
  clicked again until the answer arrives.

## Buttons and inputs
- **Main button:** the white gradient of `--accent` with `--on-accent` text. At most one on screen per task.
- **Second button:** the `--panel` gradient, a `--control` border and `--text`.
- **Input:** a very dark background with a `--control` border.
- **Focus:** a 2px `--focus` outline, 2px away from the item, using `:focus-visible`. Never remove it
  without a replacement. Show cards draw it inside (see Show card).
- **Disabled:** still readable, with the reason or progress in its text.
- Icons are simple inline SVG drawn for this project, one line style, 20px. No icon library, no emoji.

## Movement (Tentative)
- Hover and menus: 150ms. Pop-up: 200ms, fading in and growing from 0.97 to full size.
- Easing: `cubic-bezier(0.2, 0, 0, 1)`. Animate only `opacity`, `transform` and colours.
- **Page opens** (Mateo, 2026-12-26, #78): the show tiles in view fade in and rise about 24px, once, with a
  short stagger, all within about 600ms (Tentative). Tiles further down do the same the first time
  the visitor scrolls to them (Mateo, #91). Each tile does it once: not again after a search, a filter
  or a sort. With reduced motion they are simply there.
- **Search, filter and sort** (Mateo, 2026-12-26, #52): tiles that stay slide to their new place and new
  ones fade in, 200ms. The results, the count and clicks never wait for it.
- **Other parts of a page** (Mateo, 2026-12-26) fade in and rise 32px in 600ms the first time the visitor
  scrolls to them. A part with the keyboard focus is visible at once. The parts of the anime search page and
  the Packs page do it each time the page opens.
- **Background** (Mateo, 2026-12-26), behind every page: slow white dust and a few soft shapes near the sides,
  white and grey. The shapes move away from the mouse, and a click makes them spin. They aren't on the anime
  search page, and are never in front of text or images.
- With `prefers-reduced-motion: reduce`, nothing grows, slides or counts, the background stands still, and
  the hero video doesn't start. Changes happen at once.

## Loading, empty and error states
Every view that asks the API for something has all three. Wording is Tentative.

**Loading:** grey card shapes in the real grid, so the page doesn't jump. They don't shimmer. In the
pop-up, the player box says "Loading preview…".

| Where | Case | Message | Action |
|---|---|---|---|
| Home | no shows at all | "No shows yet." | none |
| Home | nothing matches | "No shows match your search." | "Clear search and filter" |
| Home | can't load the stored shows, Mega shows displayed | "We couldn't load all the shows." | "Try again" |
| Show page | no clips | "This show has no clips yet." | "Back to shows" |
| Show page | 404 | "We couldn't find that show." | "Back to shows" |
| Show page | can't load | "We couldn't load the clips." | "Try again" |
| Pop-up | clip not found (404) | "This clip is no longer available." | "Close" |
| Pop-up | no link | "We couldn't get this video." | "Try again" |
| Pop-up | won't play, or the link expired | "The video stopped working." | "Try again" (asks for a fresh link) |
| Download | no link | "We couldn't start the download." | "Try again" |

- An error appears where the content would have been, not in a browser alert. The rest of the page
  keeps working.
- Never show raw API text, a status code or HTML from an error page.
- Errors use `role="alert"`.

## Writing
- Short, plain sentences. Say what happened and what to do next.
- A button says what it does, and keeps the same name everywhere: "Download", never "Get it".
- Sizes use MiB, rounded: "399 MiB". Durations read "23:40" or "1:02:05". Counts: "1 download",
  "12 downloads".

## Check before a PR
- 1440px and 768px screenshots, and a look at 375px. No sideways scrolling, cut-off or overlapping text.
- The whole page works with the keyboard alone, with focus always visible.
- Every state above that the change touches has been opened in a real browser.
- Thumbnails have empty alt text (`alt=""`), because the title is always there as text, hidden on show
  cards and visible below clip cards. A screen reader would otherwise say it twice.

## Anime search page (Tentative)
- Its own route, with "Anime search" in the header. The same centred column as the show page. Its parts fade
  in when it opens (Mateo, 2026-12-26).
- From top to bottom: the heading "Anime search", one line on what it does, the image box, the notice, the
  "Search" button, then the result.
- **Image box** (Mateo, 2026-12-26: calm, white and grey, no neon): a large panel with a folder that opens
  on hover, and the button "Choose an image". An image can also be pasted, or dropped anywhere on the page. The
  chosen image is shown inside it, whole, with the button "Choose another". A white line scans it during a search.
- **Notice, always above the button:** "Your image is sent to trace.moe, which guesses the anime. It is not
  sent to us." Nothing is sent before the visitor presses "Search".
- **Result:** the title as a heading, then the episode if there is one, the time such as "12:34", and how
  sure it is, such as "96% sure", with a bar that says the same. Under 90% it says "This is probably not the right anime."
- **Messages:** "No match found.", "We couldn't read that image.", "That image is too large.", "You've used
  today's free searches. Try again tomorrow.", "The search is busy. Try again in a moment." and "We
  couldn't reach the search."
- No pictures or videos from trace.moe.

## More on the home page (Mateo, 2026-12-26)
Built after Mateo's own example pictures, which are references only.
- **Video editors:** a very dark panel with eight editors, each with its logo and name. The logos are drawn by
  hand as SVG.
- **Counters:** "50+ Anime", "1,000+ Anime clips" and "10,000+ Minutes of footage". Mateo's numbers, not
  counted by the site. Screen readers only hear the end number.
- **What is Animind:** short words next to a wall of Mateo's own show images that fades into the page, then
  three short parts. It stays inside the column.
- **FAQ:** a list of questions in groups. One is always open, next to the list, or below its question on a
  phone. Each answer has three show images and three short parts. The images aren't the ones in the wall.
- Only Mateo's own images, never pictures from the web (AGENTS.md, Non-negotiable 5).
- An answer in the FAQ has to be true today. If the site changes, the answer changes with it.

## Packs page (Mateo, 2026-12-26)
- "Packs" in the header. One panel per pack: a picture or a folder icon, the title, one line on what is in it,
  the kind of files, and "Download".
- A small pack is a zip on the site. A large one opens Mateo's Google Drive folder in a new tab, and the panel
  says so. A pack with neither says "Coming soon".
- Mateo says the After Effects presets are community presets that are free to share.

## Footer (Mateo, 2026-12-26)
- A very dark panel at the bottom of every page: the name in plain white, the links, thanks to trace.moe, and
  "Find a show", which opens the home page with that search. Only things that exist are in it.
