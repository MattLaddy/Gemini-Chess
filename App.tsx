import React, { useState, useEffect } from 'react';
import { createInitialState, getLegalMoves, applyMove, getGameStatus, boardToFEN } from './services/chessEngine';
import { getBestMove } from './services/chessBot';
import { getGeminiAnalysis } from './services/geminiService';
import { GameState, Move, Color, PieceType, AnalysisResult } from './types';
import Board from './components/Board';
import GameControls from './components/GameControls';
import Modal from './components/Modal';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(createInitialState());
  const [selectedSquare, setSelectedSquare] = useState<number | null>(null);
  const [validMoves, setValidMoves] = useState<Move[]>([]);
  const [playerColor, setPlayerColor] = useState<Color>('w');
  
  const [promotionMove, setPromotionMove] = useState<Move | null>(null);
  
  const [analysis, setAnalysis] = useState<AnalysisResult>({ loading: false });
  const [status, setStatus] = useState<{ isCheck: boolean, isCheckmate: boolean, isStalemate: boolean }>({ isCheck: false, isCheckmate: false, isStalemate: false });

  // Initialize Status
  useEffect(() => {
      const s = getGameStatus(gameState);
      setStatus(s);
      setGameState(prev => ({ ...prev, isCheck: s.isCheck, isCheckmate: s.isCheckmate, isStalemate: s.isStalemate }));
  }, [gameState.board, gameState.turn]);

  // AI Turn
  useEffect(() => {
    let isMounted = true;

    if (status.isCheckmate || status.isStalemate || promotionMove) return;

    // Only trigger bot if it is NOT the player's turn
    if (gameState.turn !== playerColor) {
      const makeBotMove = async () => {
        // Capture the turn at the start of thinking
        const turnAtStartOfThinking = gameState.turn;

        const move = await getBestMove(gameState);
        
        if (!isMounted) return;

        if (move) {
          setGameState(prev => {
            // Safety Check: Ensure the game turn hasn't changed while the bot was thinking.
            // This prevents the bot from applying a move if the player (or a reset) changed the state.
            if (prev.turn !== turnAtStartOfThinking) {
              return prev;
            }
            return applyMove(prev, move);
          });
          setAnalysis({ loading: false });
        }
      };
      makeBotMove();
    }

    return () => {
      isMounted = false;
    };
  }, [gameState.turn, playerColor, status, promotionMove]);

  const handleSquareClick = (index: number) => {
    // Strictly prevent interaction if it's not player's turn
    if (gameState.turn !== playerColor) return; 
    if (status.isCheckmate || status.isStalemate) return;

    // If clicking a valid move target
    const move = validMoves.find(m => m.to === index);
    
    if (move) {
      if (move.promotion) {
          setPromotionMove(move);
      } else {
          handleMove(move);
      }
      setSelectedSquare(null);
      setValidMoves([]);
      return;
    }

    // Select Piece
    const piece = gameState.board[index];
    if (piece && piece.color === playerColor) {
      setSelectedSquare(index);
      const allMoves = getLegalMoves(gameState);
      const movesForPiece = allMoves.filter(m => m.from === index);
      setValidMoves(movesForPiece);
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  };

  const handleMove = (move: Move) => {
    setGameState(prev => applyMove(prev, move));
    setAnalysis({ loading: false }); 
  };

  const handlePromotion = (type: PieceType) => {
    if (promotionMove) {
        const allMoves = getLegalMoves(gameState);
        const finalMove = allMoves.find(m => m.from === promotionMove.from && m.to === promotionMove.to && m.promotion === type);
        if (finalMove) {
            handleMove(finalMove);
        }
        setPromotionMove(null);
    }
  };

  const resetGame = () => {
    setGameState(createInitialState());
    setStatus({ isCheck: false, isCheckmate: false, isStalemate: false });
    setAnalysis({ loading: false });
    setValidMoves([]);
    setSelectedSquare(null);
  };

  const handleAnalyze = async () => {
      setAnalysis({ loading: true });
      const fen = boardToFEN(gameState);
      const result = await getGeminiAnalysis(fen, gameState.turn);
      setAnalysis(result);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-center justify-center p-4 lg:p-12 gap-8 bg-[#161512] text-white">
      
      <div className="flex flex-col items-center w-full max-w-[600px]">
        <Board 
            gameState={gameState} 
            selectedSquare={selectedSquare} 
            validMoves={validMoves} 
            onSquareClick={handleSquareClick}
            playerColor={playerColor}
        />
      </div>

      <GameControls 
        turn={gameState.turn}
        captured={gameState.capturedPieces}
        gameOver={status.isCheckmate || status.isStalemate}
        gameResult={status.isCheckmate ? (gameState.turn === 'w' ? "Black Wins!" : "White Wins!") : "Stalemate"}
        onReset={resetGame}
        onAnalyze={handleAnalyze}
        analysis={analysis}
        playerColor={playerColor}
        setPlayerColor={(c) => {
            // Reset game when switching sides to avoid confusion
            resetGame();
            setPlayerColor(c);
        }}
      />

      <Modal 
        isOpen={!!promotionMove} 
        color={playerColor} 
        onPromote={handlePromotion} 
      />

    </div>
  );
};

export default App;