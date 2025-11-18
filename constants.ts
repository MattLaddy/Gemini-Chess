import { BoardState } from "./types";

export const INITIAL_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

// Helper to parse FEN (simplified for initial load)
export const parseFEN = (fen: string): BoardState => {
  const board: BoardState = new Array(64).fill(null);
  const [placement] = fen.split(' ');
  let row = 0;
  let col = 0;

  for (const char of placement) {
    if (char === '/') {
      row++;
      col = 0;
    } else if (/\d/.test(char)) {
      col += parseInt(char, 10);
    } else {
      const color = char === char.toUpperCase() ? 'w' : 'b';
      const type = char.toLowerCase() as any;
      board[row * 8 + col] = { type, color };
      col++;
    }
  }
  return board;
};
