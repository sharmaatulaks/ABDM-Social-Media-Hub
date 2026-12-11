#!/usr/bin/env python3
"""
Local Instagram Caption, Title, Campaign & Date Enricher for ABDM Social Media Hub.
Reads an Excel file (Platform, Post URL, ...) and fills missing Instagram metadata
using yt-dlp locally on Windows, saving <name>_enriched.xlsx.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import urllib.request
from datetime import datetime
from pathlib import Path
from typing import Any

import openpyxl
import yt_dlp

GENERIC_TITLES = {
    "",
    "instagram post",
    "instagram reel",
    "abdm dnh & dd instagram reel",
    "abdm dnh & dd instagram post",
    "abdm dnh and dd reel",
    "facebook post",
    "facebook video",
    "abdm dnh & dd facebook video",
}

KNOWN_CAMPAIGNS = [
    ("ABHA", re.compile(r"\babha\b|आभा", re.I)),
    ("Scan & Share", re.compile(r"scan\s*&?\s*share|स्कैन", re.I)),
    ("Aarogya Setu", re.compile(r"aarogya\s*setu|आरोग्य\s*सेतु", re.I)),
    ("NQAS", re.compile(r"\bnqas\b", re.I)),
    ("HMIS", re.compile(r"\bhmis\b", re.I)),
    ("U-WIN", re.compile(r"\bu-?win\b", re.I)),
    ("Tele-MANAS", re.compile(r"tele-?manas", re.I)),
]


def clean_title_from_caption(caption: str, fallback: str = "Instagram Post") -> str:
    if not caption:
        return fallback
    for raw_line in caption.splitlines():
        line = re.sub(r"\*+", "", raw_line).strip()
        # Strip leading emojis/symbols so Title starts cleanly with readable text
        line = re.sub(r"^[^\w\u0900-\u097F]+", "", line).strip()
        if len(line) >= 6:
            return (line[:87] + "...") if len(line) > 90 else line
    flat = re.sub(r"\s+", " ", caption).strip()
    return (flat[:87] + "...") if len(flat) > 90 else (flat or fallback)


def infer_campaign(caption: str) -> str:
    if not caption:
        return ""
    for label, pattern in KNOWN_CAMPAIGNS:
        if pattern.search(caption):
            return label
    tags = re.findall(r"#([A-Za-z0-9_]+)", caption)
    if tags:
        return tags[0]
    return ""


def format_upload_date(upload_date: str | None) -> str:
    if upload_date and re.fullmatch(r"\d{8}", str(upload_date)):
        s = str(upload_date)
        return f"{s[0:4]}-{s[4:6]}-{s[6:8]}"
    return ""


def fetch_instagram_html_fallback(url: str) -> dict[str, str]:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        },
    )
    body = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", errors="replace")
    m = re.search(r'<meta[^>]+property=["\']og:description["\'][^>]+content=["\'](.*?)["\']', body, re.S)
    if not m:
        return {}
    raw = html.unescape(m.group(1)).strip()
    date_iso = ""
    caption = raw
    pm = re.match(r'^.*? on ([A-Za-z]+ \d{1,2}, \d{4}):\s*"(.*)"\s*\.?$', raw, re.S)
    if pm:
        try:
            date_iso = datetime.strptime(pm.group(1), "%B %d, %Y").strftime("%Y-%m-%d")
        except ValueError:
            pass
        caption = pm.group(2).strip()
    return {
        "caption": caption,
        "title": clean_title_from_caption(caption),
        "date": date_iso,
        "campaign": infer_campaign(caption),
    }


def fetch_instagram_metadata(url: str, cookies_browser: str = "") -> dict[str, str]:
    opts: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "ignore_no_formats_error": True,
        "socket_timeout": 12,
    }
    if cookies_browser:
        opts["cookiesfrombrowser"] = (cookies_browser,)

    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=False)
        if info:
            caption = (info.get("description") or "").strip()
            raw_title = (info.get("title") or "").strip()
            title = clean_title_from_caption(caption, fallback=raw_title or "Instagram Post")
            date_iso = format_upload_date(info.get("upload_date"))
            campaign = infer_campaign(caption)
            if caption or date_iso:
                return {
                    "caption": caption,
                    "title": title,
                    "date": date_iso,
                    "campaign": campaign,
                }
    except Exception:
        pass

    return fetch_instagram_html_fallback(url)


def is_meta_row(platform: str, url: str) -> bool:
    pl = platform.lower()
    ul = url.lower()
    return ("instagram" in pl or "instagram.com" in ul or "facebook" in pl or "facebook.com" in ul)


def pick_excel_dialog(default_dir: Path) -> Path | None:
    try:
        import tkinter as tk
        from tkinter import filedialog

        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        chosen = filedialog.askopenfilename(
            title="Select Social Posts Excel File",
            initialdir=str(default_dir),
            filetypes=[("Excel files", "*.xlsx"), ("All files", "*.*")],
        )
        root.destroy()
        return Path(chosen) if chosen else None
    except Exception:
        return None


def enrich_workbook(input_path: Path, output_path: Path, cookies_browser: str = "") -> tuple[int, int]:
    wb = openpyxl.load_workbook(input_path)
    ws = wb.active

    headers = [str(ws.cell(1, c).value or "").strip() for c in range(1, ws.max_column + 1)]
    col_idx = {h.lower(): i + 1 for i, h in enumerate(headers) if h}

    required_cols = ["Platform", "Post URL", "Date", "Title", "Campaign", "Caption"]
    for col_name in required_cols:
        if col_name.lower() not in col_idx:
            new_c = ws.max_column + 1
            ws.cell(1, new_c, col_name)
            col_idx[col_name.lower()] = new_c

    c_plat = col_idx["platform"]
    c_url = col_idx["post url"]
    c_date = col_idx["date"]
    c_title = col_idx["title"]
    c_camp = col_idx["campaign"]
    c_cap = col_idx["caption"]

    ig_total = 0
    ig_updated = 0

    for r in range(2, ws.max_row + 1):
        plat = str(ws.cell(r, c_plat).value or "").strip()
        url = str(ws.cell(r, c_url).value or "").strip()
        if not url or not is_meta_row(plat, url):
            continue

        ig_total += 1
        cur_title = str(ws.cell(r, c_title).value or "").strip()
        cur_cap = str(ws.cell(r, c_cap).value or "").strip()
        cur_date = str(ws.cell(r, c_date).value or "").strip()
        cur_camp = str(ws.cell(r, c_camp).value or "").strip()

        needs_update = (
            not cur_cap
            or cur_title.lower() in GENERIC_TITLES
            or not cur_date
        )
        if not needs_update:
            continue

        print(f"[{ig_total}] Fetching Meta metadata: {url}", flush=True)
        try:
            meta = fetch_instagram_metadata(url, cookies_browser=cookies_browser)
        except Exception as exc:
            print(f"    Skipped (error: {exc})")
            continue

        changed = False
        if meta.get("caption") and not cur_cap:
            ws.cell(r, c_cap, meta["caption"])
            changed = True
        if meta.get("title") and cur_title.lower() in GENERIC_TITLES:
            ws.cell(r, c_title, meta["title"])
            changed = True
        if meta.get("date") and (not cur_date or cur_title.lower() in GENERIC_TITLES):
            ws.cell(r, c_date, meta["date"])
            changed = True
        if meta.get("campaign") and not cur_camp:
            ws.cell(r, c_camp, meta["campaign"])
            changed = True

        if changed:
            ig_updated += 1
            print(f"    Updated -> Title: {ws.cell(r, c_title).value} | Date: {ws.cell(r, c_date).value}", flush=True)

    wb.save(output_path)
    return ig_total, ig_updated


def main() -> None:
    parser = argparse.ArgumentParser(description="Enrich Instagram captions/titles/dates in Excel.")
    parser.add_argument("input", nargs="?", help="Path to input .xlsx file")
    parser.add_argument("--out", help="Path to output .xlsx file")
    parser.add_argument("--inplace", action="store_true", help="Overwrite input Excel file")
    parser.add_argument("--cookies", default="", help="Browser for cookies (e.g. edge, chrome)")
    args = parser.parse_args()

    default_data = Path(__file__).resolve().parent.parent / "data"
    if args.input:
        in_path = Path(args.input).resolve()
    else:
        picked = pick_excel_dialog(default_data if default_data.is_dir() else Path.cwd())
        in_path = picked if picked else (default_data / "social_posts.xlsx")

    if not in_path.is_file():
        print(f"ERROR: Excel file not found: {in_path}")
        sys.exit(1)

    if args.inplace:
        out_path = in_path
    elif args.out:
        out_path = Path(args.out).resolve()
    else:
        out_path = in_path.with_name(f"{in_path.stem}_enriched{in_path.suffix}")

    total, updated = enrich_workbook(in_path, out_path, cookies_browser=args.cookies)
    print(f"\nDone! Inspected {total} Instagram row(s), enriched {updated} row(s).")
    print(f"Saved enriched Excel: {out_path}")


if __name__ == "__main__":
    main()
