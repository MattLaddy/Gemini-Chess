import { GoogleGenAI } from "@google/genai";
import { AnalysisResult } from "../types";

export const getGeminiAnalysis = async (fen: string, turn: 'w'|'b'): Promise<AnalysisResult> => {
  if (!process.env.API_KEY) {
    return { loading: false, explanation: "API Key missing. Cannot fetch analysis." };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
  You are a Chess Grandmaster. Analyze the following chess position in FEN notation: "${fen}".
  It is ${turn === 'w' ? "White" : "Black"}'s turn.
  1. Identify the best move.
  2. Explain *briefly* (1-2 sentences) why it is the best move.
  3. If there is a specific threat, mention it.
  
  Format the output purely as JSON:
  {
    "bestMove": "e2e4", // Standard algebraic notation or coordinate notation
    "explanation": "Controls the center and opens lines for the bishop."
  }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    
    const json = JSON.parse(text);
    return {
        bestMove: json.bestMove,
        explanation: json.explanation,
        loading: false
    };

  } catch (e) {
    console.error(e);
    return { loading: false, explanation: "Failed to analyze position." };
  }
};