import type { Metadata } from 'next';
import { ArticleShell } from '@/components/ArticleShell';
import { buildFaqJsonLd, pageMetadata } from '@/lib/seo';
import { SUPPORT_EMAIL } from '@/lib/site';
import { en } from '@/lib/i18n/en';

const PATH = '/support';
const TITLE = 'Support - Skrabble Keeper';
const DESCRIPTION = 'Get help with Skrabble Keeper: answers to common questions and how to contact us.';

export const metadata: Metadata = pageMetadata({ path: PATH, title: TITLE, description: DESCRIPTION });

const faq = en.infoModal.faq;
// The mobile-app, data, refund and device answers are web-specific or outdated; see /privacy for data
const FAQS = [
  {
    q: faq.refundQ,
    a: `Purchases made in the iOS or Android app are handled by Apple or Google, so refund requests go through their process (reportaproblem.apple.com for Apple, or your order history in Google Play). For website purchases, email ${SUPPORT_EMAIL}.`,
  },
  { q: faq.licenseQ, a: faq.licenseA },
  { q: faq.whyKQ, a: faq.whyKA },
  { q: faq.bugQ, a: faq.bugA },
];

export default function SupportPage() {
  return (
    <ArticleShell path={PATH} title={TITLE}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildFaqJsonLd(PATH, FAQS.map(({ q, a }) => ({ question: q, answer: a })))).replace(/</g, '\\u003c'),
        }}
      />
      <h1 className="text-2xl sm:text-3xl font-bold">Support</h1>
      <p>
        Need a hand with Skrabble Keeper? Check the answers below, or get in touch and we will help.
      </p>

      <h2>Contact us</h2>
      <p>
        Email{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="underline underline-offset-2">{SUPPORT_EMAIL}</a>.
      </p>

      <h2>Restoring a purchase</h2>
      <p>
        Bought Pro in the iOS or Android app? Reinstalling or using a new phone? Open Settings in the app and
        tap &quot;Restore Purchases&quot; to get Pro back.
      </p>

      <h2>Frequently asked questions</h2>
      {FAQS.map(({ q, a }) => (
        <div key={q}>
          <h3 className="font-bold">{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </ArticleShell>
  );
}
