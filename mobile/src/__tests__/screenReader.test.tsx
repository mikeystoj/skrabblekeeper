import { act, render, screen, waitFor } from '@testing-library/react-native';
import { EditWordModal } from '@/components/EditWordModal';
import { EndGameModal } from '@/components/EndGameModal';
import { WordCheckerModal } from '@/components/WordCheckerModal';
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

// On iPhone, VoiceOver can't reach a button inside an element that is itself `accessible`.
function expectReachable(label: string) {
  // Some buttons have an icon before their text
  let node = screen.getByRole('button', { name: new RegExp(`${label}$`) }).parent;
  while (node) {
    expect(node.props.accessible).not.toBe(true);
    node = node.parent;
  }
}

async function startGame(ui: (wordId: string | null) => React.ReactNode) {
  const { rerender } = await render(<Wrapper>{ui(null)}</Wrapper>);
  await waitFor(() => expect(ctx.game.isLoaded).toBe(true));
  await act(async () => {
    ctx.game.dispatch({ type: 'ADD_PLAYER', name: 'Ann' });
    ctx.game.dispatch({ type: 'ADD_PLAYER', name: 'Bob' });
  });
  await act(async () => ctx.game.dispatch({ type: 'START_GAME', tileSet: 'en' }));
  await act(async () =>
    ctx.game.dispatch({ type: 'PLACE_WORD', startRow: 7, startCol: 7, word: 'CAT', direction: 'horizontal' }),
  );
  await act(async () => ctx.game.dispatch({ type: 'SUBMIT_WORD', word: 'CAT', score: 10 }));
  await rerender(<Wrapper>{ui(ctx.game.state.players[0].words[0].id)}</Wrapper>);
}

it('reaches every button in the End Game pop-up', async () => {
  await startGame((id) => <EndGameModal isOpen={!!id} onClose={() => {}} getDurationMinutes={() => 1} />);
  ['Share final scores', 'Email me a game summary', 'Rematch', 'End Game', 'Cancel'].forEach(expectReachable);
});

it('reaches every button in the Edit Word pop-up', async () => {
  await startGame((id) => <EditWordModal wordId={id} onClose={() => {}} />);
  ['Save', 'Delete', 'Cancel'].forEach(expectReachable);
});

it('reaches every button in the Word Checker', async () => {
  await startGame((id) => <WordCheckerModal isOpen={!!id} onClose={() => {}} />);
  ['Check Word', 'Close'].forEach(expectReachable);
});
