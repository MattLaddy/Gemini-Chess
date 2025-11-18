import React from 'react';
import { GameState, Move, Color } from '../types';
import Square from './Square';

interface BoardProps {
  gameState: GameState;
  selectedSquare: number | null;
  validMoves: Move[];
  onSquareClick: (index: number) => void;
  playerColor: Color;
}

const Board: React.FC<BoardProps> = ({ gameState, selectedSquare, validMoves, onSquareClick, playerColor }) => {
  const { board, history, isCheck, turn } = gameState;
  
  const lastMove = history.length > 0 ? history[history.length - 1] : null;

  // Orientation: If player is black, rotate board? 
  // Usually easier to just render indices differently.
  // Let's stick to White-bottom for simplicity unless explicitly asked, or simple transform.
  // Implementing flip:
  const isFlipped = playerColor === 'b';

  const renderSquare = (i: number) => {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const isLight = (row + col) % 2 === 0;
    
    // If flipped, index maps differently: 0 -> 63, 1 -> 62...
    // Actually, just map visual row/col to board index.
    // Normal: r0c0 is top-left (index 0).
    // Flipped: visual top-left should be h1 (index 63).
    
    let boardIndex = i;
    if (isFlipped) {
        boardIndex = 63 - i;
    }

    const piece = board[boardIndex];
    const isSelected = selectedSquare === boardIndex;
    const isLastMove = lastMove ? (lastMove.from === boardIndex || lastMove.to === boardIndex) : false;
    const isValidMove = validMoves.some(m => m.to === boardIndex);
    
    // Check highlight: specifically the King of the current turn color if isCheck is true
    const isKingCheck = isCheck && piece?.type === 'k' && piece.color === turn && boardIndex === board.findIndex(p => p?.type==='k' && p.color === turn);

    return (
      <Square
        key={i}
        isLight={isLight}
        piece={piece}
        isSelected={isSelected}
        isLastMove={isLastMove}
        isValidMove={isValidMove}
        isCheck={isKingCheck || false}
        onClick={() => onSquareClick(boardIndex)}
      />
    );
  };

  return (
    <div className="w-full max-w-[600px] aspect-square bg-neutral-900 rounded-lg shadow-2xl overflow-hidden select-none">
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {Array.from({ length: 64 }, (_, i) => renderSquare(i))}
      </div>
    </div>
  );
};

export default Board;