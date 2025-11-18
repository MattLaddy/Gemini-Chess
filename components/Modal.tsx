import React from 'react';
import { PieceType, Color } from '../types';
import { getPieceSvg } from './Piece';

interface ModalProps {
  isOpen: boolean;
  onPromote: (type: PieceType) => void;
  color: Color;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onPromote, color }) => {
  if (!isOpen) return null;

  const pieces: PieceType[] = ['q', 'r', 'b', 'n'];

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-neutral-800 p-6 rounded-2xl shadow-2xl border border-neutral-700 animate-in zoom-in-95">
        <h3 className="text-center text-white font-bold mb-4">Promote Pawn</h3>
        <div className="flex gap-4">
          {pieces.map(p => (
            <button 
              key={p}
              onClick={() => onPromote(p)}
              className="w-16 h-16 bg-neutral-700 hover:bg-neutral-600 rounded-xl flex items-center justify-center transition-colors p-2"
            >
              {getPieceSvg(p, color)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Modal;