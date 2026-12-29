# Skrabble Keeper: store listing copy

Copy-paste text for App Store Connect and Google Play Console. Character counts are exact
(each store counts characters, not bytes). Step-by-step instructions for where each field goes
are in [`docs/mobile-launch.md`](../docs/mobile-launch.md).

Fixed values:

| Field | Value |
| --- | --- |
| Bundle ID (iOS) / package (Android) | `com.skrabblekeeper.app` |
| App name | `Skrabble Keeper` (15 chars) |
| Backup name, if review flags "Skrabble" | `Keeper: Word Game Score Pad` (27 chars) |
| In-app product ID (both stores) | `skrabble_keeper_pro_lifetime` (non-consumable / one-time) |
| Price | $9.99 tier (USD), let the store set local prices |
| Support URL | `https://www.skrabblekeeper.com/support` |
| Privacy policy URL | `https://www.skrabblekeeper.com/privacy` |
| Marketing URL (optional) | `https://www.skrabblekeeper.com` |
| Support email | `hello@mayke.dev` |
| Copyright (Apple) | `2026 Skrabble Keeper` |

Do not put the word "Scrabble" in the name, subtitle or keywords. It is a registered
trademark, and both stores reject apps that use other people's trademarks in metadata. The
description mentions it only in the disclaimer.

---

## Name and short text

**App name** (Apple max 30, Google max 30): `Skrabble Keeper` (15)

**Subtitle** (Apple only, max 30):

```
Score Keeper for Word Games
```

27 characters.

**Short description** (Google only, max 80):

```
Fast score keeper for word board games. Type a word, get the score. No maths.
```

77 characters.

**Promotional text** (Apple only, max 170, can be changed any time without a new review):

```
Keep score at the table without pen and paper. Place a word on the board and Skrabble Keeper adds up letter and word bonuses for you. No account, no ads.
```

153 characters.

**Keywords** (Apple only, max 100, comma separated, no spaces after commas):

```
score,scorekeeper,scoreboard,word game,board game,tally,points,counter,tracker,bingo,timer,tiles
```

96 characters. Apple already indexes the app name and subtitle, so those words are not
repeated here.

## Description

Same text for both stores (Apple max 4,000, Google "Full description" max 4,000).
1,713 characters. It deliberately says nothing about where else Pro can be bought or what it
costs outside the store (store rules).

```
Skrabble Keeper is the easy way to keep score in your favourite word board games. Put the pen and paper away and enjoy the game.

PLACE A WORD, GET THE SCORE
Type the word, pick where it goes on the 15×15 board and which way it runs. Skrabble Keeper applies double and triple letter and word squares for you, and adds the 50-point bonus when a player uses all seven tiles.

BUILT FOR GAME NIGHT
• Up to 4 players, with a clear turn order
• Live scoreboard with every word each player has played
• Undo the last move if someone made a mistake
• Blank tiles, pass a turn, and a clear winner at the end
• Your game is saved on your phone, so you can close the app and carry on later
• Works offline at the table

KEEPER PRO (ONE-TIME PURCHASE)
Unlock everything with a single in-app purchase. No subscription.
• Dictionary validation: check whether a word is valid and see what it means
• Game history: track all your games
• Saved players for quick setup
• Letter sets for multiple languages
• Turn timer for competitive play
• No future ads
• Your settings and history follow your Pro license key to other devices

Already bought Pro? Tap Restore Purchases on a new phone and your history comes back. If you have a Skrabble Keeper license key, you can enter it in the app too.

PRIVATE BY DESIGN
No sign-up, no ads, no tracking. Your current game stays on your device.

Available in English, German, Spanish, French and Italian.

Word meanings from Wiktionary (CC BY-SA 4.0) via FreeDictionaryAPI.com.

Questions or feedback? Email hello@mayke.dev.

SCRABBLE® is a registered trademark of Hasbro, Inc. in the United States and Canada and of Mattel, Inc. elsewhere. Skrabble Keeper is an independent score-keeping app and is not affiliated with, sponsored or endorsed by Hasbro, Inc. or Mattel, Inc.
```

Before submitting, open the app once and make sure every bullet is still true (feature names
come from the Pro screen in the app). Remove any line that is not.

## Category

| Store | Primary | Secondary |
| --- | --- | --- |
| App Store | Utilities | Entertainment |
| Google Play | App, category **Tools** (or **Entertainment**) | n/a |

Utilities/Tools keeps it out of the Games category, which would otherwise ask for game-specific
details. It is a scoring tool, not a game.

## Age rating

**Apple** (age rating questionnaire): answer **None** or **No** to every content question
(violence, sexual content, profanity, horror, gambling, contests, drugs, medical, alcohol).
- Unrestricted web access: **No** (the app only opens the privacy and support pages in the
  system browser).
- User-generated content shared with other users / messaging / chat: **No**.
- Made for Kids: **No** (do not choose the Kids category).
- Expected result: **4+**.

**Google** (IARC content rating questionnaire): category **"All Other App Types"** (or the
utility/productivity option if offered). Answer **No** to violence, sexuality, language,
controlled substances, gambling, user interaction / sharing content with other users, sharing
location, and digital purchases of random items. Answer **Yes** to "Does the app offer digital
purchases?" if asked (the Pro unlock). Expected result: **Everyone / PEGI 3 / USK 0**.

**Google target audience**: choose **13–15, 16–17 and 18+** only. Picking any under-13 age group
puts the app in the Families program with extra requirements. Answer **No** to "appeals to
children".

---

## In-app purchase: display name and description

Apple limits: display name 30, description 45. Google limits: name 55, description 200. The text
below fits both, so use the same text in both stores. Add each language as a localization of
the product (Apple: "App Store Localization" on the in-app purchase; Google: translations on the
in-app product).

| Language | Display name | Chars | Description | Chars |
| --- | --- | --- | --- | --- |
| English (U.S.) | `Keeper Pro (Lifetime)` | 21 | `Unlock all Pro features. Pay once.` | 34 |
| German | `Keeper Pro (Lebenslang)` | 23 | `Alle Pro-Funktionen. Einmal zahlen.` | 35 |
| Spanish (Spain / Mexico) | `Keeper Pro (De por vida)` | 24 | `Todas las funciones Pro. Pago único.` | 36 |
| French | `Keeper Pro (À vie)` | 18 | `Toutes les fonctions Pro. Un seul achat.` | 40 |
| Italian | `Keeper Pro (A vita)` | 19 | `Tutte le funzioni Pro. Paghi una volta.` | 39 |

Apple review notes for the in-app purchase (paste into "Review Notes"):

```
Non-consumable lifetime unlock. Open the app, tap "Keeper Pro" in the header, then "Unlock Pro". Restore Purchases is on the same screen. No login is needed.
```

Apple review screenshot for the in-app purchase: a screenshot of the Pro screen (the one with
the Unlock Pro button), at any accepted iPhone screenshot size.

---

## Apple App Privacy ("Data Types")

Matches `https://www.skrabblekeeper.com/privacy`. In App Store Connect choose **"Yes, we collect
data from this app"**, then tick only these:

| Data type | Collected? | Linked to the user? | Used for tracking? | Purpose |
| --- | --- | --- | --- | --- |
| **Purchases → Purchase History** | Yes (Apple/Google process the payment; RevenueCat confirms the Pro entitlement) | Yes (linked to the anonymous purchase ID and Pro license key) | No | App Functionality |
| **User Content → Other User Content** (Pro settings, saved players, game history; completed-game data for aggregate stats) | Yes | Yes (Pro history is stored against the license key) | No | App Functionality |
| **Identifiers → User ID** (the random RevenueCat app user ID and the `SK-` license key; no name or email) | Yes | Yes | No | App Functionality |
| **Contact Info → Email Address** (only if a player asks for a game summary by email) | Yes | Yes | No | App Functionality |

Everything else: **not collected**. In particular:
- Name, phone and address: **not collected**. The email address is optional, used only to send the
  summary, and not saved in our database, but our email provider keeps delivery records, so it must
  be declared. App purchases do not collect an email.
- Player names typed in to set up a game (first names or nicknames) are part of the game
  content above (User Content), not Contact Info: they aren't used to contact anyone or tied to
  a real identity.
- Financial Info (card details): **not collected**. Apple handles payment.
- Location, Contacts, Health, Browsing/Search History, Sensitive Info: **not collected**.
- Usage Data / Diagnostics (crash data, performance data): **not collected**. The app has no
  analytics or crash-reporting SDK.
- Tracking: **No**. The app does not track users across other companies' apps or websites and
  has no advertising SDK. No App Tracking Transparency prompt is needed.

Why Purchase History is declared even though we never see payment details: Apple counts data
collected by third-party SDKs in the app, and the RevenueCat SDK sends the store receipt to
RevenueCat to confirm the purchase. Declaring it is the safe, accurate answer.

## Google Play Data safety

Answers to the Data safety form, consistent with the privacy page:

- **Does your app collect or share any of the required user data types?** Yes.
- **Is all of the user data collected by your app encrypted in transit?** Yes (HTTPS only).
- **Do you provide a way for users to request that their data is deleted?** Yes. Users email
  `hello@mayke.dev` (the privacy page says so). If asked for a URL, use
  `https://www.skrabblekeeper.com/privacy`.
- **Account creation**: the app does not have accounts ("My app does not allow users to create
  an account").

Data types (all: **Collected: yes, Shared: no**, processing is not ephemeral, collection is
**required** for the feature that uses it, purpose **App functionality** only):

| Category → type | What it is |
| --- | --- |
| **Financial info → Purchase history** | Google Play purchase confirmed through RevenueCat for the Pro unlock |
| **App activity → Other user-generated content** | Pro settings, saved players and game history (linked to the license key); completed-game data for aggregate statistics |
| **Personal info → Email address** (this one is **optional**) | Entered only to have a game summary emailed; not used for marketing |
| **Device or other IDs** | The random RevenueCat app user ID used to look up the purchase |

"Shared: no" is correct because Supabase, RevenueCat, Resend and the dictionary lookup service process
data on our behalf as service providers, which Google's form does not count as sharing.

Not collected: location, other personal info (name, address, phone), messages, photos/videos,
audio, health, contacts, calendar, files, web browsing, app info and performance (crash logs,
diagnostics), and advertising IDs.
Player names typed for a game are game content (App activity), not "Personal info → Name".

No ads: answer **No** to "Does your app contain ads?".

---

## What's New (version 1.0.0)

```
First release of Skrabble Keeper for iPhone, iPad and Android.
```
