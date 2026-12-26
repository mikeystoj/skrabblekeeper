# Skrabble Keeper Mobile App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Expo (iOS + Android) version of Skrabble Keeper with feature parity with the web app, selling Pro as a RevenueCat in-app purchase that issues normal `SK-` license keys.

**Architecture:** Pure game logic moves into `src/lib` (shared by the Next.js web app and the new `mobile/` Expo app through a Metro `watchFolders` alias). The Next.js server on Vercel stays the backend. A new `/api/app-license` route turns a verified RevenueCat entitlement into a license key that works with the existing Supabase tables.

**Tech Stack:** Expo SDK 58, Expo Router, React Native, TypeScript, react-native-purchases 12 (RevenueCat), AsyncStorage, expo-secure-store, expo-localization, @supabase/supabase-js, jest-expo + @testing-library/react-native; Vitest at the repo root for shared lib and route tests.

**Spec:** `docs/superpowers/specs/2026-12-07-mobile-app-design.md`

## Global Constraints

- Web behaviour must not change except for the items in the spec's "Web/server changes" list. `npm run build` and `npm run lint` at the root must keep passing.
- Shared files in `src/lib` use only relative imports and no DOM, `next/*` or `window`-only APIs.
- API base URL: `https://www.skrabblekeeper.com` (`EXPO_PUBLIC_API_BASE_URL`).
- Bundle ID / package: `com.skrabblekeeper.app`. Display name: `Skrabble Keeper`.
- Store product ID: `skrabble_keeper_pro_lifetime`. RevenueCat entitlement: `pro`. Offering: `default`.
- The app never shows an external price, a Stripe link, or the strings `proPromo` / `buyNow` / Stripe-flow copy.
- Palette: navy `#1e3a5f`, cream `#faf8f5`, cream-2 `#f5f0e8`, tan `#c4a882`. Font: DM Sans. Light theme only. Portrait on phones.
- Only public values in the app (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_RC_IOS_KEY`, `EXPO_PUBLIC_RC_ANDROID_KEY`, `EXPO_PUBLIC_API_BASE_URL`). `REVENUECAT_SECRET_API_KEY` only on Vercel.
- `SUPPORT_EMAIL` defaults to `support@skrabblekeeper.com` and is defined in one place: `src/lib/site.ts`.
- Strings the web hard-codes in English stay English in the app (parity). The new app-only strings go in the `app` i18n section in all 5 languages.

## Review Focus

1. **App killed mid-game, or stored state corrupt.** Relaunching resumes the exact game. Unparseable or wrongly shaped JSON starts a fresh game instead of crashing (test in Task 7).
2. **Offline at the table.** Word check, stats, settings sync, history and license calls fail quietly. The game stays fully playable and Place Word still scores (test in Task 7 api client, plus Task 9 flow with fetch rejecting).
3. **Purchase cancelled or pending (Ask to Buy / slow card).** The user doesn't become Pro, no error is shown for a user cancel, and a pending purchase shows a "waiting for approval" message (test in Task 11).
4. **Reinstall followed by Restore.** The same `SK-` key comes back, so history is kept. `/api/app-license` with no active entitlement returns 403 and the app shows a clear message (tests in Tasks 4 and 11).
5. **Small phone with the keyboard open.** On a 375pt-wide phone, the Place a Word sheet's input and button stay above the keyboard and the 15×15 board fits the width with no horizontal scroll (manual check step in Task 9).

---

### Task 1: Root test harness + extract placement logic

**Files:**
- Modify: `package.json` (add `vitest` devDependency, script `"test": "vitest run"`)
- Create: `vitest.config.ts` (resolve alias `@` → `./src`)
- Create: `src/lib/placement.ts`
- Modify: `src/components/Board.tsx` (delete the inline functions and import them from `@/lib/placement`)
- Test: `src/lib/__tests__/placement.test.ts`

**Interfaces:**
- Produces (all pure; `Board = (PlacedTile | null)[][]`, `Direction` from `./types`, `WordScore` from `./types`):
  - `export interface PlacedWordScore { totalScore: number; wordDisplay: string; isBingo: boolean; breakdown: WordScore[] }`
  - `export function calculatePlacedWordScore(board: Board, word: string, startRow: number, startCol: number, dir: Direction, getValue: (letter: string) => number): PlacedWordScore`. This is the body of `Board.tsx:174-440`, moved, with `state.board` changed to `board` and `getTileValue` changed to `getValue`.
  - `export interface IntersectionInfo { row: number; col: number; wordIndex: number; existingLetter: string; expectedLetter: string; matches: boolean }` (moved from Board.tsx)
  - `export function getAvailableSpaces(board: Board, row: number, col: number, dir: Direction): number`
  - `export function getIntersections(board: Board, word: string, row: number, col: number, dir: Direction): IntersectionInfo[]`
  - `export function checkWordConnectsToBoard(board: Board, word: string, row: number, col: number, dir: Direction): boolean`
  - `export function checkFirstWordCoversCenter(word: string, row: number, col: number, dir: Direction): boolean`
  - `export function isBoardEmpty(board: Board): boolean`
  - `export function getPreviewSquares(board: Board, row: number, col: number, dir: Direction, word: string): { row: number; col: number; letter: string }[]`. This is `Board.tsx:102-149`, including its known prefix/skip quirk.
  - `export function filterWordInput(raw: string, previous: string, allowed: Iterable<string>, maxLength: number): string`. This is `Board.tsx:830-865`. `allowed` is ALPHABET plus base letters plus extra letters.
  - `export function faceValuePreview(word: string, getValue: (l: string) => number): number`. This is the "+N" preview (`Board.tsx:997-1015`).

- [ ] **Step 1: Install Vitest and write the failing tests** in `placement.test.ts`. Use `createEmptyBoard()` (15×15 nulls) and `en = (l) => getLetterValue(l, TILE_SETS.en.values)`:
  - `first word CAT on centre scores 10`: `calculatePlacedWordScore(empty,'CAT',7,7,'horizontal',en)` → `{totalScore:10, wordDisplay:'CAT', isBingo:false}`
  - `blank tile scores zero`: `'cAT'` at 7,7 horizontal → `totalScore` 4
  - `bingo adds 50`: `'ABCDEFG'` at 7,7 horizontal → `totalScore` 84, `isBingo` true (E lands on the DL at 7,11; the star doubles)
  - `crossing an existing tile`: board with C,A,T at (7,7),(7,8),(7,9); `'BAT'` at 6,8 vertical → `totalScore` 9 (B on DL 6,8 = 6, A = 1, T on DL 8,8 = 2), `wordDisplay` `'BAT'`
  - `extending a word`: same board; `'CATS'` at 7,7 horizontal → `totalScore` 6 (multipliers only count on new tiles)
  - `edition values are used`: `'ÄB'` at 7,7 horizontal with the German getter → `(de('Ä') + de('B')) * 2`
  - `conflict detected`: CAT board; `getIntersections(board,'BOT',6,8,'vertical')` has exactly one entry with `matches:false`
  - `first word must cover centre`: `checkFirstWordCoversCenter('CAT',7,8,'horizontal')` → true; `('CAT',7,8,'vertical')` → false
  - `connects`: CAT board; `checkWordConnectsToBoard(board,'DOG',0,0,'horizontal')` → false; `('AT',6,9,'vertical')` → true
  - `spaces to edge`: `getAvailableSpaces(empty,7,12,'horizontal')` → 3
  - `filter keeps blanks and uppercases`: `filterWordInput('cat1x', 'cA', ALPHABET, 15)` → `'cATX'`; `filterWordInput('abcdef','',ALPHABET,3)` → `'ABC'`
  - `face value preview`: `faceValuePreview('cAT', en)` → 2

  These values come from `BOARD_LAYOUT`. **They pin the current web behaviour:** if one disagrees with what the current `Board.tsx` logic produces, the web logic wins. Fix the expected value and note it in the commit message.

- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/placement.test.ts`. Expected: FAIL (`placement` module not found).
- [ ] **Step 3: Create `src/lib/placement.ts`** by moving the code out of `Board.tsx` unchanged except for the parameters above. In `Board.tsx`, replace the inline versions with calls that pass `state.board` / the hook's `getValue`.
- [ ] **Step 4: Run** `npx vitest run`. Expected: all PASS. Run `npm run lint && npm run build`. Expected: success.
- [ ] **Step 5: Manual web smoke test:** run `npm run dev`, play CAT at the centre (shows 10), then BAT down through the A (shows 9). The scores must match what you saw before the change.
- [ ] **Step 6: Commit** `refactor: extract board placement logic into shared src/lib/placement`

### Task 2: Extract letter values, Pro letter sets and the game reducer

**Files:**
- Create: `src/lib/proLetters.ts` (`LANGUAGE_CONFIGS` moved from `src/components/ProSettings.tsx:14-58`; ProSettings re-imports it)
- Create: `src/lib/letterValues.ts`
- Modify: `src/hooks/useLetterValues.ts` (becomes a thin `useMemo` around `buildLetterValues`)
- Create: `src/lib/gameReducer.ts` (`createEmptyBoard`, `initialState`, `generateId`, `gameReducer` moved from `src/context/GameContext.tsx:8-300`)
- Modify: `src/context/GameContext.tsx` (imports the reducer; the START_GAME stats `fetch` moves out of the reducer into a wrapped `dispatch` in the provider)
- Modify: `src/lib/i18n/index.ts` (`detectBrowserLanguage` returns `'en'` when `typeof navigator === 'undefined'` or `!navigator.language`)
- Test: `src/lib/__tests__/letterValues.test.ts`, `src/lib/__tests__/gameReducer.test.ts`

**Interfaces:**
- Produces:
  - `export const LANGUAGE_CONFIGS: Record<'en'|'de'|'fr'|'es', { name: string; flag: string; customLetters: Record<string,{value:number;count:number}> }>` (the shape exactly as it is today)
  - `export interface LetterValues { tileSet: TileSet; values: Record<string, number>; baseLetters: string[]; extraLetters: string[]; getValue: (letter: string) => number }`
  - `export function buildLetterValues(tileSetId: TileSetId | undefined, isPro: boolean, settings: { languages?: string[]; customLetters?: Record<string,{value:number}> }): LetterValues`
  - `export function gameReducer(state: GameState, action: GameAction): GameState` (now pure: no fetch), `export const initialState: GameState`, `export function createEmptyBoard(): (PlacedTile|null)[][]`
  - `export const STATS_START_ACTION = 'START_GAME'`: callers fire `PATCH /api/stats` when dispatching it.

- [ ] **Step 1: Write the failing tests:**
  - `extras never override edition`: `buildLetterValues('de', true, {languages:['de']}).extraLetters` doesn't contain `'Ä'` (the German edition already has it) and does contain `'ß'`
  - `non-pro gets no extras`: `buildLetterValues('en', false, {languages:['fr']}).extraLetters` → `[]`
  - `italian J scores 0`: `buildLetterValues('it', false, {}).getValue('J')` → 0
  - reducer: `ADD_PLAYER` ×2 then `START_GAME {tileSet:'de'}` → `gameStarted` true, `currentPlayerId` = first player, `tileSet` 'de'
  - reducer: after `PLACE_WORD` CAT at 7,7 and `SUBMIT_WORD {word:'CAT',score:10}`: the player's score is 10, the current player moves to player 2, and `pendingTiles` is empty. Then `UNDO_LAST_WORD`: the score is back to 0, the board is empty, and the current player is player 1.
  - reducer: `NEW_GAME` keeps players and tileSet and resets scores; `FULL_NEW_GAME` returns `initialState`
  - reducer purity: `vi.stubGlobal('fetch', vi.fn())`; `START_GAME` doesn't call fetch
- [ ] **Step 2: Run** `npx vitest run`. Expected: FAIL (modules missing).
- [ ] **Step 3: Move the code** as listed. In `GameProvider`, expose `dispatch` as `useCallback((a) => { if (a.type === 'START_GAME') fetch('/api/stats',{method:'PATCH'}).catch(()=>{}); rawDispatch(a); }, [])`.
- [ ] **Step 4: Run** `npx vitest run && npm run lint && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `refactor: share letter values, Pro letter sets and game reducer via src/lib`

### Task 3: App i18n strings

**Files:**
- Modify: `src/lib/i18n/types.ts` (add an `app` section to `Translations`)
- Modify: `src/lib/i18n/{en,de,fr,es,it}.ts`
- Test: `src/lib/__tests__/i18n.test.ts`

**Interfaces:**
- Produces: `t.app` with keys `unlockPro`, `restorePurchases`, `restoring`, `purchasePending`, `noPurchaseToRestore`, `purchaseFailed`, `purchasedAppStore`, `purchasedPlayStore`, `haveLicenseKey`, `proBanner` (no price), `licenseKeyLabel`, `copyKey`, `copied`, `mobileAppA` (the app FAQ answer: "You're using it! Your Pro key also works on skrabblekeeper.com."), `privacyPolicy`, `support`, `offline`.

- [ ] **Step 1: Write a failing test:** for every language in `SUPPORTED_LANGUAGES`, every key in `en.app` exists in that language as a non-empty string, and no `app` value contains `$` or `€`.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Add the section** in all 5 languages. Write the de/fr/es/it translations yourself and list them in the commit body for the owner to spot-check.
- [ ] **Step 4: Run** `npx vitest run && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(i18n): add app-only strings for the mobile app`

### Task 4: Store-purchase licenses on the server

**Files:**
- Create: `supabase/migrations/20261207_app_store_licenses.sql`. It adds `source text not null default 'stripe'`, adds `store_transaction_id text unique`, and drops `not null` from `licenses.email`. Mirror the change in `supabase-schema.sql`.
- Create: `src/lib/revenuecat.ts`
- Modify: `src/lib/license.ts` (`LicenseData.email: string | null`; `storeLicenseKey` accepts `source` and `storeTransactionId`; add `getLicenseByStoreTransaction(id): Promise<string|null>`)
- Create: `src/app/api/app-license/route.ts`
- Modify: `src/app/api/resend-license/route.ts` (null emails never match), `src/app/api/validate-license/route.ts` (returns `email` as-is, which may be null, plus `source`)
- Modify: `src/context/ProContext.tsx`, `src/components/ProModal.tsx` (web: when `email` is null, store `''` and show "Purchased in the App Store / Google Play" based on `source`)
- Modify: `env.example` (add `REVENUECAT_SECRET_API_KEY=`)
- Test: `src/lib/__tests__/revenuecat.test.ts`, `src/app/api/app-license/__tests__/route.test.ts`

**Interfaces:**
- Produces:
  - `export interface LifetimePurchase { storeTransactionId: string; store: 'app_store' | 'play_store' }`
  - `export function findLifetimePurchase(subscriberResponse: unknown, now: Date): LifetimePurchase | null`. It returns non-null only if `subscriber.entitlements.pro` exists with `expires_date` null or in the future, **and** `subscriber.non_subscriptions['skrabble_keeper_pro_lifetime']` has an entry. It uses the entry with the earliest `purchase_date`, taking its `store_transaction_id` and its `store`. Any other `store` value is treated as null.
  - `export async function fetchSubscriber(appUserId: string, secretKey: string): Promise<unknown>`, which calls `GET https://api.revenuecat.com/v1/subscribers/{encodeURIComponent(appUserId)}` with `Authorization: Bearer {secretKey}`.
  - `POST /api/app-license` body `{ appUserId: string }`. Responses:
    - `200 { licenseKey: string }`
    - `400 { error: 'appUserId is required' }`
    - `403 { error: 'No active Pro purchase' }`
    - `500 { error: 'Failed to issue license' }`
  - `validate-license` response gains `source: 'stripe'|'app_store'|'play_store'`.

- [ ] **Step 1: Write the failing tests:**
  - `findLifetimePurchase`, with these fixtures:
    - active entitlement plus one `app_store` purchase returns that `store_transaction_id`;
    - two purchases returns the earliest;
    - a missing entitlement returns null;
    - `expires_date` in the past returns null;
    - an unknown store returns null;
    - garbage input (`null`, `{}`) returns null.
  - Route tests (mock `@/lib/revenuecat` `fetchSubscriber` and `@/lib/license`):
    - missing `appUserId` returns 400;
    - no purchase returns 403;
    - an existing license for the transaction returns the same key, and `storeLicenseKey` is not called;
    - a new transaction calls `storeLicenseKey` once with `source:'app_store'`, `email:null` and `storeTransactionId`, and returns the new key;
    - `fetchSubscriber` throwing returns 500.
- [ ] **Step 2: Run** `npx vitest run`. Expected: FAIL.
- [ ] **Step 3: Implement** `revenuecat.ts`, the license helpers and the route (`export async function POST(request: NextRequest)`, reading `process.env.REVENUECAT_SECRET_API_KEY`). Then make the null-email changes to the web modal and context.
- [ ] **Step 4: Run** `npx vitest run && npm run lint && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(api): issue license keys for App Store / Google Play purchases`

### Task 5: Privacy and support pages

**Files:**
- Create: `src/lib/site.ts` (`export const SUPPORT_EMAIL = 'support@skrabblekeeper.com'`; `export const SITE_URL = 'https://www.skrabblekeeper.com'`)
- Create: `src/app/privacy/page.tsx`, `src/app/support/page.tsx` (use `ArticleShell`)
- Modify: `src/components/Footer.tsx` (Privacy and Support links), `src/app/sitemap.ts` (add both URLs)
- Test: `src/lib/__tests__/site.test.ts`

- [ ] **Step 1: Write a failing test:** `SUPPORT_EMAIL` matches `/^[^@\s]+@[^@\s]+\.[a-z]+$/`, and `sitemap()` output includes `${SITE_URL}/privacy` and `${SITE_URL}/support`.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Write the pages.** The privacy page covers every bullet in spec item 4 (no accounts; names and scores on the device; Pro history and settings in Supabase keyed by license key; anonymous aggregate stats; words sent to the RapidAPI dictionary for word checks; purchases through Apple/Google via RevenueCat; no ads or tracking; contact `SUPPORT_EMAIL`). The support page has the FAQ (reuse `t.infoModal` FAQ entries in English) and a mailto link.
- [ ] **Step 4: Run** `npx vitest run && npm run build`. Expected: PASS. Visit `/privacy` and `/support` in dev.
- [ ] **Step 5: Commit** `feat(web): add privacy policy and support pages for store listings`

### Task 6: Scaffold the Expo app with shared-code wiring

**Files:**
- Create: `mobile/` via `npx create-expo-app@latest mobile --template default@sdk-58`, then strip the example screens
- Create: `mobile/metro.config.js` (`watchFolders: [path.resolve(__dirname, '../src/lib')]`; `resolver.extraNodeModules` / alias `@shared` → `../src/lib`; `nodeModulesPaths` limited to `mobile/node_modules`)
- Modify: `mobile/tsconfig.json` (`paths: { "@shared/*": ["../src/lib/*"], "@/*": ["./src/*"] }`), `mobile/babel.config.js` if the alias needs it
- Create: `mobile/app.config.ts`:
  - name `Skrabble Keeper`, slug `skrabble-keeper`, scheme `skrabblekeeper`, `orientation: 'portrait'`, `userInterfaceStyle: 'light'`;
  - `ios.bundleIdentifier` / `android.package` `com.skrabblekeeper.app`, `ios.supportsTablet: true`, `ios.config.usesNonExemptEncryption: false`;
  - icon and adaptive icon from `mobile/assets/` (generated from `public/icon-512.png` / `icon-maskable-512.png`), splash background `#faf8f5`;
  - plugins `expo-router`, `expo-secure-store`, `expo-localization`, `expo-font`;
  - `extra.eas.projectId` read from env.
- Create: `mobile/eas.json` with profiles `development` (developmentClient, internal), `preview` (internal; Android `apk`), `production` (autoIncrement). `submit.production` is left empty for the owner to fill in.
- Create: `mobile/.env.example` (the five `EXPO_PUBLIC_*` vars)
- Create: `mobile/src/theme.ts` (the palette above; multiplier and tile colours copied as hex from the classes used in `src/components/BoardSquare.tsx` and `MULTIPLIER_COLORS`; `fontFamily` names.)
- Modify: root `tsconfig.json` / `eslint.config.mjs` to exclude `mobile/`. Modify root `.gitignore` for `mobile/node_modules`, `mobile/.expo`, `mobile/.env`.
- Test: `mobile/src/__tests__/shared.test.ts`

**Interfaces:**
- Produces: the import paths `@shared/placement`, `@shared/scoring`, `@shared/tileSets`, `@shared/gameReducer`, `@shared/letterValues`, `@shared/proLetters`, `@shared/i18n`, `@shared/types`, `@shared/constants`, `@shared/site`; and `theme` from `@/theme`.

- [ ] **Step 1: Scaffold,** add `jest-expo` and `@testing-library/react-native`, and write the failing test: `calculatePlacedWordScore(createEmptyBoard(),'CAT',7,7,'horizontal', l => getLetterValue(l, TILE_SETS.en.values)).totalScore` → 10, imported through `@shared/*`.
- [ ] **Step 2: Run** `cd mobile && npx jest src/__tests__/shared.test.ts`. Expected: FAIL until the alias is wired, then PASS.
- [ ] **Step 3: Run** `cd mobile && npx tsc --noEmit && npx expo-doctor && npx expo export --platform ios --output-dir /tmp/sk-export`. Expected: no errors, and the bundle builds with shared code included. Run root `npm run build`. Expected: still passes.
- [ ] **Step 4: Commit** `feat(mobile): scaffold Expo app sharing src/lib`

### Task 7: App state: storage, API client, Game / Language / Pro providers

**Files:**
- Create: `mobile/src/lib/storage.ts`, `mobile/src/lib/api.ts`, `mobile/src/lib/supabase.ts`
- Create: `mobile/src/context/GameContext.tsx`, `LanguageContext.tsx`, `ProContext.tsx`
- Create: `mobile/src/hooks/useLetterValues.ts`
- Modify: `mobile/app/_layout.tsx` (fonts, safe area, providers in the order Language > Pro > Game, splash held until loaded)
- Test: `mobile/src/__tests__/storage.test.ts`, `api.test.ts`, `GameContext.test.tsx`

**Interfaces:**
- Produces:
  - `storage.ts`:
    - `loadGameState(): Promise<GameState | null>`: null when missing, unparseable, or when `players` isn't an array or `board` isn't a 15-row array;
    - `saveGameState(s: GameState): Promise<void>`;
    - `loadLanguage(): Promise<Language|null>`, `saveLanguage(l)`;
    - `loadLicense(): Promise<{ key: string; email: string; source: 'stripe'|'app_store'|'play_store' } | null>`, `saveLicense(v)`, `clearLicense()` (SecureStore keys `skrabble_pro_license`, `skrabble_pro_email`, `skrabble_pro_source`).
    - AsyncStorage keys are `skrabble-keeper-game` and `skrabble-language`.
  - `api.ts` (all use `EXPO_PUBLIC_API_BASE_URL`, an 8s timeout, and never throw):
    - `checkWord(word): Promise<{ isValid: boolean } | null>`;
    - `statsGameStarted(): Promise<void>`, `statsGameCompleted(game): Promise<void>`;
    - `validateLicense(key): Promise<{ valid: boolean; email: string|null; source?: string; error?: string }>`;
    - `resendLicense(email): Promise<{ success: boolean; error?: string }>`;
    - `appLicense(appUserId): Promise<{ licenseKey?: string; error?: string; status: number }>`.
  - `GameContext`: `useGame(): { state: GameState; dispatch: (a: GameAction) => void; isLoaded: boolean }`. It uses `@shared/gameReducer`, calls `statsGameStarted()` on `START_GAME`, and persists on every change after load.
  - `LanguageContext`: `useLanguage(): { language: Language; t: Translations; setLanguage(l): void }`. Order: saved choice, then `expo-localization` `getLocales()[0].languageCode` if supported, then `'en'`.
  - `ProContext`: `usePro()` with the web `ProContextType` (`src/context/ProContext.tsx:33-46`) plus `licenseSource` and `activatePro(key, email|null, source)`. Supabase calls are the same as the web.
  - `useLetterValues()`: the same return as the web hook, built on `buildLetterValues`.

- [ ] **Step 1: Write the failing tests:**
  - storage: save then load round-trips a game; `'{not json'` in the store → `null`; `{"players":"x"}` → `null`.
  - api: with `fetch` mocked to reject, `checkWord('CAT')` resolves `null`, `statsGameCompleted({...})` resolves without throwing, and `appLicense('id')` resolves `{status:0, error:...}`. With fetch mocked OK, the URLs equal `${base}/api/check-word?word=CAT` etc.
  - GameContext (render with `@testing-library/react-native`): pre-seed storage with a started game, render, wait for `isLoaded`, and the state equals the seed. Dispatching `START_GAME` calls `statsGameStarted` once.
- [ ] **Step 2: Run** `cd mobile && npx jest`. Expected: FAIL.
- [ ] **Step 3: Implement** the files listed. The Pro context mirrors the web logic.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): storage, API client and app providers`

### Task 8: Header, player setup, Info / language / New Game modals

**Files:**
- Create: `mobile/app/index.tsx` (shows `PlayerSetup` or `GameScreen` based on `state.gameStarted`, with a loading state while `!isLoaded`)
- Create: `mobile/src/components/AppHeader.tsx`, `PlayerSetup.tsx`, `FlagIcon.tsx` (port the SVGs with `react-native-svg`), `InfoModal.tsx`, `LanguagePicker.tsx`, `NewGameModal.tsx`, `ProBanner.tsx`, `Footer.tsx`
- Test: `mobile/src/__tests__/PlayerSetup.test.tsx`

**Interfaces:**
- Consumes: `useGame`, `useLanguage`, `usePro` (Task 7); `TILE_SET_IDS`, `resolveTileSet` from `@shared/tileSets`; `MAX_PLAYERS` from `@shared/constants`.
- Produces:
  - `<AppHeader onOpenPro onOpenSettings onOpenHistory />`
  - `<ProBanner onPress />`, which uses `t.app.proBanner` and never `t.playerSetup.proPromo`.

- [ ] **Step 1: Write the failing tests:**
  - adding "Ann" and "Bob", then tapping Start, sets `gameStarted` true, the current player to Ann, and the tile set to the selected chip;
  - the add field caps names at 20 characters;
  - the Add control is disabled after 4 players;
  - moving Bob up makes Bob "goes first";
  - when `isPro` is set with `savedPlayers:['Cat']`, tapping the Cat chip adds Cat;
  - adding a new name as Pro calls `updateSettings` with it appended;
  - Info FAQ renders `t.app.mobileAppA` and no text containing `$`.
- [ ] **Step 2: Run** `npx jest src/__tests__/PlayerSetup.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** to match the spec's "Player setup" and Info bullets. Reorder uses up/down arrows plus a long-press drag list (builder's choice of library). Show the Spanish CH/LL/RR note. Link Privacy and Support from Info with `Linking.openURL(SITE_URL + '/privacy')`.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): header, player setup and info screens`

### Task 9: Board and the Place a Word sheet

**Files:**
- Create: `mobile/src/components/Board.tsx`, `BoardSquare.tsx`, `PlaceWordSheet.tsx`, `BlankPicker.tsx`, `BingoCelebration.tsx`
- Test: `mobile/src/__tests__/Board.test.tsx`

**Interfaces:**
- Consumes: everything in `@shared/placement` (Task 1), `useLetterValues`, `useGame`, `usePro`, `api.checkWord`.
- Produces: `<Board />`. Square cells use `testID={\`sq-${row}-${col}\`}`. The sheet input has `testID="word-input"` and the submit button `testID="place-word"`.

- [ ] **Step 1: Write the failing tests** (two players, game started, `en`):
  - tap `sq-7-7`, type `cat` → the input shows `CAT` and `place-word` is enabled; press it → Ann's score is 10, the current player is Bob, and the board cells show C/A/T;
  - tap `sq-0-0` first → typing `DOG` shows the "must cover centre" warning and `place-word` is disabled;
  - after CAT, tap `sq-6-8`, toggle direction to ↓, type `BOT` → "Letter conflict" and disabled;
  - type `ABCDEFG` from 7,7 → the bingo overlay shows "+50" and Ann's score is 84;
  - blank: tap "?", choose C → the input holds `c`, and the tile renders with value 0;
  - Pro with word checker: `checkWord` mocked `{isValid:true}` → ✓ shows; `checkWord` mocked `null` (offline) → no crash, and Place Word still works.
- [ ] **Step 2: Run** `npx jest src/__tests__/Board.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use a bottom sheet with `KeyboardAvoidingView`. `filterWordInput` runs on every `onChangeText`; `autoCapitalize="characters"`, `autoCorrect={false}`. The square size is `Math.floor((width - 16) / 15)`. The submit flow is the same as the web: `PLACE_WORD` then `SUBMIT_WORD` with `wordDisplay` / breakdown. Add a light haptic on bingo with `expo-haptics`. Keep the web's hard-coded English strings.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Manual check (Review Focus 5):** on an iPhone SE-size simulator (375pt) and a small Android emulator, open the sheet with the keyboard up. The input and Place Word button are visible and the board has no horizontal scroll.
- [ ] **Step 6: Commit** `feat(mobile): board and place-a-word sheet`

### Task 10: Game screen controls, timer, end game, word checker, scores view

**Files:**
- Create: `mobile/src/screens/GameScreen.tsx` (Board/Scores segmented toggle, with the controls below)
- Create: `mobile/src/components/GameControls.tsx`, `TurnTimer.tsx`, `EndGameModal.tsx`, `WordCheckerModal.tsx`, `ScoreView.tsx`, `PlayerScoreCard.tsx`
- Test: `mobile/src/__tests__/GameControls.test.tsx`, `ScoreView.test.tsx`

**Interfaces:**
- Consumes: `useGame`, `usePro` (`saveGame`), `api.checkWord`; `Board` (Task 9).
- Produces: `<GameScreen />`, used by `app/index.tsx`.

- [ ] **Step 1: Write the failing tests:**
  - Undo shows the last word and reverts it;
  - Pass is hidden or disabled with 1 player and advances with 2;
  - End Game only appears after a word is played; Save calls `saveGame` with `winner` set to the leader, `players[].words[].turn`, `settings.tileSet`, and `boardState` tiles;
  - Pro "Don't save" doesn't call `saveGame`;
  - timer (fake timers): Pro `timerEnabled`, 1 minute → shows `1:00`; after 60s shows "Time's up!" and stays on the same player (no auto-pass); pause stops the countdown; changing player resets it;
  - word checker modal strips non A–Z, caps at 15, and shows the valid/invalid result;
  - ScoreView inline name edit saves on submit; the breakdown chips render for a word with a breakdown.
- [ ] **Step 2: Run** `npx jest`. Expected: FAIL.
- [ ] **Step 3: Implement** to match the spec's Game, Undo/Pass, Turn timer, Scores and End Game bullets. Add a haptic when the timer hits 0.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): game controls, timer, end game and scores view`

### Task 11: Pro purchases (RevenueCat), Pro modal, settings, history

**Files:**
- Create: `mobile/src/lib/purchases.ts`
- Create: `mobile/src/components/ProModal.tsx`, `ProSettingsModal.tsx`, `GameHistoryModal.tsx`, `MiniBoard.tsx`
- Modify: `mobile/src/context/ProContext.tsx` (startup entitlement sync)
- Test: `mobile/src/__tests__/purchases.test.ts`, `ProModal.test.tsx`

**Interfaces:**
- Consumes: `api.appLicense`, `api.validateLicense`, `api.resendLicense` (Task 7); `LANGUAGE_CONFIGS` from `@shared/proLetters`.
- Produces (`purchases.ts`, wrapping `react-native-purchases`, which is mocked in tests):
  - `configurePurchases(): void`, which uses `EXPO_PUBLIC_RC_IOS_KEY` or `EXPO_PUBLIC_RC_ANDROID_KEY` depending on `Platform.OS`;
  - `getProPackage(): Promise<{ priceString: string; pkg: PurchasesPackage } | null>`, from offering `default`, first lifetime package;
  - `type PurchaseOutcome = { kind: 'success'; appUserId: string } | { kind: 'cancelled' } | { kind: 'pending' } | { kind: 'error'; message: string }`;
  - `buyPro(pkg): Promise<PurchaseOutcome>`. `userCancelled` maps to `cancelled`, and `PAYMENT_PENDING_ERROR` maps to `pending`;
  - `restorePro(): Promise<PurchaseOutcome | { kind: 'none' }>`;
  - `hasProEntitlement(): Promise<{ active: boolean; appUserId: string }>`;
  - `syncLicense(appUserId): Promise<{ licenseKey: string } | { error: string }>`, which calls `api.appLicense` and maps 403 to `t.app.noPurchaseToRestore`.

- [ ] **Step 1: Write the failing tests:**
  - `buyPro` with the SDK throwing `{userCancelled:true}` → `{kind:'cancelled'}`;
  - pending error code → `{kind:'pending'}`;
  - success → `{kind:'success', appUserId}`;
  - ProModal: success then `appLicense` 200 `{licenseKey:'SK-AAAA-BBBB-CCCC'}` → `isPro` true and `saveLicense` called with source matching the platform;
  - ProModal: cancelled → no error text and not Pro;
  - ProModal: pending → shows `t.app.purchasePending`;
  - ProModal: Restore with `appLicense` 403 → shows `t.app.noPurchaseToRestore`;
  - ProModal: "I already have a license key" → `validateLicense` valid with `email:'a@b.c'` → Pro, source `stripe`;
  - ProModal: no rendered text contains `$`, except the store `priceString`;
  - ProContext startup: entitlement active and no stored key → `syncLicense` called once and the key stored; stored key and no entitlement → still Pro.
- [ ] **Step 2: Run** `npx jest`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The modal follows spec "Flow in the app" steps 1–5.
  - Manage License shows the key with copy (`expo-clipboard`), shows "Purchased in the App Store / Google Play" or the email, Restore, and "Deactivate on this device" (hand-entered keys only).
  - ProSettings and GameHistory port the web behaviour (spec bullets): settings save to Supabase on Save; history shows the last 50 games with stats, cards and `MiniBoard`.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): RevenueCat Pro purchase, restore, settings and history`

### Task 12: Store assets, launch guide, final verification

**Files:**
- Create: `mobile/assets/icon.png` (1024×1024, no transparency for iOS), `adaptive-icon.png`, `splash-icon.png` (from `public/SkrabbleKeeperLogo.svg` / `icon-512.png`, upscaled to vector-quality where possible)
- Create: `mobile/STORE_LISTING.md`:
  - name, subtitle (30 characters), promotional text, description with the SCRABBLE® trademark disclaimer, keywords (100 characters), category, age rating answers;
  - App Privacy answers and Google Data Safety answers that match `/privacy`;
  - the backup name;
  - in-app purchase display name and description in 5 languages.
- Create: `docs/mobile-launch.md`: the owner's external step-by-step guide (accounts, RevenueCat, store products, env vars, builds, TestFlight / internal testing, the closed-test rule for new personal Play accounts, screenshots, submit, the post-launch web FAQ update).
- Modify: `README.md` (a "Mobile app" section: how to run `mobile/`, test and build)

- [ ] **Step 1: Run the full verification:**
  - root: `npx vitest run && npm run lint && npm run build`
  - mobile: `cd mobile && npx jest && npx tsc --noEmit && npx expo-doctor && npx expo export --platform ios --output-dir /tmp/sk-ios && npx expo export --platform android --output-dir /tmp/sk-android`

  Expected: all pass. Paste the summary lines into the PR.
- [ ] **Step 2: Grep check for anti-steering:** `grep -rnE '\$ ?10|stripe|checkout' mobile/src mobile/app` → no matches.
- [ ] **Step 3: Commit** `docs: store listing copy and mobile launch guide`
