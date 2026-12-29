import { NextResponse } from 'next/server';
import { sendGameSummaryEmail } from '@/lib/email';
import { isEmail, parseGameSummary } from '@/lib/gameSummary';
import { renderGameSummaryEmail } from '@/lib/gameSummaryEmail';
import { getTranslations, SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { createRateLimit } from '@/lib/rateLimit';

const HOUR = 60 * 60 * 1000;
const MAX_BODY = 30_000;
const allowSender = createRateLimit(10, HOUR);
const allowRecipient = createRateLimit(5, 24 * HOUR);

// Emails a finished game to the address the player typed in. The address and the game are only
// used to send this email: neither is stored or logged here.
export async function POST(request: Request) {
  try {
    const body = await request.text();
    if (body.length > MAX_BODY) return NextResponse.json({ error: 'Too large' }, { status: 413 });

    let input: { email?: unknown; game?: unknown; language?: unknown } | null = null;
    try {
      input = JSON.parse(body);
    } catch {
      // handled as invalid below
    }
    const email = typeof input?.email === 'string' ? input.email.trim() : null;
    const game = parseGameSummary(input?.game);
    if (!isEmail(email) || !game) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    if (!allowSender(ip) || !allowRecipient(email.toLowerCase())) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    const language = SUPPORTED_LANGUAGES.find((l) => l.code === input?.language)?.code ?? 'en';
    const result = await sendGameSummaryEmail(email, renderGameSummaryEmail(game, getTranslations(language)));
    if (!result.success) return NextResponse.json({ error: 'Failed to send' }, { status: 502 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Game summary error:', error);
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 });
  }
}
