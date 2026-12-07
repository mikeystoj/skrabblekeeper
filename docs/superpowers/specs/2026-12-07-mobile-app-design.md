# Skrabble Keeper mobile app (iOS + Android, Expo): design

Date: 2026-12-07
Status: approved 2026-12-07

## Intent

Ship Skrabble Keeper in the App Store and Google Play. It must do everything the web app at
skrabblekeeper.com does, and make buying Pro frictionless. The owner chose native in-app
purchase (Apple/Google take 15%) over Stripe because a one-tap Face ID / fingerprint purchase
beats leaving the app to type an email and card, then pasting a license key back. Being in the
stores should also bring in players who would never find the website.

"Using Expo free" means the free Expo / EAS plan: free builds (with a monthly cap and a queue)
and free store submission. The unavoidable costs are the Apple Developer Program ($99/yr) and
Google Play Console ($25 once). RevenueCat is free up to $2.5k of revenue a month.

## Goals

- Native iOS and Android app, built with Expo, with feature parity with the web score keeper
  (inventory below).
- Pro sold as a one-time, non-consumable in-app purchase on both stores, with Restore Purchases.
- Pro bought in the app behaves exactly like Pro bought on the web: same `SK-XXXX-XXXX-XXXX`
  license, same cloud settings, saved players and game history in Supabase. The app key also
  works on the website.
- People who bought Pro on the web can enter their key in the app (allowed by Apple guideline
  3.1.3(b) "multiplatform services", because the app also sells Pro through in-app purchase).
- Scoring can't drift between web and app: both run the same scoring code.
- Passes Apple and Google review on the first or second try.

## Non-goals (v1)

- A Stripe purchase or a "buy on the web" link inside the app. This can be added later as a
  US-only option.
- Translating the strings the web app hard-codes in English (place-word picker, word checker,
  placement warnings). Parity means these stay English for now.
- Fixing web quirks: the face-value-only "+N" preview, the preview/placement mismatch when
  crossing tiles, A–Z typing in the Italian edition, check-word suggestions not being shown.
  Keep the same behaviour.
- Analytics (Vercel Analytics doesn't apply), ads, push notifications, online multiplayer,
  replaying old games, pinch-to-zoom on the board.
- SEO content, guide pages, PWA "Add as app" instructions, the Stripe success page.
- Tablet-specific layouts beyond "it works and looks reasonable".

## Anti-goals

- No accounts, sign-up or login. Pro is tied to the store purchase and a license key, as today.
- Don't take features away from free users compared with the web.
- Don't mention external prices or link to the Stripe checkout anywhere in the app, including
  the Info/FAQ text. Apple rejects apps that steer buyers outside in-app purchase.
- Don't change web behaviour. The only allowed web changes are listed under "Web/server changes".

## Approaches considered

- **A. Expo app in `mobile/` in this repo, sharing `src/lib`, with RevenueCat for purchases.**
  Chosen. One copy of the scoring logic. RevenueCat handles StoreKit/Play Billing, receipt
  validation and restore, so there's very little payment code to get wrong.
- B. Same, but with direct StoreKit/Play Billing (`expo-iap`) and our own receipt validation.
  No RevenueCat fee, but much more server code and more ways to fail. Rejected for now.
- C. A separate repo. Cleaner on its own, but the scoring code would be copied. Rejected.
- Wrapping the website in a web view: rejected. There's a real risk of Apple rejecting it under
  guideline 4.2 (minimum functionality), and it wouldn't feel native.
- Stripe inside the app: rejected. Not allowed outside the US storefront, and more friction.

## Constraints

- Expo SDK: the current stable release at build time. Use Expo Router and TypeScript.
- RevenueCat (`react-native-purchases`) needs a development build, so it can't run in Expo Go.
  Use EAS Build (`eas build --profile development`) for on-device testing.
- The server stays on Vercel at `https://www.skrabblekeeper.com`. The app calls the existing
  `/api/*` routes with absolute URLs. Native fetch isn't subject to CORS, so the routes need no
  changes for that.
- Supabase is used from the app with the same public anon key and the same RLS as the web
  (`user_settings`, `games`).
- Secrets: only public values go in the app (Supabase URL and anon key, RevenueCat public SDK
  keys, the API base URL), through `EXPO_PUBLIC_*` env vars set in `eas.json` / EAS environment
  variables. The RevenueCat secret API key lives only on Vercel.

## Architecture

```
repo/
  src/lib/              shared pure TS (scoring, tileSets, constants, types, i18n, new placement.ts)
  src/app/api/...       Next.js routes (existing + new /api/app-license)
  mobile/               Expo app
    app/                Expo Router screens
    src/                components, contexts, storage, purchases, api client
    metro.config.js     watchFolders includes ../src/lib; alias "@shared" -> ../src/lib
    app.config.ts, eas.json
```

- **Shared code.** `src/lib/{scoring,tileSets,constants,types}.ts` and `src/lib/i18n/*` use
  only relative imports and no DOM APIs, so the app imports them directly through Metro
  `watchFolders` and a TS path alias. Two small changes to make them safe:
  - `src/lib/i18n/index.ts` `detectBrowserLanguage` must not throw when `navigator.language` is
    undefined (React Native). The app picks its language with `expo-localization` instead.
  - `MULTIPLIER_COLORS` in `constants.ts` holds Tailwind classes. The app defines its own hex
    colours and doesn't use them.
- **Extract the placement logic** from `src/components/Board.tsx` into a pure
  `src/lib/placement.ts`: `calculatePlacedWordScore`, the checks for centre square, connected
  and letter-conflict, and the letter filtering. Web `Board.tsx` then imports it. This is a pure
  refactor: web scores must not change. Add unit tests that pin the current web results
  (first word on centre, crossing words, prefix/suffix extension, blanks, bingo, each edition's
  values) before and after the move. The app uses the same module.
- **Pro letter sets.** `LANGUAGE_CONFIGS` lives in `src/components/ProSettings.tsx` today. Move
  it to `src/lib/proLetters.ts` (web imports it from there) so the app can share it.

## The app

### Screens (Expo Router)

- `index`: **Player setup**, or the **Game** screen if a game is in progress (the same switch
  as `ScoreKeeperApp`).
- **Game**: a Board / Scores segmented toggle at the top. Under the board are the current player
  and score, the turn timer (Pro), Undo (showing the last word), Pass, the mini scoreboard, the
  Word Checker button (Pro), the Pro banner (free users), and End Game.
- Modals / sheets: Place a Word, blank-letter picker, End Game, New Game (restart same players /
  new players), Word Checker, Info (About / FAQ), Pro, Pro Settings, Game History.
- Header bar: Info, language picker, Pro menu (Game History, Pro Settings, Manage License) or
  "Keeper Pro", and New Game once a game has started.

### Behaviour parity (from the web; see the inventory notes for file references)

- Player setup: up to 4 players, names up to 20 characters. Pro saved-player chips, and new
  names are auto-saved for Pro. Remove players. Reorder with drag (a long-press drag list) or
  up/down arrows; player 1 goes first. Edition picker (en/de/fr/es/it with flags; Spanish shows
  the CH/LL/RR note). Default edition: saved, else UI language, else `en`. Start needs at least
  1 player and sends `PATCH /api/stats`.
- Board: 15×15 with TW/DW/TL/DL/★ labels, tiles showing their value, and blanks with a dashed
  border. Tapping an empty square opens **Place a Word** as a bottom sheet (the web anchors a
  popover; a sheet works better on a phone):
  - an →/↓ direction toggle with squares to the edge;
  - a text input with the native keyboard, autocapitalised and filtered exactly like the web;
  - the letter grid with values, Pro extra letters, "?" blank sub-picker (stored lowercase), and
    backspace;
  - the board highlights the path with the letters as you type;
  - conflict and placement warnings and the disabled button states, as on the web;
  - the "+N" preview;
  - Pro word check, including board prefix/suffix tiles;
  - Place Word submits at once (no confirm step), stores the `"MAIN + CROSS"` word, a breakdown
    if more than one word was formed, and advances to the next player.
  - Tapping a pending tile removes it.
- Bingo celebration: confetti and "+50", closes after 4 seconds or on tap. Add a light haptic.
- Undo removes the most recent word across all players. Pass needs 2+ players.
- Turn timer (Pro): minutes from settings, resets on each turn, pause/resume, orange under 30s
  and red/pulsing under 10s, "Time's up!" with a Pass button, no auto-pass. Add a haptic at 0.
- Scores view: cards in turn order, rank badges, inline name edit, word history newest first
  with breakdown chips (and the `" + "` fallback), and a summary.
- End Game: winner and ranking. Save sends `POST /api/stats`, plus a Supabase `games` insert
  for Pro. Pro only: "Don't save". Duration is measured from when the game screen opened.
- Pro Settings: timer toggle and 1–10 minutes, word checker toggle, extra-letter languages
  (en/de/fr/es, at least one), primary language, saved players. Saves to Supabase
  `user_settings` on Save.
- Game History: last 50 games, total games and average high score, cards with date, turns,
  duration, language tags, ranking, read-only mini board, and the winner's top 5 words.
- Info modal: the About and FAQ content from i18n. Change the FAQ "mobile app" answer for the
  app and remove anything that mentions buying on the web or a price (anti-goal). Keep the
  RapidAPI credit and the trademark note. The x.com link opens in the browser.
- Footer content (random phrase, credit) can go at the bottom of the setup screen.
- UI languages: en/de/fr/es/it from the shared i18n. First launch uses the device locale, then
  the saved choice.

### Persistence (on device)

- `AsyncStorage`: the game state (same `GameState` shape, saved on each change) and the UI
  language.
- `expo-secure-store`: the license key and email (replaces the `skrabble_pro_*` localStorage
  keys).
- Show a loading state until stored state has been read, as on the web.

### Look

Same palette and type as the web: navy `#1e3a5f`, cream `#faf8f5` / `#f5f0e8`, tan `#c4a882`,
DM Sans (`@expo-google-fonts/dm-sans`), and the same multiplier colours as hex. Light theme only,
like the web. App icon and splash screen from `public/SkrabbleKeeperLogo.svg` / `icon-512.png`.
Respect safe areas. Portrait on phones. On a phone, board squares are about
`(screenWidth − 16) / 15`.

## Purchases and licensing

### Store products

- One non-consumable product on each store, ID `skrabble_keeper_pro_lifetime`, priced in the
  stores at about the web price ($9.99 tier).
- RevenueCat project with one entitlement, `pro`, attached to both store products, and an
  offering `default` with a lifetime package.

### Flow in the app

1. On launch: `Purchases.configure` with the platform's public SDK key, using RevenueCat's
   anonymous app user ID.
2. The Pro modal shows the features, the localized store price from the offering, an
   **Unlock Pro** button, **Restore Purchases**, and "I already have a license key" (the
   existing activate flow: `POST /api/validate-license`, plus resend by email:
   `POST /api/resend-license`).
3. After a purchase or a restore that has the `pro` entitlement active, the app calls
   `POST /api/app-license` with `{ appUserId }` and receives `{ licenseKey }`. It stores that
   key the same way as a web key, then loads settings and history.
4. On each launch, if the `pro` entitlement is active but no key is stored (for example after a
   reinstall followed by a restore), repeat step 3. If no entitlement is active but a key is
   stored, the user is still Pro (a web key, as today).
5. "Manage License" shows the key (copyable, so it can be used on the website), Restore, and
   "Deactivate on this device" for keys entered by hand.

### New server route: `POST /api/app-license`

- Input: `{ appUserId }`.
- It calls the RevenueCat REST API (`GET /v1/subscribers/{appUserId}`) with the secret key.
  It confirms the `pro` entitlement is active and reads the store's original transaction ID for
  the lifetime product.
- **Idempotent per original purchase**: if a license already exists for that transaction ID,
  return it. Otherwise create one with `generateLicenseKey()`. That way Restore on a new phone
  returns the same key and the same history.
- Data change (new migration in `supabase/migrations/`): add to `licenses`
  - `source text not null default 'stripe'` (`'stripe' | 'app_store' | 'play_store'`)
  - `store_transaction_id text unique`
  - make `email` nullable (store purchases have no email).
  `/api/resend-license` and `/api/validate-license` must handle a null email.
  `validate-license` returns `email: null`, and the app shows "Purchased in the App Store" or
  "Purchased in Google Play" instead.
- No rate limit (the existing license routes have none). It only issues keys for entitlements
  RevenueCat confirms, so abuse can't mint free keys.
- Family Sharing is **off** for the iOS product (builder's call, see below), so one original
  transaction is one buyer and one key.
- Env on Vercel: `REVENUECAT_SECRET_API_KEY`.

## Web/server changes (the full list)

1. Extract `src/lib/placement.ts` and `src/lib/proLetters.ts`; web imports them. No change in
   behaviour, proven by tests.
2. Make `detectBrowserLanguage` safe when `navigator` is missing.
3. New `/api/app-license` route and the `licenses` migration; null-email handling in the
   license routes.
4. New `/privacy` page (both stores require a privacy policy URL). It covers: no accounts;
   names and scores stored on the device; Pro cloud history and settings stored in Supabase
   against the license key; anonymous aggregate game stats; words sent to a third-party
   dictionary API for word checks; purchases handled by Apple/Google through RevenueCat;
   a contact address. Link to it from the footer and from the app's Info modal.
5. Web Pro modal / context: handle `email: null` from `validate-license` (don't store or show
   "null"; show "Purchased in the App Store / Google Play").
6. Shared i18n (`src/lib/i18n/*`) is the single source of truth for strings. Add a new `app`
   section for the app-only strings (Unlock Pro, Restore Purchases, Purchased in the App Store /
   Google Play, the app's FAQ "mobile app" answer, a Pro banner without a price). The app never
   shows `proPromo` ("Get Keeper Pro for $10"), `buyNow` or the Stripe-flow wording. Web strings
   stay unchanged until launch. After launch, change the web FAQ "Not yet!" answer to link to
   the stores. Translations into de/fr/es/it: written by the builder, flagged for the owner to
   spot-check.
7. A `/support` page or anchor for the store "support URL". It can be the FAQ plus a contact
   address.

## Testing

- Unit tests (Jest) for the shared `placement.ts` / `scoring.ts`, run against both the web and
  the mobile packages, pinning current web results.
- RevenueCat sandbox: an iOS sandbox tester (StoreKit config file for the simulator) and an
  Android license tester on an internal testing track. Test buying, restoring on a second
  device or reinstall (same key returned), cancelling, and a pending purchase.
- Manual parity pass on one iPhone and one Android phone against the inventory above, in at
  least English and German with the German edition.

## App store listing (owner's external steps, detailed in the hand-off)

- Bundle / package ID `com.skrabblekeeper.app`. Display name "Skrabble Keeper". Have a backup
  name ready (for example "Keeper: Word Game Score Pad") in case review flags a trademark
  conflict with SCRABBLE®. Keep the trademark disclaimer in the description.
- Age rating 4+ / Everyone. Category Utilities or Board games. Apple privacy labels and Google
  Data Safety answers that match the privacy page.

## Calls made by the designer (check these)

- Family Sharing off for the iOS product.
- No rate limit on `/api/app-license`.
- New app strings translated by the builder, not a professional translator.
- Refunds do not revoke keys in v1 (the web never re-validates keys either). It can be added
  later with a RevenueCat webhook and a `revoked_at` column.
- The contact email is one config value (`SUPPORT_EMAIL`, default `support@skrabblekeeper.com`)
  used by `/privacy`, `/support` and the app's Info modal. The owner confirms or changes it.
- The owner hasn't said what type of Google Play account they have. The hand-off covers both
  cases: new personal accounts need a 12-tester, 14-day closed test.

## Left to the builder

- Component and library choices for the sheet, drag-to-reorder list, confetti and icons.
- Exact layout spacing, tablet behaviour, animations.
- How shared code is wired up (Metro watchFolders and an alias, or a small workspace package),
  as long as both web and app compile against the same files.
- Error and empty states that the web doesn't define.
