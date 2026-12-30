import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameProvider, useGame } from '@/context/GameContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { ProProvider, usePro } from '@/context/ProContext';
import { AboutPage } from '@/components/AboutPage';
import { PlayerSetup } from '@/components/PlayerSetup';
import * as storage from '@/lib/storage';

jest.mock('@/lib/api', () => ({ statsGameStarted: jest.fn(async () => {}), statsGameCompleted: jest.fn(async () => {}) }));
jest.mock('@/lib/proData', () => ({
  fetchSettings: async () => null,
  storeSettings: async () => true,
  fetchGames: async () => null,
  storeGame: async () => true,
}));

let game: ReturnType<typeof useGame>;
let pro: ReturnType<typeof usePro>;
function Probe() {
  game = useGame();
  pro = usePro();
  return null;
}

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider
      initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}
    >
      <LanguageProvider>
        <ProProvider>
          <GameProvider>
            <Probe />
            {children}
          </GameProvider>
        </ProProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}

async function setup(ui: ReactNode = <PlayerSetup />) {
  await render(<Wrapper>{ui}</Wrapper>);
  await waitFor(() => expect(game.isLoaded).toBe(true));
  // let language/license loads settle
  await act(async () => {});
}

async function addPlayer(name: string) {
  await fireEvent.changeText(screen.getByPlaceholderText('Enter name'), name);
  await fireEvent.press(screen.getByText('Add'));
  await waitFor(() => expect(game.state.players.some((p) => p.name === name)).toBe(true));
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

it('starts a game with the first player and chosen tile set', async () => {
  await setup();
  await addPlayer('Ann');
  await addPlayer('Bob');
  await fireEvent.press(screen.getByRole('radio', { name: /Deutsch/ }));
  await fireEvent.press(screen.getByText('Start Game'));
  await waitFor(() => expect(game.state.gameStarted).toBe(true));
  expect(game.state.players.find((p) => p.id === game.state.currentPlayerId)?.name).toBe('Ann');
  expect(game.state.tileSet).toBe('de');
});

it('caps names at 20 characters', async () => {
  await setup();
  expect(screen.getByPlaceholderText('Enter name').props.maxLength).toBe(20);
});

it('disables Add after 4 players', async () => {
  await setup();
  for (const n of ['A', 'B', 'C', 'D']) await addPlayer(n);
  await fireEvent.changeText(screen.getByPlaceholderText('Enter name'), 'E');
  expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
});

it('moving Bob up makes Bob go first', async () => {
  await setup();
  await addPlayer('Ann');
  await addPlayer('Bob');
  await fireEvent.press(screen.getByLabelText('Move Bob up'));
  await waitFor(() => expect(game.state.players[0].name).toBe('Bob'));
  expect(screen.getByText(/^Bob/)).toHaveTextContent('Bob (goes first)');
});

it('Pro: saved player chip adds the player; new names are saved to settings', async () => {
  jest.spyOn(storage, 'loadLicense').mockResolvedValue({ key: 'SK-TEST', email: 'a@b.c', source: 'stripe' });
  await setup();
  await waitFor(() => expect(pro.isPro).toBe(true));
  await act(async () => {
    await pro.updateSettings({ savedPlayers: ['Cat'] });
  });
  await fireEvent.press(await screen.findByText('Cat'));
  await waitFor(() => expect(game.state.players.map((p) => p.name)).toEqual(['Cat']));
  await addPlayer('Dan');
  await waitFor(() => expect(pro.settings.savedPlayers).toEqual(['Cat', 'Dan']));
});

it('Info FAQ shows the app answer and no price text', async () => {
  await setup(<AboutPage onBack={() => {}} />);
  await fireEvent.press(screen.getByText('FAQ'));
  expect(screen.getByText(/Your Pro key also works on skrabblekeeper.com/)).toBeTruthy();
  expect(screen.queryByText(/\$/)).toBeNull();
  expect(screen.queryByText('Can I get a refund?')).toBeNull();
  // The data answer matches the app privacy answers (no email for app purchases).
  expect(screen.getByText(/App purchases collect no email/)).toBeTruthy();
  expect(screen.queryByText(/Just your email linked to your license key/)).toBeNull();
});
