import type { GameState, GameAction, Player, PlacedTile, PlayedWord } from './types';
import { BOARD_SIZE, MAX_PLAYERS } from './constants';

/** Dispatching this action should fire PATCH /api/stats (done by callers, not the reducer). */
export const STATS_START_ACTION = 'START_GAME';

// Create empty board
export function createEmptyBoard(): (PlacedTile | null)[][] {
  return Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
}

// Initial game state
export const initialState: GameState = {
  players: [],
  board: createEmptyBoard(),
  pendingTiles: [],
  currentPlayerId: null,
  gameStarted: false,
};

// Generate unique ID
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Game reducer
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'ADD_PLAYER': {
      if (state.players.length >= MAX_PLAYERS) return state;
      const newPlayer: Player = {
        id: generateId(),
        name: action.name,
        score: 0,
        words: [],
      };
      const players = [...state.players, newPlayer];
      return {
        ...state,
        players,
        currentPlayerId: state.currentPlayerId || newPlayer.id,
      };
    }

    case 'REMOVE_PLAYER': {
      const players = state.players.filter(p => p.id !== action.playerId);
      const currentPlayerId = state.currentPlayerId === action.playerId
        ? (players[0]?.id || null)
        : state.currentPlayerId;
      return { ...state, players, currentPlayerId };
    }

    case 'UPDATE_PLAYER_NAME': {
      const players = state.players.map(p =>
        p.id === action.playerId ? { ...p, name: action.name } : p
      );
      return { ...state, players };
    }

    case 'UPDATE_PLAYER_SCORE': {
      const players = state.players.map(p =>
        p.id === action.playerId ? { ...p, score: action.score } : p
      );
      return { ...state, players };
    }

    case 'REORDER_PLAYERS': {
      const { fromIndex, toIndex } = action;
      const players = [...state.players];
      const [movedPlayer] = players.splice(fromIndex, 1);
      players.splice(toIndex, 0, movedPlayer);
      // Before the game starts, the first player goes first. Mid-game it stays the same player's turn.
      return { 
        ...state, 
        players,
        currentPlayerId: state.gameStarted ? state.currentPlayerId : players[0]?.id || null,
      };
    }

    case 'SET_CURRENT_PLAYER': {
      return { ...state, currentPlayerId: action.playerId };
    }

    case 'PLACE_TILE': {
      if (!state.currentPlayerId) return state;
      
      // Check if square is already occupied by a committed tile
      if (state.board[action.row][action.col]) return state;
      
      // Check if there's already a pending tile here
      const existingPending = state.pendingTiles.find(
        t => t.row === action.row && t.col === action.col
      );
      if (existingPending) return state;

      const newTile: PlacedTile = {
        letter: action.letter,
        row: action.row,
        col: action.col,
        playerId: state.currentPlayerId,
        isPending: true,
      };

      return {
        ...state,
        pendingTiles: [...state.pendingTiles, newTile],
      };
    }

    case 'PLACE_WORD': {
      if (!state.currentPlayerId) return state;
      
      const { startRow, startCol, word, direction } = action;
      const newPendingTiles: PlacedTile[] = [];
      
      let currentRow = startRow;
      let currentCol = startCol;
      
      // Don't convert to uppercase - lowercase letters indicate blank tiles (worth 0 points)
      for (const letter of word) {
        // Skip if out of bounds
        if (currentRow >= BOARD_SIZE || currentCol >= BOARD_SIZE) break;
        
        // Skip squares that already have committed tiles (but include the letter in word)
        if (!state.board[currentRow][currentCol]) {
          // Check if there's already a pending tile here
          const existingPending = state.pendingTiles.find(
            t => t.row === currentRow && t.col === currentCol
          );
          
          if (!existingPending) {
            newPendingTiles.push({
              letter,
              row: currentRow,
              col: currentCol,
              playerId: state.currentPlayerId!,
              isPending: true,
            });
          }
        }
        
        // Move to next position
        if (direction === 'horizontal') {
          currentCol++;
        } else {
          currentRow++;
        }
      }

      return {
        ...state,
        pendingTiles: [...state.pendingTiles, ...newPendingTiles],
      };
    }

    case 'REMOVE_PENDING_TILE': {
      const pendingTiles = state.pendingTiles.filter(
        t => !(t.row === action.row && t.col === action.col)
      );
      return { ...state, pendingTiles };
    }

    case 'CLEAR_PENDING_TILES': {
      return { ...state, pendingTiles: [] };
    }

    case 'SUBMIT_WORD': {
      if (!state.currentPlayerId || state.pendingTiles.length === 0) return state;

      // Create the played word
      const playedWord: PlayedWord = {
        id: generateId(),
        word: action.word,
        score: action.score,
        tiles: state.pendingTiles.map(t => ({ ...t, isPending: false })),
        timestamp: Date.now(),
        breakdown: action.breakdown,
      };

      // Commit pending tiles to the board
      const newBoard = state.board.map(row => [...row]);
      for (const tile of state.pendingTiles) {
        newBoard[tile.row][tile.col] = { ...tile, isPending: false };
      }

      // Update player score and words
      const players = state.players.map(p => {
        if (p.id === state.currentPlayerId) {
          return {
            ...p,
            score: p.score + action.score,
            words: [...p.words, playedWord],
          };
        }
        return p;
      });

      // Move to next player
      const currentIndex = players.findIndex(p => p.id === state.currentPlayerId);
      const nextIndex = (currentIndex + 1) % players.length;
      const nextPlayerId = players[nextIndex]?.id || null;

      return {
        ...state,
        board: newBoard,
        pendingTiles: [],
        players,
        currentPlayerId: nextPlayerId,
      };
    }

    case 'START_GAME': {
      // Ensure the first player in the list is set as current player
      // This establishes the turn order based on how players were added
      return { 
        ...state, 
        gameStarted: true,
        currentPlayerId: state.players[0]?.id || state.currentPlayerId,
        tileSet: action.tileSet ?? state.tileSet,
      };
    }

    case 'UNDO_LAST_WORD': {
      // Find the last word played across all players
      let lastWordInfo: { playerId: string; word: PlayedWord; timestamp: number } | null = null;
      
      for (const player of state.players) {
        if (player.words.length > 0) {
          const lastWord = player.words[player.words.length - 1];
          if (!lastWordInfo || lastWord.timestamp > lastWordInfo.timestamp) {
            lastWordInfo = { playerId: player.id, word: lastWord, timestamp: lastWord.timestamp };
          }
        }
      }
      
      if (!lastWordInfo) return state;
      
      // Remove the tiles from the board
      const newBoard = state.board.map(row => [...row]);
      for (const tile of lastWordInfo.word.tiles) {
        newBoard[tile.row][tile.col] = null;
      }
      
      // Update the player's score and words
      const players = state.players.map(p => {
        if (p.id === lastWordInfo!.playerId) {
          return {
            ...p,
            score: p.score - lastWordInfo!.word.score,
            words: p.words.slice(0, -1),
          };
        }
        return p;
      });
      
      // Set the current player back to the one who played the undone word
      return {
        ...state,
        board: newBoard,
        players,
        currentPlayerId: lastWordInfo.playerId,
        pendingTiles: [],
      };
    }

    // Check with planWordEdit / getDependentWord first: these apply the change as given
    case 'EDIT_WORD':
    case 'DELETE_WORD': {
      const owner = state.players.find(p => p.words.some(w => w.id === action.wordId));
      const old = owner?.words.find(w => w.id === action.wordId);
      if (!owner || !old) return state;

      const board = state.board.map(row => [...row]);
      for (const tile of old.tiles) board[tile.row][tile.col] = null;

      let edited: PlayedWord | null = null;
      if (action.type === 'EDIT_WORD') {
        const tiles = action.tiles.map(t => ({ ...t, playerId: owner.id, isPending: false }));
        for (const tile of tiles) board[tile.row][tile.col] = tile;
        edited = { ...old, word: action.word, score: action.score, breakdown: action.breakdown, tiles };
      }

      return {
        ...state,
        board,
        players: state.players.map(p =>
          p.id !== owner.id
            ? p
            : {
                ...p,
                score: p.score - old.score + (edited?.score ?? 0),
                words: p.words.flatMap(w => (w.id !== old.id ? [w] : edited ? [edited] : [])),
              }
        ),
      };
    }

    case 'NEW_GAME': {
      return {
        ...initialState,
        players: state.players.map(p => ({ ...p, score: 0, words: [] })),
        currentPlayerId: state.players[0]?.id || null,
        gameStarted: state.players.length > 0,
        tileSet: state.tileSet,
      };
    }

    case 'FULL_NEW_GAME': {
      return initialState;
    }

    case 'LOAD_STATE': {
      return action.state;
    }

    default:
      return state;
  }
}
