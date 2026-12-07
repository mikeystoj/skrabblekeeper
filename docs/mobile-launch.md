# Launching the Skrabble Keeper mobile app

A step-by-step checklist for getting the app in `mobile/` onto the Apple App Store and Google
Play. It is written for someone who has not shipped an app before. Work through it in order:
the steps that involve waiting (account approval, the 14-day Google test, payment setup) come
first so they run while you do the rest.

Store web pages change their menus often. Where this guide says "look for …", the exact button
name or place may differ slightly; search the page or the store's help for that phrase.

All listing text (description, keywords, privacy answers, in-app purchase names in 5
languages) is ready to paste from [`mobile/STORE_LISTING.md`](../mobile/STORE_LISTING.md).

## Values you will type again and again

| What | Value |
| --- | --- |
| App name | `Skrabble Keeper` |
| Bundle ID (iOS) and package name (Android) | `com.skrabblekeeper.app` |
| In-app product ID (both stores) | `skrabble_keeper_pro_lifetime` |
| Product type | Apple: **Non-Consumable**. Google: **One-time product** (in-app product) |
| Price | $9.99 (USD) tier |
| RevenueCat entitlement | `pro` |
| RevenueCat offering | `default`, with one **Lifetime** package |
| Support URL | `https://www.skrabblekeeper.com/support` |
| Privacy policy URL | `https://www.skrabblekeeper.com/privacy` |
| Support email | `support@skrabblekeeper.com` |
| API base URL | `https://www.skrabblekeeper.com` |

Keep a password manager note with every key and ID you create below. Never paste the
RevenueCat **secret** key, the `.p8` file or the Google service-account JSON into the app or
into git (`mobile/.gitignore` already ignores `*.p8`; keep the JSON outside the repo).

---

## Phase 1: Start the long waits (day 1)

### 1. Apple Developer Program ($99 per year)

1. Go to `developer.apple.com/programs` and click **Enroll**. Sign in with the Apple ID you
   want to own the app (use one you will keep forever; it can't easily be changed).
2. Choose the account type:
   - **Individual**: quickest (often approved within a day or two). The store shows your
     personal legal name as the seller.
   - **Organization**: the store shows your company name. You need a legal entity and a free
     **D-U-N-S number** for it (look up or request one through Apple's D-U-N-S lookup page
     linked from the enrolment flow). Getting a D-U-N-S number can take up to about two weeks,
     so start now if you want this.
3. Pay the $99. Wait for the "Welcome to the Apple Developer Program" email.
4. Write down your **Team ID** (Apple Developer website → Membership details). It's 10
   characters, like `AB12CD34EF`.

### 2. Google Play Console ($25 one-time)

1. Go to `play.google.com/console/signup` and sign in with the Google account that will own
   the app.
2. Choose **Personal** or **Organization** (organization accounts need a D-U-N-S number too).
3. Pay the $25 fee and complete **identity verification** (government ID). This can take a few
   days. You may also have to verify a phone number and confirm you have an Android device.
4. **Important for new Personal accounts:** before Google lets you publish to Production, you
   must run a **closed test with at least 12 testers who stay opted in for 14 days in a row**.
   Only then can you click **Apply for production access** (look for it on the Dashboard).
   Google then reviews the application (usually a few days). Plan for about 3 weeks in total.
   Organization accounts don't have this rule.

   How to get 12 testers:
   - Ask friends, family and your regular game-night players. Each tester needs a Google
     account and an Android phone.
   - Collect their Gmail addresses in a Google Group (`groups.google.com`, create a group
     like `skrabble-keeper-testers`) or paste them as an email list in the closed test.
   - Post on the Skrabble Keeper website or social accounts asking for Android testers.
   - Recruit 15–20, so you still have 12 if a few people drop out. Testers must **stay
     opted in** for all 14 days; if the count drops below 12 the clock can reset.
   - Ask testers to actually open the app a few times; Google asks about tester engagement
     in the production application.

   You'll set up the closed test itself in step 20, once you have a build. Get the testers
   lined up now.

### 3. Expo account (free)

1. Sign up at `expo.dev`. The free plan includes a limited number of cloud builds per month,
   which is enough for launch. (A paid plan only gives faster/more builds.)
2. Pick a username or organization name; your project will live under it.

### 4. RevenueCat account (free to start)

1. Sign up at `revenuecat.com`. RevenueCat is free until your app earns $2,500 in tracked
   revenue per month; check their pricing page for the current terms.
2. You'll create the project in Phase 3.

### 5. Apple: agreements, tax and banking (needed before any in-app purchase works)

As soon as your Apple membership is active:

1. Sign in to **App Store Connect** (`appstoreconnect.apple.com`).
2. Open **Business** (previously "Agreements, Tax, and Banking").
3. Accept the **Paid Applications** agreement. Add a **bank account** and complete the **tax
   forms** (US: W-9; outside the US: W-8BEN and possibly a US tax form). In-app purchases will
   not load in the app, even in testing, until the agreement status is **Active**. Approval of
   bank details can take a day or more.

### 6. Apple: App Store Small Business Program (15% instead of 30%)

1. Go to `developer.apple.com/app-store/small-business-program` and click **Enroll**.
2. Fill in the form (you qualify if your earnings were under $1M in the previous year).
3. The lower 15% commission applies from after you're approved, so enrol early.

### 7. Google: payments profile

1. In Play Console, look for **Settings → Payments profile** (or "Set up a merchant account").
2. Create the payments profile and add bank details. You need it before you can create a paid
   in-app product.
3. Google's service fee is **15% on the first $1M (USD) of earnings each year**, automatically
   for all developers. You don't need to apply.

---

## Phase 2: Web/server changes (do this before anyone can buy in the app)

The app relies on new server pieces in this repo. Do these in this order.

### 8. Supabase: run the migration

1. Open your Supabase project → **SQL Editor** → **New query**.
2. Paste the full contents of `supabase/migrations/20261207_app_store_licenses.sql` and click
   **Run**. It adds `source` and `store_transaction_id` columns to `licenses` and makes `email`
   optional. It is safe to run more than once.
3. Check **Table Editor → licenses**: you should see the two new columns.

Do this **before** deploying the web changes, because the new code expects those columns.

### 9. Vercel: add the RevenueCat secret and deploy

You need the RevenueCat secret key from step 15 for this. You can deploy the web changes now
and add the key later; until the key is set, `/api/app-license` returns an error for real
requests (the website itself is unaffected).

1. Vercel → your project → **Settings → Environment Variables**.
2. Add `REVENUECAT_SECRET_API_KEY` = your RevenueCat **secret API key (v1)**, starting with
   `sk_`. Tick **Production** (and Preview if you test there).
3. Merge this branch and let Vercel deploy (or click **Redeploy** if you added the variable
   after deploying; variables only apply to new deployments).
4. Check:
   - `https://www.skrabblekeeper.com/privacy` shows the privacy policy.
   - `https://www.skrabblekeeper.com/support` shows the support page.
   - In a terminal, check that the secret key works:
     ```bash
     curl -i -X POST https://www.skrabblekeeper.com/api/app-license \
       -H 'Content-Type: application/json' -d '{"appUserId":"setup-check"}'
     ```
     - `HTTP/2 403` with `{"error":"No active Pro purchase"}`: **the key works** (the server
       reached RevenueCat, and the made-up user `setup-check` has no purchase, as expected).
       RevenueCat may list `setup-check` as a customer afterwards; that's harmless.
     - `HTTP/2 500` with `{"error":"Failed to issue license"}`: the key is **missing or wrong**.
       Re-check `REVENUECAT_SECRET_API_KEY` (the secret v1 key, `sk_…`, not a public `appl_`/
       `goog_` key), save it, and **redeploy**, then run the check again.

---

## Phase 3: Create the apps and the products

### 10. App Store Connect: create the app

1. App Store Connect → **Apps** → **+** → **New App**.
2. Fill in:
   - Platforms: **iOS**
   - Name: `Skrabble Keeper` (if it's taken or rejected later, see "Trademark risk" below)
   - Primary language: **English (U.S.)**
   - Bundle ID: choose `com.skrabblekeeper.app`. If it isn't in the list, first register it at
     developer.apple.com → **Certificates, Identifiers & Profiles → Identifiers → +** → App IDs →
     Bundle ID **Explicit** `com.skrabblekeeper.app`. (EAS can also register it for you during
     the first build, after which it appears here.)
   - SKU: `skrabblekeeper-ios` (any unique text; customers never see it)
   - User access: **Full Access**
3. Open the new app and write down its **Apple ID** (App Information → General Information →
   Apple ID, a number like `6740000000`). This is the `ascAppId` you'll need for `eas submit`.
4. **App Information**: set Category **Utilities** (secondary **Entertainment**), and
   Content Rights ("does not contain third-party content" → answer honestly; the app uses no
   third-party content).
5. **App Privacy**: set the Privacy Policy URL, then answer the data questions exactly as in
   `mobile/STORE_LISTING.md` → "Apple App Privacy".
6. **Age Rating**: answer as in `STORE_LISTING.md` → "Age rating" (expected result 4+).
7. On the version page (1.0): paste the promotional text, description, keywords, support URL
   and marketing URL from `STORE_LISTING.md`. Screenshots come later (step 22).

### 11. App Store Connect: create the in-app purchase

1. In the app, look for **Monetization → In-App Purchases** → **+** (or "Create").
2. Type: **Non-Consumable**. Reference name: `Keeper Pro Lifetime`. Product ID:
   `skrabble_keeper_pro_lifetime` (exactly; it can never be changed or reused).
3. **Availability**: all countries.
4. **Price Schedule**: pick **$9.99** (USD) as the base price and let Apple set the other
   countries.
5. **App Store Localization**: add English (U.S.) with display name `Keeper Pro (Lifetime)` and
   description `Unlock all Pro features. Pay once.`. Add German, Spanish, French and Italian
   from the table in `STORE_LISTING.md`.
6. **Family Sharing**: leave **off**. (The server issues one license key per original purchase;
   the app was designed with Family Sharing off.)
7. **Review Information**: upload a screenshot of the Pro screen (take it in step 22; you can
   come back) and paste the review notes from `STORE_LISTING.md`.
8. Save. The status should become **Ready to Submit**. The very first in-app purchase is
   reviewed together with the app version: on the 1.0 version page, look for the
   **In-App Purchases** section and add it there before you submit.

### 12. App Store Connect: keys for RevenueCat

RevenueCat needs a key to check purchases with Apple.

1. App Store Connect → **Users and Access → Integrations** → **In-App Purchase** (key type).
2. Click **Generate** / **+**, name it `RevenueCat`, and download the `.p8` file. **You can only
   download it once.** Note the **Key ID** and the **Issuer ID** shown on that page.
3. (Recommended) Also on **Integrations → App Store Connect API**, create a team key with the
   **App Manager** role named `RevenueCat API`, download its `.p8`, and note Key ID and Issuer
   ID. RevenueCat can use it to import product details automatically.

### 13. Google Play Console: create the app

1. Play Console → **Create app**.
   - App name: `Skrabble Keeper`
   - Default language: **English (United States)**
   - App or game: **App**
   - Free or paid: **Free** (the Pro unlock is an in-app purchase)
   - Accept the declarations.
2. Work through the **Dashboard → Set up your app** tasks:
   - **Privacy policy**: `https://www.skrabblekeeper.com/privacy`
   - **App access**: "All functionality is available without special access"
   - **Ads**: **No, my app does not contain ads**
   - **Content rating**: questionnaire as in `STORE_LISTING.md` (expected: Everyone)
   - **Target audience**: 13–15, 16–17, 18+ (not under 13; see `STORE_LISTING.md`)
   - **Data safety**: answers as in `STORE_LISTING.md` → "Google Play Data safety"
   - **Government apps / financial features / health**: No / not applicable
   - **Store listing**: name, short description, full description from `STORE_LISTING.md`;
     category **Tools**; contact email `support@skrabblekeeper.com`; graphics in step 22.

Google only lets you create an in-app product **after you've uploaded a build that includes the
billing library** (this app does, through RevenueCat). So the Google product is created in
step 20, after the first build.

### 14. Google: service account for RevenueCat

RevenueCat needs a Google Cloud service account to verify Android purchases.

1. Follow RevenueCat's guide "Creating Play Service Credentials" (search their docs for that
   title); it has current screenshots. In short:
   1. In Google Cloud Console, create (or pick) a project, and enable the **Google Play
      Android Developer API** and the **Google Play Developer Reporting API**.
   2. Create a **service account**, then create a **JSON key** for it and download it.
   3. In Play Console → **Users and permissions** → **Invite new users**, enter the service
      account's email address and grant at least **View app information and download bulk
      reports**, **View financial data, orders and cancellation survey responses**, and
      **Manage orders and subscriptions**, for this app (or the whole account).
2. Upload the JSON to RevenueCat in step 15.
3. **Expect a delay:** new service-account credentials often take **24–36 hours** to start
   working. RevenueCat shows "credentials need attention" until then. That's normal; carry on.

Keep this JSON file; you can reuse the same service account for `eas submit` (step 24) if you
also give it **Release** permissions (release to testing tracks / production), or make a second
one just for EAS.

### 15. RevenueCat: project, products, entitlement, offering

1. Create a **Project** named `Skrabble Keeper`.
2. **Add an app → App Store**: bundle ID `com.skrabblekeeper.app`. Upload the **In-App
   Purchase Key** `.p8` with its Key ID and Issuer ID (step 12). If asked, also upload the App
   Store Connect API key.
3. **Add an app → Play Store**: package `com.skrabblekeeper.app`. Upload the service-account
   JSON (step 14).
4. **Products**: add `skrabble_keeper_pro_lifetime` for the App Store app, and the same ID for
   the Play Store app (you can add the Play one once it exists in Play Console, step 20).
5. **Entitlements** → **+ New**: identifier `pro`, description `Keeper Pro`. Attach **both**
   products to it.
6. **Offerings** → **+ New**: identifier `default`, description `Default`. Make it the
   **current** offering. Add a package of type **Lifetime** and attach both products to it
   (App Store product and Play Store product).
7. **API keys** (Project settings → API keys):
   - Copy the **public** Apple SDK key (starts with `appl_`) → `EXPO_PUBLIC_RC_IOS_KEY`.
   - Copy the **public** Google SDK key (starts with `goog_`) → `EXPO_PUBLIC_RC_ANDROID_KEY`.
   - Copy the **secret** API key, **v1** (starts with `sk_`) → Vercel `REVENUECAT_SECRET_API_KEY`
     (step 9). Never put the secret key in the app.

---

## Phase 4: Build the app with EAS

All commands run from the repo on your computer. You need Node.js installed.

### 16. Install EAS CLI and link the project

```bash
npm i -g eas-cli          # or use "npx eas-cli@latest <command>" each time instead
cd mobile
npm install
eas login                 # your Expo account from step 3
eas init                  # creates the project on expo.dev and prints a project ID
```

`app.config.ts` is a dynamic config, so `eas init` can't write the project ID into it for you.
It reads it from the `EAS_PROJECT_ID` environment variable. The simplest reliable fix: open
`mobile/app.config.ts` and change the first line to use your ID as the default (project IDs are
not secret):

```ts
const easProjectId = process.env.EAS_PROJECT_ID ?? 'paste-your-project-id-here';
```

Commit that change. (Alternatively set `EAS_PROJECT_ID` in your shell and as an EAS environment
variable, but the hard-coded default avoids "project not configured" errors.)

### 17. Set the app's environment variables on EAS

The app reads five public values. Set each for all three environments (the build profiles in
`mobile/eas.json` use `development`, `preview` and `production`). Get the Supabase values from
Supabase → **Project Settings → API** (the project URL and the **anon public** key, the same
ones the website uses as `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

```bash
cd mobile
eas env:create --name EXPO_PUBLIC_API_BASE_URL --value https://www.skrabblekeeper.com \
  --environment development --environment preview --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value https://YOURPROJECT.supabase.co \
  --environment development --environment preview --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value YOUR_ANON_KEY \
  --environment development --environment preview --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_RC_IOS_KEY --value appl_XXXXXXXX \
  --environment development --environment preview --environment production --visibility plaintext
eas env:create --name EXPO_PUBLIC_RC_ANDROID_KEY --value goog_XXXXXXXX \
  --environment development --environment preview --environment production --visibility plaintext
eas env:list --environment production   # check all five are there
```

(Use `plaintext`, not `secret`: `EXPO_PUBLIC_*` values are built into the app and are public
anyway.)

For running locally with `npx expo start`, copy `mobile/.env.example` to `mobile/.env` and fill
in the same values (`.env` is git-ignored).

### 18. Development build on your own phone

RevenueCat purchases **do not work in Expo Go**. You need a development build.

```bash
cd mobile
eas build --profile development --platform ios       # and/or --platform android
```

- iOS: EAS asks to log in to your Apple account and offers to create certificates and a
  provisioning profile; say **yes**. To install on your iPhone you must register it: run
  `eas device:create` first and follow the link on the phone. Recent iOS versions also need
  **Developer Mode** turned on (Settings → Privacy & Security → Developer Mode).
- Android: EAS creates a signing key for you (say **yes**). Install the build from the link /
  QR code EAS shows.
- Then on your computer run `npx expo start` in `mobile/` and open the project from the dev
  build on the phone.

**If the first iOS build fails** in the "Install pods" or Xcode build step:
- Open the build on expo.dev and read the first red error in the logs.
- `react-native-purchases` v12 pulls RevenueCat's iOS SDK through Swift Package Manager / pods.
  Errors that mention `RevenueCat`, `PurchasesHybridCommon` or "package resolution" are usually
  fixed by rebuilding with a clean cache: `eas build --profile development --platform ios
  --clear-cache`.
- Run `npx expo-doctor` in `mobile/` and fix anything it reports (`npx expo install --fix`
  aligns package versions).
- Check RevenueCat's React Native installation docs for the Xcode version they currently
  require, and make sure `eas.json` isn't pinning an older build image.
- If it still fails, search the exact error on the RevenueCat community or the
  `react-native-purchases` GitHub issues.

**In-App Purchase capability (iOS):** EAS syncs capabilities from the app config to your App ID
when it builds. In-App Purchase is enabled by default for every App ID, so nothing is needed
in code. To confirm: developer.apple.com → Identifiers → `com.skrabblekeeper.app` → **In-App
Purchase** should be ticked.

### 19. Test purchases in the sandbox (no real money)

**iOS:**
1. App Store Connect → **Users and Access → Sandbox → Test Accounts** → **+**. Create a tester
   with an email address you control that is **not** an existing Apple ID.
2. On the iPhone: Settings → **App Store** → scroll to **Sandbox Account** (or Settings →
   Developer → Sandbox Apple Account) → sign in with the sandbox tester.
3. Open the development build → **Keeper Pro** → **Unlock Pro**. The price should show and
   the purchase sheet should say it's a sandbox purchase. Buy it.
4. Check: Pro unlocks; **Manage License** shows an `SK-` key and "Purchased in the App
   Store"; the purchase appears in RevenueCat → Customers (sandbox data toggle on); and a
   row appears in Supabase `licenses` with `source = app_store`.
5. Delete and reinstall the app, tap **Restore Purchases**: the **same** `SK-` key must come
   back.

If the price doesn't load: check the Paid Applications agreement is Active (step 5), the
product is "Ready to Submit" (step 11), the RevenueCat offering `default` is current with the
product attached (step 15), and that `EXPO_PUBLIC_RC_IOS_KEY` is set (step 17). New products
can take a few hours to become available in the sandbox.

**Android:** see step 20 (Google needs the app on a testing track first).

### 20. Production builds, the first Android upload, and the closed test

```bash
cd mobile
eas build --profile production --platform all
```

When it finishes you get an `.ipa` (iOS) and an `.aab` (Android).

**Android, first upload (must be done by hand once):**
1. Download the `.aab` from the build page on expo.dev.
2. Play Console → **Test and release → Testing → Internal testing** → **Create new release** →
   upload the `.aab`. If asked about **Play App Signing**, accept (Google manages the signing
   key). Release name: `1.0.0`. Release notes: the "What's New" text. **Save** and **roll out**
   to internal testing.
3. Add yourself (and anyone helping) as internal testers, open the opt-in link on your Android
   phone, and install the app from Play.

**Android in-app product (now that a build is uploaded):**
1. Play Console → your app → **Monetize → Products → In-app products** (look for "One-time
   products") → **Create product**.
2. Product ID `skrabble_keeper_pro_lifetime`, name `Keeper Pro (Lifetime)`, description
   `Unlock all Pro features. Pay once.`, price **$9.99** (let Google convert other currencies).
   Add the 4 translations from `STORE_LISTING.md`. **Activate** the product.
3. Add it to RevenueCat (step 15, items 4–6) if you haven't yet.

**Android sandbox testing:**
1. Play Console → **Settings → License testing**: add the Gmail addresses of everyone testing.
   License testers can buy without being charged.
2. On a phone signed in with a license-tester account, install from the internal testing link,
   buy Pro, check the key shows "Purchased on Google Play", then uninstall, reinstall and
   **Restore Purchases**: same key.
3. If purchases say the item isn't available, wait (new products can take a few hours) and
   check the service-account credentials in RevenueCat (they can take 24–36 hours, step 14).

**Closed test (new personal accounts):**
1. Play Console → **Testing → Closed testing** → create a track (or use the default "Alpha"),
   add your testers' email list or Google Group (step 2), and **promote** the internal release
   to it (or upload the same `.aab`).
2. Send testers the opt-in link. Each must accept, then install from Play.
3. Keep at least 12 testers opted in for 14 days straight. Then on the Dashboard click **Apply
   for production access** and answer the questions about your testing.

### 21. TestFlight (iOS beta, optional but recommended)

```bash
eas submit --platform ios --profile production --latest
```

The build appears in App Store Connect → **TestFlight** after processing (10–30 minutes). Add
yourself under **Internal Testing**, install the **TestFlight** app on your phone, and test the
real build. TestFlight purchases are also free sandbox purchases.

---

## Phase 5: Screenshots and graphics

### 22. Required images

**App Store** (portrait, PNG or JPG, 1–10 per size):

| Device size | Pixel size (portrait) | Needed? |
| --- | --- | --- |
| iPhone 6.9" | 1320 × 2868 (or 1290 × 2796) | Yes |
| iPhone 6.5" | 1284 × 2778 (or 1242 × 2688) | Only if you don't upload 6.9"; uploading both is safe |
| iPad 13" | 2064 × 2752 (or 2048 × 2732) | Yes, because `supportsTablet` is `true` in `mobile/app.config.ts` |

If you don't want to make iPad screenshots, set `supportsTablet: false` in
`mobile/app.config.ts` before the production build. The app then runs on iPad only in iPhone
compatibility mode, and Apple doesn't ask for iPad screenshots.

**Google Play:**
- Phone screenshots: 2–8, portrait 9:16, at least 1080 px wide recommended (for example
  1080 × 1920 or larger).
- App icon: **512 × 512** PNG (32-bit, up to 1 MB).
- Feature graphic: **1024 × 500** PNG or JPG, no transparency. Use the logo on the cream
  background (`#faf8f5`) with the navy (`#1e3a5f`) wordmark.

**How to capture from the iOS Simulator** (needs a Mac with Xcode):
1. Build a simulator version: `eas build --profile development-simulator --platform ios`
   (this profile is already in `mobile/eas.json`). When it finishes, choose to install it on
   the simulator, or download it and drag the `.app` onto a running simulator.
2. Open Simulator → **File → Open Simulator** → pick an iPhone **Pro Max** model (6.9") and,
   for iPad, an **iPad Pro 13-inch**.
3. Run `npx expo start` in `mobile/`, press `i`, set up a nice-looking game (3–4 players, a few
   words on the board, the scoreboard, the Pro screen).
4. Press **Cmd + S** in Simulator to save a full-resolution screenshot to the Desktop. These are
   already the exact store size.

Suggested 5 screenshots: the board mid-game; the Place a Word sheet; the scoreboard; the end of
game / winner screen; the Pro screen. Use the same shots for Android (capture on an Android
emulator in Android Studio, or a real phone).

**Icons:** the current files in `mobile/assets/` were upscaled from a 512 px source, so they
may look slightly soft on high-resolution screens. Before submitting, ask a designer (or
export from `public/SkrabbleKeeperLogo.svg`) for a sharp **1024 × 1024** master and replace:

| File | Size | Notes |
| --- | --- | --- |
| `mobile/assets/icon.png` | 1024 × 1024 | iOS app icon. **No transparency**, no rounded corners (Apple rounds them) |
| `mobile/assets/adaptive-icon.png` | 1024 × 1024 | Android adaptive icon foreground, transparent background, logo inside the centre ~66% (the edges get cropped into circles/squircles) |
| `mobile/assets/splash-icon.png` | 1024 × 1024 | Splash screen logo, transparent background (shown at 200 px wide on cream) |
| Play Console icon (upload, not in repo) | 512 × 512 | Export from the same master |

Then rebuild (`eas build --profile production --platform all`).

---

## Phase 6: Final checks and submit

### 23. Manual checks before submitting

Test on real devices with the production/TestFlight/internal-testing build:

- [ ] **Small iPhone (iPhone SE / mini, 375 pt wide)**: open **Place a Word** and type a word.
      The input and the **Place Word** button stay above the keyboard. The 15×15 board fits the
      screen width with no sideways scrolling.
- [ ] Same phone: open the **Word Checker** (Pro) and type; the field and result stay visible
      above the keyboard.
- [ ] **Android**: the same two checks. Also check nothing is hidden behind the status bar or
      the gesture/navigation bar (edge-to-edge display), and the keyboard doesn't cover inputs.
- [ ] Play a word with all 7 tiles: the **bingo** celebration shows and 50 points are added.
- [ ] **Turn timer** (Pro): set a limit, let it run out, pause and resume.
- [ ] Kill the app mid-game and reopen: the exact game resumes.
- [ ] **Offline**: turn on airplane mode, start a game, place words, end the game. Everything
      that's needed to play works; online features fail quietly.
- [ ] **Restore on a second device** (or after reinstalling): **Restore Purchases** returns the
      **same `SK-` key** and the game history is there.
- [ ] Cancel a purchase on the purchase sheet: no error message, not Pro.
- [ ] "I already have a license key" with a website key still works.
- [ ] Links to the privacy policy and support pages open.

### 24. Submit to the stores

1. Fill in the submit settings in `mobile/eas.json` (replace the empty `"production": {}` under
   `"submit"`):

   ```json
   "submit": {
     "production": {
       "ios": {
         "ascAppId": "6740000000",
         "appleTeamId": "AB12CD34EF"
       },
       "android": {
         "serviceAccountKeyPath": "/Users/YOU/secrets/skrabble-play-service-account.json",
         "track": "internal"
       }
     }
   }
   ```

   `ascAppId` is the Apple ID number from step 10; `appleTeamId` is your Team ID from step 1;
   `serviceAccountKeyPath` is the **absolute path** to the Google service-account JSON, kept
   **outside the repo** (for example in a `secrets` folder in your home directory; on a Mac,
   drag the file into Terminal to see its full path). It needs Release permissions, step 14. Keep `track` as `internal` at first; promote to
   closed / production in Play Console.

2. Submit the latest builds:

   ```bash
   cd mobile
   eas submit --platform ios --profile production --latest
   eas submit --platform android --profile production --latest
   ```

3. **App Store**: on the 1.0 version page, select the build, add the in-app purchase under
   **In-App Purchases**, fill in **App Review Information** (contact details; no demo account
   needed; paste the review notes from `STORE_LISTING.md`), and click **Add for Review** /
   **Submit**. Review usually takes 1–3 days. Choose "manually release" if you want to pick the
   launch day.
4. **Google Play**: once production access is approved (step 2), go to **Production → Create
   new release**, add the build from the library (or promote it from closed testing), and send
   it for review. First reviews can take up to a week.

### Trademark risk

SCRABBLE® is a registered trademark (Hasbro in the US and Canada, Mattel elsewhere). Apple
in particular may reject a name that resembles it. If review complains about the name:
1. Rename the app in the store listing to the backup name `Keeper: Word Game Score Pad` (in
   `STORE_LISTING.md`). The bundle ID doesn't need to change.
2. Optionally change `name` in `mobile/app.config.ts` to match (it's the name under the icon),
   rebuild and resubmit.
3. Always keep the trademark disclaimer at the end of the description, and never use
   "Scrabble" in the name, subtitle, keywords or screenshots.

---

## Phase 7: After launch

### 25. Update the website

1. The website's FAQ still answers "Is there a mobile app?" with "Not yet!". Update
   `t.infoModal.faq.mobileAppA` in all 5 files `src/lib/i18n/en.ts`, `de.ts`, `es.ts`, `fr.ts`,
   `it.ts` to say the app is available, with links to the App Store and Google Play listings.
   (Don't change `app.mobileAppA`; that's the app's own answer.)
2. Consider adding App Store / Google Play badges to the site footer or home page.
3. Later, consider a link from the US App Store version to buying Pro on the website. Since
   2025, US App Store rules allow apps to link to an external purchase page. Check Apple's
   current guidelines first; the app deliberately has no such link today.

### 26. Recommended follow-up

- **Upgrade Next.js**: the website build reports a security advisory for Next.js 16.4.3.
  Run the upgrade it suggests in a separate branch and redeploy.
- Watch RevenueCat → Overview for purchases and Supabase `licenses` for new `app_store` /
  `play_store` rows during the first week.
- Answer review messages in App Store Connect / Play Console quickly; resubmitting after a
  fix usually gets a faster review.

---

## Costs summary

| Item | Cost | When |
| --- | --- | --- |
| Apple Developer Program | $99 per year | Day 1, renews yearly |
| Google Play Console | $25 once | Day 1 |
| D-U-N-S number (organization accounts only) | Free | Before enrolling as an organization |
| Expo / EAS | Free plan (limited builds per month); paid plans optional | Build time |
| RevenueCat | Free until $2,500/month tracked revenue, then a small % (check their pricing) | Ongoing |
| Supabase, Vercel | Existing plans, no change | n/a |
| Apple commission | 15% with the Small Business Program (30% without) | Per sale |
| Google service fee | 15% on the first $1M per year | Per sale |
| Designer for a 1024 × 1024 icon master and feature graphic (optional) | Varies | Before submitting |

Rough time plan: week 1 accounts, payments and products; week 1–2 builds and sandbox testing;
weeks 2–4 Google closed test (14 days) and App Store review; launch when both are approved.
