#!/usr/bin/env python3
"""
Import Obsidian-style toy markdown files into Postgres and optionally upload images to Vercel Blob.

Vercel Blob uses the same HTTP API as @vercel/blob: PUT to https://blob.vercel-storage.com/<pathname>
with Authorization: Bearer <BLOB_READ_WRITE_TOKEN> (not api.vercel.com).
"""

from __future__ import annotations

import argparse
import mimetypes
import os
import re
import sys
from urllib.parse import quote
import time
import uuid
from pathlib import Path
from typing import Any

import psycopg2
import requests
import yaml
from dotenv import load_dotenv

# Load .env.local from project root (parent of importer/)
_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(_ROOT / ".env.local")

# Stop at | so ![[IMG_3900.jpeg|300]] yields IMG_3900.jpeg
OBSIDIAN_IMG = re.compile(
    r"\[\[([^\]|]+\.(?:jpe?g|png|gif|webp))\]\]", re.IGNORECASE
)

def _is_image_file(p: Path) -> bool:
    return p.is_file() and p.suffix.lower() in (
        ".jpg",
        ".jpeg",
        ".png",
        ".gif",
        ".webp",
    )


def resolve_images_root(root: Path) -> Path:
    """
    If <root>/Processed Files (or processed files / processed_files) exists, use it for photos.
    Otherwise use root.
    """
    if not root.is_dir():
        return root
    for child in sorted(root.iterdir()):
        if not child.is_dir():
            continue
        key = child.name.lower().replace(" ", "_").replace("-", "_")
        if key in ("processed_files", "processedfiles", "processed_images"):
            return child
    return root


def _normalize_match_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def find_image_by_toy_name(images_root: Path, toy_stem: str) -> Path | None:
    """
    When there is no [[IMG...]] link, pick an image file whose name best matches the .md stem
    (descriptive toy name), e.g. 'Duplo Train Set.md' -> 'Duplo Train Set.jpg' or similar.
    """
    if not images_root.is_dir():
        return None
    stem_key = _normalize_match_key(toy_stem)
    if not stem_key:
        return None
    best: tuple[int, Path] | None = None
    for p in images_root.iterdir():
        if not _is_image_file(p):
            continue
        base_key = _normalize_match_key(p.stem)
        score = 0
        if stem_key == base_key:
            score = 100
        elif stem_key in base_key or base_key in stem_key:
            score = 70
        elif len(stem_key) >= 6 and stem_key[:6] in base_key:
            score = 40
        elif len(stem_key) >= 4 and stem_key[:4] in base_key:
            score = 20
        if score > 0 and (best is None or score > best[0]):
            best = (score, p)
    return best[1] if best else None


def discover_markdown_files(md_dir: Path) -> list[Path]:
    """All *.md in folder, or recursively if none at top level (toy-named subfolders)."""
    skip = {"readme.md", "changelog.md"}
    top = sorted(md_dir.glob("*.md"))
    top = [p for p in top if p.name.lower() not in skip]
    if top:
        return top
    out = sorted(md_dir.rglob("*.md"))
    return [p for p in out if p.name.lower() not in skip]


def title_from_md_path(path: Path) -> str:
    """Prefer file stem; for index.md / README.md use parent folder name."""
    stem = path.stem
    if stem.lower() in ("index", "readme"):
        return path.parent.name
    return stem


def resolve_local_image_file(
    images_root: Path, md_path: Path, raw: str, title: str
) -> Path | None:
    """Obsidian link wins; else match image filename to markdown stem or title."""
    linked = first_obsidian_image(raw)
    if linked:
        cand = images_root / Path(linked).name
        if cand.is_file():
            return cand
    for stem in (title_from_md_path(md_path), title):
        if not stem or not str(stem).strip():
            continue
        found = find_image_by_toy_name(images_root, str(stem).strip())
        if found:
            return found
    return None

# Map ## heading text (normalized) -> items column name
HEADING_TO_COLUMN: dict[str, str] = {
    "description": "description",
    "play mechanic": "play_mechanic",
    "play_mechanic": "play_mechanic",
    "sensory intensity": "sensory_intensity",
    "sensory_intensity": "sensory_intensity",
    "storage location": "storage_location",
    "storage_location": "storage_location",
    "for rishaan": "for_rishaan",
    "for_rishaan": "for_rishaan",
    "for yashu": "for_yashu",
    "for_yashu": "for_yashu",
    "play together": "play_together",
    "play_together": "play_together",
    "age range": "age_range",
    "age_range": "age_range",
}

ITEM_COLUMNS = [
    "title",
    "type",
    "condition",
    "storage_location",
    "image_url",
    "play_mechanic",
    "sensory_intensity",
    "age_range",
    "rishaan_suitable",
    "yashu_suitable",
    "supports_joint_play",
    "description",
    "for_rishaan",
    "for_yashu",
    "play_together",
    "aac_vocabulary_domains",
    "sensory_channels",
    "last_used_date",
]


def _normalize_heading(h: str) -> str:
    return h.strip().lower().replace("  ", " ")


def split_frontmatter(raw: str) -> tuple[dict[str, Any], str]:
    lines = raw.splitlines()
    if not lines or lines[0].strip() != "---":
        return {}, raw
    yaml_lines: list[str] = []
    i = 1
    while i < len(lines):
        if lines[i].strip() == "---":
            break
        yaml_lines.append(lines[i])
        i += 1
    body = "\n".join(lines[i + 1 :]) if i < len(lines) else ""
    yml = "\n".join(yaml_lines)
    try:
        meta = yaml.safe_load(yml) or {}
    except yaml.YAMLError:
        meta = {}
    if not isinstance(meta, dict):
        meta = {}
    return meta, body


def split_sections(body: str) -> dict[str, str]:
    sections: dict[str, str] = {}
    current_heading: str | None = None
    current_lines: list[str] = []
    for line in body.splitlines():
        if line.startswith("## "):
            if current_heading is not None:
                sections[current_heading] = "\n".join(current_lines).strip()
            current_heading = line[3:].strip()
            current_lines = []
        else:
            current_lines.append(line)
    if current_heading is not None:
        sections[current_heading] = "\n".join(current_lines).strip()
    return sections


def first_obsidian_image(body: str) -> str | None:
    m = OBSIDIAN_IMG.search(body)
    return m.group(1).strip() if m else None


def guess_content_type(path: Path) -> str:
    ct, _ = mimetypes.guess_type(str(path))
    return ct or "application/octet-stream"


def upload_vercel_blob(token: str, local_path: Path, pathname: str) -> str:
    """
    PUT file to Vercel Blob (same contract as @vercel/blob put()).
    """
    pathname = pathname.lstrip("/")
    data = local_path.read_bytes()
    parts = token.split("_")
    store_id = parts[3] if len(parts) > 3 else ""
    request_id = f"{store_id}:{int(time.time() * 1000)}:{uuid.uuid4().hex[:16]}"
    url = f"https://blob.vercel-storage.com/{pathname}"
    headers = {
        "Authorization": f"Bearer {token}",
        "x-api-version": "8",
        "x-api-blob-request-id": request_id,
        "x-api-blob-request-attempt": "0",
        "x-content-length": str(len(data)),
        "x-content-type": guess_content_type(local_path),
        "x-add-random-suffix": "1",
    }
    r = requests.put(url, data=data, headers=headers, timeout=120)
    r.raise_for_status()
    j = r.json()
    return j["url"]


def normalize_tags(raw: Any) -> list[str]:
    if raw is None:
        return []
    if isinstance(raw, str):
        raw = [raw]
    out: list[str] = []
    for t in raw:
        if t is None:
            continue
        s = str(t).strip()
        if s.startswith("#"):
            s = s[1:].strip()
        if s:
            out.append(s)
    return out


def coerce_text_array(v: Any) -> list[str] | None:
    """YAML may use comma-separated strings; Postgres expects text[]."""
    if v is None:
        return None
    if isinstance(v, list):
        out = [str(x).strip() for x in v if x is not None and str(x).strip()]
        return out or None
    if isinstance(v, str):
        s = v.strip()
        if not s:
            return None
        parts = re.split(r"[,;]", s)
        out = [p.strip() for p in parts if p.strip()]
        return out or None
    return None


def apply_yaml_aliases(merged: dict[str, Any], fm: dict[str, Any]) -> None:
    if merged.get("play_mechanic") is None and fm.get("primary_mechanic"):
        merged["play_mechanic"] = fm["primary_mechanic"]
    if merged.get("age_range") is None and fm.get("age_range_suggested"):
        merged["age_range"] = fm["age_range_suggested"]


def coerce_bool(v: Any) -> bool | None:
    if v is None:
        return None
    if isinstance(v, bool):
        return v
    if isinstance(v, str):
        low = v.strip().lower()
        if low in ("true", "yes", "1"):
            return True
        if low in ("false", "no", "0", ""):
            return False
    return None


def merge_item_fields(
    fm: dict[str, Any], sections: dict[str, str]
) -> dict[str, Any]:
    row: dict[str, Any] = {}
    for k, v in fm.items():
        if k in ITEM_COLUMNS or k in (
            "tags",
            "aac_vocabulary_domains",
            "sensory_channels",
        ):
            row[k] = v
    for heading, text in sections.items():
        key = HEADING_TO_COLUMN.get(_normalize_heading(heading))
        if key and text:
            row[key] = text
    return row


def local_api_image_url(filename: str) -> str:
    """Relative URL served by Next.js GET /api/local-image/[filename]."""
    base = Path(filename).name
    return f"/api/local-image/{quote(base, safe='')}"


def _effective_blob_token(raw: str | None) -> str:
    """Ignore placeholder lines in .env.local; real tokens look like vercel_blob_rw_..."""
    if not raw or not str(raw).strip():
        return ""
    t = str(raw).strip()
    low = t.lower()
    if "add-after" in low or "your-token" in low or "placeholder" in low:
        return ""
    if not t.startswith("vercel_blob"):
        return ""
    return t


def ensure_title_unique_index(conn) -> None:
    with conn.cursor() as cur:
        cur.execute(
            """
            CREATE UNIQUE INDEX IF NOT EXISTS items_title_unique ON items (title);
            """
        )


def _run_backfill_images(
    md_dir: Path,
    images_root: Path,
    blob_token: str,
    database_url: str,
) -> None:
    """Upload each toy's image to Vercel Blob and set items.image_url for existing rows."""
    md_files = discover_markdown_files(md_dir)
    total = len(md_files)
    ok = 0
    skipped_no_file = 0
    skipped_no_row = 0

    conn = psycopg2.connect(database_url)
    try:
        for path in md_files:
            try:
                raw = path.read_text(encoding="utf-8")
                fm, body = split_frontmatter(raw)
                sections = split_sections(body)
                merged = merge_item_fields(fm, sections)
                apply_yaml_aliases(merged, fm)

                title = merged.get("title") or fm.get("title")
                if not title or not str(title).strip():
                    title = title_from_md_path(path)
                if not title or not str(title).strip():
                    print(f"Skip (no title): {path.name}")
                    continue
                title = str(title).strip()

                local_img = resolve_local_image_file(images_root, path, raw, title)
                if not local_img or not local_img.is_file():
                    skipped_no_file += 1
                    print(f"No local image: {path.name}")
                    continue

                blob_path = f"toys-import/{local_img.name}"
                image_url = upload_vercel_blob(blob_token, local_img, blob_path)

                with conn.cursor() as cur:
                    cur.execute(
                        "UPDATE items SET image_url = %s WHERE title = %s",
                        (image_url, title),
                    )
                    if cur.rowcount == 0:
                        skipped_no_row += 1
                        print(f"No DB row for title {title!r} ({path.name})")
                    else:
                        ok += 1
                        print(f"Updated image_url: {path.name}")
                conn.commit()
            except Exception as e:
                conn.rollback()
                print(f"Error {path.name}: {e}")
    finally:
        conn.close()

    print(
        f"Backfill complete: {ok} image URLs updated / {total} files "
        f"(no local image: {skipped_no_file}, no matching row: {skipped_no_row})"
    )


def _run_backfill_local_images(
    md_dir: Path,
    images_root: Path,
    database_url: str,
) -> None:
    """Set items.image_url to /api/local-image/<file> for existing rows (local dev)."""
    md_files = discover_markdown_files(md_dir)
    total = len(md_files)
    ok = 0
    skipped_no_file = 0
    skipped_no_row = 0

    conn = psycopg2.connect(database_url)
    try:
        for path in md_files:
            try:
                raw = path.read_text(encoding="utf-8")
                fm, body = split_frontmatter(raw)
                sections = split_sections(body)
                merged = merge_item_fields(fm, sections)
                apply_yaml_aliases(merged, fm)

                title = merged.get("title") or fm.get("title")
                if not title or not str(title).strip():
                    title = title_from_md_path(path)
                if not title or not str(title).strip():
                    print(f"Skip (no title): {path.name}")
                    continue
                title = str(title).strip()

                local_img = resolve_local_image_file(images_root, path, raw, title)
                if not local_img or not local_img.is_file():
                    skipped_no_file += 1
                    print(f"No local image: {path.name}")
                    continue

                image_url = local_api_image_url(local_img.name)

                with conn.cursor() as cur:
                    cur.execute(
                        "UPDATE items SET image_url = %s WHERE title = %s",
                        (image_url, title),
                    )
                    if cur.rowcount == 0:
                        skipped_no_row += 1
                        print(f"No DB row for title {title!r} ({path.name})")
                    else:
                        ok += 1
                        print(f"Updated local image_url: {path.name}")
                conn.commit()
            except Exception as e:
                conn.rollback()
                print(f"Error {path.name}: {e}")
    finally:
        conn.close()

    print(
        f"Local backfill complete: {ok} rows updated / {total} files "
        f"(no local image: {skipped_no_file}, no matching row: {skipped_no_row}). "
        f"Set LOCAL_IMAGES_ROOT in .env.local to your processed_images absolute path."
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Import toy markdown into Postgres (Neon) and optionally upload images to Vercel Blob."
    )
    parser.add_argument(
        "markdown_dir",
        type=Path,
        help="Folder of .md files (one toy per file, or subfolders with .md)",
    )
    parser.add_argument(
        "images_dir",
        type=Path,
        help="Folder of photos, or parent containing Processed Files / processed_images",
    )
    parser.add_argument(
        "--backfill-images",
        action="store_true",
        help="Upload images to Blob and UPDATE items.image_url for rows that already exist (requires BLOB_READ_WRITE_TOKEN)",
    )
    parser.add_argument(
        "--backfill-local-images",
        action="store_true",
        help="Set image_url to /api/local-image/<file> for existing rows (local dev; set LOCAL_IMAGES_ROOT in .env.local)",
    )
    args = parser.parse_args()

    if args.backfill_images and args.backfill_local_images:
        parser.error("Use only one of --backfill-images or --backfill-local-images")

    md_dir = args.markdown_dir.resolve()
    img_dir = args.images_dir.resolve()
    images_root = resolve_images_root(img_dir)
    if images_root != img_dir:
        print(f"Using images from: {images_root}")
    database_url = os.environ.get("DATABASE_URL")
    blob_token = _effective_blob_token(os.environ.get("BLOB_READ_WRITE_TOKEN"))

    if not database_url:
        print("DATABASE_URL missing from .env.local", file=sys.stderr)
        sys.exit(1)

    if args.backfill_images:
        if not blob_token:
            print(
                "BLOB_READ_WRITE_TOKEN missing or invalid in .env.local (need vercel_blob_rw_...).",
                file=sys.stderr,
            )
            sys.exit(1)
        _run_backfill_images(md_dir, images_root, blob_token, database_url)
        return

    if args.backfill_local_images:
        _run_backfill_local_images(md_dir, images_root, database_url)
        return

    md_files = discover_markdown_files(md_dir)
    total = len(md_files)
    ok = 0
    blob_warned = False

    conn = psycopg2.connect(database_url)
    try:
        ensure_title_unique_index(conn)
        conn.commit()
    except Exception as e:
        print(f"Warning: could not ensure unique index on items(title): {e}")
        conn.rollback()

    for path in md_files:
        try:
            raw = path.read_text(encoding="utf-8")
            fm, body = split_frontmatter(raw)
            sections = split_sections(body)
            merged = merge_item_fields(fm, sections)
            apply_yaml_aliases(merged, fm)

            title = merged.get("title") or fm.get("title")
            if not title or not str(title).strip():
                title = title_from_md_path(path)
            if not title or not str(title).strip():
                print(f"Skip (no title): {path.name}")
                continue
            title = str(title).strip()

            image_url = None
            local_img = resolve_local_image_file(images_root, path, raw, title)
            if local_img and local_img.is_file():
                if blob_token:
                    blob_path = f"toys-import/{local_img.name}"
                    image_url = upload_vercel_blob(blob_token, local_img, blob_path)
                else:
                    image_url = local_api_image_url(local_img.name)
                    if not blob_warned:
                        print(
                            "Using local image URLs (/api/local-image/...). "
                            "Set LOCAL_IMAGES_ROOT in .env.local to the absolute path of your processed_images folder."
                        )
                        blob_warned = True
            elif first_obsidian_image(raw):
                print(
                    f"Warning: linked image not found under {images_root} for {path.name}"
                )
            else:
                print(
                    f"Warning: no matching image in {images_root} for toy '{title}' ({path.name})"
                )

            # Build insert row
            aac_dom = coerce_text_array(
                merged.get("aac_vocabulary_domains") or fm.get("aac_vocabulary_domains")
            )
            sens_ch = coerce_text_array(
                merged.get("sensory_channels") or fm.get("sensory_channels")
            )
            row: dict[str, Any] = {
                "title": title,
                "type": merged.get("type"),
                "condition": merged.get("condition"),
                "storage_location": merged.get("storage_location"),
                "image_url": merged.get("image_url") or image_url,
                "play_mechanic": merged.get("play_mechanic"),
                "sensory_intensity": merged.get("sensory_intensity"),
                "age_range": merged.get("age_range"),
                "rishaan_suitable": merged.get("rishaan_suitable"),
                "yashu_suitable": merged.get("yashu_suitable"),
                "supports_joint_play": coerce_bool(merged.get("supports_joint_play")),
                "description": merged.get("description"),
                "for_rishaan": merged.get("for_rishaan"),
                "for_yashu": merged.get("for_yashu"),
                "play_together": merged.get("play_together"),
                "aac_vocabulary_domains": aac_dom,
                "sensory_channels": sens_ch,
                "last_used_date": merged.get("last_used_date"),
            }

            cols = [
                "title",
                "type",
                "condition",
                "storage_location",
                "image_url",
                "play_mechanic",
                "sensory_intensity",
                "age_range",
                "rishaan_suitable",
                "yashu_suitable",
                "supports_joint_play",
                "description",
                "for_rishaan",
                "for_yashu",
                "play_together",
                "aac_vocabulary_domains",
                "sensory_channels",
                "last_used_date",
            ]
            values = [row[c] for c in cols]
            placeholders = ", ".join(["%s"] * len(cols))
            col_list = ", ".join(cols)

            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    INSERT INTO items ({col_list})
                    VALUES ({placeholders})
                    ON CONFLICT (title) DO NOTHING
                    RETURNING id
                    """,
                    values,
                )
                ins = cur.fetchone()
                if not ins:
                    conn.commit()
                    print(f"Skipped (duplicate title): {path.name}")
                    continue
                item_id = ins[0]

                tags = normalize_tags(merged.get("tags") or fm.get("tags"))
                for tag_name in tags:
                    cur.execute(
                        "INSERT INTO tags (name) VALUES (%s) ON CONFLICT (name) DO NOTHING",
                        (tag_name,),
                    )
                    cur.execute("SELECT id FROM tags WHERE name = %s", (tag_name,))
                    tid = cur.fetchone()
                    if tid:
                        cur.execute(
                            """
                            INSERT INTO item_tags (item_id, tag_id)
                            VALUES (%s, %s)
                            ON CONFLICT DO NOTHING
                            """,
                            (item_id, tid[0]),
                        )

                domains = coerce_text_array(
                    merged.get("aac_vocabulary_domains") or fm.get("aac_vocabulary_domains")
                )
                if not domains:
                    domains = []
                for d in domains:
                    if not d or not str(d).strip():
                        continue
                    name = str(d).strip()
                    cur.execute(
                        "INSERT INTO skill_domains (name) VALUES (%s) ON CONFLICT (name) DO NOTHING",
                        (name,),
                    )
                    cur.execute(
                        "SELECT id FROM skill_domains WHERE name = %s", (name,)
                    )
                    did = cur.fetchone()
                    if did:
                        cur.execute(
                            """
                            INSERT INTO item_domains (item_id, domain_id)
                            VALUES (%s, %s)
                            ON CONFLICT DO NOTHING
                            """,
                            (item_id, did[0]),
                        )

            conn.commit()
            ok += 1
            print(f"Imported: {path.name}")
        except Exception as e:
            conn.rollback()
            print(f"Error importing {path.name}: {e}")

    conn.close()
    print(f"Import complete: {ok}/{total} files")


if __name__ == "__main__":
    main()
