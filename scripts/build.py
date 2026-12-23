#!/usr/bin/env python3
"""Build the static GitHub Pages editions from the shared source tree."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
VERSION = 49
ORDER = json.loads((SRC / "app/order.json").read_text(encoding="utf-8"))


def read(path):
    return (SRC / path).read_text(encoding="utf-8")


def app_source(edition):
    parts = []
    for name in ORDER:
        common = SRC / f"app/common/{name}.js"
        specific = SRC / f"app/{edition}/{name}.js"
        if common.exists() == specific.exists():
            raise ValueError(f"Exactly one source for {edition}/{name} is required")
        parts.append((common if common.exists() else specific).read_text(encoding="utf-8"))
    app = "".join(parts)
    handler = read("app/root/forms/deadline-tab.js").rstrip("\n") if edition == "root" else ""
    if app.count("/* @deadline-tab-handler */") != 1:
        raise ValueError("Missing or duplicated deadline-tab handler slot")
    return app.replace("/* @deadline-tab-handler */", handler)


def auth_source(edition):
    parts = ["auth/common/session.js"]
    if edition == "personal":
        parts.append("auth/personal/central-config.js")
    parts.append("auth/common/firebase.js")
    if edition == "personal":
        parts.append("auth/personal/central-connect.js")
    parts.append("auth/common/account.js")
    return "".join(read(path) for path in parts)


def css_source(edition):
    return read("styles/base.css") + "\n" + read("styles/components.css") + read(f"styles/{edition}.css") + "\n" + read("styles/typography.css")


def outputs():
    worker = read("offline-worker.js").replace("@VERSION@", str(VERSION))
    for edition, folder in (("root", ROOT), ("personal", ROOT / "personal")):
        app = app_source(edition).replace("@VERSION@", str(VERSION))
        html = read("index.template.html").replace("@VERSION@", str(VERSION))
        for name, content in {
            "index.html": html,
            "app.js": app,
            "app.css": css_source(edition),
            "auth-client.js": auth_source(edition),
            "offline-worker.js": worker,
        }.items():
            yield folder / name, content


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail if committed output differs")
    args = parser.parse_args()
    mismatches = []
    for target, content in outputs():
        if args.check:
            if not target.exists() or target.read_bytes() != content.encode("utf-8"):
                mismatches.append(str(target.relative_to(ROOT)))
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(content.encode("utf-8"))
    # Shared local fonts and the pinned, unmodified Firebase SDK.
    for directory in ("fonts", "vendor"):
        for source in sorted((ROOT / directory).iterdir()):
            if not source.is_file():
                continue
            target = ROOT / "personal" / directory / source.name
            content = source.read_bytes()
            if args.check:
                if not target.exists() or target.read_bytes() != content:
                    mismatches.append(str(target.relative_to(ROOT)))
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(content)
    if mismatches:
        parser.exit(1, "Generated files out of date: " + ", ".join(mismatches) + "\nRun python scripts/build.py\n")
    print("Both editions are reproducible." if args.check else "Built both editions.")


if __name__ == "__main__":
    main()
