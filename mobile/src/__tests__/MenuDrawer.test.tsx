import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { MenuDrawer, type DrawerPage } from '@/components/MenuDrawer';
import { useTheme } from '@/context/ThemeContext';
import * as storage from '@/lib/storage';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));
jest.mock('@/lib/proData', () => ({
  fetchSettings: async () => null,
  storeSettings: async () => true,
  fetchGames: async () => null,
  storeGame: async () => true,
}));

const onClose = jest.fn();
let themeId = '';
function Harness({ page }: { page: DrawerPage }) {
  const [open, setOpen] = useState<DrawerPage | null>(page);
  themeId = useTheme().id;
  return <MenuDrawer openPage={open} onClose={() => { onClose(); setOpen(null); }} />;
}

async function setup({ page = 'menu' as DrawerPage, pro = false, game = true } = {}) {
  if (pro) await storage.saveLicense({ key: 'SK-T', email: 'a@b.c', source: 'stripe' });
  await render(<Wrapper><Harness page={page} /></Wrapper>);
  await waitFor(() => expect(ctx.game.isLoaded && ctx.pro.isReady).toBe(true));
  if (game) {
    await act(async () => {
      ['Ann', 'Bob', 'Cat'].forEach((name) => ctx.game.dispatch({ type: 'ADD_PLAYER', name }));
      ctx.game.dispatch({ type: 'START_GAME', tileSet: 'en' });
    });
  }
}
const names = () => ctx.game.state.players.map((p) => p.name);
const current = () => ctx.game.state.players.find((p) => p.id === ctx.game.state.currentPlayerId)?.name;

beforeEach(async () => {
  await AsyncStorage.clear();
  await storage.clearLicense();
  onClose.mockClear();
});

it('hides game items until a game is on', async () => {
  await setup({ game: false });
  expect(screen.queryByTestId('menu-gameSettings')).toBeNull();
  expect(screen.getByTestId('menu-about')).toBeTruthy();
});

it('About App holds the made-by, privacy and support details; back returns to the menu', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('menu-about'));
  expect(screen.getByText('Privacy policy')).toBeTruthy();
  expect(screen.getByText('Support')).toBeTruthy();
  expect(screen.getByText('Mayke')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Back'));
  expect(screen.getByTestId('menu-about')).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});

it('free players are sent to Keeper Pro from Pro items', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('menu-theme'));
  expect(screen.getByText('Restore purchases')).toBeTruthy();
});

it('back closes the drawer when a page was opened directly', async () => {
  await setup({ page: 'gameSettings' });
  await fireEvent.press(screen.getByLabelText('Back'));
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('Game Settings changes the order mid-game without changing whose go it is, then sets the turn', async () => {
  await setup({ page: 'gameSettings' });
  expect(current()).toBe('Ann');
  await fireEvent.press(screen.getByLabelText('Move Cat up'));
  expect(names()).toEqual(['Ann', 'Cat', 'Bob']);
  expect(current()).toBe('Ann');
  await fireEvent.press(screen.getByTestId('set-turn-2'));
  expect(current()).toBe('Bob');
});

it('New Game with the same players resets and closes', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('menu-newGame'));
  await fireEvent.press(screen.getByText('Restart with Same Players'));
  expect(names()).toEqual(['Ann', 'Bob', 'Cat']);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('Pro settings page fills the drawer and scrolls to the saved players at the end', async () => {
  await setup({ pro: true });
  await fireEvent.press(screen.getByTestId('menu-proSettings'));
  expect(StyleSheet.flatten(screen.getByTestId('page-scroll').props.style)).toMatchObject({ flex: 1 });
  expect(screen.getByText('Saved Players')).toBeTruthy();
});

it('a Pro theme applies at once, survives a restart, and goes when Pro is deactivated', async () => {
  await setup({ pro: true });
  expect(themeId).toBe('classic');
  await fireEvent.press(screen.getByTestId('menu-theme'));
  await fireEvent.press(screen.getByTestId('theme-forest'));
  await waitFor(() => expect(themeId).toBe('forest'));
  await screen.unmount();

  await setup({ pro: true, game: false });
  expect(themeId).toBe('forest'); // from the copy on the phone: the server is offline here
  await act(async () => ctx.pro.deactivatePro());
  expect(themeId).toBe('classic');
});
