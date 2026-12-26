import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { initialState } from '@shared/gameReducer';
import type { GameState } from '@shared/types';
import { GameProvider, useGame } from '@/context/GameContext';
import * as api from '@/lib/api';

jest.mock('@/lib/api', () => ({
  statsGameStarted: jest.fn(async () => {}),
}));

let latest: ReturnType<typeof useGame>;
function Probe() {
  latest = useGame();
  return <Text>{latest.isLoaded ? 'loaded' : 'loading'}</Text>;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

it('restores the saved game once loaded', async () => {
  const seed: GameState = {
    ...initialState,
    gameStarted: true,
    players: [{ id: 'p1', name: 'Ann', score: 12, words: [] }] as GameState['players'],
    currentPlayerId: 'p1',
  };
  await AsyncStorage.setItem('skrabble-keeper-game', JSON.stringify(seed));
  render(<GameProvider><Probe /></GameProvider>);
  await waitFor(() => expect(latest.isLoaded).toBe(true));
  expect(latest.state).toEqual(seed);
});

it('starts fresh when nothing is saved, and persists changes', async () => {
  render(<GameProvider><Probe /></GameProvider>);
  await waitFor(() => expect(latest.isLoaded).toBe(true));
  expect(latest.state).toEqual(initialState);
  await act(async () => {
    latest.dispatch({ type: 'ADD_PLAYER', name: 'Bo' });
  });
  await waitFor(async () => {
    const raw = await AsyncStorage.getItem('skrabble-keeper-game');
    expect(JSON.parse(raw as string).players).toHaveLength(1);
  });
});

it('reports game start to stats exactly once', async () => {
  render(<GameProvider><Probe /></GameProvider>);
  await waitFor(() => expect(screen.getByText('loaded')).toBeTruthy());
  await act(async () => {
    latest.dispatch({ type: 'START_GAME' });
  });
  expect(api.statsGameStarted).toHaveBeenCalledTimes(1);
});
