# Toy import data

## Layout the importer understands

**Markdown (toy descriptions)** — folder A:

- **Option 1:** One file per toy: `Duplo Train Set.md`, `Kinetic Sand Kit.md`, …  
  The **file name** (without `.md`) is used as the **title** if YAML frontmatter has no `title:`.
- **Option 2:** One subfolder per toy with a note inside (e.g. `Duplo Train Set/note.md` or `index.md`); the **folder name** is used as the title when the file is `index.md` / `README.md`.

**Images** — folder B (or a parent folder):

- Put processed photos in **`Processed Files`** (or `processed files` / `processed_files`) inside folder B, **or** put images directly in folder B.
- The script matches each toy to an image by **filename** (e.g. `Duplo Train Set.jpg` ↔ `Duplo Train Set.md`) when you do not use an Obsidian link `[[IMG_....jpeg]]`.
- If you use `[[IMG_....jpeg]]`, that file must exist under the resolved images folder.

## Commands

From the repo root (expects `data/markdown` + `data/images`):

```bash
npm run import:data
```

Or with **your** paths (markdown folder first, images folder second — can be the same parent if it contains `Processed Files`):

```bash
cd importer && .venv/bin/python import_toys.py /path/to/descriptions /path/to/parent-with-Processed-Files
```

If markdown and images share **one** directory:

```bash
python import_toys.py /path/to/toys /path/to/toys
```

Requires `DATABASE_URL` in `.env.local` (and optional `BLOB_READ_WRITE_TOKEN` for hosted image URLs).

## Backfill photo URLs after import

If rows were imported **without** `image_url`, add a real **`BLOB_READ_WRITE_TOKEN`** (`vercel_blob_rw_...`) to `.env.local`, then upload and update existing rows:

```bash
npm run import:backfill-images
```

Or with your vault paths (same two paths as import):

```bash
cd importer && .venv/bin/python import_toys.py "/path/to/markdown" "/path/to/parent-or-processed_images" --backfill-images
```

This uploads each matched file to Vercel Blob and runs `UPDATE items SET image_url = … WHERE title = …`.

### Local images (no Vercel)

1. Set **`LOCAL_IMAGES_ROOT`** in **`.env.local`** to the absolute path of your **`processed_images`** folder.
2. Run **`npm run import:backfill-local-images`** (or `python import_toys.py … --backfill-local-images` with your paths).
3. Restart **`npm run dev:api`**. The app loads photos from **`/api/local-image/<filename>`** (proxied from Vite).
