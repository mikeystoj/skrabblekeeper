import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { GameControls } from '@/components/GameControls';
import { checkWord, statsGameCompleted } from '@/lib/api';
import * as storage from '@/lib/storage';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));
jest.mock('@/lib/supabase', () => ({ getSupabase: () => null }));
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(async () => {}),
  NotificationFeedbackType: { Warning: 'warning' },
}));

const mockedStats = statsGameCompleted as jest.MockedFunction<typeof statsGameCompleted>;
const mockedCheck = checkWord as jest.MockedFunction<typeof checkWord>;
const current = () => ctx.game.state.players.find((p) => p.id === ctx.game.state.currentPlayerId)?.name;

async function setup(opts: { players?: string[]; pro?: boolean; settings?: object } = {}) {
  const players = opts.players ?? ['Ann', 'Bob'];
  if (opts.pro) jest.spyOn(storage, 'loadLicense').mockResolvedValue({ key: 'SK-T', email: 'a@b.c', source: 'stripe' });
  const onOpenPro = jest.fn();
  await render(
    <Wrapper>
      <GameControls onOpenPro={onOpenPro} getDurationMinutes={() => 7} />
    </Wrapper>,
  );
  await waitFor(() => expect(ctx.game.isLoaded).toBe(true));
  await act(async () => {
    players.forEach((name) => ctx.game.dispatch({ type: 'ADD_PLAYER', name }));
  });
  await act(async () => {
    ctx.game.dispatch({ type: 'START_GAME', tileSet: 'en' });
  });
  if (opts.pro) {
    await waitFor(() => expect(ctx.pro.isPro).toBe(true));
    await act(async () => {
      await ctx.pro.updateSettings(opts.settings ?? {});
    });
  }
  return { onOpenPro };
}

async function playCat() {
  await act(async () => {
    ctx.game.dispatch({ type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' });
  });
  await act(async () => {
    ctx.game.dispatch({ type: 'SUBMIT_WORD', word: 'CAT', score: 10 });
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  mockedCheck.mockReset();
  mockedStats.mockReset();
  mockedStats.mockResolvedValue(undefined);
  (Haptics.notificationAsync as jest.Mock).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('undo and pass', () => {
  it('undo is disabled until a word is played, then shows the word and reverts it', async () => {
    await setup();
    expect(screen.getByTestId('undo')).toBeDisabled();
    await playCat();
    expect(screen.getByText('(CAT)')).toBeTruthy();
    expect(current()).toBe('Bob');
    await fireEvent.press(screen.getByTestId('undo'));
    expect(ctx.game.state.players.find((p) => p.name === 'Ann')!.score).toBe(0);
    expect(screen.queryByText('(CAT)')).toBeNull();
  });

  it('pass is disabled with one player', async () => {
    await setup({ players: ['Solo'] });
    expect(screen.getByTestId('pass')).toBeDisabled();
  });

  it('pass advances to the next player', async () => {
    await setup();
    await fireEvent.press(screen.getByTestId('pass'));
    expect(current()).toBe('Bob');
    await fireEvent.press(screen.getByTestId('pass'));
    expect(current()).toBe('Ann');
  });
});

describe('end game', () => {
  it('End Game appears only after a word is played', async () => {
    await setup();
    expect(screen.queryByText('End Game')).toBeNull();
    await playCat();
    expect(screen.getByText('End Game')).toBeTruthy();
  });

  it('free user: no Don\'t Save; confirming posts stats and resets the game', async () => {
    await setup();
    await playCat();
    await fireEvent.press(screen.getByText('End Game'));
    expect(screen.getByText('End Game?')).toBeTruthy();
    expect(screen.queryByText("Don't Save")).toBeNull();
    await fireEvent.press(screen.getByTestId('end-game-confirm'));
    expect(mockedStats).toHaveBeenCalledTimes(1);
    expect(ctx.game.state.gameStarted).toBe(false);
  });

  it('Pro save sends winner, turns, tileSet and boardState without awaiting', async () => {
    await setup({ pro: true });
    await playCat();
    await act(async () => {
      ctx.game.dispatch({ type: 'PLACE_WORD', startRow: 8, startCol: 7, word: 'A', direction: 'horizontal' });
    });
    mockedStats.mockImplementation(() => new Promise<void>(() => {})); // never resolves
    await fireEvent.press(screen.getByText('End Game'));
    await fireEvent.press(screen.getByText('Save to History'));
    expect(mockedStats).toHaveBeenCalledTimes(1);
    const payload = mockedStats.mock.calls[0][0] as any;
    expect(payload.winner).toBe('Ann');
    expect(payload.durationMinutes).toBe(7);
    expect(payload.totalTurns).toBe(1);
    expect(payload.settings.tileSet).toBe('en');
    expect(payload.players[0]).toEqual({ name: 'Ann', score: 10, words: [{ word: 'CAT', score: 10, turn: 1 }] });
    expect(payload.boardState).toEqual(
      expect.arrayContaining([
        { letter: 'C', row: 7, col: 7 },
        { letter: 'A', row: 7, col: 8 },
        { letter: 'T', row: 7, col: 9 },
      ]),
    );
    // reset happened even though the save never resolved
    expect(ctx.game.state.gameStarted).toBe(false);
  });

  it("Pro \"Don't Save\" does not call saveGame but resets", async () => {
    await setup({ pro: true });
    await playCat();
    await fireEvent.press(screen.getByText('End Game'));
    await fireEvent.press(screen.getByText("Don't Save"));
    expect(mockedStats).not.toHaveBeenCalled();
    expect(ctx.game.state.gameStarted).toBe(false);
  });
});

describe('turn timer', () => {
  async function setupTimer() {
    jest.useFakeTimers();
    await setup({ pro: true, settings: { timerEnabled: true, timerMinutes: 1 } });
  }
  const tick = async (ms: number) => {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  };

  it('counts down, shows Time\'s up! without auto-passing, and buzzes', async () => {
    await setupTimer();
    expect(screen.getByText('1:00')).toBeTruthy();
    await tick(1000);
    expect(screen.getByText('0:59')).toBeTruthy();
    await tick(59000);
    expect(screen.getByText('0:00')).toBeTruthy();
    expect(screen.getByText("Time's up!")).toBeTruthy();
    expect(current()).toBe('Ann');
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('warning');
    await tick(5000);
    expect(current()).toBe('Ann');
  });

  it('pause stops the countdown and resume continues', async () => {
    await setupTimer();
    await tick(2000);
    await fireEvent.press(screen.getByTestId('timer-toggle'));
    expect(screen.getByText('Timer Paused')).toBeTruthy();
    await tick(10000);
    expect(screen.getByText('0:58')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('timer-toggle'));
    await tick(1000);
    expect(screen.getByText('0:57')).toBeTruthy();
  });

  it('changing player resets the timer', async () => {
    await setupTimer();
    await tick(10000);
    expect(screen.getByText('0:50')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('pass'));
    expect(screen.getByText('1:00')).toBeTruthy();
  });

  it('is hidden for free users', async () => {
    await setup();
    expect(screen.queryByTestId('timer-display')).toBeNull();
  });
});

describe('word checker', () => {
  it('strips non A-Z, caps at 15 and shows valid / invalid', async () => {
    await setup({ pro: true, settings: { wordChecker: true } });
    await fireEvent.press(screen.getByText('Word Checker'));
    const input = screen.getByTestId('checker-input');
    await fireEvent.changeText(input, 'ca-t 12é');
    expect(screen.getByTestId('checker-input').props.value).toBe('CAT');
    expect(screen.getByTestId('checker-input').props.maxLength).toBe(15);
    mockedCheck.mockResolvedValue({ isValid: true });
    await fireEvent.press(screen.getByText('Check Word'));
    await waitFor(() => expect(screen.getByText('✓ Valid Word!')).toBeTruthy());
    expect(mockedCheck).toHaveBeenCalledWith('CAT');
    await fireEvent.changeText(screen.getByTestId('checker-input'), 'xqz');
    mockedCheck.mockResolvedValue({ isValid: false });
    await fireEvent.press(screen.getByText('Check Word'));
    await waitFor(() => expect(screen.getByText('✗ Not Found')).toBeTruthy());
  });

  it('shows an error when the check fails (offline)', async () => {
    await setup({ pro: true, settings: { wordChecker: true } });
    await fireEvent.press(screen.getByText('Word Checker'));
    await fireEvent.changeText(screen.getByTestId('checker-input'), 'cat');
    mockedCheck.mockResolvedValue(null);
    await fireEvent.press(screen.getByText('Check Word'));
    await waitFor(() => expect(screen.getByText('Check failed')).toBeTruthy());
  });

  it('button is hidden for free users, and the Pro banner shows instead', async () => {
    const { onOpenPro } = await setup();
    expect(screen.queryByText('Word Checker')).toBeNull();
    await fireEvent.press(screen.getByText(/Unlock Pro/));
    expect(onOpenPro).toHaveBeenCalled();
  });
});
