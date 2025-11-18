import { BoardState, Color, GameState, Move, Piece, PieceType } from "../types";
import { INITIAL_FEN, parseFEN } from "../constants";

// Helper to get Row/Col from Index
const getRC = (i: number) => ({ r: Math.floor(i / 8), c: i % 8 });
const getIdx = (r: number, c: number) => r * 8 + c;

export const createInitialState = (): GameState => ({
  board: parseFEN(INITIAL_FEN),
  turn: 'w',
  castling: { w: { k: true, q: true }, b: { k: true, q: true } },
  enPassantTarget: null,
  halfMoveClock: 0,
  fullMoveNumber: 1,
  history: [],
  isCheck: false,
  isCheckmate: false,
  isStalemate: false,
  capturedPieces: { w: [], b: [] }
});

const isInside = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

// Generate pseudo-legal moves
export const getPseudoLegalMoves = (gameState: GameState, color: Color): Move[] => {
  const moves: Move[] = [];
  const { board, castling, enPassantTarget } = gameState;

  for (let i = 0; i < 64; i++) {
    const piece = board[i];
    if (!piece || piece.color !== color) continue;

    const { r, c } = getRC(i);
    const { type } = piece;

    // Directions: [dRow, dCol]
    const diagonals = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    const straights = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    const knights = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

    const addMove = (to: number, isEP: boolean = false, isC: boolean = false) => {
      const captured = isEP ? board[enPassantTarget!] : board[to];
      // Check promotion
      if (type === 'p' && (Math.floor(to / 8) === 0 || Math.floor(to / 8) === 7)) {
        ['q', 'r', 'b', 'n'].forEach(pType => {
          moves.push({ from: i, to, promotion: pType as PieceType, captured, isEnPassant: isEP, isCastling: isC });
        });
      } else {
        moves.push({ from: i, to, captured, isEnPassant: isEP, isCastling: isC });
      }
    };

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      
      // Forward 1
      if (isInside(r + dir, c) && !board[getIdx(r + dir, c)]) {
        addMove(getIdx(r + dir, c));
        // Forward 2
        if (r === startRow && !board[getIdx(r + dir * 2, c)]) {
          addMove(getIdx(r + dir * 2, c));
        }
      }
      // Capture
      [-1, 1].forEach(dc => {
        if (isInside(r + dir, c + dc)) {
          const targetIdx = getIdx(r + dir, c + dc);
          const target = board[targetIdx];
          if (target && target.color !== color) {
            addMove(targetIdx);
          }
          // En Passant
          if (targetIdx === enPassantTarget) {
            addMove(targetIdx, true);
          }
        }
      });
    } else if (type === 'n') {
      knights.forEach(([dr, dc]) => {
        if (isInside(r + dr, c + dc)) {
          const targetIdx = getIdx(r + dr, c + dc);
          if (!board[targetIdx] || board[targetIdx]!.color !== color) {
            addMove(targetIdx);
          }
        }
      });
    } else if (type === 'k') {
      // Standard moves
      [...diagonals, ...straights].forEach(([dr, dc]) => {
         if (isInside(r + dr, c + dc)) {
          const targetIdx = getIdx(r + dr, c + dc);
          if (!board[targetIdx] || board[targetIdx]!.color !== color) {
            addMove(targetIdx);
          }
        }
      });
      // Castling (checked later for legality in full validator)
      if (color === 'w') {
        if (castling.w.k && !board[61] && !board[62]) addMove(62, false, true);
        if (castling.w.q && !board[59] && !board[58] && !board[57]) addMove(58, false, true);
      } else {
        if (castling.b.k && !board[5] && !board[6]) addMove(6, false, true);
        if (castling.b.q && !board[3] && !board[2] && !board[1]) addMove(2, false, true);
      }
    } else {
      // Sliding pieces (b, r, q)
      const dirs = type === 'b' ? diagonals : type === 'r' ? straights : [...diagonals, ...straights];
      dirs.forEach(([dr, dc]) => {
        let nr = r + dr;
        let nc = c + dc;
        while (isInside(nr, nc)) {
          const targetIdx = getIdx(nr, nc);
          const target = board[targetIdx];
          if (!target) {
            addMove(targetIdx);
          } else {
            if (target.color !== color) addMove(targetIdx);
            break;
          }
          nr += dr;
          nc += dc;
        }
      });
    }
  }
  return moves;
};

// Apply move to a board (returns new board state and other flags)
export const applyMove = (gameState: GameState, move: Move): GameState => {
  const { from, to, promotion, isEnPassant, isCastling } = move;
  const newBoard = [...gameState.board];
  const piece = newBoard[from]!;
  
  newBoard[to] = promotion ? { type: promotion, color: piece.color } : piece;
  newBoard[from] = null;

  // Handle En Passant capture
  if (isEnPassant) {
    const dir = piece.color === 'w' ? 1 : -1; // Capture pawn is 'behind' the move for white
    newBoard[to + (dir * 8)] = null; 
  }

  // Handle Castling
  if (isCastling) {
    const row = piece.color === 'w' ? 7 : 0; // Rank 8 or 1
    if (to === getIdx(row, 6)) { // King side
      newBoard[getIdx(row, 5)] = newBoard[getIdx(row, 7)]; // Move rook
      newBoard[getIdx(row, 7)] = null;
    } else if (to === getIdx(row, 2)) { // Queen side
      newBoard[getIdx(row, 3)] = newBoard[getIdx(row, 0)];
      newBoard[getIdx(row, 0)] = null;
    }
  }

  // Update Castling Rights
  const newCastling = JSON.parse(JSON.stringify(gameState.castling));
  if (piece.type === 'k') {
    newCastling[piece.color].k = false;
    newCastling[piece.color].q = false;
  }
  if (piece.type === 'r') {
    if (from === 0) newCastling.b.q = false;
    if (from === 7) newCastling.b.k = false;
    if (from === 56) newCastling.w.q = false;
    if (from === 63) newCastling.w.k = false;
  }
  // If rook is captured
  if (move.captured && move.captured.type === 'r') {
      if (to === 0) newCastling.b.q = false;
      if (to === 7) newCastling.b.k = false;
      if (to === 56) newCastling.w.q = false;
      if (to === 63) newCastling.w.k = false;
  }

  // En Passant Target
  let newEnPassantTarget = null;
  if (piece.type === 'p' && Math.abs(from - to) === 16) {
    newEnPassantTarget = (from + to) / 2;
  }

  const nextTurn = gameState.turn === 'w' ? 'b' : 'w';
  
  // Captured pieces list
  const capturedPieces = { ...gameState.capturedPieces };
  if (move.captured) {
      capturedPieces[gameState.turn === 'w' ? 'b' : 'w'] = [...capturedPieces[gameState.turn === 'w' ? 'b' : 'w'], move.captured.type];
  }

  return {
    ...gameState,
    board: newBoard,
    turn: nextTurn,
    castling: newCastling,
    enPassantTarget: newEnPassantTarget,
    capturedPieces,
    history: [...gameState.history, move],
    halfMoveClock: (piece.type === 'p' || move.captured) ? 0 : gameState.halfMoveClock + 1,
    fullMoveNumber: gameState.turn === 'b' ? gameState.fullMoveNumber + 1 : gameState.fullMoveNumber,
    isCheck: false, // Calculated later
    isCheckmate: false,
    isStalemate: false
  };
};

export const isSquareAttacked = (board: BoardState, squareIdx: number, attackerColor: Color): boolean => {
  // Reverse engineer: Imagine a piece of 'attackerColor' is at squareIdx. Can it attack a piece of its own type?
  // Wait, easier: Just generate all pseudo moves for attacker and see if they hit squareIdx.
  // Optimization: Check specific piece attacks originating from squareIdx.
  const { r, c } = getRC(squareIdx);
  
  // 1. Pawn attacks
  const pawnDir = attackerColor === 'w' ? 1 : -1; // Attacker pawns come from this direction relative to their forward
  // Actually, if I am white at sq, is there a black pawn at sq + (-1, -1) or sq + (-1, 1)?
  // If attacker is White, they attack UP. So we check DOWN for white pawns.
  const checkPawnRow = attackerColor === 'w' ? r + 1 : r - 1;
  if (isInside(checkPawnRow, c - 1)) {
    const p = board[getIdx(checkPawnRow, c - 1)];
    if (p && p.color === attackerColor && p.type === 'p') return true;
  }
  if (isInside(checkPawnRow, c + 1)) {
    const p = board[getIdx(checkPawnRow, c + 1)];
    if (p && p.color === attackerColor && p.type === 'p') return true;
  }

  // 2. Knight
  const knights = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of knights) {
      if (isInside(r+dr, c+dc)) {
          const p = board[getIdx(r+dr, c+dc)];
          if (p && p.color === attackerColor && p.type === 'n') return true;
      }
  }

  // 3. King
  for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
          if (dr===0 && dc===0) continue;
          if (isInside(r+dr, c+dc)) {
             const p = board[getIdx(r+dr, c+dc)];
             if (p && p.color === attackerColor && p.type === 'k') return true;
          }
      }
  }

  // 4. Sliding (Rook/Queen)
  const straights = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of straights) {
      let nr = r + dr, nc = c + dc;
      while(isInside(nr, nc)) {
          const p = board[getIdx(nr, nc)];
          if (p) {
              if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) return true;
              break;
          }
          nr += dr; nc += dc;
      }
  }

  // 5. Diagonals (Bishop/Queen)
  const diagonals = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagonals) {
      let nr = r + dr, nc = c + dc;
      while(isInside(nr, nc)) {
          const p = board[getIdx(nr, nc)];
          if (p) {
              if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) return true;
              break;
          }
          nr += dr; nc += dc;
      }
  }

  return false;
};

// Full Move Validation (Legality)
export const getLegalMoves = (gameState: GameState): Move[] => {
  const pseudoMoves = getPseudoLegalMoves(gameState, gameState.turn);
  const legalMoves = pseudoMoves.filter(move => {
      const nextState = applyMove(gameState, move);
      // Find King
      const kingIdx = nextState.board.findIndex(p => p?.type === 'k' && p?.color === gameState.turn);
      if (kingIdx === -1) return false; // Should not happen
      
      // Special Castling Rule: Cannot castle out of check, through check, or into check
      if (move.isCastling) {
          if (isSquareAttacked(gameState.board, move.from, gameState.turn === 'w' ? 'b' : 'w')) return false; // Currently in check
          const midIdx = (move.from + move.to) / 2;
          if (isSquareAttacked(gameState.board, midIdx, gameState.turn === 'w' ? 'b' : 'w')) return false; // Through check
      }

      // Is King in check in next state?
      // Note: In nextState, turn has flipped. We need to see if the opponent (nextState.turn) can attack the King (who just moved).
      // So we check if `gameState.turn`'s King is attacked by `nextState.turn`.
      return !isSquareAttacked(nextState.board, kingIdx, nextState.turn);
  });
  return legalMoves;
};

// Check game status
export const getGameStatus = (gameState: GameState): { isCheck: boolean, isCheckmate: boolean, isStalemate: boolean } => {
    const legalMoves = getLegalMoves(gameState);
    const kingIdx = gameState.board.findIndex(p => p?.type === 'k' && p?.color === gameState.turn);
    const isCheck = kingIdx !== -1 && isSquareAttacked(gameState.board, kingIdx, gameState.turn === 'w' ? 'b' : 'w');
    
    return {
        isCheck,
        isCheckmate: isCheck && legalMoves.length === 0,
        isStalemate: !isCheck && legalMoves.length === 0
    };
};

// Convert Board to FEN (for AI/Gemini)
export const boardToFEN = (state: GameState): string => {
    let fen = "";
    for (let r = 0; r < 8; r++) {
        let empty = 0;
        for (let c = 0; c < 8; c++) {
            const p = state.board[r * 8 + c];
            if (!p) {
                empty++;
            } else {
                if (empty > 0) { fen += empty; empty = 0; }
                fen += p.color === 'w' ? p.type.toUpperCase() : p.type;
            }
        }
        if (empty > 0) fen += empty;
        if (r < 7) fen += "/";
    }
    fen += ` ${state.turn} `;
    fen += (state.castling.w.k ? "K" : "") + (state.castling.w.q ? "Q" : "") + (state.castling.b.k ? "k" : "") + (state.castling.b.q ? "q" : "");
    if (fen.endsWith(" ")) fen += "-";
    fen += state.enPassantTarget ? ` ${getRC(state.enPassantTarget).c}${getRC(state.enPassantTarget).r}` : " -";
    // clock/move num simplified
    return fen;
};