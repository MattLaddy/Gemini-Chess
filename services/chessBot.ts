import { GameState, Move, Color } from "../types";
import { getLegalMoves, applyMove, getGameStatus } from "./chessEngine";
import { PIECE_VALUES } from "../constants";

const MAX_DEPTH = 2; // Keep it fast for a "simple" bot

const evaluateBoard = (state: GameState, botColor: Color): number => {
  let score = 0;
  state.board.forEach((p, i) => {
    if (p) {
        const val = PIECE_VALUES[p.type] || 0;
        const positionalBonus = (p.type === 'n' || p.type === 'p') && (i > 18 && i < 45) ? 0.2 : 0; // Encourage center control
        score += (p.color === botColor ? 1 : -1) * (val + positionalBonus);
    }
  });
  
  const status = getGameStatus(state);
  if (status.isCheckmate) {
      // If it is checkmate and it is currently the OPPONENT's turn, that means we (bot) just moved and won.
      // However, the state passed in is "next state", so turn is Opponent.
      // If state.turn === botColor, means Opponent moved and bot is mated.
      score += (state.turn === botColor ? -1000 : 1000);
  }
  return score;
};

const minimax = (state: GameState, depth: number, isMaximizing: boolean, botColor: Color, alpha: number, beta: number): number => {
  if (depth === 0) return evaluateBoard(state, botColor);

  const validMoves = getLegalMoves(state);
  if (validMoves.length === 0) return evaluateBoard(state, botColor); // Mate or stalemate

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of validMoves) {
      const nextState = applyMove(state, move);
      const ev = minimax(nextState, depth - 1, false, botColor, alpha, beta);
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of validMoves) {
      const nextState = applyMove(state, move);
      const ev = minimax(nextState, depth - 1, true, botColor, alpha, beta);
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
};

export const getBestMove = async (state: GameState): Promise<Move | null> => {
  // Small delay to simulate thinking and allow UI render
  await new Promise(resolve => setTimeout(resolve, 500));

  const legalMoves = getLegalMoves(state);
  if (legalMoves.length === 0) return null;

  let bestMove: Move | null = null;
  let maxEval = -Infinity;
  const botColor = state.turn;

  // Randomize slightly to avoid identical games
  legalMoves.sort(() => Math.random() - 0.5);

  for (const move of legalMoves) {
    const nextState = applyMove(state, move);
    // Depth 1 is essentially "Look ahead 1 full turn (My move + Enemy Response)"? No, Depth 2 is that.
    // Depth 1 = I move, eval board.
    // Depth 2 = I move, Enemy moves, eval board.
    const evalValue = minimax(nextState, MAX_DEPTH - 1, false, botColor, -Infinity, Infinity);
    
    if (evalValue > maxEval) {
      maxEval = evalValue;
      bestMove = move;
    }
  }

  return bestMove || legalMoves[0];
};