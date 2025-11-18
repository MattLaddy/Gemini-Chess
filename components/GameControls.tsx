import React from 'react';
import { Color, PieceType } from '../types';
import { getPieceSvg } from './Piece';

interface GameControlsProps {
  turn: Color;
  captured: { w: PieceType[], b: PieceType[] };
  gameOver: boolean;
  gameResult: string;
  onReset: () => void;
  onAnalyze: () => void;
  analysis: { bestMove?: string, explanation?: string, loading: boolean };
  playerColor: Color;
  setPlayerColor: (c: Color) => void;
}

const GameControls: React.FC<GameControlsProps> = ({ 
  turn, captured, gameOver, gameResult, onReset, onAnalyze, analysis, playerColor, setPlayerColor 
}) => {
  
  const renderCaptured = (pieces: PieceType[], color: Color) => (
    <div className="flex flex-wrap gap-1 h-8">
      {pieces.map((p, i) => (
        <div key={i} className="w-5 h-5 opacity-70">
           {getPieceSvg(p, color)}
        </div>
      ))}
    </div>
  );

  // Determine which pieces belong to whom
  // If Player is White:
  //   - Player has captured Black pieces (captured.b)
  //   - Opponent (Black) has captured White pieces (captured.w)
  
  const playerCaptured = playerColor === 'w' ? captured.b : captured.w;
  const playerCapturedColor = playerColor === 'w' ? 'b' : 'w';
  
  const opponentCaptured = playerColor === 'w' ? captured.w : captured.b;
  const opponentCapturedColor = playerColor === 'w' ? 'w' : 'b';

  return (
    <div className="w-full lg:w-96 bg-neutral-800 rounded-xl p-6 flex flex-col gap-6 shadow-2xl h-fit border border-neutral-700">
      
      <div className="border-b border-neutral-700 pb-4">
        <h2 className="text-2xl font-bold text-white mb-2">Grandmaster Chess</h2>
        <p className="text-neutral-400 text-sm">vs. Simple Bot (Minimax)</p>
      </div>

      {/* Captured Pieces */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between bg-neutral-900/50 p-3 rounded-lg">
          <span className="text-xs font-bold text-neutral-500 uppercase">Opponent</span>
          {renderCaptured(opponentCaptured, opponentCapturedColor)} 
        </div>
        <div className="flex items-center justify-between bg-neutral-900/50 p-3 rounded-lg">
          <span className="text-xs font-bold text-neutral-500 uppercase">You</span>
          {renderCaptured(playerCaptured, playerCapturedColor)}
        </div>
      </div>

      {/* Status */}
      <div className="text-center py-4">
        {gameOver ? (
          <div className="text-amber-400 font-bold text-xl animate-pulse">{gameResult}</div>
        ) : (
          <div className="flex items-center justify-center gap-3">
             <span className={`w-3 h-3 rounded-full ${turn === 'w' ? 'bg-white' : 'bg-black border border-white'}`}></span>
             <span className="text-lg font-medium">{turn === 'w' ? "White's Turn" : "Black's Turn"}</span>
          </div>
        )}
      </div>

      {/* Gemini Analysis */}
      <div className="bg-indigo-900/20 border border-indigo-500/30 rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
           <h3 className="font-semibold text-indigo-300 flex items-center gap-2">
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
             Gemini Advisor
           </h3>
           <button 
             onClick={onAnalyze}
             disabled={analysis.loading || gameOver}
             className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-neutral-700 text-xs rounded font-medium transition-colors"
           >
             {analysis.loading ? "Thinking..." : "Get Hint"}
           </button>
        </div>
        {analysis.bestMove && (
          <div className="text-sm text-indigo-100 animate-in fade-in">
            <p className="font-mono text-indigo-400 mb-1">Best: {analysis.bestMove}</p>
            <p className="opacity-90 leading-relaxed">{analysis.explanation}</p>
          </div>
        )}
        {!analysis.bestMove && !analysis.loading && (
            <p className="text-xs text-neutral-500 italic">Ask Gemini to analyze the current board position.</p>
        )}
      </div>

      {/* Controls */}
      <div className="mt-auto pt-4 border-t border-neutral-700 flex flex-col gap-3">
        {!gameOver && (
             <div className="flex gap-2 bg-neutral-900 p-1 rounded-lg self-center mb-2">
                <button onClick={() => setPlayerColor('w')} className={`px-4 py-1 rounded text-sm transition-colors ${playerColor === 'w' ? 'bg-neutral-700 text-white font-semibold shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}>Play White</button>
                <button onClick={() => setPlayerColor('b')} className={`px-4 py-1 rounded text-sm transition-colors ${playerColor === 'b' ? 'bg-neutral-700 text-white font-semibold shadow-sm' : 'text-neutral-500 hover:text-neutral-300'}`}>Play Black</button>
             </div>
        )}
        <button 
          onClick={onReset}
          className="w-full py-3 bg-neutral-700 hover:bg-neutral-600 rounded-lg font-semibold transition-colors"
        >
          New Game
        </button>
      </div>
    </div>
  );
};

export default GameControls;