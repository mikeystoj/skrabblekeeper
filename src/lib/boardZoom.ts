import { BOARD_SIZE } from './constants';
import type { Direction } from './types';

// Where to move the zoomed-in board so the word being typed stays in view. Used by the website and the app.

export const SQUARE = 44; // Drawn at this size, then scaled
export const BOARD = SQUARE * BOARD_SIZE;
const MAX_ZOOM = 32; // Largest square on a phone: a little bigger than on the full board, with plenty of it in view
const MIN_SQUARE = 8; // A 15-letter word down a small phone still fits
/** Squares shown before anything is typed, so the view doesn't jump on every letter. */
const MIN_SPAN = 4;

export interface ZoomView {
  scale: number;
  x: number;
  y: number;
}

/** Scale and offset that centre the word in a width × height area with a square to spare each end. */
export function getZoomView(
  width: number,
  height: number,
  row: number,
  col: number,
  direction: Direction,
  length: number,
): ZoomView {
  const across = direction === 'horizontal';
  const span = Math.min(Math.max(length + 1, MIN_SPAN), BOARD_SIZE - (across ? col : row));
  const along = across ? width : height;
  const side = across ? height : width;
  // Wide screens go bigger than MAX_ZOOM when that's what it takes to fill the width
  const largest = Math.min(SQUARE, Math.max(MAX_ZOOM, width / BOARD_SIZE));
  const square = Math.max(MIN_SQUARE, Math.min(largest, along / (span + 2), side / 3));
  const scale = square / SQUARE;
  const size = square * BOARD_SIZE;

  // Left/top edge of the board for a given focus point, kept so no empty space shows
  const edge = (view: number, focus: number) =>
    size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, view / 2 - focus * square));
  const left = edge(width, across ? col + span / 2 : col + 0.5);
  const top = edge(height, across ? row + 0.5 : row + span / 2);

  // Scaling is around the centre
  const shift = (BOARD - size) / 2;
  return { scale, x: left - shift, y: top - shift };
}
