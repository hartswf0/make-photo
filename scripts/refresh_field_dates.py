#!/usr/bin/env python3
"""Refresh the main field index's Eastern dates from a full Git checkout."""
from datetime import datetime
from functools import lru_cache
from html import unescape
from pathlib import Path
import re
import subprocess
from zoneinfo import ZoneInfo


ROOT = Path(__file__).resolve().parents[1]
EASTERN = ZoneInfo("America/New_York")
INDEX = ROOT / "index.html"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


@lru_cache(maxsize=None)
def file_dates(path):
    commits = git("log", "--format=%cI", "--", path).splitlines()
    if not commits:
        raise ValueError(f"No Git history for indexed file {path}")
    return tuple(datetime.fromisoformat(stamp).astimezone(EASTERN).date()
                 for stamp in (commits[-1], commits[0]))


def refresh_entry(match):
    html = match.group()
    source = re.search(r'\bdata-source="([^"]+)"', html)
    added, updated = file_dates(unescape(source[1]))
    html = re.sub(r'\bdata-added="[^"]+"', f'data-added="{added}"', html, count=1)
    html = re.sub(r'\bdata-updated="[^"]+"', f'data-updated="{updated}"', html, count=1)
    return re.sub(r'<time datetime="[^"]+">[^<]+</time>',
                  f'<time datetime="{added}">{added:%b %d}</time>', html, count=1)


if __name__ == "__main__":
    if git("rev-parse", "--is-shallow-repository") == "true":
        raise SystemExit("Date added requires the full history of the launch files.")
    original = INDEX.read_text(encoding="utf-8")
    revised, count = re.subn(r'<li class="entry"\s+data-source="[^"]+".*?</li>',
                             refresh_entry, original, flags=re.DOTALL)
    if not count:
        raise SystemExit("No dated entries found in index.html")
    if revised != original:
        INDEX.write_text(revised, encoding="utf-8")
    print(f"{count} entries, {file_dates.cache_info().currsize} launch files")
