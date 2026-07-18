#!/usr/bin/env python3
"""Build the minimal Chrome Web Store upload ZIP from the current extension."""

from __future__ import annotations

import json
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "docs" / "google-web-store-assets"
RUNTIME_PATHS = (
    ROOT / "manifest.json",
    ROOT / "background",
    ROOT / "content",
    ROOT / "icons",
)


def runtime_files() -> list[Path]:
    files: list[Path] = []
    for path in RUNTIME_PATHS:
        candidates = [path] if path.is_file() else sorted(path.rglob("*"))
        files.extend(
            candidate
            for candidate in candidates
            if candidate.is_file()
            and candidate.name != ".DS_Store"
            and "__pycache__" not in candidate.parts
        )
    return files


def main() -> None:
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    output = OUTPUT_DIR / f"ikea-shopping-list-helper-v{version}.zip"
    temporary_output = output.with_suffix(".zip.tmp")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    files = runtime_files()
    if ROOT / "manifest.json" not in files:
        raise RuntimeError("manifest.json is missing from the package input.")

    with zipfile.ZipFile(
        temporary_output,
        "w",
        compression=zipfile.ZIP_DEFLATED,
        compresslevel=9,
    ) as archive:
        for path in files:
            archive.write(path, path.relative_to(ROOT).as_posix())

    temporary_output.replace(output)

    with zipfile.ZipFile(output) as archive:
        names = archive.namelist()
        if "manifest.json" not in names:
            raise RuntimeError("Invalid package: manifest.json is not at the ZIP root.")
        if archive.testzip() is not None:
            raise RuntimeError("Invalid package: the ZIP contains a corrupt file.")
        packaged_manifest = json.loads(archive.read("manifest.json"))
        if packaged_manifest.get("version") != version:
            raise RuntimeError("Invalid package: manifest version does not match the filename.")

    print(f"Created {output.relative_to(ROOT)}")
    print(f"Version: {version}")
    print(f"Files: {len(files)}")


if __name__ == "__main__":
    main()
