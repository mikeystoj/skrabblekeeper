import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { ScoreView } from '@/components/ScoreView';
import { ctx, Wrapper } from '@/testUtils';

jest.mock('@/lib/api', () => ({
  checkWord: jest.fn(async () => null),
  statsGameStarted: jest.fn(async () => {}),
  statsGameCompleted: jest.fn(async () => {}),
}));
jest.mock('@/lib/supabase', () => ({ getSupabase: () => null }));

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
