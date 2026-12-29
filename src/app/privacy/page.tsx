import type { Metadata } from 'next';
import { ArticleShell } from '@/components/ArticleShell';
import { pageMetadata } from '@/lib/seo';
import { SUPPORT_EMAIL } from '@/lib/site';

const PATH = '/privacy';
const TITLE = 'Privacy Policy - Skrabble Keeper';
const DESCRIPTION =
  'How Skrabble Keeper handles your data: no accounts, scores stored on your device, and what is shared if you buy Pro.';

export const metadata: Metadata = pageMetadata({ path: PATH, title: TITLE, description: DESCRIPTION });

export default function PrivacyPage() {
  return (
    <ArticleShell path={PATH} title={TITLE}>
      <h1 className="text-2xl sm:text-3xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-primary/60">Last updated: 29 December 2026</p>
      <p>
        This policy covers the Skrabble Keeper website and the Skrabble Keeper mobile app for iOS and Android.
        The short version: there are no accounts, no ads, and we do not sell your data.
      </p>

      <h2>No accounts</h2>
      <p>You do not need to sign up or log in to use Skrabble Keeper.</p>

      <h2>What stays on your device</h2>
      <p>
        Your current game, including player names, words and scores, is stored locally on your device (in your
        browser&apos;s local storage on the web, or in the app&apos;s storage on mobile). We do not receive it
        unless you use one of the features below, and it is removed if you clear your browser data or uninstall the app.
      </p>

      <h2>Pro: settings, players and game history</h2>
      <p>
        If you buy Pro, your settings, saved players and game history are stored on our servers (hosted on
        Supabase) and linked to your license key (not to a name or an account), so they follow you across
        devices.
      </p>

      <h2>Game statistics</h2>
      <p>
        When a game is completed, the game data is sent to our server so we can update aggregate statistics. We
        keep only running totals, plus the all-time highest-scoring word and the first name or nickname of that
        game&apos;s winner. Nothing is linked to your device or license. We also count anonymously each time a
        new game is started.
      </p>

      <h2>Emailed game summary</h2>
      <p>
        When you end a game in the app, you can choose to have a summary emailed to you. If you do, we use the
        email address you enter and that game (player names, scores, words and board) only to send that email. We
        do not add you to a mailing list or save the address in our own database. Our email provider, Resend,
        delivers the message and keeps a record of it for a limited time.
      </p>

      <h2>Word checker (Pro)</h2>
      <p>
        When you use the Pro word checker, the word you check is sent to a third-party dictionary service
        (RapidAPI) to look it up, and to FreeDictionaryAPI.com to find its meaning. No other information is sent
        with it.
      </p>

      <h2>Purchases</h2>
      <ul className="list-disc pl-5 space-y-2 text-primary/80">
        <li>
          <strong>Website:</strong> payments are handled by Stripe. We collect your email address so we can send
          you your license key. We never see your card details.
        </li>
        <li>
          <strong>iOS and Android apps:</strong> purchases are handled by Apple or Google and managed through
          RevenueCat to confirm your Pro entitlement. We do not collect your email address for app purchases.
        </li>
      </ul>

      <h2>Website analytics</h2>
      <p>
        The website uses Vercel Web Analytics, a privacy-friendly service that measures page views without
        cookies and without tracking you across sites.
      </p>

      <h2>No ads, no selling data</h2>
      <p>
        Skrabble Keeper shows no advertising and contains no advertising or cross-app tracking. We do not sell
        or share your data for marketing.
      </p>

      <h2>Children</h2>
      <p>
        Skrabble Keeper is suitable for all ages. We do not knowingly collect personal data from children.
      </p>

      <h2>Contact</h2>
      <p>
        Questions or requests about your data? Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-2">{SUPPORT_EMAIL}</a>.
      </p>
    </ArticleShell>
  );
}
