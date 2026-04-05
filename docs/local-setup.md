# Run locally (database + app)

## 1. Neon database URL

1. Open [Neon](https://neon.tech), create a project (free tier is fine).
2. In the dashboard: **Connection details** → copy the **URI** (must start with `postgresql://` or `postgres://`).
3. In this repo root, copy `.env.example` to `.env.local` (or edit `.env.local`) and set:

   `DATABASE_URL=<paste the URI exactly>`

Until this is a real `postgresql://…` URL, `npm run db:schema` and the API cannot talk to a database.

## 2. Create tables

From the project root:

```bash
npm install
npm run db:schema
```

You should see: `Schema created successfully`.

## 3. (Optional) Load toys from markdown + images

If you use the Python importer:

```bash
cd importer
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
# Set BLOB_READ_WRITE_TOKEN in .env.local if you want hosted image URLs
python import_toys.py /path/to/markdown/folder /path/to/images/folder
```

If toys are already in the DB but **`image_url`** is empty, add **`BLOB_READ_WRITE_TOKEN`** (`vercel_blob_rw_…`) to `.env.local`, then:

```bash
cd importer && .venv/bin/python import_toys.py /path/to/markdown /path/to/images --backfill-images
```

Or from the repo root: **`npm run import:backfill-images`** (uses `data/markdown` and `data/images`).

### Local photos without Vercel Blob

1. In **`.env.local`**, set **`LOCAL_IMAGES_ROOT`** to the **absolute path** of your `processed_images` folder (same folder the importer uses for JPEGs).
2. **Backfill** existing rows with `/api/local-image/<filename>` URLs:

   ```bash
   cd importer && .venv/bin/python import_toys.py /path/to/17-Toys /path/to/17-Toys --backfill-local-images
   ```

   Or **`npm run import:backfill-local-images`** if you use `data/markdown` and `data/images`.
3. Restart **`npm run dev:api`** so Next.js picks up `LOCAL_IMAGES_ROOT`. Open the app via **Vite**; `/api/local-image/...` is proxied to Next.

## 4. Run the app

Two terminals:

| Terminal | Command | Serves |
|----------|---------|--------|
| A | `npm run dev:api` | Next API on **http://localhost:3004** |
| B | `npm run dev` | Vite UI (proxies `/api` → **3004**) |

Open **http://localhost:3000** in the browser.

## 5. Quick API check

```bash
curl -s http://localhost:3004/api/toys | head -c 500
```

You should see JSON (possibly `[]` if no rows yet).

## Troubleshooting

- **`db:schema` fails** — `DATABASE_URL` must be the full Neon URI, not a placeholder string.
- **Empty inventory** — Schema ran but no data; add rows via importer or SQL, or insert in Neon’s SQL editor.
- **API errors in the UI** — Ensure `dev:api` is running on port **3004** before opening the Vite URL (Vite proxies `/api` to 3004).
