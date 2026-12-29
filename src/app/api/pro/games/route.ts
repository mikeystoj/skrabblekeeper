import { NextRequest, NextResponse } from 'next/server';
import { invalidRequest, isObject, readObject, withLicense } from '@/lib/proRequest';
import { getSupabaseAdmin } from '@/lib/supabase';

const HISTORY_LIMIT = 50;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (getSupabaseAdmin() as any).from('games');

const wholeNumber = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null);

// The latest games, newest first
export function GET(request: NextRequest) {
  return withLicense(request, async (licenseKey) => {
    const { data, error } = await table()
      .select(
        'id, playedAt:played_at, durationMinutes:duration_minutes, players, winner, totalTurns:total_turns, settings, boardState:board_state'
      )
      .eq('license_key', licenseKey)
      .order('played_at', { ascending: false })
      .limit(HISTORY_LIMIT);
    if (error) throw error;
    return NextResponse.json({ games: data });
  });
}

export function POST(request: NextRequest) {
  return withLicense(request, async (licenseKey) => {
    const game = await readObject(request);
    if (!game || !Array.isArray(game.players) || game.players.length === 0) return invalidRequest();
    const { error } = await table().insert({
      license_key: licenseKey,
      duration_minutes: wholeNumber(game.durationMinutes),
      players: game.players,
      winner: typeof game.winner === 'string' ? game.winner : null,
      total_turns: wholeNumber(game.totalTurns),
      settings: isObject(game.settings) ? game.settings : null,
      board_state: Array.isArray(game.boardState) ? game.boardState : null,
    });
    if (error) throw error;
    return NextResponse.json({ success: true });
  });
}
