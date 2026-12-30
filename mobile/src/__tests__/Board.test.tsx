import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Keyboard } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameProvider, useGame } from '@/context/GameContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { ProProvider, usePro } from '@/context/ProContext';
import { Board, getSquareSize } from '@/components/Board';
import { getZoomView } from '@shared/boardZoom';
import { checkWord } from '@/lib/api';
import * as storage from '@/lib/storage';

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
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
}));
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 375, height: 667, scale: 2, fontScale: 1 }),
}));

const mockedCheckWord = checkWord as jest.MockedFunction<typeof checkWord>;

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
      initialMetrics={{ frame: { x: 0, y: 0, width: 375, height: 667 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}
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

async function setup() {
  await render(
    <Wrapper>
      <Board />
    </Wrapper>,
  );
  await waitFor(() => expect(game.isLoaded).toBe(true));
  await act(async () => {
    game.dispatch({ type: 'ADD_PLAYER', name: 'Ann' });
    game.dispatch({ type: 'ADD_PLAYER', name: 'Bob' });
  });
  await act(async () => {
    game.dispatch({ type: 'START_GAME', tileSet: 'en' });
  });
}

const player = (name: string) => game.state.players.find((p) => p.name === name)!;
const currentName = () => game.state.players.find((p) => p.id === game.state.currentPlayerId)?.name;

async function typeWord(text: string) {
  await fireEvent.changeText(screen.getByTestId('word-input'), text);
}

async function placeCat() {
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  await typeWord('cat');
  await fireEvent.press(screen.getByTestId('place-word'));
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  mockedCheckWord.mockReset();
  mockedCheckWord.mockResolvedValue(null);
  (Haptics.impactAsync as jest.Mock).mockClear();
});

it('places CAT on the centre, scores 10 and advances to Bob', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  await typeWord('cat');
  expect(screen.getByTestId('word-input').props.value).toBe('CAT');
  expect(screen.getByTestId('place-word')).toBeEnabled();
  await fireEvent.press(screen.getByTestId('place-word'));

  expect(player('Ann').score).toBe(10);
  expect(currentName()).toBe('Bob');
  expect(player('Ann').words[0].word).toBe('CAT');
  expect(within(screen.getByTestId('sq-7-7')).getByText('C')).toBeTruthy();
  expect(within(screen.getByTestId('sq-7-8')).getByText('A')).toBeTruthy();
  expect(within(screen.getByTestId('sq-7-9')).getByText('T')).toBeTruthy();
  expect(screen.queryByTestId('word-input')).toBeNull();
});

it('first word off the centre warns and disables Place Word', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-0-0'));
  await typeWord('DOG');
  expect(screen.getByText(/First word must cover the center star/)).toBeTruthy();
  expect(screen.getByTestId('place-word')).toBeDisabled();
  expect(screen.getByText('Invalid Placement')).toBeTruthy();
});

it('shows a letter conflict when crossing a different letter', async () => {
  await setup();
  await placeCat();
  await fireEvent.press(screen.getByTestId('sq-6-8'));
  await fireEvent.press(screen.getByTestId('direction-vertical'));
  await typeWord('BOT');
  expect(screen.getByText(/Letter conflict/)).toBeTruthy();
  expect(screen.getByTestId('place-word')).toBeDisabled();
  expect(screen.getByText('Fix Conflicts')).toBeTruthy();
});

it('starts in the direction the board suggests, and never overrides a manual choice', async () => {
  await setup();
  await placeCat();
  const selected = (d: string) => screen.getByTestId(`direction-${d}`).props.accessibilityState.selected;
  await fireEvent.press(screen.getByTestId('sq-6-8')); // above the A
  expect(selected('vertical')).toBe(true);
  await fireEvent.press(screen.getByTestId('direction-horizontal'));
  await typeWord('BAG');
  expect(selected('horizontal')).toBe(true);
});

it('does not repeat a crossed letter in the preview', async () => {
  await setup();
  await placeCat();
  await fireEvent.press(screen.getByTestId('sq-6-8'));
  await typeWord('BAG');
  expect(within(screen.getByTestId('zoom-6-8')).getByText('B')).toBeTruthy();
  expect(within(screen.getByTestId('zoom-7-8')).getByText('A')).toBeTruthy();
  expect(within(screen.getByTestId('zoom-8-8')).getByText('G')).toBeTruthy();
  expect(within(screen.getByTestId('zoom-9-8')).queryByText(/[A-Z]/)).toBeNull();
});

it('shows the real score before placing, and that is what is scored', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  await typeWord('CAT');
  expect(screen.getByText('Place Word  +10')).toBeTruthy(); // 5 points, doubled by the star
  await fireEvent.press(screen.getByTestId('place-word'));
  expect(player('Ann').score).toBe(10);
});

it('tapping the zoomed board moves the start and keeps the letters', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-3'));
  await typeWord('CAT');
  expect(screen.getByTestId('place-word')).toBeDisabled();
  await fireEvent.press(screen.getByTestId('zoom-7-6'));
  expect(screen.getByTestId('word-input').props.value).toBe('CAT');
  await fireEvent.press(screen.getByTestId('place-word'));
  expect(within(screen.getByTestId('sq-7-6')).getByText('C')).toBeTruthy();
});

it('hides the on-screen letters while the phone keyboard is open', async () => {
  const listeners: Record<string, () => void> = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, cb: () => void) => {
    listeners[name] = cb;
    return { remove: () => {} };
  }) as never);
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  expect(screen.getByTestId('letter-A')).toBeTruthy();
  await act(async () => listeners.keyboardDidShow());
  expect(screen.queryByTestId('letter-A')).toBeNull();
  expect(screen.getByTestId('blank-tile')).toBeTruthy();
});

describe('getZoomView', () => {
  // Where a square ends up on screen, undoing the scale-around-centre
  const at = (v: ReturnType<typeof getZoomView>, index: number, axis: 'x' | 'y') =>
    v[axis] + (660 - 660 * v.scale) / 2 + index * 44 * v.scale;

  it.each([
    ['horizontal', 7, 3, 8],
    ['vertical', 5, 7, 8],
    ['horizontal', 0, 0, 3],
    ['horizontal', 14, 7, 8],
    ['vertical', 7, 14, 8],
    ['vertical', 0, 0, 15],
  ] as const)('keeps a %s word at %i,%i (%i letters) fully in view', (dir, row, col, length) => {
    for (const [w, h] of [[375, 150], [412, 260], [360, 400]]) {
      const v = getZoomView(w, h, row, col, dir, length);
      const endRow = dir === 'vertical' ? row + length : row + 1;
      const endCol = dir === 'horizontal' ? col + length : col + 1;
      expect(at(v, col, 'x')).toBeGreaterThanOrEqual(-0.01);
      expect(at(v, row, 'y')).toBeGreaterThanOrEqual(-0.01);
      expect(at(v, endCol, 'x')).toBeLessThanOrEqual(w + 0.01);
      expect(at(v, endRow, 'y')).toBeLessThanOrEqual(h + 0.01);
    }
  });

  it('shows at least 11 columns on a phone, and fills a wide area', () => {
    for (const w of [360, 393, 412]) {
      for (const dir of ['horizontal', 'vertical'] as const) {
        expect(w / (44 * getZoomView(w, 400, 7, 7, dir, 0).scale)).toBeGreaterThanOrEqual(11);
      }
    }
    expect(660 * getZoomView(512, 288, 7, 7, 'horizontal', 0).scale).toBeCloseTo(512);
  });
});

it('a seven-letter word shows the bingo overlay with +50 and a haptic', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  await typeWord('ABCDEFG');
  await fireEvent.press(screen.getByTestId('place-word'));
  expect(player('Ann').score).toBe(84);
  expect(screen.getByText(/\+50/)).toBeTruthy();
  expect(screen.getByText('LEGENDARY!')).toBeTruthy();
  expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  // closes on tap
  await fireEvent.press(screen.getByTestId('bingo-overlay'));
  expect(screen.queryByText('LEGENDARY!')).toBeNull();
});

it('blank tile: "?" then C shows a capital C worth 0', async () => {
  await setup();
  await fireEvent.press(screen.getByTestId('sq-7-7'));
  await fireEvent.press(screen.getByText('?'));
  await fireEvent.press(screen.getByTestId('blank-letter-C'));
  expect(screen.getByTestId('word-input').props.value).toBe('C');
  // preview on the board shows the blank with value 0
  const sq = screen.getByTestId('zoom-7-7');
  expect(within(sq).getByText('C')).toBeTruthy();
  expect(within(sq).getByText('0')).toBeTruthy();
  // the word preview tile too
  expect(within(screen.getByTestId('preview-tile-0')).getByText('0')).toBeTruthy();
  // typing on from the capital keeps the first letter a blank
  await fireEvent.changeText(screen.getByTestId('word-input'), 'CA');
  expect(screen.getByTestId('word-input').props.value).toBe('CA');
  expect(within(screen.getByTestId('zoom-7-7')).getByText('0')).toBeTruthy();
  expect(within(screen.getByTestId('zoom-7-8')).getByText('1')).toBeTruthy();
});

it('tapping a pending tile removes it', async () => {
  await setup();
  await act(async () => {
    game.dispatch({ type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'HI', direction: 'horizontal' });
  });
  expect(game.state.pendingTiles).toHaveLength(2);
  await fireEvent.press(screen.getByTestId('sq-7-8'));
  expect(game.state.pendingTiles.map((t) => t.letter)).toEqual(['H']);
  // with pending tiles, other squares don't open the sheet
  await fireEvent.press(screen.getByTestId('sq-3-3'));
  expect(screen.queryByTestId('word-input')).toBeNull();
});

describe('Pro word checker', () => {
  async function setupPro() {
    jest.spyOn(storage, 'loadLicense').mockResolvedValue({ key: 'SK-TEST', email: 'a@b.c', source: 'stripe' });
    await setup();
    await waitFor(() => expect(pro.isPro).toBe(true));
    await act(async () => {
      await pro.updateSettings({ wordChecker: true });
    });
  }

  it('shows ✓ for a valid word, including board prefix tiles', async () => {
    await setupPro();
    await placeCat();
    mockedCheckWord.mockResolvedValue({ isValid: true });
    // extend CAT to CATER from 7,10
    await fireEvent.press(screen.getByTestId('sq-7-10'));
    await typeWord('ER');
    expect(screen.getByText(/checking:/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Check'));
    await waitFor(() => expect(screen.getByText('✓')).toBeTruthy());
    expect(mockedCheckWord).toHaveBeenCalledWith('CATER');
    expect(screen.getByText(/Valid: CATER/)).toBeTruthy();
  });

  it('offline check does not crash and Place Word still scores', async () => {
    await setupPro();
    mockedCheckWord.mockResolvedValue(null);
    await fireEvent.press(screen.getByTestId('sq-7-7'));
    await typeWord('CAT');
    await fireEvent.press(screen.getByText('Check'));
    await waitFor(() => expect(screen.getByText('Check failed')).toBeTruthy());
    expect(screen.queryByText('✓')).toBeNull();
    await fireEvent.press(screen.getByTestId('place-word'));
    expect(player('Ann').score).toBe(10);
    expect(currentName()).toBe('Bob');
  });
});

describe('layout', () => {
  it('square size is floor((width - 16) / 15)', () => {
    expect(getSquareSize(375)).toBe(23);
    expect(getSquareSize(360)).toBe(22);
  });

  it('renders squares at 23pt on a 375pt-wide phone', async () => {
    await setup();
    const sq = screen.getByTestId('sq-0-0');
    const style = Array.isArray(sq.props.style) ? Object.assign({}, ...sq.props.style.flat()) : sq.props.style;
    expect(style.width).toBe(23);
    expect(style.height).toBe(23);
  });
});
