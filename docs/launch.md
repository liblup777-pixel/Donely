# Donely preview operations

The active branch is feat/responsive-metrics-listing-detail. Its Pages alias is https://friends.donely-app.pages.dev/. GitHub Actions runs npm ci and npm run build on push. Publishing needs repository secrets VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (Pages Edit for the target account). Without the Cloudflare secrets the job builds and warns. Never use a personal Wrangler session or a Supabase service key as a frontend variable.

## Database

The existing project already has production.sql. Do not rerun policies.sql on a populated project. It includes destructive demo cleanup. The incremental scripts are launch.sql, snapshots.sql and push.sql. Run supabase/tests/launch.sql as the database administrator in a single transaction. Its fixtures roll back.

Inspect aggregate counts with `select * from public.daily_activity order by day desc, event`. These count events, not unique visitors. The frontend skips development builds and Do Not Track. Reviews are per listing, with one rating per non-owner account. Transactions are not verified.

The cron job donely-daily-snapshot runs at 02:15 UTC. Check cron.job_run_details for failures. Inspect coverage using `select day,relation_name,jsonb_array_length(rows) from donely_private.snapshots order by day desc`. To inspect an older listing, select from the matching day's snapshot using `cross join lateral jsonb_populate_recordset(null::public.listings, rows)` after filtering relation_name to listings. Restore only reviewed rows in a transaction after checking foreign keys. These seven days of same-database snapshots exclude Auth, uploaded objects and push endpoints. Plan independent encrypted exports before relying on disaster recovery. Monitor size as traffic grows.

## Push

The database signs notification hooks (HMAC-SHA256 over owner UUID, a colon and Unix seconds). The donely_push Vault value must match the DONELY_HOOK function secret. Deploy donely-push with JWT verification disabled only for this signed webhook. DONELY_KEY is a base64url-encoded P-256 private JWK. DONELY_PUBLIC is the corresponding base64url uncompressed public point, also in src/lib/push-key.ts. Never commit private material. Rotation requires new browser subscriptions. Verify a real notification on an opted-in device with two consenting test accounts.

## Sign-in

Allow the exact origin with a trailing slash in Supabase Auth URL configuration. Configure a verified sender and custom SMTP, check email rate limits, then test a new non-team mailbox on the preview URL. Enable Google and Apple providers only after registering their callback URL shown by Supabase and saving their credentials there. The modal discovers enabled providers via the public Auth settings.
