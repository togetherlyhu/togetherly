# Complete Migration Plan: Hetzner S3 → Cloudflare R2

## 0. Scope & assumptions

- The app already uses the **AWS SDK for JavaScript v3** (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`). **R2 is S3-compatible**, so the SDK stays; only endpoint, region, credentials, and naming change.
- Goal: **no Hetzner/S3 references remain** in config, code, DB defaults, client, scripts, or docs. Everything targets R2.
- This plan is for **implementation in Code mode**; no files are changed here.

Affected surfaces (from codebase scan):
- Config: `src/lib/server/config/env.ts`
- Storage client: `src/lib/server/services/s3.ts`
- Upload pipeline: `src/lib/server/services/upload.ts`
- Media processing: `imageProcessor.ts`, `videoProcessor.ts`, `fileValidation.ts`, `processingQueue.ts`
- Cleanup: `cleanup.ts`
- Client uploader: `src/lib/client/upload.ts`
- DB schema: `src/lib/server/db/schema.ts` (`storage_provider` default, `s3_upload_id`)
- Wipe tool: `scripts/wipe-s3.mjs`, `package.json` scripts
- Env template: `.env.example`
- Docs: `README.md`

---

## Phase 1 — Configuration & storage client

### 1.1 Environment variables (`.env.example`)
Replace the `S3 / Hetzner` block with an `R2` block:

```env
# --- Cloudflare R2 Object Storage -----------------------------------------
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_BUCKET=togetherly-uploads
R2_ACCESS_KEY_ID=your-r2-access-key-id
R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
R2_REGION=auto
```

Notes:
- R2 access keys are created in the Cloudflare dashboard (R2 → Manage R2 API Tokens) and are **not** the Cloudflare global API token.
- Region for R2 is always `auto`.

### 1.2 Centralized config (`src/lib/server/config/env.ts`)
Replace the `s3` block with an `r2` block:

```ts
r2: {
  accountId: env.R2_ACCOUNT_ID?.trim() || undefined,
  endpoint: required('R2_ENDPOINT', env.R2_ENDPOINT),
  bucket: required('R2_BUCKET', env.R2_BUCKET),
  accessKeyId: required('R2_ACCESS_KEY_ID', env.R2_ACCESS_KEY_ID),
  secretAccessKey: required('R2_SECRET_ACCESS_KEY', env.R2_SECRET_ACCESS_KEY),
  region: env.R2_REGION?.trim() || 'auto'
},
```

### 1.3 Storage client module
- **Delete** `src/lib/server/services/s3.ts`, create `src/lib/server/services/r2.ts`:

```ts
import { S3Client } from '@aws-sdk/client-s3';
import { config } from '$lib/server/config/env';

export const r2 = new S3Client({
  endpoint: config.r2.endpoint,
  region: config.r2.region,
  credentials: {
    accessKeyId: config.r2.accessKeyId,
    secretAccessKey: config.r2.secretAccessKey
  },
  forcePathStyle: true
});

export const BUCKET = config.r2.bucket;
export const R2_ACCOUNT_ID = config.r2.accountId;
export const CDN_BASE_URL = config.upload.cdnBaseUrl;
```

- Keep `forcePathStyle: true` (R2 works with path-style under the account endpoint; minimizes surprises vs. existing code).

---

## Phase 2 — Service layer rename & wiring

Update all imports from `./s3` → `./r2` and rename the client binding `s3` → `r2` in:
- `upload.ts`
- `imageProcessor.ts`
- `videoProcessor.ts`
- `fileValidation.ts`
- `cleanup.ts`
- `processingQueue.ts`

### 2.1 Rename internal helpers (cosmetic but requested)
- `imageProcessor.ts`: `downloadFromS3` → `downloadFromR2`, `uploadToS3` → `uploadToR2`.
- `videoProcessor.ts`: same rename for both helpers.
- Update all internal call sites.

### 2.2 Update all `s3.send(...)` → `r2.send(...)` and `getSignedUrl(s3, ...)` → `getSignedUrl(r2, ...)`.

### 2.3 Log/event strings
- Replace “S3” wording with “R2” in log events and comments:
  - “Failed to abort S3 multipart upload…” → “…R2 multipart upload…”
  - “Failed to delete S3 object…” → “…R2 object…”
  - “S3 may have already cleaned up…” → “R2 may have already cleaned up…”
  - “No ETag returned from S3” → “…from R2”
- `cleanup.ts` comment “Abandoned S3 Multipart Uploads” → “Abandoned R2 Multipart Uploads”.

### 2.4 `upload.ts` interface rename
- `InitUploadResult.s3UploadId` → `r2UploadId`.
- Local variable `s3UploadId` → `r2UploadId`.
- All `UploadId: session.s3UploadId` → `session.r2UploadId`.
- Comment “S3 minimum” → “R2 minimum (5MB part minimum)”.

### 2.5 `proxyUploadPart`
- Error message “No ETag returned from S3” → “from R2”.

---

## Phase 3 — Database schema & migration

### 3.1 `src/lib/server/db/schema.ts`
- `files.storageProvider` default: `'hetzner'` → `'r2'`.
- `uploadSessions.s3UploadId` column → rename to `r2UploadId` with DB column `r2_upload_id`:
  ```ts
  r2UploadId: text('r2_upload_id').notNull(),
  ```
- Update comment “S3 multipart upload state” → “R2 multipart upload state”.

### 3.2 Generate migration
Run `bun run db:generate` after schema edit, then verify/adjust the generated SQL. Expected migration (`drizzle/0012_*.sql`):

```sql
ALTER TABLE "files" ALTER COLUMN "storage_provider" SET DEFAULT 'r2';
UPDATE "files" SET "storage_provider" = 'r2' WHERE "storage_provider" = 'hetzner';

ALTER TABLE "upload_sessions" RENAME COLUMN "s3_upload_id" TO "r2_upload_id";
```

- Ensure `drizzle/meta/_journal.json` gets the new entry (auto-generated by `db:generate`).
- Auto-migrate on boot (`ensureMigrations`) will apply it.

### 3.3 Code references to the renamed column
- `upload.ts`: `session.s3UploadId` → `session.r2UploadId` (Drizzle infers from schema).
- `cleanup.ts`: `uploadSessions.s3UploadId` → `uploadSessions.r2UploadId`.
- `client/upload.ts`: `s3UploadId` fields → `r2UploadId` (see Phase 4).

---

## Phase 4 — Client & API layer

### 4.1 `src/lib/client/upload.ts`
- `UploadItem.s3UploadId` → `r2UploadId`.
- `InitResponse.s3UploadId` → `r2UploadId`.
- Assignment `s3UploadId: initResponse.s3UploadId` → `r2UploadId: initResponse.r2UploadId`.

### 4.2 API responses
`/api/upload/init` returns the result of `initMultipartUpload`, which now includes `r2UploadId` instead of `s3UploadId`. No route code changes needed beyond the service rename, but verify no route hardcodes `s3UploadId`.

### 4.3 Admin/other routes
- Search for any remaining `s3UploadId` / `storageProvider === 'hetzner'` in `src/routes` and `src/lib`; update to new names.

---

## Phase 5 — Tooling & scripts

### 5.1 Wipe script
- Rename `scripts/wipe-s3.mjs` → `scripts/wipe-r2.mjs`.
- Update env reads: `S3_*` → `R2_*`.
- Region default: `'fsn1'` → `'auto'`.
- Remove `ListObjectVersionsCommand` usage (R2 versioning is opt-in and the command may not be supported); keep `ListObjectsV2Command` + `ListMultipartUploadsCommand` + `AbortMultipartUploadCommand` + `DeleteObjectsCommand`.
- Keep `forcePathStyle: true`.
- Optional: make version listing best-effort (try/catch) for buckets with versioning enabled.

### 5.2 `package.json` scripts
```json
"r2:wipe": "node --env-file=.env scripts/wipe-r2.mjs",
"r2:wipe:force": "node --env-file=.env scripts/wipe-r2.mjs --yes"
```
(Remove old `s3:wipe*`.)

---

## Phase 6 — Documentation

### 6.1 `README.md`
- Tech stack: add “Object storage: Cloudflare R2 (S3-compatible API)”.
- Env table: replace `S3_*` rows with `R2_*` rows (endpoint, bucket, access key id, secret, region `auto`, optional account id).
- Scripts table: `r2:wipe` / `r2:wipe:force`.
- Note R2 setup: create bucket, create R2 API token, configure CORS, optional public access/custom domain for `CDN_BASE_URL`.

### 6.2 `.env.example`
Already covered in Phase 1.

---

## Phase 7 — Cloudflare R2 infrastructure (manual, outside code)

1. Create R2 bucket (e.g. `togetherly-uploads`).
2. Create R2 API token with Object Read & Write on that bucket; copy Access Key ID + Secret.
3. Set bucket CORS (R2 → bucket → Settings → CORS) to allow the app origin:
   ```json
   [
     {
       "AllowedOrigins": ["https://togetherly.hu", "http://localhost:5173"],
       "AllowedMethods": ["GET", "PUT", "POST", "DELETE", "HEAD"],
       "AllowedHeaders": ["*"],
       "ExposeHeaders": ["ETag", "Content-Length", "Content-Type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   Required for browser-direct presigned PUTs and resumable uploads.
4. If using `CDN_BASE_URL`, enable R2 public access (r2.dev) or attach a custom domain; point `CDN_BASE_URL` to it.
5. (Optional) Enable R2 versioning only if you need it; otherwise keep default (simplifies wipe tool).

---

## Phase 8 — Data migration (Hetzner → R2)

Because Hetzner S3 is no longer available, treat this as conditional:

- **If Hetzner is still reachable temporarily:** add a one-time script `scripts/migrate-hetzner-to-r2.mjs` that lists all objects from the old endpoint and copies them to R2 with identical keys (using `GetObject` + `PutObject`, or S3 `CopyObject` across endpoints is not possible; stream copy). Then swap env to R2 and run. Preserve keys so DB `storedKey`/`processedKeys` remain valid.
- **If already unreachable:** existing `files` rows reference dead objects. Plan a cleanup migration to mark those files deleted or remove rows; otherwise downloads/processing will fail at runtime. Recommend a maintenance script that soft-deletes all `files` rows with `storage_provider = 'hetzner'` (or all rows) before cutover, or accept that galleries will be empty.

Also update `storage_provider` values to `'r2'` for migrated rows (handled by Phase 3 SQL for hetzner→r2; adjust if you want to distinguish).

---

## Phase 9 — Verification & rollout checklist

1. **Typecheck**: `bun run check` (must pass with renamed fields).
2. **Lint**: `bun run lint`.
3. **Boot**: start app with R2 env; confirm `ensureMigrations` applies the new migration; no missing-env errors.
4. **Smoke tests**:
   - Init multipart upload → receive `r2UploadId`.
   - Upload parts via proxy and presigned URLs.
   - Complete upload → HeadObject size check + checksum + MIME validation.
   - Image processing → variants appear in R2 under `processed/...`.
   - Video processing → thumbnail + transcode.
   - Download URL (original + variant) → opens from R2.
   - Soft delete → restore → permanent delete removes objects.
   - Trash cleanup job runs without errors.
   - Expired session cleanup aborts multipart uploads.
5. **Wipe tool**: `bun run r2:wipe:force` on a test bucket empties it.
6. **CORS**: browser upload succeeds (no CORS errors in console).
7. **Monitoring**: watch logs for R2 errors (403/404) during first week.

---

## Risk & rollback

- **Risk**: renamed DB column breaks in-flight upload sessions created before migration. Mitigation: run migration during a maintenance window; cancel/abort stale sessions first, or keep old column name (alternative: don’t rename column, only change defaults/endpoint). If zero-downtime is required, **keep `s3_upload_id` column name** and only change its semantic usage; that avoids the rename migration. The plan above favors full rename for clarity.
- **Risk**: R2 eventual consistency on HEAD after PUT. Complete-upload already does HeadObject; R2 is strongly consistent for single-object reads after write, so OK.
- **Risk**: presigned URL expiry > 7 days unsupported by R2. Current defaults 900s/300s — fine.
- **Rollback**: revert env to Hetzner (if still available) and code commit; DB migration is additive/rename — rollback script would rename column back and reset defaults.

---

## File change inventory (summary)

| Action | File |
|---|---|
| Edit | `.env.example` |
| Edit | `package.json` |
| Edit | `src/lib/server/config/env.ts` |
| Delete/Create | `src/lib/server/services/s3.ts` → `r2.ts` |
| Edit | `src/lib/server/services/upload.ts` |
| Edit | `src/lib/server/services/imageProcessor.ts` |
| Edit | `src/lib/server/services/videoProcessor.ts` |
| Edit | `src/lib/server/services/fileValidation.ts` |
| Edit | `src/lib/server/services/processingQueue.ts` |
| Edit | `src/lib/server/services/cleanup.ts` |
| Edit | `src/lib/server/db/schema.ts` |
| Create | `drizzle/0012_migrate_to_r2.sql` (+ journal entry) |
| Edit | `src/lib/client/upload.ts` |
| Rename/Edit | `scripts/wipe-s3.mjs` → `scripts/wipe-r2.mjs` |
| Edit | `README.md` |
| (Optional) Create | `scripts/migrate-hetzner-to-r2.mjs` |
