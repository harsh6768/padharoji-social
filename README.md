# padharoji-social

Posts Padharoji's Instagram (@padharoji.co.in) automatically, and the same posts to the Facebook Page "Padharoji" (part H). The schedule is planned week by week. Posts on hold have status `preview`.

- `queue/*.json`: one file per week. Each post has a date, a time (IST), a type (`image`, `carousel`, `reel`), its files in `media/`, a caption and a status.
- Status: `preview` (waiting for Harsh's OK) → `approved` (will post at its time) → `posted` (set by the job).
- `.github/workflows/post.yml` runs 3 times a day: 9:00 AM, 7:00 PM and 7:30 PM IST, plus 11:00 AM IST on Saturday and Sunday (weekends get 2 posts: 11 AM and 7 PM). Until 11 Dec 2026 it ran every 30 minutes, and that used up the free GitHub Actions minutes for this private repo, so GitHub refused every run ("recent account payments have failed or your spending limit needs to be increased"). In plain words: the robot checked so often that it ran out of free time. Technically: about 48 runs a day of 1-2 billed minutes each is more than the 2,000 free minutes a month. Schedule posts at 7 PM IST; for any other time, use Actions → Post to Instagram → Run workflow (manual runs also need minutes). It posts every approved item that is due and saves the new status back to the repo.
- If something fails, the run stops and GitHub emails you. A post is marked `posted` only after Instagram confirms it, so nothing is ever posted twice.
- Tests: `node --test`

## Post themes (locked by Harsh, 27 Nov 2026)

Each kind of post has its own colour, so the grid stays easy to read. Cover and closing slides use the theme. Middle slides stay ivory.

| Kind of post | Theme | Background | Text | Highlight |
| --- | --- | --- | --- | --- |
| Features and brand | Maroon (website colours) | `#801630` | cream `#fff7e8` | gold `#f6ac40` |
| Funny wedding posts (Hinglish) | Mehndi green | `#25573f` → `#163a2a` | cream `#fff7e8` | gold `#f6ac40` |
| Tips and recommendations | Lavender | `#ece4f7` → `#d6c8ef` | deep purple `#2e1a4f` | purple `#8a3fa0` |
| Traditions ("Shaadi across India") | Kesar cream | `#fff1dc` → `#fbd9b0` | dark brown `#4a1d12` | burnt orange `#b4461b` |
| Ads and launches (e.g. tagline "Shaadi matlab mehmaan. Mehmaan matlab Padharoji.") | Jamun (deep purple) | `#5b2a86` → `#3a1660` | cream `#fff7e8` | gold `#ffc24a` |
| Founder notes (personal posts from Harsh) | Blush pink | `#fde8ef` → `#f7c9d9` | dark plum `#4a1030` | rani pink `#c2185b` |

- Text colours follow a contrast check: dark backgrounds get light text, light backgrounds get dark text. Never black on blue, or white on yellow.
- Spare themes (not in use): sky blue (travel and stay), rani pink (special days), peacock blue. Marigold was tried and dropped.
- Ritual posts use our own illustrations (`source/illus.py`), never emoji.
- Every post goes to both Instagram and the Facebook Page.
- Source files for the slides: the project folder `brand/instagram/brand-posts/source/` (`themes.py` and `tips_themes.py` hold the colours).

---

# Setup guide (one time, about 30 minutes)

Do the parts in order: **A → B → C → D → E → F → G**. Each part says where to go, what to click, and what you should see at the end.

| Part | What | Where |
| --- | --- | --- |
| A | Make Instagram a Business account | Instagram app on your phone |
| B | Create a Meta business portfolio | business.facebook.com |
| C | Create the Meta app | developers.facebook.com |
| D | Link Instagram to the business portfolio | business.facebook.com |
| E | Create a configuration and generate the token | developers.facebook.com |
| F | Create the Supabase storage folder | supabase.com |
| G | Save 4 secrets in GitHub and test | github.com |

---

## A. Make the Instagram account a Business account

> **Why:** Instagram lets only Professional (Business or Creator) accounts post through its API. Personal accounts can't be automated.


*Where: the Instagram app on your phone, logged in as @padharoji.co.in.*

1. Tap your **profile picture** (bottom right).
2. Tap the **☰ menu** (top right) → **Settings and activity**.
3. Scroll to **For professionals** → **Account type and tools**.
4. Tap **Switch to professional account** → **Continue** through the intro screens.
5. Category: search for and pick **App page** → **Done**.
6. Choose **Business** (not Creator) → **Next**.
7. Contact details: add your support email, or tap **Don't use my contact info** → **Next**.
8. If it asks to connect a Facebook Page, tap **Skip**.
9. Fill in your profile: see [Instagram profile](#instagram-profile) below for the exact text.

✅ *Done when:* your profile shows a **Professional dashboard** button.

Help: https://help.instagram.com/502981923235522

---

## B. Create a Meta business portfolio

> **Why:** Meta now requires every app that uses the Instagram API to belong to a business portfolio. It's Meta's way of knowing which business owns the app and the accounts.


*Where: https://business.facebook.com/, logged in with your Facebook account.* Meta requires one for the Instagram API. It's free.

1. Click **Create a business portfolio** (or **Create account**).
2. Business portfolio name: **Padharoji**.
3. Enter your first name, last name and a business email you check.
   - **Website:** Meta asks for the business website, and it's required. Enter **https://padharoji.co.in**.
4. Click **Create** (or **Submit**).
5. Open the email from Meta and click **Confirm now**.

✅ *Done when:* you see the **Padharoji** portfolio in Meta Business Suite.

---

## C. Create the Meta app

> **Why:** The posting job talks to Instagram through a Meta "app". The app is what holds the permission to publish and gives out the token.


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

## D. Link Instagram to the business portfolio

> **Why:** The token in part E can only reach accounts that are in the portfolio. If @padharoji.co.in isn't linked, it won't show up in the token screen, and only your personal account appears.


*Where: https://business.facebook.com/settings (Business settings of the **Padharoji** portfolio).*

1. In the left menu, open **Accounts → Instagram accounts**.
2. Click **Add** (or **Connect your Instagram account**) → log in as **@padharoji.co.in** with its own Instagram username and password → allow.
   - The Instagram account doesn't need to use the same email as your Facebook account. It's linked by logging in.
   - If Instagram logs you in as your personal account, first log out at https://www.instagram.com/, then log in as padharoji.co.in.
   - Never pick your personal Instagram account in these screens. It would be shared with the Padharoji portfolio.

✅ *Done when:* padharoji.co.in is listed under **Instagram accounts** in the Padharoji portfolio.

---

## E. Create a configuration and generate the token

> **Why:** The configuration tells Meta what kind of access we want: a system-user token that never expires, with permission to publish. The token is the "password" the job uses to post.


*Where: the app dashboard → **Use cases** (pencil icon) → **Customize** next to the Instagram use case → **API setup with Unified login**.*

This makes a **system-user token that never expires**, so there's no renewal later.

1. In **1. Configure your app**, click **Create new configuration**.

   ![API setup with Unified login: Create new configuration](docs/images/e1-unified-login-create-configuration.png)

2. Name: **Padharoji posting**. Keep Login variation **General**, Access token **System-user access token**, Expiration **Never** → **Next**.

   ![Confirm configuration: system-user token that never expires](docs/images/e2-confirm-configuration.png)

3. **Assets:** select the Instagram account **padharoji.co.in**. The ad account is optional, so skip it.
   - Not listed? Finish part D, then refresh.
4. **Permissions:** keep **instagram_basic** and **instagram_content_publish** ticked. The ads, messages and comments ones aren't needed and can be unticked → **Create**.
5. Back on the page, select **Padharoji posting** in step 1's configuration box.
6. Expand **2. Generate access tokens** → **Generate token** next to padharoji.co.in → **Copy**.
   - Meta opens a login page. Choose **Continue with** your Facebook account (the one that owns the Padharoji portfolio):

     ![Log in to Business Tools: continue with your Facebook account](docs/images/e3-business-login.png)

   - Next, select the portfolio **Padharoji** and the Instagram account **padharoji.co.in**, skip the ad account, then click **Next** and allow everything. If only your personal Instagram account is listed, stop and do part D first.

     ![Choose the business assets: pick padharoji.co.in](docs/images/e4-choose-instagram-account.png)

7. Also copy the **Instagram account ID**: in the **2. Generate access tokens** table, it's the long blue number (about 17 digits, starting 1784…) under padharoji.co.in's name. This goes into `IG_USER_ID`.
   - Backup: open `https://graph.instagram.com/me?fields=user_id,username&access_token=` in your own browser with the token pasted at the end (IGAA tokens). It shows the ID. Don't share that link.
   - Look at the token's first letters: if it starts with **IGAA**, you'll also add the secret `IG_API_HOST` = `graph.instagram.com` in part G. If it starts with **EAA**, nothing extra is needed.
   - Leave **Webhook Subscription** off.
8. **Never** paste the token into chat, email, a doc or a file. It goes only into GitHub secrets (part G).

✅ *Done when:* you have the **account ID** (a number) and the **token** (long text) copied.

Docs: https://developers.facebook.com/docs/instagram-platform/content-publishing/

---

## F. Create the Supabase storage folder

> **Why:** Instagram doesn't accept uploaded files. It downloads each image and video from a public web link, so the job first puts them in a public folder.


*Where: https://supabase.com/dashboard → the **weddingstay** project.* Instagram downloads each image and video from a public link, so the job uploads them here first.

1. In the left menu, click **Storage** → **New bucket**.
2. Name: **social**. Turn **Public bucket** **on**. Leave everything else as is → **Save** (or **Create bucket**).
3. Get the **Project URL**: left menu **Project Settings** (gear icon) → **Data API** (or **API**). Copy the URL, which looks like `https://sztprfjtncfmftvsvpuc.supabase.co`. This goes into `SUPABASE_URL`.
4. Get the **service_role key**: **Project Settings → API Keys → Legacy API keys** (tab or section). Click **Reveal** next to **service_role** and copy it. It starts with `eyJ…`. This goes into `SUPABASE_SERVICE_KEY`.
   - Use this legacy key, **not** a new `sb_secret_…` key. Supabase Storage rejects the new secret keys from scripts ("JWS Protected Header is invalid").
   - Never use the `anon` / publishable key here.
   - **Why the legacy key (what happened on 22 Nov 2026):** we first saved a new `sb_secret_…` key. The setup check then failed with `JWS Protected Header is invalid`, because Supabase Storage only accepts a JWT key (the legacy service_role, `eyJ…`) from a script. To fix it, we copied the legacy **service_role** key, opened the GitHub secret `SUPABASE_SERVICE_KEY` → **Update** → pasted it → **Update secret**, and ran the setup check again.
5. Add both in GitHub, as in part G: `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.

✅ *Done when:* the **social** bucket shows a "Public" label, and you have the Project URL and the service_role key.

The bucket holds only post images and videos. It doesn't touch the app's data.

---

## G. Save the 4 secrets in GitHub and test

> **Why:** GitHub secrets keep the token and keys hidden. Only the posting job can read them, and nobody can see them again after saving, not even you.


*Where: https://github.com/harsh6768/padharoji-social/settings/secrets/actions*

0. Stay on the **Secrets** tab and use the **Repository secrets** section. Ignore **Environment secrets**: no environment is needed, and that section is the one asking you to create one.
1. Click **New repository secret**. Name `IG_USER_ID`, Secret = the account ID from E7 → **Add secret**.
2. Click **New repository secret**. Name `IG_TOKEN`, Secret = the token from E6 → **Add secret**.
3. Click **New repository secret**. Name `SUPABASE_URL`, Secret = the Project URL from F3 → **Add secret**.
4. Click **New repository secret**. Name `SUPABASE_SERVICE_KEY`, Secret = the service_role key from F4 → **Add secret**.
5. Open https://github.com/harsh6768/padharoji-social/actions → **Post to Instagram** → **Run workflow** → tick **Only check the setup (posts nothing)** → **Run workflow**.
6. Wait about 1 minute and open the run. It should be green ✅ and show `Instagram OK: @padharoji.co.in` and `Supabase OK`. Nothing is posted.

✅ *Done when:* the test run is green. Setup is finished. The first approved post goes out at its time.

---

## H. Also post to the Facebook Page

> **Why:** many parents and relatives who plan Indian weddings use Facebook more than Instagram. Every post goes to the Page too: same photos, Reels and captions, right after Instagram. A Facebook failure is logged on the post (`fbError` in the queue) and never stops Instagram posting. Without the two secrets from H5, the job simply skips Facebook.

What we have (25 Nov 2026):

| Thing | Value |
| --- | --- |
| Business portfolio | Padharoji, ID `1157677683305888` |
| Facebook Page | Padharoji, ID `1490798000785134` |
| System user | `padharoji`, ID `61596979289051`, Admin |
| App | Padharoji Social |

### H1. Create the Facebook Page

*Where: https://business.facebook.com/latest/settings/pages/?business_id=1157677683305888 (Business Settings → Accounts → Pages)*

The Instagram setup (parts A to G) does **not** make a Page: the business portfolio is not a Page. On 25 Nov the list was empty:

![Business Settings → Pages: No Pages added](docs/images/h1-no-pages-yet.png)

1. Click **Add → Create a new Facebook Page**.
2. Name **Padharoji**. Category **Wedding planning service**.
3. Bio (101 characters max), the one that matches Instagram:
   ```
   Your wedding guests, sorted 🪔 RSVPs, hotel rooms, pickups and budget, made for Indian families.
   ```
4. Website `https://padharoji.co.in` (type it by hand). Username `padharoji.co.in` if free. Profile picture `docs/profile/profile-maroon.png`.
5. Copy the **Page ID**, the number shown under the Page name in the Pages list.

✅ *Done when:* the Pages list shows Padharoji.

### H2. Connect the Page to Instagram

*Where: Business Settings → Accounts → Instagram accounts → padharoji.co.in → Connected assets*

1. Connect the **Padharoji** Page.

### H3. Give the system user the Page

*Where: Business Settings → Users → System users → **padharoji***

The system user is the "robot" account the posting job acts as. Meta made it during part E.

1. Click the **⋯** button → **Assign assets**.
2. Left column **Facebook Pages** → tick **Padharoji**. It says "Missing permissions" until you switch one on.
3. Right column: switch on **Content** (this is what lets us post) and **Insights**. Leave Messages and Ads off → **Assign assets**.

   ![Assign assets: Facebook Pages → Padharoji → switch on Content](docs/images/h3-assign-page-content.png)

✅ *Done when:* the system user shows the Page under **Facebook Pages** with Content access:

![System user padharoji with the Padharoji Page assigned](docs/images/h3-system-user-has-page.png)

### H4. Give the system user the app, and the app Page access

Two things must be true before **Generate token** works. If either is missing, Meta says **"Assign an app role to the system user, or select another app to continue"**, or the `pages_…` permissions are missing from the list.

1. **The system user needs a role on the app.** Business Settings → **Accounts → Apps**:
   - Padharoji Social listed? Click it → **Assign people** → tick **padharoji** → **Full control** (or Develop app) → **Assign**.
   - Not listed? **Add → Connect an app ID**, paste the App ID (the ~15-digit number at the top of the app dashboard on developers.facebook.com), then do the step above.
   - Check: the system user's **Installed apps** tab now lists Padharoji Social.
2. **The app needs Page access.** https://developers.facebook.com/apps → **Padharoji Social** → **Use cases → Add use case → Manage everything on your Page → Add**. If it asks to **Customize**, make sure `pages_show_list`, `pages_manage_posts` and `pages_read_engagement` are added.

### H5. Generate the Facebook token and save the secrets

*Where: Business Settings → Users → System users → padharoji → **Generate token***

1. App **Padharoji Social**, expiry **Never** → **Next**.
2. Permissions: type `pages` in the search box. Tick everything we may need later, so we don't have to make a new token (our own Page and app, so no Meta review needed). Skip any that aren't listed; only the first three are needed today:
   - Posting: `pages_show_list`, `pages_manage_posts`, `pages_read_engagement`
   - Comments: `pages_read_user_content`, `pages_manage_engagement`
   - Reports: `read_insights`
   - Comment alerts: `pages_manage_metadata`
   - Instagram, so one token can do both later: `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`, `instagram_manage_insights`
   - `business_management`
   - **Leave off** anything for ads (`ads_…`) or messages (`pages_messaging`).
3. **Generate token** → **Copy**. It starts with `EAA`. Never paste it in chat, email or a file.
4. GitHub, in the **padharoji-social** repo (same page as part G): https://github.com/harsh6768/padharoji-social/settings/secrets/actions → **New repository secret**.
   > ⚠️ **Not the weddingstay repo.** On 25 Nov the secrets were first added to weddingstay by mistake, and the job saw them as empty. Check the address bar says `padharoji-social`, and that they land under **Repository secrets** (not Environment secrets or Variables), next to `IG_TOKEN`. Then you can delete the copies from weddingstay.

   - `FB_TOKEN` = the token
   - `FB_PAGE_ID` = `1490798000785134`
5. Actions → **Post to Instagram** → **Run workflow** → tick **Only check the setup** → **Run workflow**. The log should show `Facebook Page OK: Padharoji`.

✅ *Done when:* the check run shows `Facebook Page OK`.

> The job reads the Page's own token with `FB_TOKEN` on every run, so nothing else needs saving. Your Instagram token (`IG_TOKEN`) keeps working as it is.

### H6. Copy older posts to the Page (catch-up)

Actions → **Post to Instagram** → **Run workflow** → in **Copy old posts to the Facebook Page** type a number (`1` = just the next one) or `all` → **Run workflow**.

- Order comes from `fbOrder` on each post in `queue/` (lowest first). Harsh's order on 25 Nov: 1 logo post, 2 launch video (posted by hand on Instagram, added to the queue only for Facebook), 3 app tour Reel with Harsh's voiceover, 4 founder post. The speed Reel has `"fb": false`, so it stays off Facebook.
- A post with `fbOrder` goes to Facebook even if Instagram hasn't posted it yet; Instagram then posts it at its time and skips Facebook.
- Each copied post gets an `fbId`, so running it again never posts twice.
- Posts made by hand in the Instagram app that aren't in `queue/` can't be copied. Use **Share to Facebook** in the Instagram app for those.

How each type goes to Facebook: an image is a photo post, a carousel is one multi-photo post, a Reel is a Facebook Reel. Facebook's ID is saved on the post as `fbId`.

---

# Instagram profile

Fill these in on your phone: profile → **Edit profile**. Switch to a Business account first (part A).

| Field | What to put |
| --- | --- |
| Profile picture | `docs/profile/profile-maroon.png` (the paisley on maroon; reads best as a small circle) |
| Name | `Padharoji · Wedding Planner` (people can search this, 30 characters max) |
| Username | `padharoji.co.in` |
| Category | **App page** (Edit profile → Category) |
| Bio | below (copy it as 4 lines) |
| Link | `https://padharoji.co.in` in **Edit profile → Links → Add external link**, title **Padharoji**. Type it by hand. |
| Contact | Edit profile → Contact options → your support email |

Bio (150 characters max, and Instagram counts emojis and line breaks too). Put the website only in **Links**, not in the bio. This one fits easily:

```
Your wedding guests, sorted 🪔
RSVPs · Rooms · Pickups · Budget
Made for Indian families 👇
```

Another bio, warmer:

```
Padharo sa 🙏
Wedding guests, rooms and pickups
All in one calm place 👇
```

If Instagram still says it's too long, delete the last line.

**Link gotchas (what happened on 23 Nov 2026):**
- A link typed in the bio text is never clickable. Only the **Links** field makes a tappable link. So the bio has no link in it.
- Pasting `https://padharoji.co.in/?utm_source=instagram&utm_medium=bio` gave "Enter a valid link". The plain `https://padharoji.co.in`, typed by hand, worked. Pasted text can carry a hidden space or character. Instagram visits can still be seen in Google Analytics under the referral source `instagram.com`.

Story highlights (add later): How it works · Invites · Rooms · Pickups · Budget · FAQ.

Don't write "free" in the bio until the pricing is decided.

# Every week

1. Harsh gets a preview of the next batch of posts and says OK, or asks for changes.
2. The approved week is added to `queue/` with `"status": "approved"`.
3. To stop one post: change its status back to `preview` before its time.
4. To pause everything: **Actions → Post to Instagram → ⋯ → Disable workflow**. Enable it again the same way.

# Music on Reels

Instagram's API can't add songs from Instagram's music library, and it can't add or change a song after a Reel is posted. So the job mixes music into the video itself, just before posting.

- Tracks live in `music/` (MP3). List each one in `music/README.md` with where it came from.
- A Reel that already has its own sound (for example a voiceover) uses `"music": "none"` so nothing is mixed over it.
- Each Reel gets the next track by date, so two days in a row never share a track.
- To choose a track for one Reel, add `"music": "shehnai-soft.mp3"` to it in the queue. For no music, add `"music": "none"`.
- No files in `music/`? Reels post silent, as before.
- Free places for tracks you may use for a business: Pixabay Music (pixabay.com/music), Mixkit (mixkit.co/free-stock-music), and Free Music Archive (CC0 or CC BY only, never "NC"). Not the YouTube Audio Library, and never Bollywood songs.
- To add tracks: github.com/harsh6768/padharoji-social → **Add file** → **Upload files** → drop them into `music/` → **Commit changes**.
- Want a trending song on a Reel? Set that Reel to `preview` so it isn't auto-posted, and post it by hand from the Instagram app with the song.

# The token

The system-user token from part E never expires. If it stops working (for example, someone removed the app's access), repeat **E5 to E6** and update the `IG_TOKEN` secret (**Update** → paste → **Update secret**).

If you ever use an Instagram-login token instead (it starts with `IGAA` and lasts 60 days), also add a secret `IG_API_HOST` = `graph.instagram.com`.

# If a run fails

GitHub emails you. Open the failed run in **Actions** and read the last red line:

| Message contains | What to do |
| --- | --- |
| `OAuthException` or `access token` | The token is wrong or was revoked. Make a new one (see "The token"). |
| `upload ... 4xx` | Check `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (must be the legacy service_role key, `eyJ…`), and that the `social` bucket is public. |
| `ffmpeg` | A music file is broken. Replace it, or set `"music": "none"` on that Reel. |
| `add the FB_PAGE_ID and FB_TOKEN secrets first`, or the check shows no `Facebook Page OK` line | The secrets aren't in this repo. They must be **Repository secrets** in padharoji-social (not weddingstay), named exactly `FB_PAGE_ID` and `FB_TOKEN`. |
| `facebook failed` | Instagram still posted. Check `FB_TOKEN` (step H4) and that the system user has the Page (H3). That post won't be re-sent to Facebook; share it by hand from the Instagram app if you want it there. |
| `failed to process` | Instagram rejected the video. Check it's an H.264 MP4 in 9:16, at least 3 seconds long. |

After fixing it, click **Re-run jobs**. Posts already published stay `posted` and won't be posted again.

# Limits

- Instagram allows up to 100 API posts per 24 hours. We use 2.
- The API can't add Instagram library music, collabs or product tags. Do those by hand in the app.
- Scheduled GitHub runs can start late. On 23 Nov the 8:30 PM run started at 12:24 AM, so the job now checks every 30 minutes. A post can still go out a little after its time.

## I. Outside timer (cron-job.org), so posts go out on time

> **Why:** GitHub's own timer (`schedule:` in post.yml) often starts runs hours late or skips them. On 28 Nov it skipped every run from 7:34 AM to 3 PM, so the 10 AM post went out 5 hours late. cron-job.org (free) starts the job every 30 minutes instead. GitHub's timer stays on as a spare. Two runs never post the same item: `concurrency: post` makes them wait in line, and each run reads the queue after the previous one saved it.

### I1. Make a GitHub token that can only start this workflow

*Where: https://github.com/settings/personal-access-tokens/new*

1. **Token name:** `cron-job padharoji-social`
2. **Expiration:** Custom → one year from today. Put a reminder in your calendar to renew it.
3. **Resource owner:** harsh6768
4. **Repository access:** Only select repositories → **padharoji-social**
5. **Permissions → Repository permissions → Actions:** Read and write. Leave everything else as it is.
6. **Generate token** and copy it (starts with `github_pat_`). Never paste it in a chat.

### I2. Create the timer on cron-job.org

*Where: https://console.cron-job.org/signup (free account), then **Create cronjob***

1. **Title:** Padharoji posting
2. **URL:** `https://api.github.com/repos/harsh6768/padharoji-social/actions/workflows/post.yml/dispatches`
3. **Execution schedule:** Custom → Minutes: `1,31` (every hour, every day). Time zone: **Asia/Kolkata**.
4. **Advanced** tab:
   - **Request method:** POST
   - **Headers** (add 3):
     - `Accept` = `application/vnd.github+json`
     - `Authorization` = `Bearer ` + your token (with a space after Bearer)
     - `X-GitHub-Api-Version` = `2022-11-28`
   - **Request body:** `{"ref":"main"}`
5. **Save**, then **Test run**.

✅ *Done when:* the test shows **204 No Content**, and GitHub → padharoji-social → Actions shows a new **Post to Instagram** run (event: workflow_dispatch).

## J. Voiceovers with ElevenLabs

Reel voiceovers are made by the **Voiceover** workflow (`.github/workflows/voiceover.yml`, code in `voice/tts.mjs`). It sends each line of a script to ElevenLabs and saves the MP3s in `voice/out/<script name>/`. Claude then puts them under the video.

One-time setup:

1. In ElevenLabs (website, not the phone app), open https://elevenlabs.io/app/settings/api-keys and click **Create API key**. Name it "Padharoji Reels" and allow only **Text to Speech** and **Voices (read)**.
2. In GitHub, open https://github.com/harsh6768/padharoji-social/settings/secrets/actions, click **New repository secret**, set the name to `ELEVENLABS_API_KEY`, paste the key and save. Never paste the key in chat. (The secret is saved as `ELAVANLAB_API_KEY`; the workflow accepts that spelling too.)

Using it:

- Run the workflow with `script` = `voices` to list your voices and Hindi voices in `voice/voices.txt`.
- Run it with `script` = `voice/tagline.json` (or `voice/product.json`) and a `voice` id to make the MP3s.
- Scripts are JSON: `{ "voice": "<id>", "lines": [{ "id": "1", "text": "..." }] }`. Write Hindi in Devanagari for the most natural voice. Model: Eleven Multilingual v2.

Done when: `voice/out/tagline/1.mp3` and the others appear in the repo after a run.

### Trial Reels

Add `"trial": true` to a Reel in the queue to post it as an Instagram **Trial Reel**: it is shown to non-followers first, and Instagram shares it with followers automatically if it does well (`graduation_strategy: SS_PERFORMANCE`). Reels with a voiceover also need `"music": "none"`, or the job replaces the voice with a music track. The Facebook copy is posted as a normal Reel.

Note (29 Nov 2026): Instagram refused our first trial Reel: "The Instagram account does not meet the trial reel follower requirement" (error subcode 2207081). Trial Reels through the API only work once the account has enough followers.
