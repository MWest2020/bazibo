"""One language's Google Play store listing, from store/, through the Play Developer API in one edit:
the texts (title, short and full description, as tools/store-to-fastlane.mjs reads them from
store/listing-<lang>.md), the phone, 7" and 10" tablet screenshots and, when store/ has one for the
language, its feature graphic. Nothing else: no other language's listing or images, no track or
release, no price, no app details (checked before the commit: the edit's other listings, their
images and the tracks must be exactly as they were when it was opened).

--text-only changes the texts and nothing else: no image is deleted or uploaded, and the check
before the commit covers every language's images too. --lang takes a comma-separated list
(`--lang nl,en`), one edit for all of them, only with --text-only.

Without --commit the edit is validated and then deleted (a dry run). With --commit it is validated
and committed, with changesInReviewBehavior=ERROR_IF_IN_REVIEW: when a release or a listing change is
in review, Play refuses the commit (Play's default would cancel that review and resubmit). Check first
that nothing is in review anyway (docs/release.md); never commit over a version in review without Mark.

Run (the service account key stays in ~/.config/bubbels/ and is never printed):

  uv run --with google-auth --with requests python -I tools/play_listing.py --lang de [--commit]
  uv run --with google-auth --with requests python -I tools/play_listing.py --lang nl,en --text-only [--commit]
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

from google.auth.transport.requests import AuthorizedSession
from google.oauth2 import service_account

ROOT = Path(__file__).resolve().parent.parent
PACKAGE = "work.westerweel.bazibo"
KEY = Path.home() / ".config" / "bubbels" / "play-service-account.json"
API = f"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACKAGE}"
UPLOAD = f"https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACKAGE}"
# store/screenshots/<lang>/<folder> -> Play's image type
SETS = {
    "play-phone-1080x1920": "phoneScreenshots",
    "play-tablet-7-1080x1920": "sevenInchScreenshots",
    "play-tablet-10-1440x2560": "tenInchScreenshots",
}
IMAGE_TYPES = [*SETS.values(), "featureGraphic", "icon"]
# edits.commit: fail when something is in review instead of cancelling and resubmitting it
COMMIT_PARAMS = {"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"}


def fields(lang):
    """The listing's store fields and Play's language code, read by store-to-fastlane.mjs."""
    js = (
        "import { listing, check, LOCALES } from './tools/store-to-fastlane.mjs';"
        f"if (!LOCALES[{json.dumps(lang)}]) {{ console.error('--lang: one of ' + Object.keys(LOCALES).join(', ')); process.exit(2); }}"
        f"const f = listing({json.dumps(lang)});"
        f"console.log(JSON.stringify({{ f, problems: check(f, {json.dumps(lang)}), loc: LOCALES[{json.dumps(lang)}] }}));"
    )
    run = subprocess.run(["node", "--input-type=module", "-e", js], cwd=ROOT, capture_output=True, text=True)
    if run.returncode:
        sys.exit(run.stderr.strip())
    out = json.loads(run.stdout)
    if out["problems"]:
        sys.exit("over the store's limits: " + "; ".join(out["problems"]))
    return out["f"], out["loc"]


def idempotent(s):
    """GET, PUT and DELETE are tried up to three times with a long timeout: the API sometimes takes
    minutes to answer a listing update, or answers 408 (an upload is a POST and is not repeated)."""
    import requests

    def wrap(fn):
        def call(*args, **kw):
            for attempt in range(3):
                try:
                    r = fn(*args, timeout=300, **kw)
                    if r.status_code not in (408, 500, 502, 503, 504) or attempt == 2:
                        return r
                except requests.exceptions.Timeout:
                    if attempt == 2:
                        raise
                print("  (no answer in time, again)")
        return call

    s.get, s.put, s.delete = wrap(s.get), wrap(s.put), wrap(s.delete)
    return s


def ok(r):
    if r.status_code >= 300:
        sys.exit(f"{r.request.method} {r.url.split('?')[0].replace(API, '').replace(UPLOAD, '')}: {r.status_code} {r.text[:500]}")
    return r.json() if r.content else {}


def snapshot(s, edit, skip, images_too=False):
    """Every listing, its images (by hash) and the tracks, except the languages in `skip` (with
    `images_too`, their images are in it after all: only their texts may change)."""
    snap = {"tracks": ok(s.get(f"{API}/edits/{edit}/tracks")).get("tracks", []), "listings": {}}
    for l in ok(s.get(f"{API}/edits/{edit}/listings")).get("listings", []):
        lang = l["language"]
        if lang in skip and not images_too:
            continue
        imgs = {t: sorted(i["sha256"] for i in ok(s.get(f"{API}/edits/{edit}/listings/{lang}/{t}")).get("images", [])) for t in IMAGE_TYPES}
        # a language in `skip` keeps every field but the three texts in it (a promo video, say)
        texts = ("title", "shortDescription", "fullDescription")
        kept = {k: v for k, v in l.items() if k not in texts} if lang in skip else l
        snap["listings"][lang] = {"listing": kept, "images": imgs}
    return snap


def main():
    at = sys.argv.index("--lang") + 1 if "--lang" in sys.argv else len(sys.argv)
    if at >= len(sys.argv):
        sys.exit(__doc__)
    langs = [l for l in sys.argv[at].split(",") if l]
    commit = "--commit" in sys.argv
    text_only = "--text-only" in sys.argv
    if len(langs) != 1 and not text_only:
        sys.exit("more than one --lang only with --text-only")
    todo = []  # (Play's language code, the texts, the images to upload)
    for lang in langs:
        f, loc = fields(lang)
        play = loc["play"]
        uploads = {}
        if not text_only:
            shots = ROOT / "store" / "screenshots" / loc.get("shots", lang)  # en-us: the English screenshots
            uploads = {t: sorted((shots / folder).glob("*.png")) for folder, t in SETS.items()}
            for t, files in uploads.items():
                if len(files) != 8:
                    sys.exit(f"{lang} {t}: {len(files)} screenshots, want 8")
            art = loc.get("feature", lang)
            feature = ROOT / "store" / ("feature-graphic-1024x500.png" if art == "nl" else f"feature-graphic-{art}-1024x500.png")
            if feature.is_file():
                uploads["featureGraphic"] = [feature]
        todo.append((play, f, uploads))
    plays = {play for play, _, _ in todo}

    creds = service_account.Credentials.from_service_account_file(str(KEY), scopes=["https://www.googleapis.com/auth/androidpublisher"])
    s = idempotent(AuthorizedSession(creds))
    edit = ok(s.post(f"{API}/edits", timeout=300))["id"]
    print("edit", edit)
    done = False
    try:
        before = snapshot(s, edit, plays, text_only)
        if text_only:
            # a language Play does not have yet needs its images in the same edit (else it shows another language's)
            new = sorted(play for play in plays if play not in before["listings"])
            if new:
                sys.exit(f"{', '.join(new)}: not on Play yet; the first push needs its images (leave out --text-only)")
        for play, f, uploads in todo:
            ok(s.put(f"{API}/edits/{edit}/listings/{play}", json={
                "language": play, "title": f["name"], "shortDescription": f["short"], "fullDescription": f["full"]}))
            print(f"{play}: title, short and full description ({len(f['full'])} characters)")
            for t, files in uploads.items():
                ok(s.delete(f"{API}/edits/{edit}/listings/{play}/{t}"))
                for path in files:
                    data = path.read_bytes()
                    got = ok(s.post(f"{UPLOAD}/edits/{edit}/listings/{play}/{t}", params={"uploadType": "media"},
                                    data=data, headers={"Content-Type": "image/png"}, timeout=300))
                    if got["image"]["sha256"] != hashlib.sha256(data).hexdigest():
                        sys.exit(f"{path.name}: Play has another image than we sent")
                print(f"{play} {t}: {len(files)}")
        if snapshot(s, edit, plays, text_only) != before:
            sys.exit("another listing, its images or a track changed in this edit: not committed")
        ok(s.post(f"{API}/edits/{edit}:validate", timeout=300))
        print("validated")
        if commit:
            # never CANCEL_IN_REVIEW_AND_SUBMIT (Play's default): with a release or listing change in
            # review the commit fails instead of pulling it out of review (nines#142, 12 Dec 2026)
            ok(s.post(f"{API}/edits/{edit}:commit", params=COMMIT_PARAMS, timeout=300))
            done = True
            print("committed", edit)
    finally:
        if not done:
            try:
                r = s.delete(f"{API}/edits/{edit}")
                print("edit deleted (nothing committed)" if r.status_code < 300 else
                      f"edit {edit} not deleted ({r.status_code}): check in Play Console whether it was committed")
            except Exception as e:  # never hide the error that brought us here
                print(f"edit {edit} not deleted ({type(e).__name__}): check in Play Console whether it was committed")


if __name__ == "__main__":
    main()
