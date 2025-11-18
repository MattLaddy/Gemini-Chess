export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  type: PieceType;
  color: Color;
}

export type BoardState = (Piece | null)[];

export interface Move {
  from: number;
  to: number;
  promotion?: PieceType;
  isCastling?: boolean;
  isEnPassant?: boolean;
  captured?: Piece | null;
}

export interface GameState {
  board: BoardState;
  turn: Color;
  castling: {
    w: { k: boolean; q: boolean };
    b: { k: boolean; q: boolean };
  };
  enPassantTarget: number | null; // Index of the square behind the pawn that moved two squares
  halfMoveClock: number;
  fullMoveNumber: number;
  history: Move[];
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  capturedPieces: { w: PieceType[]; b: PieceType[] };
}

export interface AnalysisResult {
  bestMove?: string;
  explanation?: string;
  loading: boolean;
}
