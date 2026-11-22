# padharoji-social

Posts Padharoji's Instagram (@padharoji.co.in) on a schedule. First time? Follow [SETUP.md](SETUP.md).

- `queue/*.json`: one file per week. Each post has a date, a time (IST), a type (`image`, `carousel`, `reel`), its files in `media/`, a caption and a status.
- Status: `preview` (waiting for Harsh's OK) → `approved` (will post at its time) → `posted` (set by the job).
- `.github/workflows/post.yml` runs at 12:30 PM and 8:30 PM IST, posts every approved item that is due, and commits the new status back. A failure stops the run, and GitHub emails you. Nothing is marked posted unless Instagram confirmed it.
- Run it by hand: Actions → Post to Instagram → Run workflow.

## Secrets (Settings → Secrets and variables → Actions)

| Name | What |
| --- | --- |
| `IG_USER_ID` | Instagram account ID from the Meta app |
| `IG_TOKEN` | Instagram access token (lasts 60 days) |
| `SUPABASE_URL` | The Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Supabase service role key, used only to upload to the public `social` bucket |

Media is uploaded to the public Supabase Storage bucket `social`, because Instagram fetches images and videos from a public link.

## Tests

`node --test`
