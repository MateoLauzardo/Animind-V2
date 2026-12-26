import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest
from boto3.exceptions import S3UploadFailedError
from botocore.exceptions import NoCredentialsError

from tooling.grab_frame import (
    GrabError,
    call_api,
    get_admin_key,
    get_duration,
    main,
    pick_time,
    run_tool,
    upload_image,
)


# nothing here runs ffmpeg, touches a real bucket or calls the real API

KEY = "test-admin-key"


##SECTION - fake ffprobe, ffmpeg, upload and API. They write down what happened, in order
class Fakes:

    def __init__(self, duration="100.0\n", image=b"jpg-bytes"):
        self.duration = duration
        self.image = image
        self.steps = []
        self.commands = {}
        self.uploads = []
        self.calls = []

    # the last part of an ffmpeg command is the file it should make
    def run(self, command):
        self.steps.append(command[0])
        self.commands[command[0]] = command

        if command[0] == "ffprobe":
            return self.duration

        if self.image is not None:
            Path(command[-1]).write_bytes(self.image)
        return ""

    def upload(self, bucket, image, key):
        self.steps.append("upload")
        self.uploads.append((bucket, key, image.read_bytes()))

    def call(self, api, clip_id, key, admin_key):
        self.steps.append("api")
        self.calls.append((api, clip_id, key, admin_key))


##SECTION - the key comes from the environment here, the tests for the prompt remove it again
@pytest.fixture(autouse=True)
def admin_key(monkeypatch):
    monkeypatch.setenv("ADMIN_API_KEY", KEY)


# a file that exists is enough, the fake ffmpeg never reads it
@pytest.fixture
def video(tmp_path):
    path = tmp_path / "episode 25.mp4"
    path.write_bytes(b"video-bytes")
    return path


# this must never be called when the key is in the environment
def no_prompt(question):
    raise AssertionError("asked for the key")


# runs the whole script for clip 12 with the fakes
def run_script(fakes, video, clip_id="12", api="http://api.test"):
    main([clip_id, str(video), "--api", api, "--bucket", "test-bucket"],
         run=fakes.run, upload=fakes.upload, call=fakes.call, ask=no_prompt)



#! WHOLE SCRIPT TEST (with fakes)

##SECTION - the real example: clip 12 and a video of 100 seconds
def test_clip_12_gets_a_thumbnail(video, capsys):
    fakes = Fakes()

    run_script(fakes, video)

    assert fakes.steps == ["ffprobe", "ffmpeg", "upload", "api"]
    assert fakes.uploads == [("test-bucket", "thumbnails/clips/12.jpg", b"jpg-bytes")]
    assert fakes.calls == [("http://api.test", 12, "thumbnails/clips/12.jpg", KEY)]

    # -ss is the chosen time, and the image is 640px wide
    command = fakes.commands["ffmpeg"]
    seconds = float(command[command.index("-ss") + 1])
    assert 10 <= seconds <= 90
    assert "scale=640:-2" in command
    assert str(video) in command
    assert str(video) in fakes.commands["ffprobe"]

    assert "clip 12 has a new thumbnail" in capsys.readouterr().out


##SECTION - the temporary image is deleted, also when the upload fails
def test_temporary_image_is_deleted(video):
    works = Fakes()
    run_script(works, video)

    fails = Fakes()

    def broken_upload(bucket, image, key):
        raise GrabError("the upload failed")

    fails.upload = broken_upload
    with pytest.raises(SystemExit):
        run_script(fails, video)

    assert not Path(works.commands["ffmpeg"][-1]).exists()
    assert not Path(fails.commands["ffmpeg"][-1]).exists()


##SECTION - a failed upload: the API is not called
def test_failed_upload_calls_nothing(video):
    fakes = Fakes()

    def broken_upload(bucket, image, key):
        raise GrabError("the upload failed")

    fakes.upload = broken_upload

    with pytest.raises(SystemExit) as stopped:
        run_script(fakes, video)

    assert str(stopped.value) == "STOPPED: the upload failed"
    assert fakes.calls == []


##SECTION - ffmpeg missing or failing: nothing is uploaded and the API is not called
def test_ffmpeg_problem_stops_everything(video):

    for broken_tool in ["ffprobe", "ffmpeg"]:
        fakes = Fakes()
        working_run = fakes.run

        def broken_run(command):
            if command[0] == broken_tool:
                raise GrabError(f"{broken_tool} was not found")
            return working_run(command)

        fakes.run = broken_run

        with pytest.raises(SystemExit) as stopped:
            run_script(fakes, video)

        assert f"{broken_tool} was not found" in str(stopped.value)
        assert fakes.uploads == []
        assert fakes.calls == []


##SECTION - ffmpeg says it's fine but made no image, or an empty one: also stop
def test_no_image_stops_everything(video):

    for image in [None, b""]:
        fakes = Fakes(image=image)

        with pytest.raises(SystemExit) as stopped:
            run_script(fakes, video)

        assert "made no image" in str(stopped.value)
        assert fakes.uploads == []
        assert fakes.calls == []


##SECTION - wrong input is found before any work is done
def test_wrong_input_stops_before_any_work(video, tmp_path):
    fakes = Fakes()

    with pytest.raises(SystemExit):
        run_script(fakes, tmp_path / "missing.mp4")

    with pytest.raises(SystemExit):
        run_script(fakes, video, clip_id="0")

    with pytest.raises(SystemExit):
        run_script(fakes, video, clip_id="twelve")

    with pytest.raises(SystemExit):
        run_script(fakes, video, api="api.test")

    assert fakes.steps == []



#! TIME TEST

##SECTION - for a 100-second video the time is always between 10 and 90 seconds, and not always the same
def test_pick_time_between_10_and_90_percent():
    times = set()

    for turn in range(1000):
        seconds = pick_time(100)
        assert 10 <= seconds <= 90
        times.add(seconds)

    assert len(times) > 1


##SECTION - a length that makes no sense raises
def test_bad_duration_raises():

    bad_answers = ["N/A\n", "", "0", "-5", "nan", "inf"]

    for answer in bad_answers:
        with pytest.raises(GrabError):
            get_duration("a.mp4", Fakes(duration=answer).run)



#! RUN TOOL TEST (Python itself plays the part of ffmpeg)

##SECTION - returns what the program printed
def test_run_tool_returns_output():

    assert run_tool([sys.executable, "-c", "print('100.0')"]).strip() == "100.0"


##SECTION - a program that isn't installed gives a clear message
def test_run_tool_missing_program():

    with pytest.raises(GrabError) as error:
        run_tool(["ffmpeg-that-is-not-installed"])

    assert "Install ffmpeg" in str(error.value)


##SECTION - a program that fails shows its own error
def test_run_tool_failing_program():

    with pytest.raises(GrabError) as error:
        run_tool([sys.executable, "-c", "import sys; sys.exit('bad video')"])

    assert "bad video" in str(error.value)



#! UPLOAD TEST (with a fake S3 client)

class FakeS3Client:

    def __init__(self, error=None):
        self.error = error
        self.uploads = []

    def upload_file(self, path, bucket, key, ExtraArgs=None):
        if self.error is not None:
            raise self.error
        self.uploads.append((path, bucket, key, ExtraArgs))


##SECTION - the file goes to the right place, marked as an image
def test_upload_image():
    client = FakeS3Client()

    upload_image("test-bucket", Path("12.jpg"), "thumbnails/clips/12.jpg", client)

    assert client.uploads == [
        ("12.jpg", "test-bucket", "thumbnails/clips/12.jpg", {"ContentType": "image/jpeg"})
    ]


##SECTION - not signed in to AWS, or AWS refuses: our own error
def test_upload_problem_raises():

    for problem in [NoCredentialsError(), S3UploadFailedError("Access Denied")]:
        with pytest.raises(GrabError) as error:
            upload_image("test-bucket", Path("12.jpg"), "thumbnails/clips/12.jpg", FakeS3Client(problem))

        assert "the upload failed" in str(error.value)



#! CALL API TEST (a small fake API on this computer)

##SECTION - starts a fake API that remembers every request, and answers with "status" and "body"
@pytest.fixture
def fake_api():
    api = {"status": 200, "body": b"{}", "requests": []}

    class Handler(BaseHTTPRequestHandler):

        def do_PUT(self):
            data = self.rfile.read(int(self.headers["Content-Length"]))
            api["requests"].append((self.path, self.headers["X-Admin-Key"], json.loads(data)))
            self.send_response(api["status"])
            self.end_headers()
            self.wfile.write(api["body"])

        # keeps the test output clean
        def log_message(self, *args):
            pass

    # port 0 = any free port
    server = HTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, kwargs={"poll_interval": 0.01}).start()
    api["address"] = f"http://127.0.0.1:{server.server_port}"

    yield api

    server.shutdown()
    server.server_close()


##SECTION - exactly one request, with the right address, admin key and body
def test_call_api_sends_one_request(fake_api):

    # a slash at the end of the address doesn't matter
    call_api(fake_api["address"] + "/", 12, "thumbnails/clips/12.jpg", KEY)

    assert fake_api["requests"] == [
        ("/admin/clips/12/thumbnail", KEY, {"storage_key": "thumbnails/clips/12.jpg"})
    ]


##SECTION - the API says no: the message has its reason, and never the admin key
def test_call_api_says_no(fake_api):
    fake_api["status"] = 404
    fake_api["body"] = b'{"error": "clip not found: 12"}'

    with pytest.raises(GrabError) as error:
        call_api(fake_api["address"], 12, "thumbnails/clips/12.jpg", KEY)

    assert "404 clip not found: 12" in str(error.value)
    assert KEY not in str(error.value)
    assert len(fake_api["requests"]) == 1


##SECTION - a crash gives an HTML page instead of JSON, that still gives a clear message
def test_call_api_html_error(fake_api):
    fake_api["status"] = 500
    fake_api["body"] = b"<h1>Internal Server Error</h1>"

    with pytest.raises(GrabError) as error:
        call_api(fake_api["address"], 12, "thumbnails/clips/12.jpg", KEY)

    assert "500" in str(error.value)


##SECTION - nobody answers (nothing listens on port 1)
def test_call_api_no_answer():

    with pytest.raises(GrabError) as error:
        call_api("http://127.0.0.1:1", 12, "thumbnails/clips/12.jpg", KEY)

    assert "didn't answer" in str(error.value)


##SECTION - Python's own message about a bad key contains the key, ours must not
def test_bad_admin_key_is_not_shown(fake_api):

    for bad_key in ["secret\nkey", "secret-\u65e5\u672c"]:
        with pytest.raises(GrabError) as error:
            call_api(fake_api["address"], 12, "thumbnails/clips/12.jpg", bad_key)

        assert "secret" not in str(error.value)

        # Python prints the first error too, unless it is hidden
        assert error.value.__suppress_context__ == True

    assert fake_api["requests"] == []



#! ADMIN KEY TEST

##SECTION - the environment variable is used first, and then nothing is asked
def test_admin_key_from_environment():

    assert get_admin_key(no_prompt) == KEY


##SECTION - not set: ask for it. Spaces around it are removed
def test_admin_key_from_prompt(monkeypatch):
    monkeypatch.delenv("ADMIN_API_KEY")

    def ask(question):
        return " typed-key "

    assert get_admin_key(ask) == "typed-key"


##SECTION - nothing typed raises
def test_no_admin_key_raises(monkeypatch):
    monkeypatch.delenv("ADMIN_API_KEY")

    def ask(question):
        return ""

    with pytest.raises(GrabError):
        get_admin_key(ask)


##SECTION - the script never prints the key, when it works and when the API says no
def test_admin_key_is_never_printed(video, capsys, fake_api):
    fakes = Fakes()
    fakes.call = call_api

    run_script(fakes, video, api=fake_api["address"])

    fake_api["status"] = 401
    with pytest.raises(SystemExit) as stopped:
        run_script(fakes, video, api=fake_api["address"])

    printed = capsys.readouterr()
    assert KEY not in printed.out + printed.err + str(stopped.value)
