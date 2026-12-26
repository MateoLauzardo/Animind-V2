# Thumbnail contract (APPROVED)

Approved by Mateo on 2026-12-25 and recorded in specs/decisions.md. Drafted by Mateo's lead agent
(roadmap Phase 0, task 3), based on specs/context/plan.md and the code as of 719c9f0. Built in
Phase 3, in this order: db, backend, ui, then the script. Items still marked Tentative are small
choices the lead made and Mateo can change.

There are two kinds of image:
- **Show thumbnail:** one image Mateo picks, shown on the shows list. Only for shows stored on AWS
  (One Piece). Mega shows are not part of this contract: Mateo changed that on 2026-12-26, and their
  images are in `frontend/images/`, named in the frontend data file (decisions.md).
- **Clip thumbnail:** only for clips stored on AWS. It is one random frame from the video, made on
  Mateo's PC (section 6). The server has no ffmpeg and never makes frames.

## 1. Database (lane `db`)
- Shows: nothing to add. `shows.thumbnail_key` already exists.
- Clips: a new nullable column `clips.thumbnail_key TEXT`, in `db/migration_add_clip_thumbnail.sql`
  and in `db/schema.sql`. It only adds a column, so the old code keeps working during a deploy.
- Undo, in a comment in the migration: `ALTER TABLE clips DROP COLUMN IF EXISTS thumbnail_key;`
  Run it only while every value is still null (Non-negotiable 9).

## 2. `thumbnail_url` on the lists (lane `backend`)
- `GET /shows`: every show gets `thumbnail_url`, built from the existing `shows.thumbnail_key`.
- `GET /shows/<slug>/clips`: every clip gets `thumbnail_url`, built from `clips.thumbnail_key`.
- Value: a temporary link from `FileStorage.url(key)` (1 hour, like the preview link) when the key is
  set, otherwise `null`. An empty key counts as no key.
- `thumbnail_key` stays in the responses as it is today. The site reads only `thumbnail_url`.
- Caching: the lists are cached for 60 seconds and each link lasts 1 hour, so a cached link is still
  valid. Each new link has a different address, so browsers download the image again after each
  refresh. Accepted for now.

## 3. Admin routes (lane `backend`)
Both need `X-Admin-Key`. They work like `POST /admin/clips/register`: the image is uploaded to the
bucket first, then the route is told its key. The site never calls them.

| Route | Body | Success | Key pattern |
|---|---|---|---|
| `PUT /admin/shows/<slug>/thumbnail` | `{"storage_key": "thumbnails/shows/one-piece.jpg"}` | 200, the show with `thumbnail_url` | `thumbnails/shows/<slug>.<ext>` |
| `PUT /admin/clips/<id>/thumbnail` | `{"storage_key": "thumbnails/clips/12.jpg"}` | 200, the clip with `thumbnail_url` | `thumbnails/clips/<id>.<ext>` |

The route checks these in order, using only error types that exist in app/errors.py:
1. Admin key: `UnauthorizedError` (401).
2. Slug or id: `InvalidSlugError` (400). The show or clip doesn't exist: `ShowNotFoundError` or
   `ClipNotFoundError` (404). The clip route works for pending clips too.
3. `storage_key`: the existing `validate_storage_key` (400), then the image type check (section 4).
4. The file must be in storage: `StoredFileNotFoundError` (404).
5. Save the key, then clear the cached lists: `shows:` for a show, `clips:` for a clip.

The key patterns are how Mateo and the script name files. Tentative: the API doesn't reject a key
that breaks the pattern, the same way `register` accepts any valid key.

Setting a new key replaces the old one, and the old file stays in the bucket. Setting a thumbnail
back to none is not part of this contract.

## 4. Allowed image types
`.jpg`, `.jpeg`, `.png` and `.webp`, checked by file extension in any letter case, the same way
`validate_video` checks `.mp4`. A new `validate_image_key` in app/validation.py raises
`InvalidFileError` (400). The API never reads or resizes an image.

## 5. Deleting a clip
`DELETE /clips/<id>` also deletes the clip's thumbnail file, if there is one, after the row is gone,
the same way it deletes the video today. Show thumbnails are never deleted by the API: there is no
route that deletes a show.

## 6. Frame-grab script (Phase 3, last task)
A script in tooling/ that **Mateo runs on his own PC**. Lane `backend`, Tentative (decisions.md,
2026-12-26). Agents may write it and test it with fakes, but never run it against the real bucket or
API.
1. Input: a clip id and the local video file. Tentative: also the API base URL and the bucket name,
   as arguments.
2. Pick a random time between 10% and 90% of the video's length (from ffprobe).
3. Grab one frame with ffmpeg as a jpg about 640px wide.
4. Upload it as `thumbnails/clips/<id>.jpg`.
5. Call `PUT /admin/clips/<id>/thumbnail` with the admin key.

Rules:
- The admin key is never stored in the repo. Tentative: the script reads it from the
  `ADMIN_API_KEY` environment variable (the name the API uses in app/config.py), or asks for it
  without showing it as it is typed.
- Tentative: upload with boto3 (already in requirements.txt), using Mateo's own AWS credentials on
  his PC. Nothing in the repo holds a credential.
- Tentative: the HTTP call uses Python's standard library, so there is no new dependency.
- Needs ffmpeg and ffprobe on Mateo's PC (specs/now.md, "Machine setup"). It is never added to the
  image.

## 7. UI (lane `ui`)
- Shows list: show the AWS show's thumbnail, or a plain placeholder when `thumbnail_url` is null, missing
  or the image fails to load.
- Show page: the same for each clip thumbnail.

## 8. Real-example tests (Phase 3)
One Piece (show `one-piece`, clips 1-15). Use fakes first, then the local stack:
- clip 12 with a thumbnail key returns a `thumbnail_url` string, and a clip without one returns `null`;
- show `one-piece` with a thumbnail key returns a `thumbnail_url` string;
- `GET /shows/one-piece/clips?limit=100` still lists all 15;
- deleting a clip with a thumbnail deletes both files;
- a bad type (`.gif`), a missing file, a missing admin key and an unknown clip each give the error in
  section 3;
- the script, with fake ffprobe, ffmpeg, upload and API: for a 100-second video, the chosen time is
  between 10 and 90 seconds, and it uploads `thumbnails/clips/12.jpg` and then calls the clip route
  once.

## Needs from Mateo
- No new IAM permission for the API: the task role can already get, put and delete objects in the
  clips bucket.
- Apply the migration to the local `animind` database and to RDS before deploying the new API.
- Install ffmpeg on his PC, run the script for each clip, and pick and upload the image for One Piece.
