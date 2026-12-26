"""Build a signed offline APK with the original signing identity."""
import argparse
import hashlib
import os
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("version", help="e.g. 1.0.1")
parser.add_argument("code", type=int, help="must exceed the previous release's versionCode")
parser.add_argument("keystore", type=Path)
parser.add_argument("password_file", type=Path)
args = parser.parse_args()
if len(args.version.split(".")) != 3 or not all(p.isdecimal() for p in args.version.split(".")) or args.code < 1:
    parser.error("Expected X.Y.Z version and positive versionCode")
sdk = Path(os.environ.get("ANDROID_HOME") or os.environ["ANDROID_SDK_ROOT"])
tools = sdk / "build-tools/35.0.0"
windows = os.name == "nt"
wrapper = root / ("gradlew.bat" if windows else "gradlew")
password = args.password_file.read_text(encoding="utf-8-sig").strip()
env = dict(os.environ, KEY_ALIAS="homewalk", KEYSTORE_PATH=str(args.keystore.resolve(strict=True)),
           KEYSTORE_PASS=password, KEY_PASS=password)
subprocess.run([str(wrapper), "--no-daemon", ":app:assembleRelease", ":app:lintRelease",
                f"-PversionCode={args.code}", f"-PversionName={args.version}"], cwd=root, env=env, check=True)
apk = root / "app/build/outputs/apk/release/app-release.apk"
subprocess.run([sys.executable, str(root / "tools/check_apk.py"), str(apk)], check=True)
signer = tools / ("apksigner.bat" if windows else "apksigner")
report = subprocess.check_output([str(signer), "verify", "--print-certs", str(apk)], text=True)
if "3cfea04ddf7c0a8471760b5d6356b20417bcaa5692cc1f2a8f477dab3b8ea18f" not in report:
    sys.exit("Wrong signing key. Do not distribute this APK.")
result = root / "app/build" / f"homewalk-android-v{args.version}.apk"
shutil.copyfile(apk, result)
result.with_suffix(".apk.sha256").write_text(hashlib.sha256(result.read_bytes()).hexdigest()+"  "+result.name+"\n")
print(result)
