import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { ScoreView } from '@/components/ScoreView';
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

async function setup() {
  await render(
    <Wrapper>
      <ScoreView />
    </Wrapper>,
  );
  await waitFor(() => expect(ctx.game.isLoaded).toBe(true));
  await act(async () => {
    ctx.game.dispatch({ type: 'ADD_PLAYER', name: 'Ann' });
    ctx.game.dispatch({ type: 'ADD_PLAYER', name: 'Bob' });
  });
  await act(async () => {
    ctx.game.dispatch({ type: 'START_GAME', tileSet: 'en' });
  });
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('renders cards in turn order with ranks and summary', async () => {
  await setup();
  await act(async () => {
    ctx.game.dispatch({ type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' });
  });
  await act(async () => {
    ctx.game.dispatch({ type: 'SUBMIT_WORD', word: 'CAT', score: 10 });
  });
  expect(screen.getByText('Total Score')).toBeTruthy();
  expect(screen.getByText('Leader')).toBeTruthy();
  expect(screen.getAllByText('CAT').length).toBeGreaterThan(0);
  expect(screen.getByText('Current')).toBeTruthy();
});

it('inline name edit saves on submit', async () => {
  await setup();
  await fireEvent.press(screen.getAllByLabelText('Edit player')[0]);
  await fireEvent.changeText(screen.getByTestId('edit-name-input'), '  Annie ');
  await fireEvent(screen.getByTestId('edit-name-input'), 'submitEditing');
  expect(ctx.game.state.players[0].name).toBe('Annie');
  expect(screen.queryByTestId('edit-name-input')).toBeNull();
});

it('cancel leaves the name unchanged', async () => {
  await setup();
  await fireEvent.press(screen.getAllByLabelText('Edit player')[0]);
  await fireEvent.changeText(screen.getByTestId('edit-name-input'), 'Zed');
  await fireEvent.press(screen.getByText('Cancel'));
  expect(ctx.game.state.players[0].name).toBe('Ann');
});

it('renders breakdown chips for a word with a breakdown', async () => {
  await setup();
  await act(async () => {
    ctx.game.dispatch({ type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' });
  });
  await act(async () => {
    ctx.game.dispatch({
      type: 'SUBMIT_WORD',
      word: 'CAT + AT',
      score: 14,
      breakdown: [
        { word: 'CAT', score: 10 },
        { word: 'AT', score: 4 },
      ],
    });
  });
  expect(ctx.game.state.players[0].words[0].breakdown).toBeTruthy();
  expect(screen.getByText('breakdown:')).toBeTruthy();
});

describe('editing an earlier word', () => {
  async function playTwo() {
    await setup();
    let now = 1000;
    jest.spyOn(Date, 'now').mockImplementation(() => (now += 1000));
    for (const [word, startRow, startCol, direction, score] of [
      ['CATS', 7, 5, 'horizontal', 12],
      ['STOP', 7, 8, 'vertical', 9],
    ] as const) {
      await act(async () => ctx.game.dispatch({ type: 'PLACE_WORD', startRow, startCol, word, direction }));
      await act(async () => ctx.game.dispatch({ type: 'SUBMIT_WORD', word, score }));
    }
  }
  afterEach(() => jest.restoreAllMocks());
  const words = () => ctx.game.state.players.map((p) => [p.words.map((w) => w.word).join(), p.score]);

  it('changes the spelling and works out the new score', async () => {
    await playTwo();
    await fireEvent.press(screen.getByTestId('word-CATS'));
    await fireEvent.changeText(screen.getByTestId('edit-word-input'), 'bats');
    expect(screen.getByTestId('edit-score-input').props.value).toBe('12');
    await fireEvent.press(screen.getByText('Save'));
    expect(words()).toEqual([['BATS', 12], ['STOP', 9]]);
    expect(ctx.game.state.board[7][5]?.letter).toBe('B');
    expect(screen.queryByTestId('edit-word-input')).toBeNull();
  });

  it('can correct only the score', async () => {
    await playTwo();
    await fireEvent.press(screen.getByTestId('word-CATS'));
    await fireEvent.changeText(screen.getByTestId('edit-score-input'), '20');
    await fireEvent.press(screen.getByText('Save'));
    expect(words()).toEqual([['CATS', 20], ['STOP', 9]]);
  });

  it('explains why a shared letter has to stay', async () => {
    await playTwo();
    await fireEvent.press(screen.getByTestId('word-CATS'));
    await fireEvent.changeText(screen.getByTestId('edit-word-input'), 'CATE');
    expect(screen.getByText('The S is part of STOP, so it has to stay.')).toBeTruthy();
    await fireEvent.press(screen.getByText('Save'));
    expect(words()).toEqual([['CATS', 12], ['STOP', 9]]);
  });

  it('deletes after a second tap, unless a later word needs the letters', async () => {
    await playTwo();
    await fireEvent.press(screen.getByTestId('word-CATS'));
    await fireEvent.press(screen.getByTestId('delete-word'));
    expect(screen.getByText('STOP uses its letters. Delete STOP first.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('delete-word'));
    expect(words()).toEqual([['CATS', 12], ['STOP', 9]]);
    await fireEvent.press(screen.getByText('Cancel'));

    await fireEvent.press(screen.getByTestId('word-STOP'));
    await fireEvent.press(screen.getByText('Delete'));
    expect(words()[1]).toEqual(['STOP', 9]);
    await fireEvent.press(screen.getByText('Tap again to delete'));
    expect(words()).toEqual([['CATS', 12], ['', 0]]);
    expect(ctx.game.state.board[7][8]?.letter).toBe('S'); // belongs to CATS
  });
});
