#!/usr/bin/env python3
"""Check a partner APK before it goes anywhere (docs/how-to/partner-apk.md).

    python3 -I tools/check-partner-apk.py --apk <apk> --web <web dir of the commit> --version-code <n>
        [--partner-name <name>] [--partner-marker <16 hex>] [--expect-cert <SHA-256>] [--min-version-code <n>] [--debug]

Fails (exit 1, one line per problem) unless:
  - the package is work.westerweel.bazibo.partner, the label "Bazibo", the version code the one asked
    for (and above --min-version-code: Android only updates in place to a higher code), minSdk as the
    app's (24), not debuggable (unless --debug);
  - the permissions are only the app's own (internet for the WebView, camera for the transfer QR code,
    microphone for Papegaai), never Google Play Billing or anything of Google's;
  - no class of Google Play Billing, Google Play services, Firebase or cordova-plugin-purchase is in
    the dex files, and nothing in the manifest or config.xml names them;
  - the web bundle is the commit's web/ byte for byte, except js/partner-build.js, which turns the
    full version on (with --partner-name's name and --partner-marker's build id); besides it only Capacitor's cordova.js and
    cordova_plugins.js, and no cordova plugin at all;
  - the signature verifies (v2 or later) with one signer whose certificate SHA-256 is --expect-cert.
Uses the Android SDK's build-tools (aapt, apksigner, dexdump) from $ANDROID_HOME.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# the website-only files of web/ (tools/site-only.mjs, the one list): stripped from every app by the npm
# hook capacitor:copy:after, so the APK must not carry them
SITE_ONLY = re.findall(r"'([^']+)'", re.search(r"SITE_ONLY = Object\.freeze\(\[([\s\S]*?)\]\)", (ROOT / "tools" / "site-only.mjs").read_text()).group(1))


def site_only(rel):
    return any(rel.startswith(p) if p.endswith("/") else rel == p for p in SITE_ONLY)


# Voorlezen's own voice (tools/site-only.mjs ON_DEMAND, web/voorlezen/): stripped from the apps too until the flag
# 'voorlezen' is true in the build's own release.js (tools/strip-site-only.mjs)
ON_DEMAND = re.findall(r"'([^']+)'", re.search(r"ON_DEMAND = Object\.freeze\(\[([\s\S]*?)\]\)", (ROOT / "tools" / "site-only.mjs").read_text()).group(1))


def on_demand(rel):
    return any(rel.startswith(p) for p in ON_DEMAND)


def voice_in_apps(web):
    return re.search(r"^\s*voorlezen: true,", (web / "js" / "release.js").read_text(), re.M) is not None

PACKAGE = "work.westerweel.bazibo.partner"
MIN_SDK = "24"
PERMISSIONS = {
    "android.permission.INTERNET",  # the WebView loads the bundled pages through https://localhost
    "android.permission.CAMERA",  # Voortgang overzetten: reading a progress QR code
    "android.permission.RECORD_AUDIO",  # Papegaai, only while recording
    "android.permission.MODIFY_AUDIO_SETTINGS",  # Papegaai (Capacitor wants both)
    f"{PACKAGE}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION",  # androidx.core's own, never granted to others
}
# class name prefixes that must not be in the APK (dex descriptors)
FORBIDDEN_CLASSES = (
    "Lcom/android/billingclient/",
    "Lcom/android/vending/",
    "Lcom/google/android/gms/",
    "Lcom/google/firebase/",
    "Lcom/google/android/play/",
    "Lcc/fovea/",
)
FORBIDDEN_WORDS = ("com.android.vending", "billingclient", "com.google.android.gms", "firebase", "InAppBillingPlugin", "cc.fovea")
EXTRA_WEB = {"cordova.js", "cordova_plugins.js"}  # what cap sync adds to the web bundle


def tool(name):
    home = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or ""
    bt = Path(home, "build-tools")
    # the build's own build-tools (36.0.0, docs/release.md) first: the output formats differ between versions
    if (bt / "36.0.0" / name).exists():
        return str(bt / "36.0.0" / name)
    versions = sorted((p for p in bt.glob("*") if (p / name).exists()), key=lambda p: [int(x) if x.isdigit() else 0 for x in p.name.split(".")])
    if not versions:
        sys.exit(f"no {name} in {bt} (set ANDROID_HOME)")
    return str(versions[-1] / name)


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True, errors="replace").stdout


def partner_line(name, marker=""):
    """The one line of the partner's js/partner-build.js, as tools/build-partner-apk.sh writes it."""
    build = f", build: {json.dumps(marker)}" if marker else ""
    return f"export const PARTNER_BUILD = {{ full: true, name: {json.dumps(name, ensure_ascii=False)}{build} }};"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apk", required=True)
    ap.add_argument("--web", required=True)
    ap.add_argument("--version-code", required=True)
    ap.add_argument("--min-version-code", type=int, default=0)
    ap.add_argument("--partner-name", default="")
    ap.add_argument("--partner-marker", default="")
    ap.add_argument("--expect-cert", default="")
    ap.add_argument("--debug", action="store_true")
    a = ap.parse_args()
    apk, web = Path(a.apk), Path(a.web)
    problems = []
    facts = {}

    # package, version, label, SDK, debuggable
    badging = run(tool("aapt"), "dump", "badging", str(apk))
    m = re.search(r"^package: name='([^']*)' versionCode='([^']*)' versionName='([^']*)'", badging, re.M)
    if not m:
        problems.append("aapt dump badging: no package line")
    else:
        facts.update(package=m[1], versionCode=m[2], versionName=m[3])
        if m[1] != PACKAGE:
            problems.append(f"package is {m[1]}, not {PACKAGE}")
        if m[2] != str(a.version_code):
            problems.append(f"versionCode is {m[2]}, not {a.version_code}")
        if int(m[2]) <= a.min_version_code:
            problems.append(f"versionCode {m[2]} is not above the last partner release's {a.min_version_code}: Android would not update in place")
    label = re.search(r"^application-label:'([^']*)'", badging, re.M)
    if not label or label[1] != "Bazibo":
        problems.append(f"app name is {label[1] if label else 'missing'}, not Bazibo")
    sdk = re.search(r"^(?:minSdkVersion|sdkVersion):'(\d+)'", badging, re.M)
    facts["minSdk"] = sdk[1] if sdk else None
    if not sdk or sdk[1] != MIN_SDK:
        problems.append(f"minSdk is {sdk[1] if sdk else 'missing'}, not {MIN_SDK}")
    if "application-debuggable" in badging and not a.debug:
        problems.append("the APK is debuggable")

    # permissions
    perms = set(re.findall(r"^uses-permission(?:-sdk-23)?: name='([^']*)'", badging, re.M))
    facts["permissions"] = sorted(perms)
    for p in sorted(perms - PERMISSIONS):
        problems.append(f"permission not allowed in the partner APK: {p}")

    # manifest and config.xml
    manifest = run(tool("aapt"), "dump", "xmltree", str(apk), "AndroidManifest.xml")
    with zipfile.ZipFile(apk) as z:
        names = z.namelist()
        has_config = "res/xml/config.xml" in names
        config = run(tool("aapt"), "dump", "xmltree", str(apk), "res/xml/config.xml") if has_config else ""
        for word in FORBIDDEN_WORDS:
            if word.lower() in manifest.lower():
                problems.append(f"the manifest names {word}")
            if word.lower() in config.lower():
                problems.append(f"res/xml/config.xml names {word}")

        # classes
        with tempfile.TemporaryDirectory() as tmp:
            dexes = [n for n in names if re.fullmatch(r"classes\d*\.dex", n)]
            classes = set()
            for n in dexes:
                f = Path(tmp, n)
                f.write_bytes(z.read(n))
                out = run(tool("dexdump"), str(f))
                classes.update(re.findall(r"Class descriptor\s*:\s*'([^']+)'", out))
        facts["classes"] = len(classes)
        if not classes:
            problems.append("no classes found in the dex files (dexdump)")
        for prefix in FORBIDDEN_CLASSES:
            hits = sorted(c for c in classes if c.startswith(prefix))
            if hits:
                problems.append(f"{len(hits)} classes under {prefix[1:]} (e.g. {hits[0]})")

        # Capacitor's config: the bundled pages only, never a remote server
        if "assets/capacitor.config.json" in names:
            server = json.loads(z.read("assets/capacitor.config.json")).get("server") or {}
            config = json.loads(z.read("assets/capacitor.config.json"))
            if (config.get("android") or {}).get("webContentsDebuggingEnabled") is True and not a.debug:
                problems.append("capacitor.config.json turns WebView debugging on")
            for key in ("url", "hostname"):
                if key in server:
                    problems.append(f"capacitor.config.json sets server.{key}: the APK would load something else than its own pages")
        else:
            problems.append("no assets/capacitor.config.json")

        # the web bundle
        bundled = {n[len("assets/public/"):]: n for n in names if n.startswith("assets/public/") and not n.endswith("/")}
        ours = {str(p.relative_to(web)): p for p in web.rglob("*") if p.is_file()}
        for rel, p in sorted(ours.items()):
            if rel == "js/partner-build.js":
                continue
            if on_demand(rel) and not voice_in_apps(web):  # Voorlezen's voice: in the apps only with its flag true
                if rel in bundled:
                    problems.append(f"assets/public/{rel} is Voorlezen's voice and must not be in the APK while its flag is not true (tools/strip-site-only.mjs)")
                continue
            if site_only(rel):  # the website's own pages: never in an app (tools/site-only.mjs)
                if rel in bundled:
                    problems.append(f"assets/public/{rel} is website only and must not be in the APK (tools/strip-site-only.mjs)")
                continue
            if rel not in bundled:
                problems.append(f"web/{rel} is not in the APK")
            elif sha(z.read(bundled[rel])) != sha(p.read_bytes()):
                problems.append(f"assets/public/{rel} differs from web/{rel}")
        for rel in sorted(set(bundled) - set(ours) - EXTRA_WEB):
            problems.append(f"assets/public/{rel} is not part of the web bundle")
        flag = z.read(bundled["js/partner-build.js"]).decode() if "js/partner-build.js" in bundled else ""
        want = partner_line(a.partner_name, a.partner_marker)
        if want not in flag.splitlines():
            problems.append("assets/public/js/partner-build.js does not turn the full version on for the partner asked for (name, build id)")
        if "cordova_plugins.js" in bundled:
            plugins = z.read(bundled["cordova_plugins.js"]).decode()
            if re.search(r'"id"\s*:', plugins) or "cordova-plugin-purchase" in plugins:
                problems.append("cordova_plugins.js lists a cordova plugin")

    # the signature
    try:
        certs = run(tool("apksigner"), "verify", "--verbose", "--print-certs", str(apk))
    except subprocess.CalledProcessError as e:
        problems.append(f"apksigner verify failed: {(e.stdout or '') + (e.stderr or '')}".strip())
        certs = ""
    if certs:
        if not re.search(r"Verified using v[23] scheme \(APK Signature Scheme v[23]\): true", certs):
            problems.append("not signed with APK Signature Scheme v2 or v3")
        # "Signer #1 certificate ..." or, from newer apksigner, "Signer (minSdkVersion=24, ...) certificate ..."
        digests = sorted(set(re.findall(r"^Signer[^\n]*?certificate SHA-256 digest: ([0-9a-f]{64})\s*$", certs, re.M)))
        facts["cert"] = digests
        if len(digests) != 1:
            head = " | ".join(l for l in certs.splitlines() if "Signer" in l or "SHA-256" in l)[:900]
            problems.append(f"{len(digests)} signers, not one (apksigner: {head})")
        if a.expect_cert:
            want_cert = a.expect_cert.replace(":", "").lower()
            if digests and digests[0] != want_cert:
                problems.append(f"signed by {digests[0]}, not the partner key {want_cert}")

    print(json.dumps(facts, indent=1))
    if problems:
        print("The partner APK is not OK (docs/how-to/partner-apk.md):", file=sys.stderr)
        for p in problems:
            print(f" - {p}", file=sys.stderr)
        return 1
    print(f"partner APK OK: {facts.get('package')} {facts.get('versionName')} ({facts.get('versionCode')})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
