"""Copies the dock's logos out of the Simple Icons npm package into tools/stack_icons.json.

    npm pack simple-icons && tar -xzf simple-icons-*.tgz
    python tools/stack_icons.py path/to/package

Only needed when STACK in tools/projects_data.py gains a tool.
"""
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from projects_data import STACK  # noqa: E402

pkg = sys.argv[1]
meta = {d["slug"]: d for d in json.load(open(os.path.join(pkg, "data", "simple-icons.json"), encoding="utf-8"))}
out = {}
for slug, _, _ in STACK:
    svg = open(os.path.join(pkg, "icons", slug + ".svg"), encoding="utf-8").read()
    out[slug] = {"title": meta[slug]["title"], "hex": meta[slug]["hex"],
                 "path": re.search(r' d="([^"]+)"', svg).group(1)}
dest = os.path.join(os.path.dirname(__file__), "stack_icons.json")
json.dump(out, open(dest, "w", encoding="utf-8"), indent=1)
print(f"ok: {len(out)} icons -> {dest}")
