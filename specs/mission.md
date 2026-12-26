# Mission

Animind: a public site where visitors browse anime shows, click a clip, watch a preview in a pop-up
player and download it. Some shows are stored on AWS; other shows are not stored by us and just link
out to Mega. The backend also grows: thumbnails first, then search, popular clips and upload rate
limiting.

Source of truth: `specs/context/plan.md`.

## Problem
The current website (https://mateolauzardo.github.io/index.html) is a static GitHub Pages site: a
coming-soon notice, an autoplay YouTube embed, a grid of anime posters that each link to a Mega
folder, a "who we are" block, counters, an FAQ and a footer "UI and Web Design by Mateo". It has no
theme handling. Visitors can't preview or download a clip on the site itself, and it doesn't use the
Animind API. It is being replaced.

## Users
- **Visitors** browse shows, preview clips and download them. No account.
- **Mateo** is the admin: he approves, registers and deletes clips through the API, not on the
  public site. He also deploys and provides all assets and links.

## What success looks like
- A visitor can go from the shows list to a show, open a clip, watch it and download it.
- Shows and clips have thumbnails.
- Mega shows sit next to stored shows, and it is clear which ones open on Mega.
- Loading, empty and error states are handled everywhere, on desktop and at 768px, in light and dark
  mode.
- The site contains no secret, and the backend tests all pass with none skipped.
