import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { getTranslations } from '@shared/i18n';
import { GameHistoryModal } from '@/components/GameHistoryModal';
import { ProSettingsModal } from '@/components/ProSettingsModal';
import * as storage from '@/lib/storage';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  appLicense: jest.fn(),
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));

const mockUpsert = jest.fn(async () => ({ error: null }));
const mockGames = [
  {
    id: 'g1',
    played_at: '2026-12-01T18:00:00Z',
    duration_minutes: 75,
    players: [
      { name: 'Ann', score: 120, words: [{ word: 'QUIZ', score: 40, turn: 1 }, { word: 'CAT', score: 5, turn: 2 }] },
      { name: 'Bob', score: 90, words: [{ word: 'DOG', score: 6, turn: 1 }] },
    ],
    winner: 'Ann',
    total_turns: 12,
    settings: { languages: ['en', 'de'] },
    board_state: [{ letter: 'Q', row: 7, col: 7 }],
  },
];
jest.mock('@/lib/supabase', () => ({
  getSupabase: () => ({
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null, error: { message: 'none' } }),
          order: () => ({ limit: async () => ({ data: table === 'games' ? mockGames : [], error: null }) }),
        }),
      }),
      upsert: mockUpsert,
    }),
  }),
}));

const t = getTranslations('en');

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  await storage.saveLicense({ key: 'SK-T', email: 'a@b.c', source: 'stripe' });
});

afterEach(async () => {
  await storage.clearLicense();
});

it('ProSettings saves timer, languages and custom letters on Save', async () => {
  const onClose = jest.fn();
  await render(
    <Wrapper>
      <ProSettingsModal isOpen onClose={onClose} />
    </Wrapper>,
  );
  await waitFor(() => expect(ctx.pro.isPro).toBe(true));

  await fireEvent(screen.getByLabelText(t.proSettings.turnTimer), 'valueChange', true);
  await fireEvent.press(screen.getByLabelText('+'));
  await fireEvent.press(screen.getByText('German'));
  await fireEvent.press(screen.getByText(t.common.save));

  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(ctx.pro.settings.timerEnabled).toBe(true);
  expect(ctx.pro.settings.timerMinutes).toBe(3);
  expect(ctx.pro.settings.languages).toEqual(['en', 'de']);
  expect(Object.keys(ctx.pro.settings.customLetters)).toContain('Ä');
  expect(mockUpsert).toHaveBeenCalledTimes(1);
});

it('GameHistory shows stats, a card with the winner, top words and the mini board', async () => {
  await render(
    <Wrapper>
      <GameHistoryModal isOpen onClose={jest.fn()} />
    </Wrapper>,
  );
  expect(await screen.findByText('Top words by Ann:')).toBeTruthy();
  expect(screen.getByText('12 turns • 1h 15m')).toBeTruthy();
  expect(screen.getByText('QUIZ (40)')).toBeTruthy();
  expect(screen.getByText('DE')).toBeTruthy();
  expect(screen.getAllByText('120')).toHaveLength(2); // avg high score + Ann's score
  expect(screen.getByTestId('mini-board')).toBeTruthy();
});
