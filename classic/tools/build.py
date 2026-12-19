"""Produce a self-contained page. Requires only the Python standard library."""
import argparse
import base64
import json
from pathlib import Path
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
MIME = {".jpg": "image/jpeg", ".png": "image/png", ".mp3": "audio/mpeg"}

def read(name):
    return (ROOT / name).read_text(encoding="utf-8")

def media_pack():
    # Never extract archive entries into the working directory.
    packed = {}
    total = 0
    with ZipFile(ROOT / "assets.zip") as z:
        for item in sorted(z.infolist(), key=lambda i: i.filename):
            if item.is_dir():
                continue
            key = item.filename
            if not re.fullmatch(r"assets/(?:[\w-]+/)*[\w-]+\.(?:png|jpg|mp3)", key) or key in packed:
                raise ValueError("Unexpected or duplicate media entry " + key)
            total += item.file_size
            if total > 120 * 1024**2:
                raise ValueError("Unexpectedly large asset pack")
            data = z.read(item)
            mime = MIME[Path(key).suffix]
            encoded = base64.b64encode(data).decode("ascii")
            packed[key] = "data:" + mime + ";base64," + encoded
    if len(packed) != 186 or sum(k.endswith(".mp3") for k in packed) != 17:
        raise ValueError("Expected 169 images and 17 MP3s under assets/")
    return json.dumps(packed, separators=(",", ":"))

def build():
    files = ["src/item-data.js", "src/offline.js", "src/game.js"]
    source = "\n;\n".join("// ---- " + f + " ----\n" + read(f) for f in files)
    if "</script" in source.lower():
        raise ValueError("Escape HTML script terminators in JS sources")
    page = read("src/shell.html")
    for token, content in [
        ("/* @style */", read("src/style.css")),
        ("__MEDIA__", media_pack()),
        ("/* @scripts */", '(() => {\n"use strict";\n' + source + '\n})();')
    ]:
        if page.count(token) != 1:
            raise ValueError("Unexpected placeholder count " + token)
        page = page.replace(token, content)
    return page

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    html = build()
    if args.check:
        if html != read("index.html"):
            raise SystemExit("Rebuild the standalone page with python tools/build.py")
    else:
        (ROOT / "index.html").write_bytes(html.encode("utf-8"))
    print("Standalone HTML / 169 images + 17 MP3s /", len(html.encode("utf-8")), "bytes")
