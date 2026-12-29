import type { Metadata } from 'next';
import Link from 'next/link';
import { ArticleShell } from '@/components/ArticleShell';
import { PrintButton } from '@/components/PrintButton';
import { FaqList } from '@/components/SeoContent';
import { BINGO_BONUS, MAX_PLAYERS } from '@/lib/constants';
import { buildFaqJsonLd, pageMetadata } from '@/lib/seo';

const PATH = '/scrabble-score-sheet';
const TITLE = 'Printable Scrabble Score Sheet (Free)';
const DESCRIPTION =
  'Free printable Scrabble score sheet for 2 to 4 players. One page, with space for every word and score, leftover tiles and final totals. Print it or save it as a PDF.';
const TURNS = 20;

const FAQS = [
  {
    question: 'How do you fill in a Scrabble score sheet?',
    answer: 'Write each player\'s name at the top. After every turn, write the word and its score in that player\'s column. Add up each column when the game ends.',
  },
  {
    question: 'What do you do with leftover tiles at the end of the game?',
    answer: 'Each player subtracts the value of the tiles left on their rack. A player who used all their tiles adds the total of everyone else\'s leftover tiles.',
  },
  {
    question: 'Can I save the score sheet as a PDF?',
    answer: 'Yes. Press Print score sheet, then choose Save as PDF instead of a printer.',
  },
];

export const metadata: Metadata = pageMetadata({ path: PATH, title: TITLE, description: DESCRIPTION });

export default function ScoreSheetPage() {
  const players = Array.from({ length: MAX_PLAYERS }, (_, i) => i + 1);
  const cell = 'border border-primary/40 print:border-black/60';
  return (
    <ArticleShell path={PATH} title={TITLE}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(PATH, FAQS)).replace(/</g, '\\u003c') }}
      />
      <div className="space-y-4 print:hidden">
        <h1 className="text-2xl sm:text-3xl font-bold">Printable Scrabble Score Sheet</h1>
        <p>
          A free one-page score sheet for up to {MAX_PLAYERS} players, with room for {TURNS} turns each. It fits A4 and US
          Letter paper.
        </p>
        <PrintButton />
      </div>

      <div className="overflow-x-auto rounded-lg bg-white p-4 text-primary shadow-md print:overflow-visible print:rounded-none print:p-0 print:text-black print:shadow-none">
        <div className="min-w-[560px] print:min-w-0">
          <div className="mb-3 flex items-end justify-between">
            <span className="text-lg font-bold">Scrabble Score Sheet</span>
            <span className="text-sm">Date: ______________________</span>
          </div>
          <table className="w-full table-fixed border-collapse text-xs">
            <thead>
              <tr>
                <th scope="col" rowSpan={2} className={`${cell} w-10`}>Turn</th>
                {players.map((n) => (
                  <th key={n} scope="colgroup" colSpan={2} className={`${cell} h-10 px-1.5 text-left align-top font-medium`}>
                    Player {n}
                  </th>
                ))}
              </tr>
              <tr>
                {players.map((n) => [
                  <th key={`${n}w`} scope="col" className={`${cell} w-[16%] py-0.5`}>Word</th>,
                  <th key={`${n}s`} scope="col" className={`${cell} py-0.5`}>Score</th>,
                ])}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: TURNS }, (_, i) => (
                <tr key={i} className="h-7 print:h-[8.6mm]">
                  <th scope="row" className={`${cell} font-medium`}>{i + 1}</th>
                  {players.map((n) => [
                    <td key={`${n}w`} className={cell} />,
                    <td key={`${n}s`} className={cell} />,
                  ])}
                </tr>
              ))}
              {['Total', 'Tiles left (−/+)', 'Final score'].map((label) => (
                <tr key={label} className="h-8 print:h-[9mm]">
                  <th scope="row" className={`${cell} text-[10px] leading-tight`}>{label}</th>
                  {players.map((n) => <td key={n} colSpan={2} className={cell} />)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[10px]">
            Using all 7 tiles in one turn: +{BINGO_BONUS}. Keep score on your phone instead: skrabblekeeper.com
          </p>
        </div>
      </div>

      <div className="space-y-6 print:hidden">
        <p>
          Not sure how a word scores? Use the{' '}
          <Link href="/scrabble-score-calculator" className="underline underline-offset-2">score calculator</Link> or read{' '}
          <Link href="/how-to-score-scrabble" className="underline underline-offset-2">how to score Scrabble</Link>.
        </p>
        <FaqList heading="Score sheet questions" faqs={FAQS} />
      </div>
    </ArticleShell>
  );
}
