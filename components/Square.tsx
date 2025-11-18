import React from 'react';
import { Piece as PieceType } from '../types';
import Piece from './Piece';

interface SquareProps {
  isLight: boolean;
  piece: PieceType | null;
  isSelected: boolean;
  isLastMove: boolean;
  isValidMove: boolean;
  isCheck: boolean; // Specifically if the KING on this square is in check
  onClick: () => void;
}

const Square: React.FC<SquareProps> = ({ 
  isLight, piece, isSelected, isLastMove, isValidMove, isCheck, onClick 
}) => {
  
  let bgClass = isLight ? 'bg-[#EBECD0]' : 'bg-[#779556]'; // Classic chess.com/lichess green theme
  
  if (isSelected) {
    bgClass = 'bg-yellow-200/80'; 
  } else if (isLastMove) {
    bgClass = 'bg-yellow-100/50';
  }

  if (isCheck) {
    bgClass = 'bg-red-500 radial-gradient'; // Simplified visual for check
  }

  return (
    <div 
      onClick={onClick}
      className={`relative w-full h-full flex items-center justify-center cursor-pointer ${bgClass}`}
    >
      {/* Coordinate Labels (Simplified: only on edges could be added, but omitting for clean look) */}
      
      {/* Piece */}
      <div className={`w-full h-full transition-transform ${isSelected ? '-translate-y-1' : ''} z-10`}>
        {piece && <Piece piece={piece} />}
      </div>

      {/* Move Indicator */}
      {isValidMove && (
        <div className={`absolute z-20 ${piece ? 'w-full h-full border-4 border-black/10 rounded-full' : 'w-4 h-4 bg-black/10 rounded-full'}`} />
      )}
    </div>
  );
};

export default Square;