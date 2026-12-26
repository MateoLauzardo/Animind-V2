"""Makes the thumbnail of one clip: takes a random frame from the video and gives it to the clip.

ONLY MATEO RUNS THIS. It writes to the real bucket and calls the real API.

Before the first time:
    1. The API with the thumbnail routes must be deployed (issue #76, steps 1 and 2).
    2. Install ffmpeg. ffprobe comes with it. Check with: ffmpeg -version
    3. Install the Python packages: pip install -r requirements.txt
    4. Sign in to AWS on this PC, with an account that can write to the bucket.

Usage (from the repo root, once for each clip):
    python tooling/grab_frame.py <clip id> <video file> --api <API address> --bucket <bucket name>
    e.g. python tooling/grab_frame.py 12 "D:/videos/episode-25.mp4" --api http://localhost:5000 --bucket my-bucket

The admin key: the script asks for it and doesn't show what you type. If the environment variable
ADMIN_API_KEY is set, it uses that instead. The key is never printed or saved.

What it does, in this order. It stops at the first problem and says what went wrong:
    1. ffprobe reads how long the video is.
    2. ffmpeg takes one frame at a random time between 10% and 90% of the video, 640px wide.
    3. The frame is uploaded as thumbnails/clips/<clip id>.jpg. An older one is replaced.
    4. The API is told to use it.
Don't like the frame? Run it again, it picks another one. The site can show the old one for a minute.
"""

import argparse
import getpass
import http.client
import json
import math
import os
import random
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

import boto3
from boto3.exceptions import Boto3Error
from botocore.exceptions import BotoCoreError, ClientError


# how wide the image is in pixels, the height follows from the video
IMAGE_WIDTH = 640


##SECTION - any problem that stops the script, the message is shown to Mateo
class GrabError(Exception):
    pass



# runs ffprobe or ffmpeg and returns what it printed
def run_tool(command):

    try:
        result = subprocess.run(command, capture_output=True, encoding="utf-8", errors="replace")
    except FileNotFoundError:
        raise GrabError(f"{command[0]} was not found. Install ffmpeg and open a new terminal.")

    if result.returncode != 0:
        raise GrabError(f"{command[0]} failed: {result.stderr.strip()}")

    return result.stdout



# how long the video is, in seconds
def get_duration(video, run):

    text = run([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        str(video),
    ])

    # ffprobe says "N/A" when it doesn't know
    try:
        duration = float(text)
    except ValueError:
        raise GrabError(f"couldn't read how long the video is: {video}")

    if not math.isfinite(duration) or duration <= 0:
        raise GrabError(f"couldn't read how long the video is: {video}")

    return duration



# a random time between 10% and 90% of the video, so it's never the first or last few seconds
def pick_time(duration):
    return random.uniform(duration * 0.1, duration * 0.9)



# saves one frame of the video as a jpg
def grab_frame(video, seconds, image, run):

    run([
        "ffmpeg", "-v", "error", "-y",
        "-ss", f"{seconds:.3f}",
        "-i", str(video),
        "-frames:v", "1",
        # -2 = work out the height, and keep it an even number
        "-vf", f"scale={IMAGE_WIDTH}:-2",
        str(image),
    ])

    # ffmpeg can say everything went well without making an image
    if not image.exists() or image.stat().st_size == 0:
        raise GrabError(f"ffmpeg made no image at {seconds:.1f} seconds. Try again.")



# uploads the image with the AWS sign-in of this PC, nothing about it is stored in the repo
def upload_image(bucket, image, key, client=None):

    try:
        if client is None:
            client = boto3.client("s3")

        # ContentType tells the browser that it's an image
        client.upload_file(str(image), bucket, key, ExtraArgs={"ContentType": "image/jpeg"})

    except (Boto3Error, BotoCoreError, ClientError) as error:
        raise GrabError(f"the upload failed, nothing was changed on the site: {error}")



# tells the API which image the clip has now
def call_api(api, clip_id, key, admin_key):

    # used in every message below, because the image is already in the bucket by now
    uploaded = "The image is uploaded, but the clip doesn't use it yet"

    try:
        request = urllib.request.Request(
            f"{api.rstrip('/')}/admin/clips/{clip_id}/thumbnail",
            data=json.dumps({"storage_key": key}).encode(),
            headers={"Content-Type": "application/json", "X-Admin-Key": admin_key},
            method="PUT",
        )

        with urllib.request.urlopen(request, timeout=30) as response:
            response.read()

    # the API answered, but it said no
    except urllib.error.HTTPError as error:
        raise GrabError(f"{uploaded}. The API said no: {error.code} {read_api_error(error)}")

    # no answer at all
    except (OSError, http.client.HTTPException) as error:
        raise GrabError(f"{uploaded}. The API didn't answer: {error}")

    # Python refuses a key with strange characters, and its message contains the key.
    # "from None" and our own message keep the key off the screen
    except ValueError:
        raise GrabError(f"{uploaded}. The API address or the admin key has a character that isn't allowed.") from None



# the reason the API gave. A crash gives an HTML page instead of JSON, then the code alone has to do
def read_api_error(error):

    try:
        return json.loads(error.read())["error"]
    except (ValueError, KeyError, TypeError):
        return ""



# ask is what shows the hidden prompt
def get_admin_key(ask):

    admin_key = os.getenv("ADMIN_API_KEY") or ask("Admin key (not shown while you type): ")
    admin_key = admin_key.strip()

    if not admin_key:
        raise GrabError("no admin key given.")

    return admin_key



##SECTION - all the steps in order, every step raises GrabError if it fails, so the next one never runs
# run, upload and call are given from outside, so the tests can use fakes
def make_thumbnail(clip_id, video, api, bucket, admin_key, run, upload, call):

    seconds = pick_time(get_duration(video, run))

    key = f"thumbnails/clips/{clip_id}.jpg"

    # the folder and the image in it are deleted at the end, also after an error
    with tempfile.TemporaryDirectory() as folder:
        image = Path(folder) / f"{clip_id}.jpg"
        grab_frame(video, seconds, image, run)
        upload(bucket, image, key)

    call(api, clip_id, key, admin_key)

    return seconds



def read_arguments(arguments):

    parser = argparse.ArgumentParser(description="Makes the thumbnail of one clip. Only Mateo runs this.")
    parser.add_argument("clip_id", type=int, help="the id of the clip, for example 12")
    parser.add_argument("video", type=Path, help="the video file of that clip on this PC")
    parser.add_argument("--api", required=True, help="the address of the API, for example http://localhost:5000")
    parser.add_argument("--bucket", required=True, help="the name of the bucket with the clips")
    options = parser.parse_args(arguments)

    # check everything we can BEFORE doing any work
    if options.clip_id < 1:
        raise GrabError("the clip id must be 1 or more.")

    if not options.video.is_file():
        raise GrabError(f"there is no video file at {options.video}")

    if not options.api.startswith(("http://", "https://")):
        raise GrabError("the API address must start with http:// or https://")

    return options



def main(arguments, run=run_tool, upload=upload_image, call=call_api, ask=getpass.getpass):

    try:
        options = read_arguments(arguments)
        admin_key = get_admin_key(ask)
        seconds = make_thumbnail(options.clip_id, options.video, options.api, options.bucket,
                                 admin_key, run, upload, call)
    except GrabError as error:
        sys.exit(f"STOPPED: {error}")

    print(f"Done: clip {options.clip_id} has a new thumbnail, taken at {seconds:.1f} seconds.")



if __name__ == "__main__":
    main(sys.argv[1:])
