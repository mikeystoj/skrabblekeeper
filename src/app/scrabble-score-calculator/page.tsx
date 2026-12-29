import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleShell } from '@/components/ArticleShell';
import { FaqList } from '@/components/SeoContent';
import { WordCalculator } from '@/components/WordCalculator';
import { BINGO_BONUS } from '@/lib/constants';
import { buildFaqJsonLd, pageMetadata } from '@/lib/seo';

const PATH = '/scrabble-score-calculator';
const TITLE = 'Scrabble Score Calculator: Work Out Any Word';
const DESCRIPTION =
  'Free Scrabble score calculator. Type a word, add Double and Triple Letter or Word squares, blank tiles and the 50-point bingo, and see the score straight away.';

const FAQS = [
  {
    question: 'How do you calculate a Scrabble word score?',
    answer: `Add up the letter values, doubling or tripling any letter on a Double or Triple Letter square. Then multiply the total by any Double or Triple Word squares. Add ${BINGO_BONUS} points at the end if you used all seven tiles.`,
  },
  {
    question: 'Is the 50-point bingo doubled on a Double Word square?',
    answer: `No. The ${BINGO_BONUS} points are added after the word bonus, so they are never doubled or tripled.`,
  },
  {
    question: 'How much is QUIZ worth in Scrabble?',
    answer: 'QUIZ is worth 22 points before bonuses: Q (10) + U (1) + I (1) + Z (10). With the Z on a Triple Letter square it scores 42.',
  },
  {
    question: 'Do letters already on the board get their bonus again?',
    answer: 'No. A bonus square only counts on the turn a tile is first placed on it. Set letters that were already on the board to no bonus.',
  },
];

export const metadata: Metadata = pageMetadata({ path: PATH, title: TITLE, description: DESCRIPTION });

export default function ScoreCalculatorPage() {
  return (
    <ArticleShell path={PATH} title={TITLE}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(PATH, FAQS)).replace(/</g, '\\u003c') }}
      />
      <h1 className="text-2xl sm:text-3xl font-bold">Scrabble Score Calculator</h1>
      <p>Type a word, tap its letters to add bonus squares or blanks, and see what it scores.</p>

      <WordCalculator />

      <h2>How the score is worked out</h2>
      <ol className="list-decimal pl-5 space-y-1.5 text-primary/80">
        <li>Each letter counts its tile value. Blank tiles count 0.</li>
        <li>Double and Triple Letter squares multiply that letter only.</li>
        <li>Double and Triple Word squares multiply the whole word. Two of them multiply twice.</li>
        <li>Using all seven tiles in one turn adds {BINGO_BONUS} points at the end.</li>
      </ol>
      <p>
        If your turn makes more than one word, work out each word and add them together. The{' '}
        <Link href="/how-to-score-scrabble" className="underline underline-offset-2">scoring guide</Link> has worked examples.
      </p>

      <FaqList heading="Score calculator questions" faqs={FAQS} />
    </ArticleShell>
  );
}
