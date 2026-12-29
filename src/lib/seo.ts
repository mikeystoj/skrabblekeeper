import type { Metadata } from 'next';
import { LETTER_VALUES, BINGO_BONUS, MAX_PLAYERS } from './constants';
import { PRICES } from './pricing';

// Canonical origin (defined in ./site) - the apex domain redirects here
import { SITE_URL } from './site';
export { SITE_URL };
export const SITE_NAME = 'Skrabble Keeper';
export const SITE_DESCRIPTION =
  `Free Scrabble score keeper and calculator. Tap words onto an interactive board and Skrabble Keeper adds up letter values, premium squares and the ${BINGO_BONUS}-point bingo for up to ${MAX_PLAYERS} players. No sign-up, works on any phone, tablet or computer.`;

export const PRO_PRICE = (PRICES.usd.amount / 100).toFixed(2);
export const PRO_CURRENCY = 'USD';

// Letters grouped by point value, e.g. [[1, ['A','E',...]], [2, ['D','G']], ...]
export const LETTERS_BY_VALUE: [number, string[]][] = Object.entries(
  Object.entries(LETTER_VALUES).reduce<Record<number, string[]>>((groups, [letter, value]) => {
    (groups[value] ||= []).push(letter);
    return groups;
  }, {})
)
  .map(([value, letters]) => [Number(value), letters] as [number, string[]])
  .sort((a, b) => a[0] - b[0]);

const letterValuesSentence = LETTERS_BY_VALUE
  .map(([value, letters]) => `${letters.join(', ')} = ${value} point${value === 1 ? '' : 's'}`)
  .join('; ');

export type Faq = { question: string; answer: string };

// Text for a landing page's server-rendered About/How-to/FAQ section
export interface LandingContent {
  lang: string;
  path: string; // e.g. '/' or '/de'
  title: string;
  description: string;
  heading: string;
  intro: string;
  howToHeading: string;
  steps: string[];
  faqHeading: string;
  faqs: Faq[];
  trademark: string;
}

export const FAQS: Faq[] = [
  {
    question: 'How do you keep score in Scrabble?',
    answer: `Add up the face value of every letter in each word you make, apply any premium squares the new tiles cover, and add the total to your running score. Skrabble Keeper does this for you: tap the first square, type the word, choose across or down, and the score is calculated and added to that player's total.`,
  },
  {
    question: 'How much is each letter worth in Scrabble?',
    answer: `In the standard English set: ${letterValuesSentence}. Blank tiles are worth 0 points.`,
  },
  {
    question: 'How do premium squares work in Scrabble?',
    answer: 'Double Letter and Triple Letter squares multiply the value of the tile placed on them. Double Word and Triple Word squares multiply the whole word, after letter bonuses are applied. The centre star counts as a Double Word square. Premium squares only count on the turn a tile is first placed on them.',
  },
  {
    question: 'What is a bingo in Scrabble?',
    answer: `A bingo is when a player uses all seven tiles from their rack in a single turn. It earns a ${BINGO_BONUS}-point bonus on top of the word score.`,
  },
  {
    question: 'Is Skrabble Keeper free?',
    answer: `Yes. Score keeping, the interactive board and word history are free with no account needed. Keeper Pro is an optional one-time purchase of US${PRICES.usd.label} (${PRICES.aud.label}, ${PRICES.cad.label}, ${PRICES.eur.label} or ${PRICES.gbp.label}, depending on your country) that adds dictionary word checking, game history and stats, word suggestions, extra letters you can mix into any game, colour themes and a turn timer.`,
  },
  {
    question: 'How many players can Skrabble Keeper track?',
    answer: `Skrabble Keeper tracks scores for up to ${MAX_PLAYERS} players, with each player's words and points listed turn by turn.`,
  },
  {
    question: 'Does Skrabble Keeper work on my phone?',
    answer: 'Yes. It runs in any modern browser on iPhone, Android, tablets and computers. Add it to your home screen and it opens like an app. Your game is saved in your browser, so refreshing the page will not lose your scores.',
  },
  {
    question: 'Does Skrabble Keeper work with German, French, Spanish or Italian Scrabble?',
    answer: "Yes. Choose English, German, French, Spanish or Italian tiles when you set up a game and Skrabble Keeper scores with that edition's official letter values. The app itself is also available in all five languages. Spanish CH, LL and RR double-letter tiles aren't supported yet.",
  },
];

export const EN_CONTENT: LandingContent = {
  lang: 'en',
  path: '/',
  title: 'Skrabble Keeper - Free Scrabble Score Keeper & Calculator',
  description: SITE_DESCRIPTION,
  heading: 'Free Scrabble Score Keeper & Calculator',
  intro: `Skrabble Keeper is a free score keeper for your Scrabble® board game. Place each word on an interactive board and it adds up letter values, premium squares and the ${BINGO_BONUS}-point bingo for up to ${MAX_PLAYERS} players. No pen, no paper, no sign-up.`,
  howToHeading: 'How to keep score with Skrabble Keeper',
  steps: [
    `Add up to ${MAX_PLAYERS} player names and start the game.`,
    'Tap the square where the first letter of your word goes.',
    'Type the word and choose across or down.',
    'The score is calculated with every bonus square and added to your total.',
    "Switch to the Scores view to see each player's words and running totals.",
  ],
  faqHeading: 'Frequently asked questions',
  faqs: FAQS,
  trademark: 'Scrabble® is a registered trademark of Hasbro, Inc. Skrabble Keeper is not affiliated with or endorsed by Hasbro.',
};

export function buildJsonLd(content: LandingContent = EN_CONTENT) {
  const pageUrl = content.path === '/' ? SITE_URL : `${SITE_URL}${content.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icon-512.png`,
        sameAs: ['https://x.com/skrabblekeeper'],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { '@id': `${SITE_URL}/#organization` },
        inLanguage: 'en',
      },
      {
        '@type': 'WebApplication',
        '@id': `${SITE_URL}/#app`,
        name: SITE_NAME,
        alternateName: ['Scrabble Score Keeper', 'Scrabble Score Calculator', 'Scrabble Scorer'],
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript',
        image: `${SITE_URL}${ogImage(content.path).url}`,
        publisher: { '@id': `${SITE_URL}/#organization` },
        inLanguage: ['en', 'de', 'fr', 'es', 'it'],
        featureList: [
          'Automatic Scrabble score calculation',
          'Interactive 15x15 board with premium squares',
          `Score tracking for up to ${MAX_PLAYERS} players`,
          `Automatic ${BINGO_BONUS}-point bingo bonus`,
          'Official letter values for English, German, French, Spanish and Italian editions',
          'Word history per player, with editing of earlier words',
          'Shareable picture of the final board and scores',
          'Final scores and board by email',
          'Dictionary word checker (Pro)',
          'Game history and stats (Pro)',
          'Turn timer (Pro)',
          'Colour themes (Pro)',
        ],
        offers: [
          {
            '@type': 'Offer',
            name: 'Free',
            price: '0',
            priceCurrency: PRO_CURRENCY,
          },
          {
            '@type': 'Offer',
            name: 'Keeper Pro (lifetime)',
            price: PRO_PRICE,
            priceCurrency: PRO_CURRENCY,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        url: pageUrl,
        inLanguage: content.lang,
        mainEntity: content.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
    ],
  };
}

// Link preview images, drawn by scripts/og-images.mjs into public/og. Social sites cache images by
// address, so bump the version whenever a design changes.
const OG_VERSION = 1;
const OG_IMAGES: Record<string, string> = {
  '/de': 'Skrabble Keeper: Kostenloser Scrabble Punktezähler',
  '/fr': 'Skrabble Keeper : Compteur de points Scrabble gratuit',
  '/es': 'Skrabble Keeper: Contador de puntos de Scrabble gratis',
  '/it': 'Skrabble Keeper: Segnapunti Scrabble gratuito',
  '/how-to-score-scrabble': 'How to Score Scrabble, from Skrabble Keeper',
  '/scrabble-score-calculator': 'Scrabble Score Calculator, from Skrabble Keeper',
  '/scrabble-score-sheet': 'Printable Scrabble Score Sheet, from Skrabble Keeper',
  '/scrabble-letter-values': 'Scrabble Letter Values, from Skrabble Keeper',
};

// The page's own image, or the home page's for pages without one
export function ogImage(path = '/') {
  const alt = OG_IMAGES[path];
  return {
    url: `/og${alt ? path : '/home'}.png?v=${OG_VERSION}`,
    width: 1200,
    height: 630,
    type: 'image/png',
    alt: alt ?? 'Skrabble Keeper: Free Scrabble Score Keeper',
  };
}

// Full per-page metadata. Next.js replaces (does not merge) a layout's
// openGraph/twitter objects, so every page sets them completely.
export function pageMetadata({
  path,
  title,
  description,
  locale = 'en_US',
  languages,
}: {
  path: string;
  title: string;
  description: string;
  locale?: string;
  languages?: Record<string, string>;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, ...(languages && { languages }) },
    openGraph: {
      title,
      description,
      url: path,
      type: 'website',
      locale,
      siteName: SITE_NAME,
      images: [ogImage(path)],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@skrabblekeeper',
      creator: '@skrabblekeeper',
      title,
      description,
      images: [ogImage(path)],
    },
  };
}

// When each page's text last changed. Not a build-time date: that would change on every deploy,
// which teaches search engines to ignore it.
const PAGE_UPDATED: Record<string, string> = {
  '/': '2026-12-29',
  '/privacy': '2026-12-29',
  '/scrabble-score-calculator': '2026-12-29',
  '/scrabble-score-sheet': '2026-12-29',
  '/support': '2026-12-07',
};
export const pageUpdated = (path: string) => PAGE_UPDATED[path] ?? '2026-10-25';

// Article structured data for a guide page
export function buildArticleJsonLd(path: string, title: string, description: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    mainEntityOfPage: `${SITE_URL}${path}`,
    image: `${SITE_URL}${ogImage(path).url}`,
    datePublished: '2026-10-25',
    dateModified: pageUpdated(path),
    inLanguage: 'en',
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/icon-512.png` },
  };
}

// FAQPage structured data for a standalone page
export function buildFaqJsonLd(path: string, faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: `${SITE_URL}${path}`,
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}
