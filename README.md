# padharoji-social

Posts Padharoji's Instagram (@padharoji.co.in) on a schedule. 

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

# Setup guide

This guide covers the one-time setup (about 30 minutes) and the weekly routine after it. Do the steps in order.

## How it works

1. Each week, the next 14 posts (images, Reels, captions) are made and shown to Harsh as a preview.
2. After Harsh's OK, the posts are added to `queue/` with status `approved`.
3. GitHub Actions runs `post.mjs` at 12:30 PM and 8:30 PM IST. It uploads each due post's files to Supabase Storage (Instagram needs a public link), publishes them through the Instagram API, and marks them `posted`.
4. If anything fails, the run stops and GitHub emails you. A post is marked `posted` only after Instagram confirms it, so nothing is posted twice.

## Step 1: Make the Instagram account a Business account

1. Open the Instagram app and sign in as **@padharoji.co.in**.
2. Go to **Profile → ☰ menu → Settings and activity → Account type and tools → Switch to professional account**.
3. Pick **Business**, and choose the category **App page**.
4. Fill in the profile (name, bio, link). The text is in the plan doc: https://claude.ai/artifact/A6FLkR2CWtqF1G55zGUmn3

Help page: https://help.instagram.com/502981923235522

## Step 2: Create the Meta app and get a token

1. Open https://developers.facebook.com/apps/ and log in with your Facebook account.
2. Click **My Apps** (top right), then **Create App**. If it asks you to register as a developer first, accept and verify your phone or email.
   - **App details:** App name **Padharoji Social**, and your email as contact. Click **Next**.
   - **Use cases:** pick **"Manage messaging & content on Instagram"**. Click **Next**.
   - **Business:** Meta requires a business portfolio for the Instagram API. If you don't have one, click **Create a business portfolio** (or open https://business.facebook.com/ → **Create a business portfolio**). Name it **Padharoji**, add your name and a business email, and confirm the email. Then refresh this screen, select **Padharoji**, and click **Next**.
   - On the last screens, click **Next / Go to dashboard / Create app**. It may ask for your Facebook password.
3. In the app dashboard, open **Use cases → Instagram API → API setup with Unified login**. **Skip section 1** ("Configure your app"). It's only needed when other people log in, and we only post to our own account.
4. Make @padharoji.co.in an Instagram Tester (needed before section 2 works):
   - Click the **Roles** link in section 2 (or **App roles → Roles**), then **Add People → Instagram Tester**, type **padharoji.co.in**, and submit.
   - Open https://www.instagram.com/accounts/manage_access/ logged in as @padharoji.co.in, go to the **Tester invites** tab, and click **Accept**.
   - Back in the app, expand **2. Generate access tokens**, click **Add account**, and log in as @padharoji.co.in. Allow the permissions (instagram_business_basic and instagram_business_content_publish).
5. Click **Generate token** next to the account. Copy:
   - the **access token**, which goes into `IG_TOKEN` in Step 4, and
   - the **Instagram user ID** shown next to the account, which goes into `IG_USER_ID`.
6. Leave the app in **Development** mode. That's enough to post to your own account, and no app review is needed.

Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/

Never paste the token into chat, email or a file. It goes only into GitHub secrets.

## Step 3: Create the public storage folder in Supabase

1. Open https://supabase.com/dashboard and pick the **weddingstay** project.
2. Go to **Storage → New bucket**. Name it **social**, turn **Public bucket** on, and save.
3. Go to **Project Settings → API** (or **API Keys**). Copy:
   - the **Project URL**, which goes into `SUPABASE_URL`, and
   - the **service_role** key, which goes into `SUPABASE_SERVICE_KEY`. Keep this key secret.

The bucket only holds the post images and videos. It doesn't touch the app's data.

## Step 4: Add the secrets to GitHub

1. Open https://github.com/harsh6768/padharoji-social/settings/secrets/actions
2. Click **New repository secret** four times and add:

| Name | Value |
| --- | --- |
| `IG_USER_ID` | Instagram user ID from Step 2 |
| `IG_TOKEN` | Access token from Step 2 |
| `SUPABASE_URL` | Project URL from Step 3 |
| `SUPABASE_SERVICE_KEY` | service_role key from Step 3 |

## Step 5: Test it

1. Open https://github.com/harsh6768/padharoji-social/actions
2. Click **Post to Instagram → Run workflow**.
3. With nothing due, it should finish green and print `0 posted`. That confirms the job runs.
4. The first real post goes out at the first approved post's time.

## Every week

1. Look at the preview of next week's posts and say OK (or ask for changes).
2. The approved week is added to `queue/` with `"status": "approved"`.
3. Check the Instagram account after each post if you like. To stop one post, change its status back to `preview` before its time. To pause everything, go to **Actions → Post to Instagram → ⋯ → Disable workflow**.

## Every 50 days: renew the token

The Instagram token lasts 60 days. Before it expires, repeat **Step 2, item 5** (Generate token) and replace the `IG_TOKEN` secret. Put a reminder in your calendar for 50 days after you create the token.

Docs: https://developers.facebook.com/docs/instagram-platform/reference/refresh_access_token/

## If a run fails

GitHub emails you. Open the failed run in **Actions** and read the last red line:

| Message contains | What to do |
| --- | --- |
| `OAuthException` or `access token` | The token has expired. Renew it (see above). |
| `upload ... 4xx` | Check `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` and that the `social` bucket is public. |
| `failed to process` | Instagram rejected the video. Check it's an H.264 MP4 in 9:16, at least 3 seconds long. |

After fixing the problem, click **Re-run jobs**. Posts that were already published stay marked `posted` and won't be posted again.

## Limits

- Instagram allows up to 100 API posts per 24 hours. We use 2.
- The API can't add Instagram library music, collabs or product tags. Do those by hand in the app.
- Scheduled GitHub runs can start a few minutes late.
