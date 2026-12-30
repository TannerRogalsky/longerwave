import { RoundPhase, GameState } from "./GameState";
import { RandomSpectrumTarget } from "./RandomSpectrumTarget";

export function NewRound(
  playerId: string,
  gameState: GameState
): Partial<GameState> {
  const newState: Partial<GameState> = {
    clueGiver: playerId,
    roundPhase: RoundPhase.GiveClue,
    deckIndex: gameState.deckIndex + 2,
    turnsTaken: gameState.turnsTaken + 1,
    spectrumTarget: RandomSpectrumTarget(),
    clue: "",
    guess: { x: 10, y: 10 },
  };

  const giver = gameState.players[gameState.clueGiver];
  if (giver) {
    newState.previousTurn = {
      deckIndex: gameState.deckIndex,
      spectrumTarget: gameState.spectrumTarget,
      clueGiverName: giver.name,
      clue: gameState.clue,
      guess: gameState.guess,
    };
  }

  return newState;
}
