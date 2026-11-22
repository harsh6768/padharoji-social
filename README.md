# padharoji-social

Posts Padharoji's Instagram (@padharoji.co.in) automatically, twice a day.

- `queue/*.json`: one file per week. Each post has a date, a time (IST), a type (`image`, `carousel`, `reel`), its files in `media/`, a caption and a status.
- Status: `preview` (waiting for Harsh's OK) → `approved` (will post at its time) → `posted` (set by the job).
- `.github/workflows/post.yml` runs at 12:30 PM and 8:30 PM IST. It posts every approved item that is due and saves the new status back to the repo.
- If something fails, the run stops and GitHub emails you. A post is marked `posted` only after Instagram confirms it, so nothing is ever posted twice.
- Tests: `node --test`

---

# Setup guide (one time, about 30 minutes)

Do the parts in order: **A → B → C → D → E → F → G**. Each part says where to go, what to click, and what you should see at the end.

| Part | What | Where |
| --- | --- | --- |
| A | Make Instagram a Business account | Instagram app on your phone |
| B | Create a Meta business portfolio | business.facebook.com |
| C | Create the Meta app | developers.facebook.com |
| D | Add Instagram as a tester and accept | developers.facebook.com + instagram.com |
| E | Generate the token | developers.facebook.com |
| F | Create the Supabase storage folder | supabase.com |
| G | Save 4 secrets in GitHub and test | github.com |

---

## A. Make the Instagram account a Business account

*Where: the Instagram app on your phone, logged in as @padharoji.co.in.*

1. Tap your **profile picture** (bottom right).
2. Tap the **☰ menu** (top right) → **Settings and activity**.
3. Scroll to **For professionals** → **Account type and tools**.
4. Tap **Switch to professional account** → **Continue** through the intro screens.
5. Category: search for and pick **App page** → **Done**.
6. Choose **Business** (not Creator) → **Next**.
7. Contact details: add your support email, or tap **Don't use my contact info** → **Next**.
8. If it asks to connect a Facebook Page, tap **Skip**.
9. Fill in your profile: **Edit profile** → name, bio and link (the text is in the plan doc: https://claude.ai/artifact/A6FLkR2CWtqF1G55zGUmn3).

✅ *Done when:* your profile shows a **Professional dashboard** button.

Help: https://help.instagram.com/502981923235522

---

## B. Create a Meta business portfolio

*Where: https://business.facebook.com/, logged in with your Facebook account.* Meta requires one for the Instagram API. It's free.

1. Click **Create a business portfolio** (or **Create account**).
2. Business portfolio name: **Padharoji**.
3. Enter your first name, last name and a business email you check.
4. Click **Create** (or **Submit**).
5. Open the email from Meta and click **Confirm now**.

✅ *Done when:* you see the **Padharoji** portfolio in Meta Business Suite.

---

## C. Create the Meta app

*Where: https://developers.facebook.com/apps/*

1. Click **My Apps** (top) → **Create App**.
   - If asked to register as a developer: accept the terms and verify your phone or email.
2. **App details:** App name **Padharoji Social**, contact email = your email → **Next**.
3. **Use cases:** select **Manage messaging & content on Instagram** → **Next**.
4. **Business:** select **Padharoji** (the portfolio from part B) → **Next**.
   - Not in the list? Refresh the page. It can take a minute to appear.
5. **Requirements / Overview:** click **Next**, then **Go to dashboard** (or **Create app**). Enter your Facebook password if asked.

✅ *Done when:* you're on the app dashboard with **Padharoji Social** at the top left.

---

## D. Add @padharoji.co.in as an Instagram Tester and accept

*Where: the app dashboard, then instagram.com.* Until the app is published, only "testers" can use it. That's fine, because we only post to our own account.

1. In the left icon menu, click **Use cases** (pencil icon) → **Customize** next to the Instagram use case.
2. In the left list, click **API setup with Unified login**.
   - You'll see **1. Configure your app** with a "Create new configuration" button. **Skip section 1.** It's only for when other people log in.
3. In **2. Generate access tokens**, click the blue **Roles** link (or the left menu → **App roles** → **Roles**).
4. Click **Add People** → choose **Instagram Tester** → type **padharoji.co.in** → **Add**.
5. On a computer, open https://www.instagram.com/accounts/manage_access/ logged in as @padharoji.co.in.
6. Click the **Tester invites** tab → find **Padharoji Social** → **Accept**.

✅ *Done when:* back in **App roles → Roles**, padharoji.co.in shows as an Instagram Tester (not "Pending").

---

## E. Generate the token

*Where: the app dashboard → Use cases → Customize → API setup with Unified login.*

1. Expand **2. Generate access tokens**.
2. Click **Add account** → log in as **@padharoji.co.in** → allow every permission it asks for (it must include **instagram_business_basic** and **instagram_business_content_publish**).
3. The account now shows in the list with a long number under or next to it. That's the **Instagram user ID**. Copy it somewhere temporary.
4. Click **Generate token** next to the account → tick "I understand" if asked → click **Copy**. The token is a long text starting with something like `IGAA…`.
5. Keep both values for part G. **Never** paste the token into chat, email, a doc or a file. It goes only into GitHub secrets.
6. Leave the app in **Development** mode. No app review is needed to post to your own account.

✅ *Done when:* you have the **user ID** (a number) and the **token** (long text) copied.

Docs: https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/

---

## F. Create the Supabase storage folder

*Where: https://supabase.com/dashboard → the **weddingstay** project.* Instagram downloads each image and video from a public link, so the job uploads them here first.

1. In the left menu, click **Storage** → **New bucket**.
2. Name: **social**. Turn **Public bucket** **on**. Leave everything else as is → **Save** (or **Create bucket**).
3. In the left menu, click **Project Settings** (gear icon) → **API** (or **API Keys**).
4. Copy the **Project URL** (looks like `https://xxxx.supabase.co`).
5. Copy the **service_role** key (click **Reveal** first). It's secret, like the Instagram token.

✅ *Done when:* the **social** bucket shows a "Public" label, and you have the Project URL and the service_role key.

The bucket holds only post images and videos. It doesn't touch the app's data.

---

## G. Save the 4 secrets in GitHub and test

*Where: https://github.com/harsh6768/padharoji-social/settings/secrets/actions*

1. Click **New repository secret**. Name `IG_USER_ID`, Secret = the user ID from E3 → **Add secret**.
2. Click **New repository secret**. Name `IG_TOKEN`, Secret = the token from E4 → **Add secret**.
3. Click **New repository secret**. Name `SUPABASE_URL`, Secret = the Project URL from F4 → **Add secret**.
4. Click **New repository secret**. Name `SUPABASE_SERVICE_KEY`, Secret = the service_role key from F5 → **Add secret**.
5. Open https://github.com/harsh6768/padharoji-social/actions → **Post to Instagram** → **Run workflow** → **Run workflow**.
6. Wait about 1 minute and open the run. It should be green ✅ and end with `0 posted` (nothing is due yet).

✅ *Done when:* the test run is green. Setup is finished. The first approved post goes out at its time.

---

# Every week

1. Harsh gets a preview of next week's 14 posts and says OK, or asks for changes.
2. The approved week is added to `queue/` with `"status": "approved"`.
3. To stop one post: change its status back to `preview` before its time.
4. To pause everything: **Actions → Post to Instagram → ⋯ → Disable workflow**. Enable it again the same way.

# Every 50 days: renew the token

The Instagram token lasts 60 days.

1. Put a calendar reminder for 50 days after part E.
2. Repeat **E1 to E4** to get a new token.
3. Open the GitHub secrets page → `IG_TOKEN` → **Update** → paste the new token → **Update secret**.

Docs: https://developers.facebook.com/docs/instagram-platform/reference/refresh_access_token/

# If a run fails

GitHub emails you. Open the failed run in **Actions** and read the last red line:

| Message contains | What to do |
| --- | --- |
| `OAuthException` or `access token` | The token has expired or is wrong. Renew it (see above). |
| `upload ... 4xx` | Check `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`, and that the `social` bucket is public. |
| `failed to process` | Instagram rejected the video. Check it's an H.264 MP4 in 9:16, at least 3 seconds long. |

After fixing it, click **Re-run jobs**. Posts already published stay `posted` and won't be posted again.

# Limits

- Instagram allows up to 100 API posts per 24 hours. We use 2.
- The API can't add Instagram library music, collabs or product tags. Do those by hand in the app.
- Scheduled GitHub runs can start a few minutes late.
