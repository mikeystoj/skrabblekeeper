import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { getTranslations } from '@shared/i18n';
import { GameHistoryPage } from '@/components/GameHistoryPage';
import { ProSettingsPage } from '@/components/ProSettingsPage';
import { shareImage } from '@/lib/shareImage';
import * as storage from '@/lib/storage';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  appLicense: jest.fn(),
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));

const mockStoreSettings = jest.fn(async () => true);
const mockGames = [
  {
    id: 'g1',
    playedAt: '2026-12-01T18:00:00Z',
    durationMinutes: 75,
    players: [
      { name: 'Ann', score: 120, words: [{ word: 'QUIZ', score: 40, turn: 1 }, { word: 'CAT', score: 5, turn: 2 }] },
      { name: 'Bob', score: 90, words: [{ word: 'DOG', score: 6, turn: 1 }] },
    ],
    winner: 'Ann',
    totalTurns: 12,
    settings: { languages: ['en', 'de'] },
    boardState: [{ letter: 'Q', row: 7, col: 7 }],
  },
];
jest.mock('@/lib/proData', () => ({
  fetchSettings: async () => ({ settings: null }),
  storeSettings: (...args: Parameters<typeof mockStoreSettings>) => mockStoreSettings(...args),
  fetchGames: async () => mockGames,
  storeGame: async () => true,
}));

jest.mock('@/lib/shareImage', () => ({ shareImage: jest.fn(async () => {}) }));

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
      <ProSettingsPage onClose={onClose} />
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
  expect(mockStoreSettings).toHaveBeenCalledTimes(1);
});

it('GameHistory shows stats, a card with the winner, top words and the mini board', async () => {
  await render(
    <Wrapper>
      <GameHistoryPage onClose={jest.fn()} />
    </Wrapper>,
  );
  expect(await screen.findByText('Top words by Ann:')).toBeTruthy();
  expect(screen.getByText('12 turns • 1h 15m')).toBeTruthy();
  expect(screen.getByText('QUIZ (40)')).toBeTruthy();
  expect(screen.getByText('DE')).toBeTruthy();
  expect(screen.getAllByText('120')).toHaveLength(2); // avg high score + Ann's score
  expect(screen.getByTestId('mini-board')).toBeTruthy();
});

it('shares a picture of a saved game, not of the current one', async () => {
  await render(
    <Wrapper>
      <GameHistoryPage onClose={jest.fn()} />
    </Wrapper>,
  );
  await fireEvent.press(await screen.findByText(t.app.shareImage));
  expect(screen.getByText('Ann wins!')).toBeTruthy();
  await fireEvent.press(screen.getByText(t.app.share));
  await waitFor(() => expect(shareImage).toHaveBeenCalledTimes(1));

  await fireEvent.press(screen.getByText(t.common.back));
  expect(screen.queryByText('Ann wins!')).toBeNull();
  expect(screen.getByText('Top words by Ann:')).toBeTruthy();
});
